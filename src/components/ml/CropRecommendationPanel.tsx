import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, Sparkles, Leaf, TrendingUp, AlertTriangle, Clock, IndianRupee, Droplets } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiPost } from "@/lib/api";

interface CropRecommendation {
  crop: string;
  confidenceScore: number;
  expectedYield: string;
  profitMargin: string;
  growingDuration: string;
  requiredInputs: string[];
  riskFactors: string[];
  marketDemand: string;
  sustainabilityTips: string[];
  reasoning: string;
}

interface RecommendationResult {
  recommendations: CropRecommendation[];
  generalAdvice: string;
  seasonalTips: string;
}

const SOIL_TYPES = [
  "Alluvial Soil",
  "Black Soil (Regur)",
  "Red Soil",
  "Laterite Soil",
  "Desert Soil",
  "Mountain Soil",
  "Clay Soil",
  "Sandy Loam",
  "Loamy Soil"
];

const SEASONS = [
  "Kharif (Monsoon)",
  "Rabi (Winter)",
  "Zaid (Summer)"
];

const WATER_AVAILABILITY = [
  "Abundant (Canal/River)",
  "Good (Tube Well)",
  "Moderate (Rainfall Dependent)",
  "Limited (Dry Region)"
];

export const CropRecommendation = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [formData, setFormData] = useState({
    soilType: "",
    location: "",
    season: "",
    waterAvailability: "",
    landSize: "",
    currentCrops: "",
    budget: ""
  });
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setResult(null);

    try {
      const data = await apiPost<RecommendationResult>('/crop-recommendation', formData);

      setResult(data);
      toast({
        title: "Recommendations Ready!",
        description: "AI has analyzed your conditions and provided crop suggestions.",
      });
    } catch (err: any) {
      console.error('Error:', err);
      toast({
        title: "Analysis Failed",
        description: err.message || "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return "bg-success text-success-foreground";
    if (score >= 60) return "bg-warning text-warning-foreground";
    return "bg-muted text-muted-foreground";
  };

  const getDemandColor = (demand: string) => {
    switch (demand?.toLowerCase()) {
      case 'high': return "bg-success/20 text-success border-success/30";
      case 'medium': return "bg-warning/20 text-warning border-warning/30";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Crop Recommendation System
          </CardTitle>
          <CardDescription>
            Get personalized crop suggestions based on your soil, weather, and market conditions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="soilType">Soil Type</Label>
                <Select value={formData.soilType} onValueChange={(v) => setFormData(p => ({ ...p, soilType: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select soil type" />
                  </SelectTrigger>
                  <SelectContent>
                    {SOIL_TYPES.map(soil => (
                      <SelectItem key={soil} value={soil}>{soil}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location/District</Label>
                <Input
                  id="location"
                  placeholder="e.g., Nashik, Maharashtra"
                  value={formData.location}
                  onChange={(e) => setFormData(p => ({ ...p, location: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="season">Growing Season</Label>
                <Select value={formData.season} onValueChange={(v) => setFormData(p => ({ ...p, season: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select season" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEASONS.map(season => (
                      <SelectItem key={season} value={season}>{season}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="water">Water Availability</Label>
                <Select value={formData.waterAvailability} onValueChange={(v) => setFormData(p => ({ ...p, waterAvailability: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select water source" />
                  </SelectTrigger>
                  <SelectContent>
                    {WATER_AVAILABILITY.map(water => (
                      <SelectItem key={water} value={water}>{water}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="landSize">Land Size (Acres)</Label>
                <Input
                  id="landSize"
                  type="number"
                  placeholder="e.g., 5"
                  value={formData.landSize}
                  onChange={(e) => setFormData(p => ({ ...p, landSize: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget">Budget (₹)</Label>
                <Input
                  id="budget"
                  type="number"
                  placeholder="e.g., 50000"
                  value={formData.budget}
                  onChange={(e) => setFormData(p => ({ ...p, budget: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentCrops">Previous/Current Crops (for rotation)</Label>
              <Input
                id="currentCrops"
                placeholder="e.g., Rice, Wheat"
                value={formData.currentCrops}
                onChange={(e) => setFormData(p => ({ ...p, currentCrops: e.target.value }))}
              />
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing Conditions...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Get AI Recommendations
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          {result.generalAdvice && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <p className="text-sm">{result.generalAdvice}</p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4">
            {result.recommendations?.map((rec, idx) => (
              <Card key={idx} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Leaf className="w-5 h-5 text-primary" />
                      {rec.crop}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge className={getDemandColor(rec.marketDemand)}>
                        {rec.marketDemand} Demand
                      </Badge>
                      <Badge className={getConfidenceColor(rec.confidenceScore)}>
                        {rec.confidenceScore}% Match
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={rec.confidenceScore} className="h-2" />
                  
                  <p className="text-sm text-muted-foreground">{rec.reasoning}</p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <TrendingUp className="w-4 h-4 text-success" />
                      <div className="text-xs">
                        <div className="text-muted-foreground">Yield</div>
                        <div className="font-medium">{rec.expectedYield}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <IndianRupee className="w-4 h-4 text-primary" />
                      <div className="text-xs">
                        <div className="text-muted-foreground">Profit</div>
                        <div className="font-medium">{rec.profitMargin}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <Clock className="w-4 h-4 text-blue-500" />
                      <div className="text-xs">
                        <div className="text-muted-foreground">Duration</div>
                        <div className="font-medium">{rec.growingDuration}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <Droplets className="w-4 h-4 text-teal-500" />
                      <div className="text-xs">
                        <div className="text-muted-foreground">Water</div>
                        <div className="font-medium">As per region</div>
                      </div>
                    </div>
                  </div>

                  {rec.riskFactors && rec.riskFactors.length > 0 && (
                    <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-warning" />
                        <span className="text-sm font-medium text-warning">Risk Factors</span>
                      </div>
                      <ul className="text-xs space-y-1">
                        {rec.riskFactors.map((risk, i) => (
                          <li key={i} className="text-muted-foreground">• {risk}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {rec.sustainabilityTips && rec.sustainabilityTips.length > 0 && (
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Leaf className="w-4 h-4 text-success" />
                        <span className="text-sm font-medium text-success">Sustainability Tips</span>
                      </div>
                      <ul className="text-xs space-y-1">
                        {rec.sustainabilityTips.map((tip, i) => (
                          <li key={i} className="text-muted-foreground">• {tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {result.seasonalTips && (
            <Card className="bg-accent/10 border-accent/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Seasonal Tips
                </h4>
                <p className="text-sm text-muted-foreground">{result.seasonalTips}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
