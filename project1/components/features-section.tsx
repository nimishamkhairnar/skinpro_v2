import { 
  Brain, 
  Clock, 
  Salad, 
  Lock, 
  Smartphone,
  CheckCircle2 
} from "lucide-react"

const features = [
  {
    icon: Brain,
    title: "Skin Type Detection",
    description: "Identifies whether your skin is oily, dry, or normal using deep learning trained on real skin images.",
    color: "text-primary",
    bg: "bg-primary/10",
    hoverBg: "group-hover:bg-primary",
  },
  {
    icon: Clock,
    title: "Real-Time Predictions",
    description: "Get instant results within seconds. No waiting, no appointments required.",
    color: "text-secondary",
    bg: "bg-secondary/10",
    hoverBg: "group-hover:bg-secondary",
  },
  {
    icon: Salad,
    title: "Personalized Recommendations",
    description: "Receive tailored diet, skincare routine, and product advice based on your skin type.",
    color: "text-chart-1",
    bg: "bg-chart-1/10",
    hoverBg: "group-hover:bg-chart-1",
  },
  {
    icon: Lock,
    title: "Skin Health Screening",
    description: "Checks for common skin conditions like ringworm, lupus, and scalp infections alongside skin type.",
    color: "text-chart-4",
    bg: "bg-chart-4/10",
    hoverBg: "group-hover:bg-chart-4",
  },
  {
    icon: Smartphone,
    title: "Works Everywhere",
    description: "Fully responsive — works beautifully on phones, tablets, and desktops. Scan from any device.",
    color: "text-primary",
    bg: "bg-primary/10",
    hoverBg: "group-hover:bg-primary",
  },
  {
    icon: CheckCircle2,
    title: "Confidence Scoring",
    description: "Transparent confidence scores so you know how reliable each prediction is.",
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
