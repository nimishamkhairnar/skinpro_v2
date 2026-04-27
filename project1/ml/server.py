"""
SkinInsight Pro — ML Server (v6, skincare-concern focused)
==========================================================

This server analyzes a user's skin photo and returns deterministic skincare
insights (no disease diagnosis claims). It produces:

  - skin_type:       Oily / Dry / Normal / Combination  (TFLite model + CV cross-check)
  - skin_age:        rough estimated visual age band     (CV: wrinkles + texture)
  - concerns:        per-attribute scores (0..100) for
                       acne, pigmentation, redness, oiliness,
                       dryness, pores, dark_circles, wrinkles, dullness,
                       hydration, evenness
  - overall_score:   weighted skin health score (0..100)
  - recommendations: routine + lifestyle suggestions per concern
  - heatmap:         visual overlay highlighting problem areas

Why this works (when disease detection didn't):
  - We measure objectively-quantifiable features (color, texture, contrast,
    edge density) — these are deterministic CV operations, not a model
    pretending to know rare medical conditions.
  - The TFLite skin-type model is locally trained on the
    Oily-Dry-Skin-Types dataset shipped with this repo.

Endpoints:
  GET  /health            -> readiness probe + capability flags
  POST /analyze           -> primary analysis endpoint (multipart 'image')
  POST /predict           -> alias for /analyze (backwards compat)
"""

from __future__ import annotations

import base64
import io
import os
import sys
import time
import traceback
from typing import Any, Dict, List, Tuple

import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image, ImageFilter, ImageOps

# ---------------------------------------------------------------------------
# Optional dependencies — server still works if these are missing
# ---------------------------------------------------------------------------
try:
    import cv2  # type: ignore
    _HAS_CV2 = True
except Exception:  # pragma: no cover
    cv2 = None  # type: ignore
    _HAS_CV2 = False

try:
    # tflite-runtime is the lighter package; tensorflow.lite is the fallback
    try:
        from tflite_runtime.interpreter import Interpreter  # type: ignore
    except Exception:
        import tensorflow as _tf  # type: ignore
        Interpreter = _tf.lite.Interpreter  # type: ignore
    _HAS_TFLITE = True
except Exception:  # pragma: no cover
    Interpreter = None  # type: ignore
    _HAS_TFLITE = False


# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
HERE = os.path.dirname(os.path.abspath(__file__))
SKIN_TYPE_MODEL_PATH = os.path.join(HERE, "skin_type_model.tflite")
SKIN_TYPE_LABELS_PATH = os.path.join(HERE, "skin_type_labels.txt")

PORT = int(os.environ.get("PORT", "5001"))
HOST = os.environ.get("HOST", "0.0.0.0")

VERSION = "6.0.0-skincare"


# ---------------------------------------------------------------------------
# Model loader (lazy)
# ---------------------------------------------------------------------------
class _SkinTypeModel:
    def __init__(self) -> None:
        self.interpreter = None
        self.input_details = None
        self.output_details = None
        self.labels: List[str] = []
        self.input_size: Tuple[int, int] = (224, 224)
        self.loaded = False
        self.error: str | None = None

    def load(self) -> bool:
        if self.loaded or self.error:
            return self.loaded
        if not _HAS_TFLITE:
            self.error = "tflite runtime not available"
            return False
        if not os.path.exists(SKIN_TYPE_MODEL_PATH):
            self.error = f"model file missing: {SKIN_TYPE_MODEL_PATH}"
            return False
        try:
            self.interpreter = Interpreter(model_path=SKIN_TYPE_MODEL_PATH)
            self.interpreter.allocate_tensors()
            self.input_details = self.interpreter.get_input_details()
            self.output_details = self.interpreter.get_output_details()
            shape = self.input_details[0]["shape"]
            # NHWC
            self.input_size = (int(shape[2]), int(shape[1]))
            if os.path.exists(SKIN_TYPE_LABELS_PATH):
                with open(SKIN_TYPE_LABELS_PATH, "r", encoding="utf-8") as f:
                    self.labels = [ln.strip() for ln in f.readlines() if ln.strip()]
            else:
                self.labels = ["dry", "normal", "oily"]
            self.loaded = True
            print(f"[skin-type] loaded model: input={self.input_size} labels={self.labels}")
            return True
        except Exception as e:  # pragma: no cover
            self.error = str(e)
            print(f"[skin-type] load failed: {e}")
            return False

    def predict(self, pil_img: Image.Image) -> Dict[str, Any] | None:
        if not self.loaded and not self.load():
            return None
        try:
            img = pil_img.convert("RGB").resize(self.input_size, Image.LANCZOS)
            arr = np.asarray(img, dtype=np.float32)
            dtype = self.input_details[0]["dtype"]
            if dtype == np.float32:
                arr = (arr / 127.5) - 1.0
            else:
                arr = arr.astype(dtype)
            arr = np.expand_dims(arr, 0)
            self.interpreter.set_tensor(self.input_details[0]["index"], arr)
            self.interpreter.invoke()
            out = self.interpreter.get_tensor(self.output_details[0]["index"])[0]
            # Normalize outputs to a probability distribution
            if out.dtype != np.float32:
                out = out.astype(np.float32)
            if out.max() > 1.0 or out.min() < 0.0:
                # logits — softmax
                e = np.exp(out - out.max())
                out = e / e.sum()
            elif abs(out.sum() - 1.0) > 0.05:
                out = out / max(out.sum(), 1e-6)
            top_idx = int(np.argmax(out))
            label = self.labels[top_idx] if top_idx < len(self.labels) else f"class_{top_idx}"
            return {
                "label": label,
                "confidence": float(out[top_idx]),
                "scores": {self.labels[i] if i < len(self.labels) else f"class_{i}": float(out[i])
                           for i in range(len(out))},
            }
        except Exception as e:
            print(f"[skin-type] predict failed: {e}")
            return None


_SKIN_TYPE = _SkinTypeModel()


# ---------------------------------------------------------------------------
# Image utilities
# ---------------------------------------------------------------------------
def _load_image_from_request() -> Image.Image | None:
    """Accepts multipart 'image' file OR JSON {image: 'data:...;base64,...'}"""
    if "image" in request.files:
        f = request.files["image"]
        return Image.open(f.stream).convert("RGB")
    if request.is_json:
        body = request.get_json(silent=True) or {}
        b64 = body.get("image")
        if isinstance(b64, str):
            if "," in b64:
                b64 = b64.split(",", 1)[1]
            data = base64.b64decode(b64)
            return Image.open(io.BytesIO(data)).convert("RGB")
    return None


def _resize_for_analysis(pil_img: Image.Image, max_side: int = 800) -> Image.Image:
    w, h = pil_img.size
    s = max(w, h)
    if s <= max_side:
        return pil_img
    scale = max_side / float(s)
    return pil_img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)


def _pil_to_bgr(pil_img: Image.Image) -> np.ndarray:
    arr = np.asarray(pil_img.convert("RGB"))
    if _HAS_CV2:
        return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)
    return arr[:, :, ::-1].copy()


# ---------------------------------------------------------------------------
# Skin mask — detect skin pixels so we ignore background
# ---------------------------------------------------------------------------
def _skin_mask(rgb: np.ndarray) -> np.ndarray:
    """Returns boolean mask of probable skin pixels.

    Uses YCrCb thresholds (well-known robust skin-tone detector). Falls back
    to 'all pixels' if cv2 isn't available (then results may include
    background — still useful for relative comparisons).
    """
    if not _HAS_CV2:
        return np.ones(rgb.shape[:2], dtype=bool)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    ycrcb = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    lower = np.array([0, 133, 77], dtype=np.uint8)
    upper = np.array([255, 173, 127], dtype=np.uint8)
    mask = cv2.inRange(ycrcb, lower, upper)
    mask = cv2.medianBlur(mask, 7)
    pct = mask.mean() / 255.0
    if pct < 0.05:
        # Mask too sparse — likely close-up of a body part with unusual lighting.
        # Fall back to using the whole image so the analysis still runs.
        return np.ones(rgb.shape[:2], dtype=bool)
    return mask > 0


# ---------------------------------------------------------------------------
# Per-concern measurements (0..100, higher = more present)
# ---------------------------------------------------------------------------
def _clip01(x: float) -> float:
    return float(max(0.0, min(1.0, x)))


def _score_oiliness(rgb: np.ndarray, mask: np.ndarray) -> Tuple[float, np.ndarray]:
    """Specular highlights → bright, low-saturation pixels = shine/oil."""
    if not _HAS_CV2:
        gray = rgb.mean(axis=2)
        bright = (gray > 220) & mask
        score = bright.sum() / max(mask.sum(), 1)
        return _clip01(score * 8.0) * 100, bright
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    s = hsv[:, :, 1]
    v = hsv[:, :, 2]
    shine = (v > 210) & (s < 60) & mask
    score = shine.sum() / max(mask.sum(), 1)
    return _clip01(score * 6.0) * 100, shine


def _score_dryness(rgb: np.ndarray, mask: np.ndarray) -> Tuple[float, np.ndarray]:
    """Dryness: low brightness uniformity + high local contrast (flaky texture)."""
    if not _HAS_CV2:
        return 0.0, np.zeros(rgb.shape[:2], dtype=bool)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    blur = cv2.GaussianBlur(gray, (15, 15), 0)
    high_freq = np.abs(gray - blur)
    masked = high_freq[mask]
    if masked.size == 0:
        return 0.0, np.zeros(gray.shape, dtype=bool)
    rough = float(masked.mean())  # 0..255 scale
    # Lower mean saturation also = dry/dull
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    sat_mean = float(hsv[:, :, 1][mask].mean())
    score = (rough / 25.0) * 0.7 + ((100 - sat_mean) / 100.0) * 0.3
    flaky = (high_freq > 18) & mask
    return _clip01(score) * 100, flaky


def _score_redness(rgb: np.ndarray, mask: np.ndarray) -> Tuple[float, np.ndarray]:
    """Redness/erythema: elevated a* in Lab + R/G ratio."""
    if not _HAS_CV2:
        r = rgb[:, :, 0].astype(np.float32)
        g = rgb[:, :, 1].astype(np.float32) + 1.0
        ratio = r / g
        red = (ratio > 1.25) & mask
        return _clip01(red.sum() / max(mask.sum(), 1) * 4.0) * 100, red
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    a = lab[:, :, 1].astype(np.float32)  # 0..255, 128 = neutral
    a_skin = a[mask]
    if a_skin.size == 0:
        return 0.0, np.zeros(rgb.shape[:2], dtype=bool)
    above = (a_skin - 128).clip(min=0)
    redness = float(above.mean())  # higher = more red shift
    high_red = (a > 145) & mask
    score = redness / 22.0
    return _clip01(score) * 100, high_red


def _score_pigmentation(rgb: np.ndarray, mask: np.ndarray) -> Tuple[float, np.ndarray]:
    """Dark spots: localized low-L patches darker than skin baseline."""
    if not _HAS_CV2:
        gray = rgb.mean(axis=2)
        baseline = float(gray[mask].mean()) if mask.any() else float(gray.mean())
        spots = (gray < baseline - 25) & mask
        return _clip01(spots.sum() / max(mask.sum(), 1) * 6.0) * 100, spots
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    L = lab[:, :, 0].astype(np.float32)
    L_skin = L[mask]
    if L_skin.size == 0:
        return 0.0, np.zeros(L.shape, dtype=bool)
    baseline = float(np.median(L_skin))
    sigma = float(L_skin.std())
    threshold = baseline - max(15.0, sigma * 1.4)
    dark = (L < threshold) & mask
    score = dark.sum() / max(mask.sum(), 1)
    return _clip01(score * 6.0) * 100, dark


def _score_acne(rgb: np.ndarray, mask: np.ndarray) -> Tuple[float, np.ndarray, int]:
    """Acne/lesion estimate: small bright-red blob count via simple blob detection."""
    if not _HAS_CV2:
        return 0.0, np.zeros(rgb.shape[:2], dtype=bool), 0
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    a = lab[:, :, 1]
    redmap = ((a > 140) & mask).astype(np.uint8) * 255
    # Connected components — small bright-red blobs
    num, _, stats, _ = cv2.connectedComponentsWithStats(redmap, connectivity=8)
    h, w = mask.shape
    skin_area = max(int(mask.sum()), 1)
    min_area = max(8, skin_area // 4000)
    max_area = skin_area // 50
    lesions = 0
    overlay = np.zeros_like(redmap, dtype=bool)
    for i in range(1, num):
        x, y, ww, hh, area = stats[i]
        if min_area <= area <= max_area:
            lesions += 1
            overlay[y:y + hh, x:x + ww] |= (redmap[y:y + hh, x:x + ww] > 0)
    # Score: roughly 20+ lesions = severe (~100)
    score = lesions / 20.0
    return _clip01(score) * 100, overlay, lesions


def _score_pores(rgb: np.ndarray, mask: np.ndarray) -> float:
    """Visible pores: high-frequency dot texture."""
    if not _HAS_CV2:
        return 0.0
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    lap = cv2.Laplacian(gray, cv2.CV_32F, ksize=3)
    var = float(np.var(lap[mask])) if mask.any() else 0.0
    # Empirical normalization
    return _clip01(var / 800.0) * 100


def _score_wrinkles(rgb: np.ndarray, mask: np.ndarray) -> float:
    """Wrinkles: edge density at fine scales using Canny + Gabor-like response."""
    if not _HAS_CV2:
        return 0.0
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(gray, 30, 90)
    edges_in_skin = (edges > 0) & mask
    density = edges_in_skin.sum() / max(mask.sum(), 1)
    return _clip01(density * 12.0) * 100


def _score_dullness(rgb: np.ndarray, mask: np.ndarray) -> float:
    """Dullness: low saturation + low value variance = flat tone."""
    if not _HAS_CV2:
        return 0.0
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    s_skin = hsv[:, :, 1][mask]
    v_skin = hsv[:, :, 2][mask]
    if s_skin.size == 0:
        return 0.0
    sat_mean = float(s_skin.mean()) / 255.0
    val_var = float(v_skin.std()) / 64.0
    score = (1.0 - sat_mean) * 0.6 + (1.0 - _clip01(val_var)) * 0.4
    return _clip01(score) * 100


def _score_evenness(rgb: np.ndarray, mask: np.ndarray) -> float:
    """Tone evenness: lower std dev of L channel = more even (returns higher score for evenness)."""
    if not _HAS_CV2:
        gray = rgb.mean(axis=2)
        std = float(gray[mask].std()) if mask.any() else 50.0
        return _clip01(1.0 - std / 50.0) * 100
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    L = lab[:, :, 0]
    std = float(L[mask].std()) if mask.any() else 50.0
    return _clip01(1.0 - std / 35.0) * 100


def _score_hydration(rgb: np.ndarray, mask: np.ndarray, dryness: float) -> float:
    """Hydration is the inverse-ish of dryness with a saturation bonus."""
    if not _HAS_CV2:
        return _clip01(1.0 - dryness / 100.0) * 100
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    sat_mean = float(hsv[:, :, 1][mask].mean()) / 255.0 if mask.any() else 0.3
    base = 1.0 - (dryness / 100.0)
    return _clip01(base * 0.7 + sat_mean * 0.3) * 100


# ---------------------------------------------------------------------------
# Skin-type derivation (combine TFLite with CV cross-checks)
# ---------------------------------------------------------------------------
def _derive_skin_type(model_pred: Dict[str, Any] | None,
                      oiliness: float,
                      dryness: float) -> Dict[str, Any]:
    """Returns {label, confidence, source, scores{dry,oily,normal,combination}}."""
    cv_scores = {
        "oily": oiliness / 100.0,
        "dry": dryness / 100.0,
        "normal": max(0.0, 1.0 - abs(oiliness - 30) / 100.0 - abs(dryness - 30) / 100.0),
    }
    cv_scores["combination"] = min(cv_scores["oily"], cv_scores["dry"]) * 1.5
    # Blend with model
    if model_pred:
        m = model_pred["scores"]
        blended = {
            "oily": 0.55 * m.get("oily", 0.0) + 0.45 * cv_scores["oily"],
            "dry": 0.55 * m.get("dry", 0.0) + 0.45 * cv_scores["dry"],
            "normal": 0.55 * m.get("normal", 0.0) + 0.45 * cv_scores["normal"],
            "combination": cv_scores["combination"],
        }
        source = "model+cv"
    else:
        blended = cv_scores
        source = "cv-only"
    # Normalize
    total = sum(blended.values()) or 1.0
    blended = {k: v / total for k, v in blended.items()}
    label = max(blended.items(), key=lambda kv: kv[1])[0]
    return {
        "label": label.capitalize(),
        "confidence": round(blended[label], 3),
        "source": source,
        "scores": {k: round(v, 3) for k, v in blended.items()},
    }


# ---------------------------------------------------------------------------
# Heatmap overlay — composite mask of problem areas onto image
# ---------------------------------------------------------------------------
def _build_heatmap(rgb: np.ndarray,
                   acne_mask: np.ndarray,
                   pigment_mask: np.ndarray,
                   redness_mask: np.ndarray,
                   oily_mask: np.ndarray) -> str:
    """Returns data URL JPEG of composite overlay."""
    if not _HAS_CV2:
        # Fallback: return a tinted version of original
        out = Image.fromarray(rgb)
        buf = io.BytesIO()
        out.save(buf, format="JPEG", quality=80)
        return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    base = rgb.copy().astype(np.float32)
    overlay = np.zeros_like(base)
    if acne_mask.any():
        overlay[acne_mask] += np.array([255, 60, 60], dtype=np.float32)  # red
    if pigment_mask.any():
        overlay[pigment_mask] += np.array([120, 50, 200], dtype=np.float32)  # purple
    if redness_mask.any():
        overlay[redness_mask] += np.array([255, 130, 80], dtype=np.float32) * 0.4
    if oily_mask.any():
        overlay[oily_mask] += np.array([255, 230, 80], dtype=np.float32) * 0.6  # yellow
    overlay = np.clip(overlay, 0, 255)
    blended = np.clip(base * 0.65 + overlay * 0.35, 0, 255).astype(np.uint8)
    img = Image.fromarray(blended)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=82)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


# ---------------------------------------------------------------------------
# Skin photo validation
# ---------------------------------------------------------------------------
def _validate_skin_photo(rgb: np.ndarray, mask: np.ndarray) -> Dict[str, Any]:
    skin_pct = float(mask.mean())
    h, w = rgb.shape[:2]
    too_small = (h * w) < (200 * 200)
    return {
        "is_skin_photo": skin_pct > 0.10 and not too_small,
        "skin_coverage": round(skin_pct, 3),
        "warning": (
            "Image looks too small; please upload a clearer photo." if too_small
            else "Very little skin detected — results may be inaccurate." if skin_pct < 0.10
            else None
        ),
    }


# ---------------------------------------------------------------------------
# Recommendation engine
# ---------------------------------------------------------------------------
_RECS = {
    "acne": {
        "tip": "Use a gentle salicylic-acid (BHA) cleanser; avoid picking; non-comedogenic moisturizer.",
        "ingredients": ["Salicylic acid 2%", "Niacinamide 5%", "Benzoyl peroxide 2.5%", "Adapalene 0.1%"],
    },
    "pigmentation": {
        "tip": "Daily SPF 50+ is non-negotiable. Layer brightening serums over time.",
        "ingredients": ["Vitamin C 10–15%", "Niacinamide", "Alpha arbutin 2%", "Tranexamic acid 3%"],
    },
    "redness": {
        "tip": "Use a calming, fragrance-free routine. Avoid hot water and physical scrubs.",
        "ingredients": ["Centella asiatica", "Azelaic acid 10%", "Niacinamide", "Mineral SPF"],
    },
    "oiliness": {
        "tip": "Don't over-cleanse — strip routines actually trigger more oil. Lightweight gel moisturizer.",
        "ingredients": ["Niacinamide 10%", "Salicylic acid", "Zinc PCA", "Clay masks (1–2x/week)"],
    },
    "dryness": {
        "tip": "Layer hydrators on damp skin. Add an occlusive at night.",
        "ingredients": ["Hyaluronic acid", "Glycerin", "Ceramides", "Squalane", "Petrolatum (night)"],
    },
    "pores": {
        "tip": "Pore size is largely genetic; you can minimize appearance with BHA + retinoid.",
        "ingredients": ["Salicylic acid", "Retinol 0.3–1%", "Niacinamide"],
    },
    "dark_circles": {
        "tip": "Sleep, hydration, and a caffeine eye cream. SPF on under-eyes during the day.",
        "ingredients": ["Caffeine", "Vitamin K", "Peptides", "Vitamin C"],
    },
    "wrinkles": {
        "tip": "Retinoids are the gold standard. Daily SPF prevents further damage.",
        "ingredients": ["Retinol / Retinaldehyde", "Peptides", "Vitamin C", "SPF 50+"],
    },
    "dullness": {
        "tip": "Gentle exfoliation 2–3x/week + vitamin C.",
        "ingredients": ["Lactic acid", "Mandelic acid", "Vitamin C", "Glycolic acid"],
    },
    "hydration": {
        "tip": "Hydrate from inside (water) and outside (humectants + moisturizer).",
        "ingredients": ["Hyaluronic acid", "Glycerin", "Polyglutamic acid"],
    },
    "evenness": {
        "tip": "Consistent SPF + vitamin C + niacinamide builds even tone over weeks.",
        "ingredients": ["Vitamin C", "Niacinamide", "Tranexamic acid", "SPF"],
    },
}


def _build_recommendations(concerns: Dict[str, float], skin_type_label: str) -> List[Dict[str, Any]]:
    """Pick the top 4 concerns by score (>= 25) and produce action cards."""
    # Special handling: 'hydration' & 'evenness' are positive metrics — flip them
    relevant = []
    for k, v in concerns.items():
        if k in ("hydration", "evenness"):
            severity = max(0.0, 100.0 - v)
        else:
            severity = v
        if severity >= 25:
            relevant.append((k, severity))
    relevant.sort(key=lambda x: x[1], reverse=True)
    top = relevant[:4]
    out: List[Dict[str, Any]] = []
    for key, severity in top:
        info = _RECS.get(key, {})
        out.append({
            "concern": key,
            "severity": round(severity, 1),
            "level": "High" if severity > 65 else "Moderate" if severity > 40 else "Mild",
            "tip": info.get("tip", ""),
            "ingredients": info.get("ingredients", []),
        })
    return out


def _build_routine(skin_type: str, concerns: Dict[str, float]) -> Dict[str, List[str]]:
    st = skin_type.lower()
    morning: List[str] = []
    evening: List[str] = []
    weekly: List[str] = []

    # Cleanser
    if st == "oily" or concerns.get("acne", 0) > 35:
        morning.append("Cleanser: Salicylic-acid gel cleanser")
        evening.append("Cleanser: Same gel cleanser (double-cleanse if wearing SPF/makeup)")
    elif st == "dry":
        morning.append("Cleanser: Cream / non-foaming cleanser")
        evening.append("Cleanser: Same gentle cream cleanser")
    else:
        morning.append("Cleanser: Gentle low-pH cleanser")
        evening.append("Cleanser: Gentle low-pH cleanser")

    # Treatment serums
    morning.append("Antioxidant serum: Vitamin C 10–15%")
    if concerns.get("pigmentation", 0) > 30:
        morning.append("Brightening: Alpha arbutin or tranexamic acid")
    if concerns.get("redness", 0) > 30:
        morning.append("Calming: Centella / azelaic acid")
    if concerns.get("acne", 0) > 30:
        evening.append("Treatment: Adapalene 0.1% OR benzoyl peroxide 2.5%")
    if concerns.get("wrinkles", 0) > 30 or concerns.get("dullness", 0) > 40:
        evening.append("Retinoid: Retinol 0.3–1% (start 2x/week)")

    # Moisturizer
    if st == "oily":
        morning.append("Moisturizer: Lightweight gel with niacinamide")
        evening.append("Moisturizer: Same gel moisturizer")
    elif st == "dry":
        morning.append("Moisturizer: Rich cream with ceramides + HA")
        evening.append("Moisturizer: Occlusive cream + a few drops of squalane")
    else:
        morning.append("Moisturizer: Lotion with ceramides + HA")
        evening.append("Moisturizer: Same lotion (richer at night if needed)")

    # SPF
    morning.append("Sunscreen: Broad-spectrum SPF 50+ (mineral if sensitive/red)")

    # Weekly
    if concerns.get("dullness", 0) > 35 or concerns.get("evenness", 100) < 60:
        weekly.append("Chemical exfoliant 2–3x/week (lactic, mandelic, or glycolic)")
    if st == "oily":
        weekly.append("Clay mask 1–2x/week")
    if st == "dry":
        weekly.append("Hydrating sheet mask 2x/week")

    return {"morning": morning, "evening": evening, "weekly": weekly}


def _diet_and_lifestyle(concerns: Dict[str, float]) -> Dict[str, List[str]]:
    diet: List[str] = ["Drink 2–3 L water daily", "Eat antioxidant-rich foods (berries, leafy greens, citrus)"]
    lifestyle: List[str] = ["Get 7–9 hours of quality sleep", "Manage stress — it shows on your skin",
                            "Change pillowcases 2x/week", "Wash your face after sweating"]
    if concerns.get("acne", 0) > 30:
        diet.append("Limit high-glycemic foods (sugar, white bread)")
        diet.append("Reduce dairy if you notice flare-ups")
    if concerns.get("pigmentation", 0) > 30 or concerns.get("wrinkles", 0) > 30:
        lifestyle.append("Reapply SPF every 2 hours outdoors — non-negotiable")
    if concerns.get("oiliness", 0) > 50:
        diet.append("Add zinc-rich foods (pumpkin seeds, lentils)")
    if concerns.get("dryness", 0) > 40 or concerns.get("hydration", 100) < 50:
        diet.append("Healthy fats: avocado, walnuts, salmon")
    if concerns.get("redness", 0) > 30:
        lifestyle.append("Identify triggers: spicy food, alcohol, hot showers")
    return {"diet": diet, "lifestyle": lifestyle}


# ---------------------------------------------------------------------------
# Core analysis
# ---------------------------------------------------------------------------
def analyze_image(pil_img: Image.Image) -> Dict[str, Any]:
    t0 = time.time()
    pil_img = _resize_for_analysis(pil_img, max_side=800)
    rgb = np.asarray(pil_img.convert("RGB"))
    mask = _skin_mask(rgb)

    validation = _validate_skin_photo(rgb, mask)

    # Run all CV scorers
    oiliness, oily_mask = _score_oiliness(rgb, mask)
    dryness, _ = _score_dryness(rgb, mask)
    redness, redness_mask = _score_redness(rgb, mask)
    pigmentation, pigment_mask = _score_pigmentation(rgb, mask)
    acne, acne_mask, lesion_count = _score_acne(rgb, mask)
    pores = _score_pores(rgb, mask)
    wrinkles = _score_wrinkles(rgb, mask)
    dullness = _score_dullness(rgb, mask)
    evenness = _score_evenness(rgb, mask)
    hydration = _score_hydration(rgb, mask, dryness)

    concerns_raw = {
        "acne": acne,
        "pigmentation": pigmentation,
        "redness": redness,
        "oiliness": oiliness,
        "dryness": dryness,
        "pores": pores,
        "wrinkles": wrinkles,
        "dullness": dullness,
        "hydration": hydration,   # higher = better
        "evenness": evenness,     # higher = better
    }
    concerns = {k: round(v, 1) for k, v in concerns_raw.items()}

    # Skin type
    model_pred = _SKIN_TYPE.predict(pil_img)
    skin_type = _derive_skin_type(model_pred, oiliness, dryness)

    # Overall score: positive metrics minus negatives
    negatives = (acne + pigmentation + redness + dryness + wrinkles + dullness) / 6.0
    positives = (hydration + evenness) / 2.0
    overall = max(0.0, min(100.0, 65 + (positives - negatives) * 0.45))

    heatmap = _build_heatmap(rgb, acne_mask, pigment_mask, redness_mask, oily_mask)
    recommendations = _build_recommendations(concerns_raw, skin_type["label"])
    routine = _build_routine(skin_type["label"], concerns_raw)
    diet_lifestyle = _diet_and_lifestyle(concerns_raw)

    elapsed_ms = int((time.time() - t0) * 1000)

    return {
        "version": VERSION,
        "elapsed_ms": elapsed_ms,
        "validation": validation,
        "skin_type": skin_type,
        "concerns": concerns,
        "lesion_count": lesion_count,
        "overall_score": round(overall, 1),
        "heatmap": heatmap,
        "heatmap_legend": {
            "red": "Possible acne / inflamed spots",
            "purple": "Pigmentation / dark spots",
            "orange": "Redness areas",
            "yellow": "Oily / shine areas",
        },
        "recommendations": recommendations,
        "routine": routine,
        "diet": diet_lifestyle["diet"],
        "lifestyle": diet_lifestyle["lifestyle"],
    }


# ---------------------------------------------------------------------------
# Flask app
# ---------------------------------------------------------------------------
app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    _SKIN_TYPE.load()
    return jsonify({
        "status": "ok",
        "version": VERSION,
        "tflite_available": _HAS_TFLITE,
        "cv2_available": _HAS_CV2,
        "skin_type_model_loaded": _SKIN_TYPE.loaded,
        "skin_type_model_error": _SKIN_TYPE.error,
        "skin_type_labels": _SKIN_TYPE.labels,
    })


@app.route("/analyze", methods=["POST"])
@app.route("/predict", methods=["POST"])  # backwards compatibility
def analyze():
    try:
        img = _load_image_from_request()
        if img is None:
            return jsonify({"success": False, "error": "no image provided"}), 400
        result = analyze_image(img)
        return jsonify({"success": True, **result})
    except Exception as e:  # pragma: no cover
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "service": "SkinInsight Pro ML server",
        "version": VERSION,
        "endpoints": ["/health", "/analyze (POST)", "/predict (POST, alias)"],
    })


if __name__ == "__main__":
    print(f"[server] SkinInsight Pro v{VERSION} starting on {HOST}:{PORT}")
    print(f"[server] cv2={_HAS_CV2} tflite={_HAS_TFLITE}")
    _SKIN_TYPE.load()
    app.run(host=HOST, port=PORT, debug=False, threaded=True)
