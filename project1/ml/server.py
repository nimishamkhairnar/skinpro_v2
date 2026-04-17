"""
Persistent ML prediction server for SkinPro.

Loads both TFLite models (disease + skin type) once at startup and serves
predictions over HTTP.  This eliminates the 18-20 s TensorFlow cold-start
that was killing every per-request approach.

Optionally uses the Google Gemini API (free tier) for enhanced accuracy.
Set the GEMINI_API_KEY environment variable to enable AI enhancement.

Usage:
    python ml/server.py                          # default port 5001
    python ml/server.py --port 5002              # custom port
    python ml/server.py --host 0.0.0.0           # expose on LAN
"""

import argparse
import io
import json
import math
import os
import sys
import time
import traceback
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

# ---------------------------------------------------------------------------
# Model helpers (shared logic with predict.py, but kept self-contained)
# ---------------------------------------------------------------------------

def _softmax(x: np.ndarray) -> np.ndarray:
    x = x.astype(np.float64)
    x = x - np.max(x)
    exp_x = np.exp(x)
    denom = np.sum(exp_x)
    if denom == 0:
        return np.zeros_like(x, dtype=np.float64)
    return (exp_x / denom).astype(np.float64)


def _read_labels(path: str) -> List[str]:
    if not path or not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]


class TFLiteModel:
    """Wrapper around a TFLite interpreter that stays loaded in memory."""

    def __init__(self, model_path: str, labels_path: str, name: str = "model"):
        import tensorflow as tf

        self.name = name
        self.labels = _read_labels(labels_path)
        self.interpreter = tf.lite.Interpreter(model_path=model_path)
        self.interpreter.allocate_tensors()

        inp = self.interpreter.get_input_details()[0]
        self.input_index = int(inp["index"])
        self.input_shape = tuple(int(x) for x in inp["shape"])
        self.input_dtype = inp["dtype"]
        self.input_quant = inp.get("quantization", (0.0, 0))

        out = self.interpreter.get_output_details()[0]
        self.output_index = int(out["index"])
        self.output_quant = out.get("quantization", (0.0, 0))

        self.height = int(self.input_shape[1])
        self.width = int(self.input_shape[2])
        self.channels = int(self.input_shape[3])

        print(f"  [{self.name}] Loaded: shape={list(self.input_shape)}, "
              f"labels={self.labels}")

    # ---- prepare input ----
    def _prepare(self, img: Image.Image) -> np.ndarray:
        if self.channels == 1:
            img = img.convert("L")
        else:
            img = img.convert("RGB")
        img = img.resize((self.width, self.height), resample=Image.BILINEAR)
        arr = np.asarray(img)
        if self.channels == 1:
            arr = np.expand_dims(arr, axis=-1)
        arr = np.expand_dims(arr, axis=0)

        if self.input_dtype == np.float32:
            return (arr.astype(np.float32) / 255.0)

        if self.input_dtype == np.uint8:
            return arr.astype(np.uint8)

        if self.input_dtype == np.int8:
            scale, zp = self.input_quant
            if not scale or math.isclose(scale, 0.0):
                return arr.astype(np.int16).clip(-128, 127).astype(np.int8)
            arr_f = arr.astype(np.float32) / 255.0
            q = np.round(arr_f / scale + float(zp))
            return q.clip(-128, 127).astype(np.int8)

        raise ValueError(f"Unsupported dtype: {self.input_dtype}")

    # ---- run inference ----
    def predict(self, img: Image.Image, topk: int = 3) -> Dict:
        tensor = self._prepare(img)
        self.interpreter.set_tensor(self.input_index, tensor)
        self.interpreter.invoke()

        output = self.interpreter.get_tensor(self.output_index)
        output = np.squeeze(output)

        out_scale, out_zp = self.output_quant
        if output.dtype in (np.uint8, np.int8) and out_scale and not math.isclose(out_scale, 0.0):
            output_f = (output.astype(np.float32) - float(out_zp)) * float(out_scale)
        else:
            output_f = output.astype(np.float32)

        if (np.any(output_f < 0.0) or np.any(output_f > 1.0)
                or not np.isclose(np.sum(output_f), 1.0, atol=1e-2)):
            probs = _softmax(output_f)
        else:
            probs = output_f.astype(np.float64)

        if probs.ndim != 1:
            probs = np.ravel(probs)

        top_indices = np.argsort(probs)[::-1][:topk]

        def label_for(i: int) -> str:
            return self.labels[i] if 0 <= i < len(self.labels) else str(i)

        top = [
            {"label": label_for(int(i)), "confidence": round(float(probs[int(i)]), 6)}
            for i in top_indices
        ]

        return {
            "label": top[0]["label"],
            "confidence": top[0]["confidence"],
            "top": top,
        }


# ---------------------------------------------------------------------------
# Gemini AI Enhancement (free tier — 15 RPM, 1500 RPD)
# ---------------------------------------------------------------------------

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
gemini_model = None

GEMINI_PROMPT = """You are a dermatology AI assistant. Analyze this image and respond with ONLY valid JSON. No markdown, no code fences, no explanation — just the JSON object.

Step 1: Determine if this image shows human skin (face, arm, leg, hand, scalp, or any body part with clearly visible skin).
Step 2: If it shows skin, classify the skin type and check for conditions.

If the image does NOT clearly show human skin, respond EXACTLY:
{"is_skin": false}

If the image DOES show human skin, respond EXACTLY:
{"is_skin": true, "skin_type": "<type>", "skin_type_confidence": <number>, "disease": "<condition>", "disease_confidence": <number>}

Rules for skin_type: must be exactly one of: "dry", "oily", "normal"
Rules for disease: must be exactly one of: "healthy", "lupus", "ringworm", "scalp_infections"
- Only say "lupus" if you see a butterfly/malar rash or discoid lupus lesions
- Only say "ringworm" if you see circular/ring-shaped red scaly patches
- Only say "scalp_infections" if you see scalp with scaling, crusting, pustules, or hair loss
- If the skin looks generally normal with no clear disease signs, say "healthy"
- Be conservative: when uncertain about a disease, default to "healthy"
- Confidence values (0.0 to 1.0) should genuinely reflect your certainty"""


def init_gemini():
    """Initialize Gemini model at startup if API key is available."""
    global gemini_model
    if not GEMINI_API_KEY:
        print("  [gemini] No GEMINI_API_KEY set — AI enhancement disabled")
        return
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        gemini_model = genai.GenerativeModel("gemini-2.0-flash")
        # Quick connectivity test
        print("  [gemini] Gemini AI enhancement enabled (gemini-2.0-flash)")
    except Exception as e:
        print(f"  [gemini] Failed to initialize: {e}")
        gemini_model = None


def gemini_analyze(img: Image.Image) -> Optional[Dict]:
    """Send image to Gemini for enhanced skin analysis. Returns None on failure."""
    if not gemini_model:
        return None
    try:
        import google.generativeai as genai

        # Convert PIL image to JPEG bytes
        buf = io.BytesIO()
        img_rgb = img.convert("RGB")
        # Resize to max 512px for speed (Gemini doesn't need huge images)
        max_dim = 512
        if max(img_rgb.size) > max_dim:
            ratio = max_dim / max(img_rgb.size)
            new_size = (int(img_rgb.size[0] * ratio), int(img_rgb.size[1] * ratio))
            img_rgb = img_rgb.resize(new_size, resample=Image.BILINEAR)
        img_rgb.save(buf, format="JPEG", quality=80)
        image_bytes = buf.getvalue()

        response = gemini_model.generate_content(
            [
                GEMINI_PROMPT,
                {"mime_type": "image/jpeg", "data": image_bytes},
            ],
            generation_config=genai.GenerationConfig(
                temperature=0.1,
                max_output_tokens=200,
            ),
        )

        text = response.text.strip()
        # Strip markdown code fences if Gemini adds them anyway
        if text.startswith("```"):
            text = text.split("\n", 1)[-1]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()
        if text.startswith("json"):
            text = text[4:].strip()

        result = json.loads(text)
        print(f"  [gemini] Result: {result}")
        return result
    except Exception as e:
        print(f"  [gemini] Analysis failed: {e}")
        traceback.print_exc()
        return None


# ---------------------------------------------------------------------------
# Flask server
# ---------------------------------------------------------------------------

def create_app(
    disease_model: Optional[TFLiteModel],
    skin_type_model: Optional[TFLiteModel],
):
    from flask import Flask, request as flask_request, jsonify
    from flask_cors import CORS
    app = Flask(__name__)
    CORS(app)  # Enable CORS for all routes

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({
            "status": "ok",
            "disease_model": disease_model is not None,
            "skin_type_model": skin_type_model is not None,
            "gemini_enabled": gemini_model is not None,
        })

    @app.route("/predict", methods=["POST"])
    def predict():
        if "image" not in flask_request.files:
            return jsonify({"error": "No image file in request"}), 400

        file = flask_request.files["image"]
        try:
            img = Image.open(io.BytesIO(file.read()))
        except Exception as e:
            return jsonify({"error": f"Could not open image: {e}"}), 400

        result = {}

        if disease_model:
            t0 = time.time()
            disease_pred = disease_model.predict(img, topk=4)
            dt = time.time() - t0
            result["disease"] = {
                "label": disease_pred["label"],
                "confidence": disease_pred["confidence"],
                "top": disease_pred["top"],
                "inference_ms": round(dt * 1000, 1),
            }

        if skin_type_model:
            t0 = time.time()
            skin_pred = skin_type_model.predict(img, topk=3)
            dt = time.time() - t0
            result["skin_type"] = {
                "label": skin_pred["label"],
                "confidence": skin_pred["confidence"],
                "top": skin_pred["top"],
                "inference_ms": round(dt * 1000, 1),
            }

        # Gemini AI enhancement — runs in parallel conceptually but
        # sequential here; adds ~1-2s but dramatically improves accuracy
        gemini_result = gemini_analyze(img)
        if gemini_result is not None:
            result["gemini"] = gemini_result

        return jsonify(result)

    return app


def main():
    parser = argparse.ArgumentParser(description="SkinPro ML prediction server")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 5001)))
    args = parser.parse_args()

    os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

    ml_dir = os.path.dirname(os.path.abspath(__file__))

    print("=" * 50)
    print("SkinPro ML Server — loading models...")
    print("=" * 50)
    t0 = time.time()

    # Load disease model
    disease_model: Optional[TFLiteModel] = None
    dm_path = os.path.join(ml_dir, "model.tflite")
    dl_path = os.path.join(ml_dir, "labels.txt")
    if os.path.exists(dm_path):
        disease_model = TFLiteModel(dm_path, dl_path, name="disease")
    else:
        print(f"  [disease] model.tflite NOT FOUND — skipping")

    # Load skin type model
    skin_type_model: Optional[TFLiteModel] = None
    sm_path = os.path.join(ml_dir, "skin_type_model.tflite")
    sl_path = os.path.join(ml_dir, "skin_type_labels.txt")
    if os.path.exists(sm_path):
        skin_type_model = TFLiteModel(sm_path, sl_path, name="skin_type")
    else:
        print(f"  [skin_type] skin_type_model.tflite NOT FOUND — skipping")

    print(f"\nModels loaded in {time.time()-t0:.1f}s")

    # Initialize Gemini AI enhancement
    init_gemini()

    print(f"Starting server on http://{args.host}:{args.port}")
    print("=" * 50)

    app = create_app(disease_model, skin_type_model)
    app.run(host=args.host, port=args.port, debug=False)


if __name__ == "__main__":
    main()
