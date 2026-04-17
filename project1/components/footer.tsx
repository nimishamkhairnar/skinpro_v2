import Link from "next/link"
import { Github, Mail, MapPin, Heart } from "lucide-react"

export function Footer() {
  return (
    <footer id="contact" className="bg-card/50 border-t border-border/50 relative overflow-hidden">
      {/* Background accent */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/3 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10">
          {/* Brand */}
          <div className="sm:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 mb-4 sm:mb-5 group">
              <span className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                SkinInsight <span className="text-primary">AI</span>
              </span>
            </Link>
            <p className="text-muted-foreground max-w-md leading-relaxed text-sm sm:text-[15px]">
              AI-powered skin disease detection platform providing instant analysis 
              with personalized diet and lifestyle recommendations for better skin health.
            </p>
            <div className="flex items-center gap-3 mt-5 sm:mt-6">
              <a
                href="https://github.com/Harshadakokande"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-muted/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted hover:border-primary/30 hover:scale-110 transition-all duration-200"
              >
                <Github className="w-4.5 h-4.5" />
              </a>
              <a
                href="mailto:skininsight.ai@gmail.com"
                className="w-10 h-10 rounded-xl bg-muted/50 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted hover:border-primary/30 hover:scale-110 transition-all duration-200"
              >
                <Mail className="w-4.5 h-4.5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4 sm:mb-5 text-xs sm:text-sm uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-3 sm:space-y-3.5">
              <li>
                <Link href="#home" className="text-muted-foreground hover:text-foreground transition-colors text-sm sm:text-[15px] hover:translate-x-1 inline-block transition-transform duration-200">
                  Home
                </Link>
              </li>
              <li>
                <Link href="#about" className="text-muted-foreground hover:text-foreground transition-colors text-sm sm:text-[15px] hover:translate-x-1 inline-block transition-transform duration-200">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="#prediction" className="text-muted-foreground hover:text-foreground transition-colors text-sm sm:text-[15px] hover:translate-x-1 inline-block transition-transform duration-200">
                  Skin Analysis
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-muted-foreground hover:text-foreground transition-colors text-sm sm:text-[15px] hover:translate-x-1 inline-block transition-transform duration-200">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-foreground mb-4 sm:mb-5 text-xs sm:text-sm uppercase tracking-wider">Contact</h3>
            <ul className="space-y-3 sm:space-y-3.5">
              <li>
                <a href="mailto:skininsight.ai@gmail.com" className="flex items-center gap-2.5 text-muted-foreground hover:text-foreground transition-colors text-sm sm:text-[15px]">
                  <Mail className="w-4 h-4 shrink-0" />
                  skininsight.ai@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-muted-foreground text-sm sm:text-[15px]">
                <MapPin className="w-4 h-4 shrink-0" />
                Pune, India
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/50 mt-10 sm:mt-14 pt-6 sm:pt-8 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
          <p className="text-xs sm:text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} SkinInsight AI. All rights reserved.
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
            Made with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 animate-pulse" /> for better healthcare
          </p>
        </div>
      </div>
    </footer>
  )
}
