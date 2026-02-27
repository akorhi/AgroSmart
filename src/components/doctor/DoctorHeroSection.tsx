import { Card } from "@/components/ui/card";
import { Stethoscope, Sparkles, Leaf, Zap, Shield } from "lucide-react";
import heroImage from "@/assets/krishi-doctor-hero.png";

export const HeroSection = () => {
  const features = [
    { icon: Leaf, text: "Auto-detects crop type and severity", color: "text-primary" },
    { icon: Zap, text: "AI Image Analysis", color: "text-primary" },
    { icon: Shield, text: "Describe Symptoms", color: "text-primary" },
  ];

  return (
    <section className="py-16 lg:py-20 bg-gradient-to-br from-primary via-primary/95 to-teal relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-10 left-10 w-40 h-40 bg-primary-foreground/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 right-10 w-60 h-60 bg-primary-foreground/10 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary-foreground/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative">
        <div className="text-center max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-foreground/15 backdrop-blur-sm rounded-full text-primary-foreground text-sm font-medium mb-6 animate-fade-in-up border border-primary-foreground/20">
            <Sparkles className="w-4 h-4" />
            AI-Powered Crop Diagnosis
          </div>

          {/* Icon */}
          <div className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            <Card className="inline-flex items-center justify-center w-20 h-20 bg-primary-foreground/15 border-primary-foreground/30 mb-6 backdrop-blur-sm">
              <Stethoscope className="w-10 h-10 text-primary-foreground" />
            </Card>
          </div>

          {/* Hero Content */}
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-primary-foreground mb-6 animate-fade-in-up drop-shadow-lg" style={{ animationDelay: "0.15s" }}>
            Krishi Doctor
            <span className="block text-primary-foreground mt-2">AI Pest & Disease Diagnosis</span>
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 mb-10 max-w-2xl mx-auto animate-fade-in-up leading-relaxed" style={{ animationDelay: "0.2s" }}>
            Upload crop images for automatic crop identification and health analysis powered by advanced AI technology
          </p>

          {/* Features List */}
          <div className="flex flex-wrap justify-center gap-4 mb-10 animate-fade-in-up" style={{ animationDelay: "0.25s" }}>
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div 
                  key={index} 
                  className="flex items-center gap-2 px-4 py-2 bg-primary-foreground/10 backdrop-blur-sm rounded-full border border-primary-foreground/15"
                >
                  <Icon className={`w-4 h-4 ${feature.color}`} />
                  <span className="text-primary-foreground/90 text-sm font-medium">{feature.text}</span>
                </div>
              );
            })}
          </div>

          {/* Hero Image */}
          <div className="mt-8 animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
            <div className="relative inline-block">
              <img 
                src={heroImage} 
                alt="Agricultural AI Technology - Krishi Doctor analyzing crop health" 
                className="rounded-2xl shadow-2xl mx-auto max-w-full h-auto border-4 border-primary-foreground/20"
              />
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-primary/20 to-transparent pointer-events-none" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
