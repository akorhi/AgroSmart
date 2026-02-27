import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Sprout, 
  Cloud, 
  Stethoscope, 
  TestTube, 
  Mic, 
  Wrench,
  ArrowRight,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";

export const SolutionsSection = () => {
  const solutions = [
    {
      icon: Sprout,
      title: "Crop Planning Guidance",
      description: "Get clear, step-by-step guidance for sowing, nutrition, irrigation, and harvest planning.",
      color: "bg-primary",
      link: "/ai-chat"
    },
    {
      icon: Cloud,
      title: "Weather-Based Decisions",
      description: "Use local weather forecasts to plan spray, irrigation, and field work at the right time.",
      color: "bg-blue",
      link: "/weather"
    },
    {
      icon: Stethoscope,
      title: "Krishi Doctor",
      description: "Upload crop photos to detect likely diseases and get practical treatment suggestions.",
      color: "bg-destructive",
      link: "/krishi-doctor"
    },
    {
      icon: TestTube,
      title: "Soil & Nutrient Advice",
      description: "Understand soil condition and receive crop-wise fertilizer guidance for better plant growth.",
      color: "bg-purple",
      link: "/ai-chat"
    },
    {
      icon: Mic,
      title: "Voice & Language Support",
      description: "Ask questions by voice and get easy answers in your preferred language.",
      color: "bg-orange",
      link: "/ai-chat"
    },
    {
      icon: Wrench,
      title: "Farm Tools & Practices",
      description: "Get simple recommendations on tools, methods, and better on-field practices.",
      color: "bg-teal",
      link: "/ai-chat"
    }
  ];

  return (
    <section className="py-20 lg:py-28 bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
      
      <div className="container mx-auto px-4 relative">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            Farmer-Focused Solutions
          </div>
          
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Practical Support for
            <span className="text-primary"> Everyday Farming</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            From sowing to selling, AgroSmart helps you make safer and smarter farm decisions.
          </p>
        </div>

        {/* Solutions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {solutions.map((solution, index) => {
            const IconComponent = solution.icon;
            return (
              <Card 
                key={index} 
                className="p-8 hover:shadow-xl transition-all duration-300 group border border-border hover:border-primary/30 hover:-translate-y-1 bg-card"
              >
                <div className={`w-14 h-14 ${solution.color} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-md`}>
                  <IconComponent className="w-7 h-7 text-primary-foreground" />
                </div>
                
                <h3 className="text-xl font-display font-bold text-foreground mb-3 group-hover:text-primary transition-colors">
                  {solution.title}
                </h3>
                
                <p className="text-muted-foreground mb-6 leading-relaxed">
                  {solution.description}
                </p>
                
                <Link 
                  to={solution.link}
                  className="inline-flex items-center gap-2 text-primary font-medium hover:gap-3 transition-all duration-300"
                >
                  Open Tool
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Card>
            );
          })}
        </div>

        {/* CTA Section */}
        <div className="text-center mt-20">
          <Card className="inline-block p-8 md:p-12 bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <h3 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
              Ready to Improve Your Farm Results?
            </h3>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
              Start with one tool today and grow with confidence using clear, practical guidance.
            </p>
            <Button asChild size="lg" className="gap-2 px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all group">
              <Link to="/krishi-doctor">
                Start Now
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </Card>
        </div>
      </div>
    </section>
  );
};
