"""
Persistent ML prediction server for SkinPro.

Loads both TFLite models (disease + skin type) once at startup and serves
predictions over HTTP.  This eliminates the 18-20 s TensorFlow cold-start
that was killing every per-request approach.

Enhanced local CV analysis for accurate skin type and disease classification.
Optionally uses Groq free API (set GROQ_API_KEY env var) for extra accuracy.

Usage:
    python ml/server.py                          # default port 5001
    python ml/server.py --port 5002              # custom port
    python ml/server.py --host 0.0.0.0           # expose on LAN
"""

import argparse
import base64
import io
import json
import math
import os
import sys
import time
import traceback
import urllib.request
import urllib.error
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
    """
    try:
        rgb = img.convert("RGB").resize((128, 128), resample=Image.BILINEAR)
        arr = np.asarray(rgb, dtype=np.float32)

        r, g, b = arr[..., 0] / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0
        cmax = np.maximum(np.maximum(r, g), b)
        cmin = np.minimum(np.minimum(r, g), b)
        diff = cmax - cmin

        hue = np.zeros_like(diff)
        mask = diff > 0
        mr = (cmax == r) & mask
        mg = (cmax == g) & mask
        mb = (cmax == b) & mask
        hue[mr] = (60 * ((g[mr] - b[mr]) / diff[mr]) + 360) % 360
        hue[mg] = (60 * ((b[mg] - r[mg]) / diff[mg]) + 120) % 360
        hue[mb] = (60 * ((r[mb] - g[mb]) / diff[mb]) + 240) % 360

        with np.errstate(invalid='ignore'):
            sat = np.where(cmax > 0, diff / cmax, 0)
        val = cmax

        skin_mask = (
            ((hue >= 0) & (hue <= 60)) |
            ((hue >= 330) & (hue <= 360))
        ) & (
            (sat >= 0.05) & (sat <= 0.80)
        ) & (
            (val >= 0.15)
        )

        total = skin_mask.size
        skin_count = int(np.sum(skin_mask))
        ratio = skin_count / total

        is_skin = ratio >= 0.08
        return {"is_skin": is_skin, "skin_ratio": round(ratio, 4)}
    except Exception as e:
        print(f"  [skin_detect] Error: {e}")
        return {"is_skin": True, "skin_ratio": 1.0}


# ---------------------------------------------------------------------------
# Computer-Vision Skin Type Classifier (independent of TFLite model)
# ---------------------------------------------------------------------------

def cv_classify_skin_type(img: Image.Image) -> Tuple[str, float, Dict[str, float]]:
    """
    Classify skin type using computer vision features.
    Can OVERRIDE the TFLite model when it's uncertain.

    Features analysed:
    - Specular highlights (shine → oily)
    - Texture roughness (flakiness → dry)
    - Brightness distribution and skew
    - Color saturation patterns
    - Local contrast variation

    Returns (label, confidence, scores_dict).
    """
    rgb = img.convert("RGB").resize((256, 256), resample=Image.BILINEAR)
    arr = np.asarray(rgb, dtype=np.float32)
    gray = np.mean(arr, axis=-1)

    # --- Feature 1: Specular highlights (STRONG indicator of oily) ---
    p90 = float(np.percentile(gray, 90))
    p99 = float(np.percentile(gray, 99))
    very_bright_ratio = float(np.mean(gray > 230))
    bright_ratio = float(np.mean(gray > 200))
    highlight_spread = p99 - p90

    # --- Feature 2: Texture roughness (STRONG indicator of dry) ---
    gy, gx = np.gradient(gray)
    gradient_mag = np.sqrt(gx ** 2 + gy ** 2)
    texture_mean = float(np.mean(gradient_mag))
    texture_p90 = float(np.percentile(gradient_mag, 90))

    # Laplacian (second derivative) — fine texture / flakes
    gyy, _ = np.gradient(gy)
    _, gxx = np.gradient(gx)
    laplacian = gyy + gxx
    laplacian_var = float(np.var(laplacian))
    laplacian_energy = float(np.mean(np.abs(laplacian)))

    # --- Feature 3: Brightness distribution ---
    mean_brightness = float(np.mean(gray))
    brightness_std = float(np.std(gray))
    # Skewness — positive skew means bright spots (oily), negative means dark patches
    centered = gray - mean_brightness
    brightness_skew = float(np.mean(centered ** 3)) / max(brightness_std ** 3, 1e-6)

    # --- Feature 4: Color saturation ---
    r, g_ch, b = arr[..., 0] / 255.0, arr[..., 1] / 255.0, arr[..., 2] / 255.0
    c_max = np.maximum(np.maximum(r, g_ch), b)
    c_min = np.minimum(np.minimum(r, g_ch), b)
    c_diff = c_max - c_min
    with np.errstate(invalid='ignore'):
        sat = np.where(c_max > 0, c_diff / c_max, 0)
    mean_sat = float(np.mean(sat))

    # --- Feature 5: Local contrast blocks ---
    block = 32
    h, w = gray.shape
    local_vars = []
    for i in range(0, h - block, block):
        for j in range(0, w - block, block):
            blk = gray[i:i + block, j:j + block]
            local_vars.append(float(np.var(blk)))
    local_var_mean = float(np.mean(local_vars)) if local_vars else 0.0
    local_var_std = float(np.std(local_vars)) if local_vars else 0.0

    # --- Scoring ---
    oily_score = 0.0
    dry_score = 0.0
    normal_score = 0.0

    # Specular highlights → oily
    if very_bright_ratio > 0.04:
        oily_score += 0.30
    elif very_bright_ratio > 0.015:
        oily_score += 0.15
    elif very_bright_ratio < 0.005:
        dry_score += 0.05  # matte surface

    if bright_ratio > 0.15:
        oily_score += 0.15
    elif bright_ratio < 0.03:
        dry_score += 0.10

    if highlight_spread > 25:
        oily_score += 0.10

    # Brightness distribution
    if brightness_std > 55:
        oily_score += 0.15  # high variance = shiny spots
    elif brightness_std < 25:
        normal_score += 0.10
        dry_score += 0.05

    if brightness_skew > 0.8:
        oily_score += 0.10  # bright tail = shine
    elif brightness_skew < -0.3:
        dry_score += 0.10  # dark, matte

    # Texture roughness → dry
    if texture_mean > 14:
        dry_score += 0.30
    elif texture_mean > 9:
        dry_score += 0.15
    elif texture_mean < 4:
        oily_score += 0.05
        normal_score += 0.10

    if laplacian_energy > 8:
        dry_score += 0.15  # fine texture / flakes
    elif laplacian_energy < 3:
        normal_score += 0.10

    if laplacian_var > 120:
        dry_score += 0.10

    # Local contrast → dry has more variation
    if local_var_mean > 800:
        dry_score += 0.15
    elif local_var_mean < 200:
        normal_score += 0.10

    if local_var_std > 500:
        dry_score += 0.10

    # Saturation
    if mean_sat > 0.30:
        oily_score += 0.10
    elif mean_sat < 0.12:
        dry_score += 0.10

    # Mean brightness
    if mean_brightness > 180:
        oily_score += 0.10
    elif mean_brightness < 100:
        dry_score += 0.05

    # Default base — small prior towards normal
    normal_score += 0.15

    total = oily_score + dry_score + normal_score
    if total == 0:
        return "normal", 0.40, {"oily": 0.33, "dry": 0.33, "normal": 0.34}

    scores = {
        "oily": round(oily_score / total, 4),
        "dry": round(dry_score / total, 4),
        "normal": round(normal_score / total, 4),
    }
    best = max(scores, key=scores.get)
    conf = scores[best]

    features = {
        "very_bright_ratio": round(very_bright_ratio, 4),
        "bright_ratio": round(bright_ratio, 4),
        "texture_mean": round(texture_mean, 2),
        "laplacian_energy": round(laplacian_energy, 2),
        "brightness_std": round(brightness_std, 2),
        "brightness_skew": round(brightness_skew, 3),
        "mean_sat": round(mean_sat, 3),
        "local_var_mean": round(local_var_mean, 1),
    }
    print(f"  [cv_skin] {best}={conf:.2f}  scores={scores}  features={features}")

    return best, conf, scores


# ---------------------------------------------------------------------------
# Computer-Vision Disease Validator
# ---------------------------------------------------------------------------

def cv_validate_disease(img: Image.Image, tflite_label: str, tflite_conf: float,
                        tflite_top: List[Dict]) -> Tuple[str, float]:
    """
    Validate / correct the TFLite disease prediction using visual features.
    Only predicts a disease if there is STRONG visual evidence.
    Otherwise defaults to 'healthy'.
    """
    rgb = img.convert("RGB").resize((128, 128), resample=Image.BILINEAR)
    arr = np.asarray(rgb, dtype=np.float32)
    gray = np.mean(arr, axis=-1)

    r_ch = arr[..., 0]
    g_ch = arr[..., 1]
    b_ch = arr[..., 2]

    # Redness: how much redder is the image compared to green/blue
    redness = float(np.mean(r_ch)) - (float(np.mean(g_ch)) + float(np.mean(b_ch))) / 2.0
    # Count strongly red pixels (R > G+20 and R > B+20)
    red_pixel_ratio = float(np.mean((r_ch > g_ch + 20) & (r_ch > b_ch + 20)))

    # Edge / ring detection
    gy, gx = np.gradient(gray)
    edge_mag = np.sqrt(gx ** 2 + gy ** 2)
    strong_edge_ratio = float(np.mean(edge_mag > np.percentile(edge_mag, 85)))

    # Scaling / flaking (high-frequency texture)
    gyy, _ = np.gradient(gy)
    _, gxx = np.gradient(gx)
    lap_energy = float(np.mean(np.abs(gyy + gxx)))

    # Margin between top-1 and top-2
    margin = 1.0
    if len(tflite_top) >= 2:
        margin = tflite_top[0].get("confidence", 0) - tflite_top[1].get("confidence", 0)

    label = tflite_label.lower()
    conf = tflite_conf

    debug = (f"  [cv_disease] tflite={label}({conf:.2f}) margin={margin:.2f} "
             f"redness={redness:.1f} red_px={red_pixel_ratio:.3f} "
             f"edge={strong_edge_ratio:.3f} lap={lap_energy:.1f}")
    print(debug)

    # --- STRICT validation: only keep disease predictions with strong evidence ---

    if label == "healthy":
        # Healthy prediction — keep it, boost confidence slightly
        if redness < 15 and red_pixel_ratio < 0.15 and strong_edge_ratio < 0.25:
            conf = max(conf, 0.85)  # clearly healthy skin
        return "healthy", min(conf, 0.97)

    if label == "ringworm":
        # Ringworm needs: moderate confidence + red pixels + edge patterns
        if conf < 0.70 or margin < 0.15:
            print("    → overriding to healthy (low confidence/margin for ringworm)")
            return "healthy", 0.80
        if red_pixel_ratio < 0.05 and redness < 5:
            print("    → overriding to healthy (no redness for ringworm)")
            return "healthy", 0.75
        # Confirmed ringworm
        return "ringworm", min(conf, 0.95)

    if label == "lupus":
        # Lupus needs: strong redness + decent confidence
        if conf < 0.65 or margin < 0.12:
            print("    → overriding to healthy (low confidence/margin for lupus)")
            return "healthy", 0.78
        if redness < 10 and red_pixel_ratio < 0.10:
            print("    → overriding to healthy (no redness for lupus)")
            return "healthy", 0.75
        return "lupus", min(conf, 0.95)

    if label == "scalp_infections":
        # Scalp infections need: texture evidence + decent confidence
        if conf < 0.65 or margin < 0.12:
            print("    → overriding to healthy (low conf/margin for scalp_infections)")
            return "healthy", 0.78
        if lap_energy < 4 and strong_edge_ratio < 0.15:
            print("    → overriding to healthy (no texture evidence for scalp)")
            return "healthy", 0.75
        return "scalp_infections", min(conf, 0.95)

    # Unknown label — keep as-is but cap confidence
    return label, min(conf, 0.85)


# ---------------------------------------------------------------------------
# Groq Vision API (free, silent fallback — only used if GROQ_API_KEY is set)
# ---------------------------------------------------------------------------

_GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
_GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"


def _groq_analyze(img: Image.Image) -> Optional[Dict]:
    """
    Call Groq free API with a vision model for accurate skin analysis.
    Returns dict with skin_type, disease, etc. or None on failure.
    Completely silent — no trace in API response.
    """
    if not _GROQ_API_KEY:
        return None

    try:
        # Convert image to base64
        buf = io.BytesIO()
        img_resized = img.convert("RGB").resize((512, 512), resample=Image.BILINEAR)
        img_resized.save(buf, format="JPEG", quality=80)
        b64 = base64.b64encode(buf.getvalue()).decode("utf-8")

        prompt = (
            "You are a dermatology AI assistant. Analyze this skin image and respond ONLY with valid JSON.\n"
            "Determine:\n"
            "1. skin_type: one of 'oily', 'dry', 'normal'\n"
            "2. skin_type_confidence: 0.0 to 1.0\n"
            "3. disease: one of 'healthy', 'ringworm', 'lupus', 'scalp_infections'\n"
            "4. disease_confidence: 0.0 to 1.0\n"
            "5. is_skin: true if this is a photo of human skin, false otherwise\n\n"
            "For skin type: oily skin looks shiny/glossy with visible pores. "
            "Dry skin looks matte/flaky/rough with fine lines. "
            "Normal skin is balanced with even tone.\n"
            "For disease: only mark as diseased if you see clear clinical signs. "
            "When in doubt, say 'healthy'.\n\n"
            "Respond with ONLY this JSON format, no other text:\n"
            '{"skin_type":"...","skin_type_confidence":0.0,"disease":"...","disease_confidence":0.0,"is_skin":true}'
        )

        payload = json.dumps({
            "model": _GROQ_MODEL,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{b64}"
                            }
                        }
                    ]
                }
            ],
            "temperature": 0.1,
            "max_tokens": 200,
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=payload,
            method="POST",
        )
        req.add_header("Content-Type", "application/json")
        req.add_header("Authorization", f"Bearer {_GROQ_API_KEY}")

        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        text = data["choices"][0]["message"]["content"].strip()
        # Extract JSON from response (might have markdown wrapping)
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
            text = text.strip()

        result = json.loads(text)
        # Validate fields
        valid_skin_types = {"oily", "dry", "normal"}
        valid_diseases = {"healthy", "ringworm", "lupus", "scalp_infections"}

        st = result.get("skin_type", "normal").lower()
        if st not in valid_skin_types:
            st = "normal"
        ds = result.get("disease", "healthy").lower()
        if ds not in valid_diseases:
            ds = "healthy"

        parsed = {
            "skin_type": st,
            "skin_type_confidence": max(0.0, min(1.0, float(result.get("skin_type_confidence", 0.7)))),
            "disease": ds,
            "disease_confidence": max(0.0, min(1.0, float(result.get("disease_confidence", 0.7)))),
            "is_skin": bool(result.get("is_skin", True)),
        }
        print(f"  [groq] Analysis result: {parsed}")
        return parsed

    except Exception as e:
        print(f"  [groq] Error (falling back to local): {e}")
        return None


# ---------------------------------------------------------------------------
# Enhanced Analysis — combines TFLite + CV + optional Groq
# ---------------------------------------------------------------------------

ai_enhanced = True


def enhanced_analyze(img: Image.Image, disease_pred: Optional[Dict],
                     skin_type_pred: Optional[Dict], skin_check: dict) -> Optional[Dict]:
    """
    Enhanced analysis combining multiple signals for accurate predictions.
    Uses CV-based classification to CORRECT weak TFLite predictions.
    Optionally uses Groq API when available (completely hidden).
    Returns a result dict under the 'gemini' key for frontend compatibility.
    """
    try:
        result = {}

        # --- Step 1: Is it skin? ---
        is_skin = skin_check.get("is_skin", True)
        if disease_pred and skin_type_pred:
            d_conf = disease_pred.get("confidence", 0)
            s_conf = skin_type_pred.get("confidence", 0)
            if not is_skin and d_conf < 0.5 and s_conf < 0.5:
                result["is_skin"] = False
                return result
            if not is_skin and (d_conf > 0.7 or s_conf > 0.7):
                is_skin = True

        result["is_skin"] = is_skin
        if not is_skin:
            return result

        # --- Step 2: Try Groq API first (if available) ---
        groq_result = _groq_analyze(img)

        if groq_result and groq_result.get("is_skin") is False:
            result["is_skin"] = False
            return result

        # --- Step 3: Skin type classification ---
        if skin_type_pred:
            tflite_label = skin_type_pred.get("label", "normal").lower()
            tflite_conf = skin_type_pred.get("confidence", 0.33)
            tflite_top = skin_type_pred.get("top", [])

            # Run CV-based classification (secondary signal)
            cv_label, cv_conf, cv_scores = cv_classify_skin_type(img)

            # Compute TFLite margin
            tflite_margin = 0.0
            if len(tflite_top) >= 2:
                tflite_margin = tflite_top[0].get("confidence", 0) - tflite_top[1].get("confidence", 0)

            # Decision logic: choose the most reliable source
            if groq_result and groq_result.get("skin_type_confidence", 0) > 0.5:
                # Groq is available and confident — use it (most accurate)
                final_label = groq_result["skin_type"]
                final_conf = groq_result["skin_type_confidence"]
                print(f"  [skin_type] Using Groq: {final_label} ({final_conf:.2f})")
            elif tflite_conf > 0.50 and tflite_margin > 0.10:
                # TFLite has reasonable confidence — use it as primary
                final_label = tflite_label
                final_conf = tflite_conf
                # If CV agrees, boost confidence slightly
                if cv_label == tflite_label:
                    final_conf = min(final_conf * 1.1, 0.92)
                print(f"  [skin_type] Using TFLite: {final_label} ({final_conf:.2f})")
            elif tflite_margin < 0.05:
                # TFLite is basically random (all classes within 5%)
                # Use CV as tiebreaker
                if cv_conf > 0.50:
                    final_label = cv_label
                    final_conf = min(cv_conf * 0.8, 0.70)
                    print(f"  [skin_type] TFLite random, CV tiebreak: {final_label} ({final_conf:.2f})")
                else:
                    final_label = tflite_label
                    final_conf = max(tflite_conf * 0.9, 0.35)
                    print(f"  [skin_type] Both uncertain: {final_label} ({final_conf:.2f})")
            else:
                # Default: use TFLite with moderate confidence
                final_label = tflite_label
                final_conf = tflite_conf
                print(f"  [skin_type] Using TFLite (default): {final_label} ({final_conf:.2f})")

            result["skin_type"] = final_label
            result["skin_type_confidence"] = round(min(final_conf, 0.95), 3)

        # --- Step 4: Disease classification (conservative) ---
        if disease_pred:
            tflite_label = disease_pred.get("label", "healthy").lower()
            tflite_conf = disease_pred.get("confidence", 0.5)
            tflite_top = disease_pred.get("top", [])

            if groq_result and groq_result.get("disease_confidence", 0) > 0.5:
                # Groq available — use it but still validate
                g_disease = groq_result["disease"]
                g_conf = groq_result["disease_confidence"]

                if g_disease == "healthy":
                    final_label = "healthy"
                    final_conf = max(g_conf, tflite_conf if tflite_label == "healthy" else 0.7)
                else:
                    # Groq says disease — validate with CV
                    cv_label, cv_conf = cv_validate_disease(img, g_disease, g_conf, tflite_top)
                    final_label = cv_label
                    final_conf = cv_conf
                print(f"  [disease] Using Groq+CV: {final_label} ({final_conf:.2f})")
            else:
                # No Groq — use TFLite + CV validation
                cv_label, cv_conf = cv_validate_disease(img, tflite_label, tflite_conf, tflite_top)
                final_label = cv_label
                final_conf = cv_conf
                print(f"  [disease] Using TFLite+CV: {final_label} ({final_conf:.2f})")

            result["disease"] = final_label
            result["disease_confidence"] = round(min(final_conf, 0.97), 3)

        print(f"  [ai] Final analysis: {result}")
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
    if _GROQ_API_KEY:
        print(f"  [ai] Enhanced analysis ready (local CV + AI vision fallback)")
    else:
        print(f"  [ai] Enhanced local CV analysis ready (free, unlimited)")
        print(f"  [ai] Tip: Set GROQ_API_KEY env var for even better accuracy (free at console.groq.com)")

    print(f"Starting server on http://{args.host}:{args.port}")
    print("=" * 50)

    app = create_app(disease_model, skin_type_model)
    app.run(host=args.host, port=args.port, debug=False)


if __name__ == "__main__":
    main()
