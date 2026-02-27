import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Bug, ArrowRight, Sparkles } from "lucide-react";

interface Pest {
  id: string;
  name: string;
  crops: string[];
  severity: 'High' | 'Medium' | 'Low';
  season: string;
  description: string;
  symptomsPrompt: string;
}

const pests: Pest[] = [
  {
    id: "bollworm",
    name: "Bollworm",
    crops: ["Cotton", "Tomato", "Chilli"],
    severity: "High",
    season: "Kharif",
    description: "Attacks fruiting parts of crops, causing significant yield loss",
    symptomsPrompt: "Cotton crop: round holes in squares/bolls, larvae inside fruiting bodies, dropping buds, and black frass near entry holes."
  },
  {
    id: "aphids",
    name: "Aphids",
    crops: ["Wheat", "Mustard", "Pea"],
    severity: "Medium",
    season: "Rabi",
    description: "Small insects that suck plant juices and transmit viruses",
    symptomsPrompt: "Leaves are curling and sticky with honeydew, clusters of tiny soft insects on underside, and weak yellowing new growth."
  },
  {
    id: "stem-borer",
    name: "Stem Borer",
    crops: ["Rice", "Sugarcane"],
    severity: "High",
    season: "Kharif",
    description: "Larvae bore into stems causing deadhearts and whiteheads",
    symptomsPrompt: "Rice field shows deadhearts in vegetative stage and whiteheads in panicles, with bore holes near stem nodes."
  },
  {
    id: "leaf-miner",
    name: "Leaf Miner",
    crops: ["Tomato", "Bean", "Cucumber"],
    severity: "Medium",
    season: "All seasons",
    description: "Creates tunnels in leaves affecting photosynthesis",
    symptomsPrompt: "Leaves have winding white tunnels and blotches, photosynthesis reduced, and young leaves are drying early."
  },
  {
    id: "whitefly",
    name: "Whitefly",
    crops: ["Cotton", "Tomato", "Okra"],
    severity: "High",
    season: "All seasons",
    description: "Causes yellowing of leaves and transmits viral diseases",
    symptomsPrompt: "Tiny white insects fly when disturbed, leaves turning yellow, sticky deposits present, and possible viral curling symptoms."
  },
  {
    id: "thrips",
    name: "Thrips",
    crops: ["Onion", "Chilli", "Cotton"],
    severity: "Medium",
    season: "Summer",
    description: "Tiny insects causing silvering of leaves and stunted growth",
    symptomsPrompt: "Silvery streaks on leaves, leaf edges curling, tiny fast-moving insects present, and overall stunted plant growth."
  }
];

export const CommonPests = () => {
  const { toast } = useToast();

  const handlePestClick = (pest: Pest) => {
    window.dispatchEvent(
      new CustomEvent("agrosmart:pest-selected", {
        detail: {
          pestName: pest.name,
          symptomsPrompt: pest.symptomsPrompt,
        },
      }),
    );

    toast({
      title: `${pest.name} selected`,
      description: `Symptoms are added in Crop Doctor. Review and run diagnosis.`,
    });
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case "High":
        return "bg-destructive/10 text-destructive border-destructive/20";
      case "Medium":
        return "bg-warning/10 text-warning border-warning/20";
      case "Low":
        return "bg-success/10 text-success border-success/20";
      default:
        return "bg-warning/10 text-warning border-warning/20";
    }
  };

  return (
    <section className="py-16 lg:py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6">
            <Bug className="w-4 h-4" />
            Pest Database
          </div>
          
          <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4">
            Common <span className="text-primary">Pests & Diseases</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            <Sparkles className="w-4 h-4 inline-block mr-1 text-accent" />
            <strong>Tip:</strong> Click on any pest to auto-fill symptoms and get instant AI diagnosis
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {pests.map((pest, index) => (
            <Card 
              key={pest.id}
              className="p-6 hover:shadow-xl transition-all duration-300 cursor-pointer group border border-border hover:border-primary/30 hover:-translate-y-1 bg-card animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
              onClick={() => handlePestClick(pest)}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <Bug className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-lg font-display font-semibold text-foreground group-hover:text-primary transition-colors">
                      {pest.name}
                    </h3>
                  </div>
                  <Badge className={`${getSeverityStyles(pest.severity)} border`}>
                    {pest.severity}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {pest.crops.map((crop) => (
                      <span 
                        key={crop} 
                        className="text-xs px-2 py-1 bg-secondary rounded-full text-secondary-foreground"
                      >
                        {crop}
                      </span>
                    ))}
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="font-medium">Season:</span>
                    <span>{pest.season}</span>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed">
                  {pest.description}
                </p>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-sm text-primary font-medium">Get instant diagnosis</span>
                  <ArrowRight className="w-4 h-4 text-primary group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
