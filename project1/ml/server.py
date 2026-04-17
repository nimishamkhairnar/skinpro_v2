"""
Persistent ML prediction server for SkinPro.

Loads both TFLite models (disease + skin type) once at startup and serves
predictions over HTTP.  This eliminates the 18-20 s TensorFlow cold-start
that was killing every per-request approach.

Uses Hugging Face Inference API (free, no billing) for enhanced AI analysis.
Set the HF_API_TOKEN environment variable for higher rate limits (optional).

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
# Local skin detection (no API needed — uses color histogram analysis)
# ---------------------------------------------------------------------------

def detect_skin(img: Image.Image) -> dict:
    """
    Analyse the image for skin-tone pixels using HSV colour thresholds.
    Returns {"is_skin": True/False, "skin_ratio": float}.

    Skin-tone range in HSV (OpenCV convention H: 0-180):
      H: 0-50,  S: 20-255,  V: 50-255   (covers light → dark skin)
    We convert to 0-360 H, 0-100 S/V percentages for PIL.
    """
    try:
        rgb = img.convert("RGB").resize((128, 128), resample=Image.BILINEAR)
        arr = np.asarray(rgb, dtype=np.float32)

        # Convert RGB to HSV manually (0-1 ranges)
        r, g, b = arr[..., 0] / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0
        cmax = np.maximum(np.maximum(r, g), b)
        cmin = np.minimum(np.minimum(r, g), b)
        diff = cmax - cmin

        # Hue (0-360)
        hue = np.zeros_like(diff)
        mask = diff > 0
        mr = (cmax == r) & mask
        mg = (cmax == g) & mask
        mb = (cmax == b) & mask
        hue[mr] = (60 * ((g[mr] - b[mr]) / diff[mr]) + 360) % 360
        hue[mg] = (60 * ((b[mg] - r[mg]) / diff[mg]) + 120) % 360
        hue[mb] = (60 * ((r[mb] - g[mb]) / diff[mb]) + 240) % 360

        # Saturation (0-1)
        with np.errstate(invalid='ignore'):
            sat = np.where(cmax > 0, diff / cmax, 0)
        # Value (0-1)
        val = cmax

        # Skin-tone mask (generous range covering all ethnicities)
        skin_mask = (
            ((hue >= 0) & (hue <= 60)) |    # warm tones (wider)
            ((hue >= 330) & (hue <= 360))   # reddish tones
        ) & (
            (sat >= 0.05) & (sat <= 0.80)   # very lax saturation
        ) & (
            (val >= 0.15)                    # not too dark (shadow)
        )

        total = skin_mask.size
        skin_count = int(np.sum(skin_mask))
        ratio = skin_count / total

        # 8% threshold — very conservative to avoid false negatives
        # A face/hand typically has >25% skin pixels
        is_skin = ratio >= 0.08
        return {"is_skin": is_skin, "skin_ratio": round(ratio, 4)}
    except Exception as e:
        print(f"  [skin_detect] Error: {e}")
        return {"is_skin": True, "skin_ratio": 1.0}  # fail-open


# ---------------------------------------------------------------------------
# Enhanced Local AI Analysis (free, unlimited, no external API)
# Combines HSV skin detection + TFLite model results + color/texture analysis
# ---------------------------------------------------------------------------

ai_enhanced = True  # always available since it's local


def enhanced_analyze(img: Image.Image, disease_pred: Optional[Dict], skin_type_pred: Optional[Dict], skin_check: dict) -> Optional[Dict]:
    """
    Enhanced local AI analysis that combines multiple signals:
    - HSV skin detection
    - TFLite model predictions
    - Color histogram analysis
    - Texture/edge analysis
    Returns a result dict compatible with the frontend 'gemini' field.
    """
    try:
        result = {}

        # --- Is it skin? (combine HSV + model confidence) ---
        is_skin = skin_check.get("is_skin", True)
        skin_ratio = skin_check.get("skin_ratio", 0.0)

        # If HSV says not skin, double-check with model confidence
        # Very low model confidence on all classes also suggests non-skin
        if disease_pred and skin_type_pred:
            disease_conf = disease_pred.get("confidence", 0)
            skin_type_conf = skin_type_pred.get("confidence", 0)
            # If both models are very uncertain AND HSV says not skin → definitely not skin
            if not is_skin and disease_conf < 0.5 and skin_type_conf < 0.5:
                result["is_skin"] = False
                return result
            # If HSV says not skin but models are confident → trust models (e.g., dark skin)
            if not is_skin and (disease_conf > 0.7 or skin_type_conf > 0.7):
                is_skin = True

        result["is_skin"] = is_skin
        if not is_skin:
            return result

        # --- Enhanced skin type analysis ---
        if skin_type_pred:
            label = skin_type_pred.get("label", "normal").lower()
            conf = skin_type_pred.get("confidence", 0.5)

            # Boost confidence with color analysis
            rgb = img.convert("RGB").resize((64, 64), resample=Image.BILINEAR)
            arr = np.asarray(rgb, dtype=np.float32)

            # Analyze shine/brightness variance (oily skin tends to have bright spots)
            gray = np.mean(arr, axis=-1)
            brightness_std = float(np.std(gray))
            mean_brightness = float(np.mean(gray))

            # Color uniformity check
            r_std = float(np.std(arr[..., 0]))
            g_std = float(np.std(arr[..., 1]))
            b_std = float(np.std(arr[..., 2]))
            color_variance = (r_std + g_std + b_std) / 3.0

            # Texture analysis using gradient magnitude
            gy, gx = np.gradient(gray)
            gradient_mag = float(np.mean(np.sqrt(gx**2 + gy**2)))

            # Adjust confidence based on texture signals
            if label == "oily" and brightness_std > 40 and mean_brightness > 140:
                conf = min(conf * 1.15, 0.95)  # high shine confirms oily
            elif label == "dry" and gradient_mag > 8:
                conf = min(conf * 1.1, 0.95)  # rough texture confirms dry
            elif label == "normal" and brightness_std < 35 and gradient_mag < 6:
                conf = min(conf * 1.1, 0.95)  # smooth, even skin confirms normal

            result["skin_type"] = label
            result["skin_type_confidence"] = round(min(conf, 0.95), 3)

        # --- Enhanced disease analysis ---
        if disease_pred:
            label = disease_pred.get("label", "healthy").lower()
            conf = disease_pred.get("confidence", 0.5)
            top = disease_pred.get("top", [])

            # Color analysis for disease-specific patterns
            rgb = img.convert("RGB").resize((128, 128), resample=Image.BILINEAR)
            arr = np.asarray(rgb, dtype=np.float32)

            # Redness analysis (important for lupus, ringworm)
            r_channel = arr[..., 0]
            g_channel = arr[..., 1]
            b_channel = arr[..., 2]
            redness = float(np.mean(r_channel)) - (float(np.mean(g_channel)) + float(np.mean(b_channel))) / 2.0

            # Check for circular/ring patterns (important for ringworm)
            gray = np.mean(arr, axis=-1)
            edges_y, edges_x = np.gradient(gray)
            edge_magnitude = np.sqrt(edges_x**2 + edges_y**2)
            edge_ratio = float(np.mean(edge_magnitude > np.percentile(edge_magnitude, 80)))

            # Confidence adjustment based on visual cues
            if label == "lupus" and redness > 20:
                conf = min(conf * 1.1, 0.95)  # redness confirms lupus
            elif label == "ringworm" and edge_ratio > 0.25:
                conf = min(conf * 1.1, 0.95)  # strong edges confirm ringworm
            elif label == "healthy" and redness < 10 and edge_ratio < 0.2:
                conf = min(conf * 1.1, 0.95)  # clear skin confirms healthy

            # If model is very uncertain, check if top-2 margin is small
            if len(top) >= 2:
                margin = top[0].get("confidence", 0) - top[1].get("confidence", 0)
                if margin < 0.1:
                    # Very close — reduce confidence
                    conf = min(conf, 0.5)

            result["disease"] = label
            result["disease_confidence"] = round(min(conf, 0.95), 3)

        print(f"  [ai] Enhanced local analysis: {result}")
        return result
    except Exception as e:
        print(f"  [ai] Enhanced analysis error: {e}")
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
            "ai_enabled": ai_enhanced,
            "ai_provider": "local_enhanced",
            "skin_detection": "local_hsv_plus",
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

        # ---- Local skin detection (fast, no API) ----
        skin_check = detect_skin(img)
        result["skin_detected"] = skin_check

        disease_pred = None
        skin_type_pred = None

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
            skin_type_pred = skin_type_model.predict(img, topk=3)
            dt = time.time() - t0
            result["skin_type"] = {
                "label": skin_type_pred["label"],
                "confidence": skin_type_pred["confidence"],
                "top": skin_type_pred["top"],
                "inference_ms": round(dt * 1000, 1),
            }

        # Enhanced local AI analysis (free, unlimited, no external API)
        ai_result = enhanced_analyze(img, disease_pred, skin_type_pred, skin_check)
        if ai_result is not None:
            result["gemini"] = ai_result  # keep same key for frontend compat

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

    # No external API needed — all analysis is local
    print(f"  [ai] Enhanced local AI analysis ready (free, unlimited)")

    print(f"Starting server on http://{args.host}:{args.port}")
    print("=" * 50)

    app = create_app(disease_model, skin_type_model)
    app.run(host=args.host, port=args.port, debug=False)


if __name__ == "__main__":
    main()
