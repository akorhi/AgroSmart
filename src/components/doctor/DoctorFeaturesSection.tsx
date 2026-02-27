import { Card } from "@/components/ui/card";
import { 
  Scan, 
  Bug, 
  AlertTriangle, 
  Pill, 
  GraduationCap, 
  Microscope, 
  Shield,
  Sparkles,
  CheckCircle2
} from "lucide-react";

const features = [
  {
    icon: Scan,
    title: "Auto-detect crop from image",
    description: "Identifies likely crop and checks visible stress signs from uploaded images.",
    color: "bg-primary"
  },
  {
    icon: Bug,
    title: "Detect disease and pest patterns",
    description: "Matches symptoms with common field issues and possible causes.",
    color: "bg-primary"
  },
  {
    icon: AlertTriangle,
    title: "Severity and urgency guidance",
    description: "Helps prioritize immediate action when crop risk is high.",
    color: "bg-primary"
  },
  {
    icon: Pill,
    title: "Practical treatment steps",
    description: "Provides concise recommendations that can be followed in the field.",
    color: "bg-primary"
  },
  {
    icon: GraduationCap,
    title: "Likely root-cause explanation",
    description: "Explains why the issue may have occurred using simple language.",
    color: "bg-primary"
  },
  {
    icon: Microscope,
    title: "Actionable prevention plan",
    description: "Lists practical preventive steps for the next crop cycle.",
    color: "bg-primary"
  },
  {
    icon: Shield,
    title: "Risk reduction checklist",
    description: "Simple checks for water, nutrition, pests, and crop hygiene.",
    color: "bg-primary"
  }
];

const educationalBenefits = [
  "Early warning on crop health",
  "Faster field-level decision support",
  "Clear treatment and prevention steps",
  "Better timing for interventions",
  "Useful for daily farm operations"
];

export const FeaturesSection = () => {
  return (
    <section className="py-16 lg:py-20 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            Powerful Features
          </div>
          
          <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4">
            Krishi Doctor <span className="text-primary">Features</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Practical AI diagnostics designed for fast, field-ready crop support
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16 max-w-6xl mx-auto">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Card 
                key={index} 
                className="p-6 hover:shadow-xl transition-all duration-300 border border-border hover:border-primary/20 hover:-translate-y-1 group animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex items-start gap-4">
                  <div className={`flex items-center justify-center w-12 h-12 ${feature.color} rounded-xl flex-shrink-0 shadow-md group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-foreground group-hover:text-primary transition-colors">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Educational Benefits */}
        <div className="max-w-4xl mx-auto">
          <Card className="p-8 md:p-10 bg-gradient-to-br from-primary/5 via-accent/5 to-primary/5 border-primary/20">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
                <GraduationCap className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                Why Farmers Use It
              </h2>
              <p className="text-muted-foreground">
                Designed for quick and reliable decision support
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {educationalBenefits.map((benefit, index) => (
                <div 
                  key={index} 
                  className="flex items-center gap-3 p-3 bg-background/50 rounded-lg border border-border/50 hover:border-primary/30 transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                  <span className="text-foreground font-medium">{benefit}</span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-primary/10 rounded-xl border border-primary/20">
              <p className="text-sm text-center">
                <strong className="text-primary">Built for farm use:</strong> 
                <span className="text-muted-foreground ml-1">
                  Get clear diagnosis guidance and practical next actions in one place
                </span>
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
