import { Upload, Brain, BarChart3, Utensils } from "lucide-react"

const steps = [
  {
    icon: Upload,
    step: "01",
    title: "Upload Image",
    description: "Drag and drop, select, or use your camera to capture a clear image of your skin.",
    gradient: "from-primary/20 to-primary/5",
  },
  {
    icon: Brain,
    step: "02",
    title: "AI Analysis",
    description: "Two AI models analyze your image — one for skin type and one for skin health conditions.",
    gradient: "from-secondary/20 to-secondary/5",
  },
  {
    icon: BarChart3,
    step: "03",
    title: "Get Results",
    description: "See your skin type (oily/dry/normal) and health check results with confidence scores.",
    gradient: "from-primary/20 to-primary/5",
  },
  {
    icon: Utensils,
    step: "04",
    title: "Personalized Advice",
    description: "Get skincare routines, diet tips, and product recommendations tailored to your skin.",
    gradient: "from-secondary/20 to-secondary/5",
  },
]

export function HowItWorks() {
  return (
    <section id="about" className="py-16 sm:py-24 bg-muted/30 relative overflow-hidden">
      {/* Subtle background blob */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-primary font-semibold mb-2 text-sm uppercase tracking-wider">How It Works</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 text-balance">
            Four Simple Steps to{" "}
            <span className="gradient-text">Better Skin Health</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty text-base sm:text-lg">
            Our AI-powered platform makes personalized skincare analysis quick, easy, and accessible from anywhere.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
          {steps.map((item, index) => (
            <div
              key={item.step}
              className="relative group"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              {/* Connector Line (desktop) */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-[2px] bg-gradient-to-r from-border to-transparent" />
              )}

              <div className={`glass-card bg-card/80 rounded-2xl p-5 sm:p-6 border border-border/50 backdrop-blur-sm h-full bg-gradient-to-br ${item.gradient}`}>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shrink-0">
                    <item.icon className="w-6 h-6 text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <span className="text-4xl sm:text-5xl font-bold text-muted-foreground/20 group-hover:text-primary/20 transition-colors">{item.step}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
