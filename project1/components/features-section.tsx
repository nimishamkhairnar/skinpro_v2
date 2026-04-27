import {
  ScanFace,
  Layers,
  MessageCircle,
  Calendar,
  Pill,
  Lock,
} from "lucide-react"

const features = [
  {
    icon: ScanFace,
    title: "Live Multi-angle Scan",
    description: "Real-time face detection auto-captures front + both sides for a true 3D read of your skin condition.",
    color: "text-primary",
    bg: "bg-primary/10",
    hoverBg: "group-hover:bg-primary",
  },
  {
    icon: Layers,
    title: "10 Skin Concern Scores",
    description: "Acne, pigmentation, redness, oiliness, dryness, pores, wrinkles, dullness, hydration, and tone evenness — all measured.",
    color: "text-secondary",
    bg: "bg-secondary/10",
    hoverBg: "group-hover:bg-secondary",
  },
  {
    icon: Pill,
    title: "Ingredient Priority",
    description: "Get a ranked list of skincare actives proven to help your specific concerns — niacinamide, retinol, AHAs, SPF.",
    color: "text-chart-1",
    bg: "bg-chart-1/10",
    hoverBg: "group-hover:bg-chart-1",
  },
  {
    icon: MessageCircle,
    title: "AI Doctor Chat",
    description: "Real-time streaming conversation with a skincare-savvy assistant. Ask anything about your routine, ingredients, or concerns.",
    color: "text-chart-4",
    bg: "bg-chart-4/10",
    hoverBg: "group-hover:bg-chart-4",
  },
  {
    icon: Calendar,
    title: "Progress Tracking",
    description: "Daily routine + water tracker with a streak counter and a calendar of every scan so you can see your skin improve over time.",
    color: "text-primary",
    bg: "bg-primary/10",
    hoverBg: "group-hover:bg-primary",
  },
  {
    icon: Lock,
    title: "Private by Design",
    description: "Camera frames are processed locally. No images stored on our servers — your skin data never leaves your control.",
    color: "text-secondary",
    bg: "bg-secondary/10",
    hoverBg: "group-hover:bg-secondary",
  },
]

export function FeaturesSection() {
  return (
    <section className="py-16 sm:py-24 bg-background relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-secondary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
      <div className="absolute top-20 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl translate-x-1/3" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-primary font-semibold mb-2 text-sm uppercase tracking-wider">Features</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 text-balance">
            Powerful AI Technology{" "}
            <span className="gradient-text">for Your Health</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty text-base sm:text-lg">
            Experience the future of dermatological care with our cutting-edge features.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group glass-card p-5 sm:p-6 rounded-2xl bg-card/80 border border-border/50 hover:border-primary/30 backdrop-blur-sm"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className={`w-14 h-14 rounded-2xl ${feature.bg} ${feature.hoverBg} flex items-center justify-center mb-5 transition-all duration-300`}>
                <feature.icon className={`w-7 h-7 ${feature.color} group-hover:text-white transition-colors duration-300`} />
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
