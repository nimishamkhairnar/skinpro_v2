import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Droplets } from "lucide-react"

const skinTypes = [
  {
    name: "Oily Skin",
    description: "Produces excess sebum, giving a shiny or greasy appearance. More prone to enlarged pores, blackheads, and acne breakouts.",
    color: "bg-chart-1",
    gradient: "from-chart-1/10 to-transparent",
  },
  {
    name: "Dry Skin",
    description: "Lacks moisture and natural oils, often feeling tight, rough, or flaky. May appear dull and can be more prone to fine lines.",
    color: "bg-chart-2",
    gradient: "from-chart-2/10 to-transparent",
  },
  {
    name: "Normal Skin",
    description: "Well-balanced — not too oily or too dry. Has a smooth texture, small pores, and a healthy glow with minimal sensitivity.",
    color: "bg-secondary",
    gradient: "from-secondary/10 to-transparent",
  },
]

const diseases = [
  {
    name: "Acne & Blemishes",
    description: "We detect inflamed spots and small lesions, count them, and recommend targeted ingredients like salicylic acid, niacinamide, and adapalene.",
    severity: "Common",
    color: "bg-chart-1",
    gradient: "from-chart-1/10 to-transparent",
  },
  {
    name: "Pigmentation",
    description: "Dark spots and uneven tone are measured against your skin baseline. Get a brightening routine built around vitamin C, niacinamide, and SPF.",
    severity: "Treatable",
    color: "bg-chart-4",
    gradient: "from-chart-4/10 to-transparent",
  },
  {
    name: "Redness & Sensitivity",
    description: "Erythema is detected via Lab color analysis. Get a calming routine focused on centella, azelaic acid, and barrier-friendly products.",
    severity: "Manageable",
    color: "bg-chart-2",
    gradient: "from-chart-2/10 to-transparent",
  },
  {
    name: "Oiliness & Pores",
    description: "Specular shine and pore visibility are quantified, with non-stripping product recommendations to balance sebum.",
    severity: "Common",
    color: "bg-chart-3",
    gradient: "from-chart-3/10 to-transparent",
  },
  {
    name: "Dryness & Dullness",
    description: "Texture roughness and tone flatness are scored, with hydration-first routines featuring HA, glycerin, and ceramides.",
    severity: "Common",
    color: "bg-chart-5",
    gradient: "from-chart-5/10 to-transparent",
  },
  {
    name: "Fine Lines & Aging",
    description: "Edge density measures early texture changes. Build a prevention routine with retinoids, peptides, and rigorous SPF.",
    severity: "Preventable",
    color: "bg-secondary",
    gradient: "from-secondary/10 to-transparent",
  },
]

export function DiseaseInfoSection() {
  return (
    <section className="py-16 sm:py-24 bg-background relative overflow-hidden">
      {/* Background blob */}
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-secondary/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-primary font-semibold mb-2 text-sm uppercase tracking-wider">What We Analyze</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 text-balance">
            Skin Type &amp; Skincare{" "}
            <span className="gradient-text">Concerns We Score</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty text-base sm:text-lg">
            We measure 10 skin attributes objectively from your photo — no medical diagnosis,
            just data-driven skincare insights and a routine built around your real concerns.
          </p>
        </div>

        {/* Skin Types */}
        <div className="mb-10 sm:mb-12">
          <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-5 sm:mb-6 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Droplets className="w-4 h-4 text-primary" />
            </div>
            Skin Type Detection
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6 max-w-5xl mx-auto">
            {skinTypes.map((type) => (
              <Card key={type.name} className={`glass-card overflow-hidden border-border/50 bg-gradient-to-b ${type.gradient}`}>
                <div className={`h-1.5 ${type.color}`} />
                <CardHeader className="pb-3">
                  <CardTitle className="text-foreground text-base sm:text-lg">{type.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{type.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Skin Concerns */}
        <div className="mb-10 sm:mb-12">
          <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-5 sm:mb-6 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-chart-4/10 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-chart-4" />
            </div>
            Skin Concerns We Detect
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6 max-w-5xl mx-auto">
            {diseases.map((disease) => (
              <Card key={disease.name} className={`glass-card overflow-hidden border-border/50 bg-gradient-to-b ${disease.gradient}`}>
                <div className={`h-1.5 ${disease.color}`} />
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-foreground text-base sm:text-lg">
                    {disease.name}
                    <span
                      className={`text-[11px] sm:text-xs px-2.5 py-1 rounded-full font-medium ${
                        disease.severity === "Moderate"
                          ? "bg-chart-4/20 text-chart-4"
                          : "bg-secondary/10 text-secondary"
                      }`}
                    >
                      {disease.severity}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{disease.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="max-w-3xl mx-auto">
          <Card className="border-chart-4/30 bg-gradient-to-r from-chart-4/5 to-transparent backdrop-blur-sm">
            <CardContent className="flex items-start gap-4 py-5 sm:py-6">
              <div className="w-12 h-12 rounded-2xl bg-chart-4/15 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-chart-4" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">Medical Disclaimer</h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                  This AI tool is designed for educational and preliminary screening purposes only. 
                  It is not a substitute for professional medical advice, diagnosis, or treatment. 
                  Always consult a qualified dermatologist for accurate diagnosis and treatment options.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
