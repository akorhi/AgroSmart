import { Button } from "@/components/ui/button";
import { MessageSquare, Video, Check, Users, Clock, TrendingUp, ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export const CtaSection = () => {
  const features = [
    "Simple crop guidance",
    "Local weather insights", 
    "Pest and disease support",
    "Multiple language support",
    "Anytime AI assistance",
    "Practical farm recommendations"
  ];

  const stats = [
    { icon: Users, value: "10,000+", label: "Farmers Using AgroSmart" },
    { icon: Clock, value: "24/7", label: "Guidance Availability" },
    { icon: TrendingUp, value: "25%", label: "Better Planning Outcomes" }
  ];

  return (
    <section className="py-20 lg:py-28 bg-gradient-to-br from-primary via-primary/95 to-teal relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-10 left-10 w-40 h-40 bg-primary-foreground/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 right-10 w-60 h-60 bg-primary-foreground/10 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
      </div>
      
      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-foreground/15 backdrop-blur-sm rounded-full text-primary-foreground text-sm font-medium mb-6 border border-primary-foreground/20">
            <Sparkles className="w-4 h-4" />
            Start with Confidence
          </div>
          
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-6 text-primary-foreground drop-shadow-lg">
            Better Decisions for Every Farm Day
          </h2>
          <p className="text-xl text-primary-foreground/90 mb-12 max-w-2xl mx-auto">
            Use clear, actionable advice to reduce risk and improve farm outcomes.
          </p>
          
          {/* Features List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto mb-12">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="flex items-center gap-3 text-left bg-primary-foreground/10 backdrop-blur-sm rounded-lg px-4 py-3 border border-primary-foreground/10"
              >
                <div className="w-6 h-6 rounded-full bg-primary-foreground/20 flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-primary-foreground" />
                </div>
                <span className="text-primary-foreground/90">{feature}</span>
              </div>
            ))}
          </div>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button 
              asChild 
              size="lg" 
              className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 gap-2 px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all group font-semibold"
            >
              <Link to="/ai-chat">
                <MessageSquare className="w-5 h-5" />
                Ask AI Now
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button 
              asChild 
              variant="outline" 
              size="lg" 
              className="border-2 border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/15 gap-2 px-8 py-6 text-lg rounded-full bg-primary-foreground/10 backdrop-blur-sm transition-all font-semibold"
            >
              <Link to="/videos">
                <Video className="w-5 h-5" />
                Watch Farmer Videos
              </Link>
            </Button>
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl mx-auto">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <div 
                key={index} 
                className="text-center p-6 bg-primary-foreground/10 backdrop-blur-sm rounded-2xl border border-primary-foreground/15"
              >
                <IconComponent className="w-10 h-10 mx-auto mb-4 text-primary-foreground/80" />
                <div className="text-3xl md:text-4xl font-display font-bold mb-2 text-primary-foreground drop-shadow-md">{stat.value}</div>
                <div className="text-primary-foreground/70">{stat.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
