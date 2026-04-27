import { NextRequest, NextResponse } from "next/server"

// ---------------------------------------------------------------------------
// ML Server URL — the persistent Python server started via `python ml/server.py`
// In production, set the ML_SERVER_URL environment variable to point to your
// deployed ML server (e.g., on Railway: https://your-app.railway.app)
// ---------------------------------------------------------------------------
const ML_SERVER_URL = process.env.ML_SERVER_URL || "http://127.0.0.1:5001"

// ---------------------------------------------------------------------------
// Disease info database (recommendations shown to the user)
// ---------------------------------------------------------------------------
// Only include diseases the model actually detects (labels.txt: healthy, lupus, ringworm, scalp_infections)
const diseaseDatabase: Record<string, {
  description: string
  reassurance: string
  dietRecommendations: string[]
  lifestyleTips: string[]
  whenToConsultDoctor: string
}> = {
  "Healthy": {
    description: "Your skin appears healthy. No obvious concerning skin condition was detected.",
    reassurance: "Great news! Your skin looks good. Keep up your current skincare routine.",
    dietRecommendations: [
      "Maintain a balanced diet with fruits and vegetables",
      "Stay hydrated throughout the day",
      "Include healthy fats like nuts and olive oil",
    ],
    lifestyleTips: [
      "Use sunscreen daily and reapply when outdoors",
      "Keep a simple skincare routine and avoid harsh products",
      "Monitor your skin for new or changing spots",
    ],
    whenToConsultDoctor: "If you have persistent itching, pain, bleeding, rapid changes in a spot/mole, or symptoms that don't improve within 1–2 weeks.",
  },
  "Lupus": {
    description: "Signs consistent with lupus were detected. Lupus is an autoimmune condition that can cause rashes, especially with sun exposure.",
    reassurance: "Only a clinician can confirm this diagnosis. If you suspect lupus, early evaluation helps guide appropriate care.",
    dietRecommendations: [
      "Focus on anti-inflammatory foods (leafy greens, berries, fatty fish)",
      "Limit highly processed foods",
      "Maintain adequate vitamin D as advised by a clinician",
    ],
    lifestyleTips: [
      "Avoid excessive sun exposure; use broad-spectrum sunscreen",
      "Track triggers (sun, stress) and flare patterns",
      "Prioritize sleep and stress management",
    ],
    whenToConsultDoctor: "If you have recurring rashes (especially photosensitive), joint pain, fatigue, mouth ulcers, or any systemic symptoms.",
  },
  "Ringworm": {
    description: "Signs of ringworm were detected. This is a common fungal infection causing a red, circular, itchy rash.",
    reassurance: "Ringworm is very treatable and usually clears within 2-4 weeks with antifungal treatment.",
    dietRecommendations: [
      "Boost immune system with vitamin C rich foods",
      "Include garlic which has natural antifungal properties",
      "Eat probiotic foods to support healthy bacteria",
      "Reduce sugar intake which can feed fungal growth",
    ],
    lifestyleTips: [
      "Keep the affected area clean and dry",
      "Don't share towels, clothing, or personal items",
      "Wash hands thoroughly after touching the rash",
      "Wear loose, breathable clothing",
      "Complete full course of antifungal treatment",
    ],
    whenToConsultDoctor: "If the rash doesn't improve after 2 weeks of treatment, spreads significantly, appears on the scalp, or shows signs of bacterial infection.",
  },
  "Acne": {
    description: "Signs of acne (pimples, blackheads, or whiteheads) were detected. Acne is a very common condition caused by clogged pores, oil, and bacteria.",
    reassurance: "Acne is treatable. Most cases improve with consistent skincare and, if needed, prescription topical or oral medication.",
    dietRecommendations: [
      "Limit high-glycemic foods (sugar, white bread)",
      "Reduce dairy if you notice flare-ups",
      "Increase omega-3 (fatty fish, flax, walnuts)",
      "Stay well hydrated",
    ],
    lifestyleTips: [
      "Wash face twice daily with a gentle cleanser",
      "Avoid touching/picking the face",
      "Use non-comedogenic moisturizer and sunscreen",
      "Consider salicylic acid or benzoyl peroxide products",
    ],
    whenToConsultDoctor: "If acne is severe, painful, cystic, leaving scars, or not responding to over-the-counter products after 8-12 weeks.",
  },
  "Eczema": {
    description: "Signs consistent with eczema (atopic dermatitis) were detected — typically itchy, dry, inflamed patches of skin.",
    reassurance: "Eczema is chronic but very manageable with the right routine and prescription creams when needed.",
    dietRecommendations: [
      "Identify and avoid food triggers (common: dairy, eggs, nuts)",
      "Anti-inflammatory diet with omega-3 fatty acids",
      "Stay hydrated; consider probiotic foods",
    ],
    lifestyleTips: [
      "Moisturize generously several times a day",
      "Use lukewarm (not hot) water for bathing",
      "Wear soft, breathable cotton fabrics",
      "Identify triggers (stress, allergens, harsh soaps)",
    ],
    whenToConsultDoctor: "If patches are weeping, infected, severely itchy, or significantly affecting sleep/quality of life.",
  },
  "Psoriasis": {
    description: "Signs consistent with psoriasis were detected — typically thick, red patches with silvery-white scales.",
    reassurance: "Psoriasis is an autoimmune condition. Many effective treatments exist, from topicals to biologics.",
    dietRecommendations: [
      "Anti-inflammatory diet (Mediterranean-style)",
      "Limit alcohol and processed foods",
      "Maintain healthy weight",
    ],
    lifestyleTips: [
      "Moisturize daily with thick creams or ointments",
      "Manage stress (a known trigger)",
      "Get controlled sun exposure (only as advised)",
      "Avoid skin injuries (cuts, scrapes can trigger flares)",
    ],
    whenToConsultDoctor: "If plaques are widespread, joints become painful or swollen, or quality of life is affected — a dermatologist or rheumatologist can help.",
  },
  "Skin Cancer": {
    description: "Features suspicious for skin cancer were detected. This requires urgent evaluation by a dermatologist.",
    reassurance: "When caught early, most skin cancers are highly treatable. Do not panic — but do seek evaluation soon.",
    dietRecommendations: [
      "Antioxidant-rich foods (berries, leafy greens)",
      "Foods high in vitamin D (with doctor guidance)",
      "Limit alcohol",
    ],
    lifestyleTips: [
      "Avoid further sun exposure on the area",
      "Use SPF 30+ sunscreen daily",
      "Examine your skin monthly using the ABCDE rule",
      "Schedule annual full-body skin checks",
    ],
    whenToConsultDoctor: "AS SOON AS POSSIBLE. Any spot that is asymmetric, has irregular borders, multiple colors, is larger than 6mm, or evolving warrants urgent dermatologist evaluation.",
  },
  "Moles": {
    description: "A mole or melanocytic nevus was detected. Most moles are benign and harmless.",
    reassurance: "The vast majority of moles are normal. Only watch for changes in size, shape, or color.",
    dietRecommendations: [
      "Antioxidant-rich diet for general skin health",
      "Adequate vitamin D",
    ],
    lifestyleTips: [
      "Use sunscreen daily to prevent new moles",
      "Examine moles monthly using the ABCDE rule",
      "Photograph moles to track changes over time",
    ],
    whenToConsultDoctor: "If a mole becomes Asymmetric, has irregular Borders, has multiple Colors, is larger than 6mm in Diameter, or is Evolving (ABCDE rule).",
  },
  "Vitiligo": {
    description: "Patches of skin depigmentation consistent with vitiligo were detected — caused by the immune system attacking melanocytes.",
    reassurance: "Vitiligo is not contagious or harmful to physical health. Several treatments can restore pigmentation in many cases.",
    dietRecommendations: [
      "Antioxidant-rich foods (berries, leafy greens)",
      "Foods high in vitamin B12, folate, and copper",
      "Consider gluten-free trial if autoimmune comorbidities",
    ],
    lifestyleTips: [
      "Always use SPF 50+ sunscreen on affected areas",
      "Manage stress (can trigger spread)",
      "Camouflage cosmetics if desired",
    ],
    whenToConsultDoctor: "If patches are spreading rapidly, you want treatment options (topical steroids, phototherapy), or for emotional support.",
  },
  "Warts": {
    description: "A wart or other viral skin growth was detected — caused by HPV (human papillomavirus).",
    reassurance: "Warts are very common and usually harmless. Many resolve on their own; treatments are highly effective.",
    dietRecommendations: [
      "Boost immune system with vitamin C and zinc",
      "Adequate protein and sleep",
    ],
    lifestyleTips: [
      "Don't pick or scratch the wart",
      "Cover with bandage to prevent spread",
      "Try OTC salicylic acid treatment for 2-4 weeks",
      "Don't share razors, towels, or socks",
    ],
    whenToConsultDoctor: "If warts are painful, bleeding, on face/genitals, multiplying rapidly, or not responding to OTC treatment.",
  },
  "Rosacea": {
    description: "Signs consistent with rosacea were detected — chronic facial redness and visible blood vessels, sometimes with bumps.",
    reassurance: "Rosacea is manageable with the right routine and prescription treatments. Triggers vary by person.",
    dietRecommendations: [
      "Avoid spicy foods, alcohol, and hot drinks",
      "Limit caffeine if it triggers flushing",
      "Anti-inflammatory diet",
    ],
    lifestyleTips: [
      "Use gentle, fragrance-free skincare",
      "Daily SPF 30+ sunscreen (mineral preferred)",
      "Identify and avoid your personal triggers",
      "Cool compresses for flares",
    ],
    whenToConsultDoctor: "If redness is persistent, eyes are affected (ocular rosacea), or skin thickens (especially nose).",
  },
  "Actinic Keratosis": {
    description: "Sun-damaged skin patches consistent with actinic keratosis were detected. These are precancerous and can develop into squamous cell carcinoma.",
    reassurance: "Treatable when caught early. A dermatologist can remove them with cryotherapy, topicals, or other methods.",
    dietRecommendations: [
      "Antioxidant-rich diet",
      "Adequate vitamin D and folate",
    ],
    lifestyleTips: [
      "Strict daily SPF 50+ sunscreen",
      "Wear wide-brim hats and protective clothing",
      "Avoid tanning beds",
      "Annual full-body skin checks",
    ],
    whenToConsultDoctor: "Soon. All actinic keratoses should be evaluated by a dermatologist for treatment to prevent progression.",
  },
  "Seborrheic Keratosis": {
    description: "A seborrheic keratosis was detected — a common, benign skin growth, often waxy or 'stuck-on' looking.",
    reassurance: "These are completely benign and don't turn into cancer. Removal is cosmetic only.",
    dietRecommendations: ["No specific dietary changes needed"],
    lifestyleTips: [
      "Don't pick or scratch them (can cause irritation/infection)",
      "Cosmetic removal is available if desired",
    ],
    whenToConsultDoctor: "If it changes in appearance, becomes painful, bleeds, or you're unsure if it's actually a seborrheic keratosis vs something concerning.",
  },
  "Bites": {
    description: "Insect bites or signs of an infestation (e.g., scabies) were detected.",
    reassurance: "Most bites resolve on their own. Infestations need medical treatment but are easily curable.",
    dietRecommendations: ["No specific dietary changes; stay hydrated"],
    lifestyleTips: [
      "Don't scratch (risks secondary infection)",
      "Apply cool compress and OTC anti-itch cream",
      "If scabies suspected, wash all bedding/clothing in hot water",
    ],
    whenToConsultDoctor: "If bites are widespread, intensely itchy at night, look infected (pus, spreading redness), or you have systemic symptoms.",
  },
  "Candidiasis": {
    description: "Signs of a candida (yeast) infection were detected — typically red, moist patches in skin folds.",
    reassurance: "Very treatable with antifungal creams. Often resolves in 1-2 weeks.",
    dietRecommendations: [
      "Reduce sugar and refined carbohydrates",
      "Probiotic foods (yogurt, kefir, kimchi)",
    ],
    lifestyleTips: [
      "Keep affected area clean and DRY",
      "Wear breathable cotton clothing",
      "Apply antifungal cream as directed",
    ],
    whenToConsultDoctor: "If recurrent, severe, in a person with diabetes/weakened immunity, or not responding to OTC antifungals.",
  },
  "Drug Eruption": {
    description: "A skin reaction possibly caused by a medication was detected.",
    reassurance: "Most drug eruptions resolve once the offending medication is stopped. Contact your prescriber.",
    dietRecommendations: ["Stay hydrated; no specific food restrictions"],
    lifestyleTips: [
      "Identify and stop the suspected medication (with doctor's guidance)",
      "Cool compresses and oral antihistamines may help itching",
      "Document the reaction (photo) and the drug name",
    ],
    whenToConsultDoctor: "URGENTLY if you have fever, mouth/eye involvement, blistering, or skin peeling — these can be severe reactions like SJS/TEN.",
  },
  "Lichen": {
    description: "Signs consistent with lichen planus or related conditions were detected — typically purple, itchy, flat-topped bumps.",
    reassurance: "Often resolves on its own within 1-2 years. Treatment can speed recovery and relieve symptoms.",
    dietRecommendations: ["Anti-inflammatory diet"],
    lifestyleTips: [
      "Avoid scratching",
      "Use gentle, fragrance-free skincare",
      "Topical corticosteroids may be prescribed",
    ],
    whenToConsultDoctor: "If widespread, in mouth/genitals, very itchy, or not improving — a dermatologist can confirm and treat.",
  },
  "Bullous": {
    description: "Blistering skin condition detected (e.g., bullous pemphigoid). These are autoimmune conditions causing fluid-filled blisters.",
    reassurance: "These conditions are serious but treatable with immunosuppressive medications.",
    dietRecommendations: ["Soft, non-irritating foods if mouth is involved"],
    lifestyleTips: [
      "Don't pop blisters",
      "Keep skin clean to prevent infection",
      "Gentle wound care",
    ],
    whenToConsultDoctor: "URGENTLY. Blistering conditions need prompt dermatologist evaluation and treatment.",
  },
  "Vasculitis": {
    description: "Signs of vasculitis (inflammation of blood vessels causing skin lesions) were detected.",
    reassurance: "Many forms are treatable. Some are limited to skin while others can affect internal organs — evaluation is important.",
    dietRecommendations: ["Anti-inflammatory diet"],
    lifestyleTips: [
      "Rest and elevate legs if affected",
      "Avoid trauma to affected areas",
    ],
    whenToConsultDoctor: "URGENTLY. Vasculitis needs prompt medical evaluation, especially if you have fever, joint pain, or kidney/lung symptoms.",
  },
  "Sun Damage": {
    description: "Signs of cumulative sun damage were detected — could include solar lentigines, photoaging, or texture changes.",
    reassurance: "Sun damage is reversible to some degree with proper care and treatments.",
    dietRecommendations: [
      "Antioxidant-rich foods",
      "Foods rich in vitamins C, E, and beta-carotene",
    ],
    lifestyleTips: [
      "Daily SPF 30+ broad-spectrum sunscreen",
      "Wear hats and UV-protective clothing",
      "Consider topical retinoids and vitamin C serums",
    ],
    whenToConsultDoctor: "For cosmetic treatments (lasers, peels) or if any spots look suspicious for skin cancer.",
  },
  "Vascular Tumor": {
    description: "A vascular skin lesion was detected (e.g., hemangioma, cherry angioma). Most are benign.",
    reassurance: "These are typically harmless and don't require treatment unless cosmetic concern or symptomatic.",
    dietRecommendations: ["No specific changes"],
    lifestyleTips: [
      "Monitor for changes",
      "Cosmetic removal available if desired",
    ],
    whenToConsultDoctor: "If it bleeds, grows rapidly, ulcerates, or changes color.",
  },
  "Benign Tumor": {
    description: "A benign (non-cancerous) skin growth was detected.",
    reassurance: "Benign tumors are not dangerous. Removal is optional and usually cosmetic.",
    dietRecommendations: ["No specific changes"],
    lifestyleTips: [
      "Monitor for any changes in size, color, or symptoms",
      "Cosmetic removal available",
    ],
    whenToConsultDoctor: "If it grows, becomes painful, bleeds, or changes appearance significantly.",
  },
  "Scalp Infections": {
    description: "Signs of a scalp infection were detected. These can be caused by fungi or bacteria and may lead to scaling, itching, or redness.",
    reassurance: "Many scalp infections are treatable. Consult a dermatologist for the right treatment plan.",
    dietRecommendations: [
      "Support immune health with protein and vitamin C-rich foods",
      "Include probiotic foods if tolerated",
      "Reduce added sugar",
    ],
    lifestyleTips: [
      "Avoid sharing combs, hats, or towels",
      "Keep scalp clean and dry; use gentle shampoos",
      "Seek evaluation if there is hair loss or pain",
    ],
    whenToConsultDoctor: "If there's spreading redness, pain, pus, fever, swollen lymph nodes, or patchy hair loss.",
  },
}

// Skin type advice database
const skinTypeDatabase: Record<string, {
  skinType: string
  description: string
  dietRecommendations: string[]
  skincareRoutine: string[]
  productRecommendations: string[]
}> = {
  "Dry": {
    skinType: "Dry",
    description: "Dry skin lacks moisture and natural oils, often feeling tight, rough, or flaky. It may appear dull and can be more prone to fine lines.",
    dietRecommendations: [
      "Drink at least 8-10 glasses of water daily to stay hydrated",
      "Eat foods rich in omega-3 fatty acids (salmon, walnuts, flaxseed)",
      "Include avocados, olive oil, and nuts for healthy fats",
      "Eat vitamin E rich foods (almonds, sunflower seeds, spinach)",
      "Add sweet potatoes and carrots for beta-carotene",
    ],
    skincareRoutine: [
      "Morning: Gentle cream cleanser → Hydrating toner → Hyaluronic acid serum → Rich moisturizer → Sunscreen SPF 30+",
      "Evening: Oil-based cleanser → Cream cleanser → Nourishing serum (with ceramides) → Night cream or sleeping mask",
      "Weekly: Gentle exfoliation (1-2 times) with lactic acid or enzyme peel",
      "Apply moisturizer on slightly damp skin to lock in hydration",
    ],
    productRecommendations: [
      "Cleanser: CeraVe Hydrating Facial Cleanser or Cetaphil Gentle Skin Cleanser",
      "Serum: The Ordinary Hyaluronic Acid 2% + B5",
      "Moisturizer: CeraVe Moisturizing Cream or Neutrogena Hydro Boost Gel-Cream",
      "Sunscreen: La Roche-Posay Anthelios Melt-in Milk SPF 60",
      "Treatment: The Ordinary Natural Moisturizing Factors + HA",
    ],
  },
  "Oily": {
    skinType: "Oily",
    description: "Oily skin produces excess sebum, giving it a shiny or greasy appearance. It is more prone to enlarged pores, blackheads, and acne breakouts.",
    dietRecommendations: [
      "Eat a low-glycemic diet (whole grains, legumes, vegetables)",
      "Reduce dairy intake which can trigger excess oil production",
      "Include zinc-rich foods (pumpkin seeds, chickpeas, lentils)",
      "Eat antioxidant-rich berries and green leafy vegetables",
      "Drink green tea which has anti-inflammatory properties",
    ],
    skincareRoutine: [
      "Morning: Gel or foaming cleanser → Alcohol-free toner → Lightweight serum (niacinamide) → Oil-free moisturizer → Sunscreen SPF 30+",
      "Evening: Micellar water or oil cleanser → Gel cleanser → BHA/Salicylic acid treatment → Lightweight gel moisturizer",
      "Weekly: Clay mask (1-2 times) to absorb excess oil",
      "Blotting papers during the day to manage shine without disrupting makeup",
    ],
    productRecommendations: [
      "Cleanser: La Roche-Posay Effaclar Purifying Foaming Gel or CeraVe Foaming Facial Cleanser",
      "Serum: The Ordinary Niacinamide 10% + Zinc 1%",
      "Moisturizer: Neutrogena Oil-Free Moisture or La Roche-Posay Effaclar Mat",
      "Sunscreen: EltaMD UV Clear Broad-Spectrum SPF 46",
      "Treatment: Paula's Choice 2% BHA Liquid Exfoliant",
    ],
  },
  "Normal": {
    skinType: "Normal",
    description: "Normal skin is well-balanced — not too oily or too dry. It has a smooth texture, small pores, and a healthy glow with minimal sensitivity.",
    dietRecommendations: [
      "Maintain a balanced diet rich in fruits and vegetables",
      "Stay well hydrated with water and herbal teas",
      "Include healthy fats from nuts, seeds, and olive oil",
      "Eat collagen-supporting foods (citrus fruits, berries, bone broth)",
      "Limit sugar and processed foods to maintain skin health",
    ],
    skincareRoutine: [
      "Morning: Gentle cleanser → Toner (optional) → Antioxidant serum (vitamin C) → Moisturizer → Sunscreen SPF 30+",
      "Evening: Gentle cleanser → Serum (retinol or peptides) → Moisturizer",
      "Weekly: Exfoliate 1-2 times with AHA or gentle scrub",
      "Focus on maintaining your skin's natural balance — don't over-treat",
    ],
    productRecommendations: [
      "Cleanser: CeraVe Hydrating Cleanser or Cetaphil Daily Facial Cleanser",
      "Serum: The Ordinary Vitamin C Suspension 23% + HA Spheres 2%",
      "Moisturizer: CeraVe Daily Moisturizing Lotion or Cetaphil Moisturizing Lotion",
      "Sunscreen: Supergoop Unseen Sunscreen SPF 40",
      "Treatment: The Ordinary Retinol 0.5% in Squalane (evening use)",
    ],
  },
}

// ---------------------------------------------------------------------------
// Label canonicalization
// ---------------------------------------------------------------------------
function canonicalizeDisease(label: string): string {
  const c = label.trim().toLowerCase().replace(/[_\-\s]+/g, " ")
  // Map server canonical keys + raw model labels to display names
  const map: Record<string, string> = {
    "healthy": "Healthy",
    "lupus": "Lupus",
    "ringworm": "Ringworm",
    "tinea": "Ringworm",
    "tinea ringworm candidiasis and other fungal infections": "Ringworm",
    "scalp infections": "Scalp Infections",
    "acne": "Acne",
    "eczema": "Eczema",
    "atopic dermatitis": "Eczema",
    "psoriasis": "Psoriasis",
    "skin cancer": "Skin Cancer",
    "melanoma": "Skin Cancer",
    "basal cell carcinoma": "Skin Cancer",
    "squamous cell carcinoma": "Skin Cancer",
    "moles": "Moles",
    "melanocytic nevi": "Moles",
    "nevus": "Moles",
    "vitiligo": "Vitiligo",
    "warts": "Warts",
    "warts molluscum and other viral infections": "Warts",
    "rosacea": "Rosacea",
    "actinic keratosis": "Actinic Keratosis",
    "actinic keratoses": "Actinic Keratosis",
    "seborrheic keratosis": "Seborrheic Keratosis",
    "seborrh keratoses": "Seborrheic Keratosis",
    "benign keratosis": "Seborrheic Keratosis",
    "bites": "Bites",
    "infestations bites": "Bites",
    "candidiasis": "Candidiasis",
    "drug eruption": "Drug Eruption",
    "lichen": "Lichen",
    "bullous": "Bullous",
    "vasculitis": "Vasculitis",
    "sun damage": "Sun Damage",
    "sun sunlight damage": "Sun Damage",
    "vascular tumor": "Vascular Tumor",
    "vascular tumors": "Vascular Tumor",
    "vascular lesion": "Vascular Tumor",
    "benign tumor": "Benign Tumor",
    "benign tumors": "Benign Tumor",
    "dermatofibroma": "Benign Tumor",
  }
  if (map[c]) return map[c]
  // Title-case unknown labels so they at least display nicely
  return label.trim().split(/[_\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ")
}

function canonicalizeSkinType(label: string): string {
  const c = label.trim().toLowerCase()
  if (c === "dry") return "Dry"
  if (c === "oily") return "Oily"
  if (c === "normal") return "Normal"
  return label.trim()
}

// ---------------------------------------------------------------------------
// Confidence thresholds — below these, we mark the prediction as uncertain.
// Disease model has 4 classes (random ≈ 25%), Skin type has 3 (random ≈ 33%).
// ---------------------------------------------------------------------------
const DISEASE_CONFIDENCE_THRESHOLD = 0.65 // 65%
const SKIN_TYPE_CONFIDENCE_THRESHOLD = 0.45 // 45%
// If the gap between the top-1 and top-2 predictions is below this, the model
// cannot reliably distinguish between the two, so we flag it as uncertain.
const MIN_MARGIN = 0.15 // 15 percentage-points

// Allow the route to run for up to 5 minutes (Vercel Pro). On the Hobby tier
// this is capped at 60s, but local `npm run dev` has no limit.
export const maxDuration = 300

// ---------------------------------------------------------------------------
// GET handler — warms up the ML backend (Railway free tier sleeps after 10 min)
// ---------------------------------------------------------------------------
export async function GET() {
  try {
    const resp = await fetch(`${ML_SERVER_URL}/health`, {
      signal: AbortSignal.timeout(60000),
    })
    if (!resp.ok) {
      return NextResponse.json({ status: "warming" }, { status: 202 })
    }
    const data = await resp.json()
    return NextResponse.json({ status: "ready", backend: data })
  } catch {
    return NextResponse.json({ status: "warming" }, { status: 202 })
  }
}

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get("image") as File | null

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }
    if (!image.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload an image." },
        { status: 400 },
      )
    }

    // Forward image to the persistent Python ML server.
    //
    // Strategy: try FULL mode (HF model + Grad-CAM) first with a 50s budget.
    // If it times out (slow Railway CPU), automatically fall back to FAST
    // mode (CV-only, ~1s response). This guarantees the user always gets a
    // useful response instead of "temporarily unavailable".
    const mlForm = new FormData()
    mlForm.append("image", image)

    let mlResponse: Response | null = null
    let lastErr: unknown = null

    // Attempt 1: full mode (60s budget)
    try {
      const ctrl = new AbortController()
      const t = setTimeout(() => ctrl.abort(), 60000)
      const resp = await fetch(`${ML_SERVER_URL}/predict`, {
        method: "POST",
        body: mlForm,
        signal: ctrl.signal,
      })
      clearTimeout(t)
      if (resp.ok) mlResponse = resp
    } catch (err) {
      lastErr = err
      console.warn("Full prediction timed out, falling back to fast mode")
    }

    // Attempt 2: fast mode fallback (CV-only, always sub-second)
    if (!mlResponse) {
      try {
        // Re-build form because FormData body is consumed
        const fastForm = new FormData()
        fastForm.append("image", image)
        const ctrl = new AbortController()
        const t = setTimeout(() => ctrl.abort(), 30000)
        const resp = await fetch(`${ML_SERVER_URL}/predict?fast=1`, {
          method: "POST",
          body: fastForm,
          signal: ctrl.signal,
        })
        clearTimeout(t)
        if (resp.ok) mlResponse = resp
        else lastErr = new Error(`ML returned ${resp.status}`)
      } catch (err) {
        lastErr = err
      }
    }

    if (!mlResponse) {
      console.error("ML server unreachable:", lastErr)
      return NextResponse.json(
        {
          error:
            "AI prediction service is starting up. Please try again in 30 seconds.",
        },
        { status: 503 },
      )
    }

    if (!mlResponse.ok) {
      const errText = await mlResponse.text()
      console.error("ML server error:", errText)
      return NextResponse.json(
        { error: "ML prediction failed. Check the ML server logs." },
        { status: 500 },
      )
    }

    const mlData = (await mlResponse.json()) as {
      hf?: {
        label: string
        confidence: number
        mapped_disease: string
        top: { label: string; confidence: number }[]
        inference_ms: number
      }
      skin_type?: {
        label: string
        confidence: number
        top: { label: string; confidence: number }[]
        inference_ms: number
      }
      gemini?: {
        is_skin: boolean
        skin_type?: string
        skin_type_confidence?: number
        disease?: string
        disease_confidence?: number
        heatmap?: string
        heatmap_method?: string
        heatmap_model?: string
      }
      skin_detected?: {
        is_skin: boolean
        skin_ratio: number
      }
    }

    // --- Reject non-skin images (AI analysis first, then local HSV detection) ---
    const gemini = mlData.gemini  // enhanced local AI analysis (not actually Gemini)
    const localSkin = mlData.skin_detected
    const notSkinByGemini = gemini && gemini.is_skin === false
    const notSkinByLocal = !gemini && localSkin && localSkin.is_skin === false

    if (notSkinByGemini || notSkinByLocal) {
      return NextResponse.json({
        success: true,
        isNotSkin: true,
        prediction: {
          disease: "Not Applicable",
          confidence: 0,
          isUncertain: true,
          isNotSkin: true,
          description:
            "This doesn't appear to be an image of skin. Please upload or capture a clear photo of your face or skin area for analysis.",
          reassurance:
            "Make sure the image clearly shows the skin you'd like analyzed. Good lighting and a close-up shot work best.",
          dietRecommendations: [],
          lifestyleTips: [],
          whenToConsultDoctor: "",
        },
        skinType: {
          type: "Unknown",
          confidence: 0,
          isUncertain: true,
          isNotSkin: true,
          description:
            "Could not determine skin type. Please upload a clear photo of your skin.",
          dietRecommendations: [],
          skincareRoutine: [],
          productRecommendations: [],
        },
      })
    }

    // --- Build disease prediction ---
    // v4 server returns gemini (CV-enhanced) and/or hf (HuggingFace ViT).
    // We require at least one of them to have a usable disease signal.
    if (!gemini && !mlData.hf) {
      return NextResponse.json(
        { error: "Disease model did not return a prediction." },
        { status: 500 },
      )
    }

    // Use Gemini-enhanced prediction when available, fall back to HF model
    let diseaseLabel: string
    let diseaseConf: number
    let diseaseIsUncertain: boolean

    if (
      gemini &&
      gemini.is_skin &&
      gemini.disease &&
      gemini.disease_confidence !== undefined
    ) {
      // Enhanced AI prediction from server (HF model preserved as gemini.disease)
      diseaseLabel = canonicalizeDisease(gemini.disease)
      diseaseConf = Math.round(gemini.disease_confidence * 1000) / 10
      // Mark uncertain at low confidence — but KEEP the real label so the user
      // sees what the model actually predicted (don't silently rewrite to Healthy)
      diseaseIsUncertain = gemini.disease_confidence < DISEASE_CONFIDENCE_THRESHOLD
    } else if (mlData.hf) {
      // Fall back to raw HuggingFace model output
      const rawDiseaseConf = mlData.hf.confidence
      const diseaseTop = mlData.hf.top || []
      const diseaseMargin =
        diseaseTop.length >= 2
          ? diseaseTop[0].confidence - diseaseTop[1].confidence
          : rawDiseaseConf
      diseaseIsUncertain =
        rawDiseaseConf < DISEASE_CONFIDENCE_THRESHOLD ||
        diseaseMargin < MIN_MARGIN
      diseaseLabel = canonicalizeDisease(mlData.hf.mapped_disease || mlData.hf.label)
      diseaseConf = Math.round(rawDiseaseConf * 1000) / 10
    } else {
      // No usable disease info — default to Healthy with low confidence
      diseaseLabel = "Healthy"
      diseaseConf = 50
      diseaseIsUncertain = true
    }

    const diseaseInfo = diseaseDatabase[diseaseLabel] || diseaseDatabase["Healthy"]

    // Grad-CAM heatmap from HuggingFace pretrained model (data:image/jpeg;base64,...)
    const heatmap =
      typeof gemini?.heatmap === "string" && gemini.heatmap.startsWith("data:")
        ? (gemini.heatmap as string)
        : undefined
    const heatmapMethod =
      typeof gemini?.heatmap_method === "string" ? (gemini.heatmap_method as string) : undefined
    const heatmapModel =
      typeof gemini?.heatmap_model === "string" ? (gemini.heatmap_model as string) : undefined

    const response: Record<string, unknown> = {
      success: true,
      prediction: {
        disease: diseaseLabel,
        confidence: diseaseConf,
        isUncertain: diseaseIsUncertain,
        description: diseaseInfo.description,
        reassurance: diseaseInfo.reassurance,
        dietRecommendations: diseaseInfo.dietRecommendations,
        lifestyleTips: diseaseInfo.lifestyleTips,
        whenToConsultDoctor: diseaseInfo.whenToConsultDoctor,
        heatmap,
        heatmapMethod,
        heatmapModel,
      },
    }

    // --- Build skin type prediction (Gemini-enhanced or TFLite fallback) ---
    if (
      gemini &&
      gemini.is_skin &&
      gemini.skin_type &&
      gemini.skin_type_confidence !== undefined
    ) {
      // Enhanced skin type (Groq Vision primary, CV fallback)
      const skinLabel = canonicalizeSkinType(gemini.skin_type)
      const skinConf = Math.round(gemini.skin_type_confidence * 1000) / 10
      const skinIsUncertain = gemini.skin_type_confidence < 0.30
      const skinInfo = skinTypeDatabase[skinLabel] || null

      if (skinInfo) {
        response.skinType = {
          type: skinIsUncertain ? "Unknown" : skinInfo.skinType,
          confidence: skinConf,
          isUncertain: skinIsUncertain,
          description: skinIsUncertain
            ? "We couldn't confidently determine your skin type from this image. Please try again with a clear, well-lit photo of your face or skin."
            : skinInfo.description,
          dietRecommendations: skinIsUncertain ? [] : skinInfo.dietRecommendations,
          skincareRoutine: skinIsUncertain ? [] : skinInfo.skincareRoutine,
          productRecommendations: skinIsUncertain
            ? []
            : skinInfo.productRecommendations,
        }
      }
    } else if (mlData.skin_type) {
      const skinLabel = canonicalizeSkinType(mlData.skin_type.label)
      const skinConf = Math.round(mlData.skin_type.confidence * 1000) / 10
      const skinTop = mlData.skin_type.top || []
      const skinMargin = skinTop.length >= 2
        ? skinTop[0].confidence - skinTop[1].confidence
        : mlData.skin_type.confidence
      const skinIsUncertain =
        mlData.skin_type.confidence < SKIN_TYPE_CONFIDENCE_THRESHOLD ||
        skinMargin < MIN_MARGIN
      const skinInfo = skinTypeDatabase[skinLabel] || null

      if (skinInfo) {
        response.skinType = {
          type: skinIsUncertain ? "Unknown" : skinInfo.skinType,
          confidence: skinConf,
          isUncertain: skinIsUncertain,
          description: skinIsUncertain
            ? "We couldn't confidently determine your skin type from this image. Please try again with a clear, well-lit photo of your face or skin."
            : skinInfo.description,
          dietRecommendations: skinIsUncertain ? [] : skinInfo.dietRecommendations,
          skincareRoutine: skinIsUncertain ? [] : skinInfo.skincareRoutine,
          productRecommendations: skinIsUncertain ? [] : skinInfo.productRecommendations,
        }
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Prediction error:", error)
    return NextResponse.json(
      { error: "An error occurred while processing your image. Please try again." },
      { status: 500 },
    )
  }
}