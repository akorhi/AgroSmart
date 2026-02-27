import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Bug, AlertTriangle, Shield, Leaf, Clock, Thermometer, Droplets, MapPin, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiPost } from "@/lib/api";

interface PestAlert {
  id: string;
  pest: string;
  type: 'pest' | 'disease' | 'weed';
  severity: 'critical' | 'high' | 'medium' | 'low';
  affectedCrops: string[];
  probability: number;
  symptoms: string[];
  preventiveMeasures: string[];
  organicTreatment: string[];
  chemicalTreatment: string[];
  bestSprayTime: string;
  economicImpact: string;
  timeWindow: string;
}

interface PestAlertResult {
  alerts: PestAlert[];
  weatherRiskAnalysis: string;
  overallRiskLevel: 'critical' | 'high' | 'medium' | 'low';
  generalRecommendations: string[];
  monitoringSchedule: string;
  currentWeather: {
    temperature?: number;
    humidity?: number;
    precipitation?: number;
  };
}

const COMMON_CROPS = [
  "Rice", "Wheat", "Cotton", "Sugarcane", "Tomato",
  "Onion", "Potato", "Maize", "Soybean", "Chilli"
];

export const SmartPestAlerts = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PestAlertResult | null>(null);
  const [location, setLocation] = useState("");
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);
  const [customCrop, setCustomCrop] = useState("");
  const { toast } = useToast();

  const addCrop = (crop: string) => {
    if (crop && !selectedCrops.includes(crop)) {
      setSelectedCrops(prev => [...prev, crop]);
      setCustomCrop("");
    }
  };

  const removeCrop = (crop: string) => {
    setSelectedCrops(prev => prev.filter(c => c !== crop));
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Please enter your location manually.",
        variant: "destructive"
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}&localityLanguage=en`
          );
          const data = await response.json();
          setLocation(data.city || data.locality || "Unknown Location");
          toast({
            title: "Location Detected",
            description: `Found: ${data.city || data.locality}`,
          });
        } catch {
          toast({
            title: "Location Error",
            description: "Could not determine location name.",
            variant: "destructive"
          });
        }
      },
      () => {
        toast({
          title: "Location Access Denied",
          description: "Please enter your location manually.",
          variant: "destructive"
        });
      }
    );
  };

  const handleGetAlerts = async () => {
    if (!location || selectedCrops.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please provide location and select at least one crop.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const data = await apiPost<PestAlertResult>('/pest-alerts', { location, crops: selectedCrops });

      setResult(data);
      toast({
        title: "Alerts Generated!",
        description: `Found ${data.alerts?.length || 0} pest/disease alerts for your region.`,
      });
    } catch (err: any) {
      console.error('Error:', err);
      toast({
        title: "Alert Generation Failed",
        description: err.message || "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return "bg-destructive text-destructive-foreground";
      case 'high': return "bg-destructive/80 text-destructive-foreground";
      case 'medium': return "bg-warning text-warning-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'pest': return <Bug className="w-4 h-4" />;
      case 'disease': return <AlertTriangle className="w-4 h-4" />;
      default: return <Leaf className="w-4 h-4" />;
    }
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'critical': return "text-destructive";
      case 'high': return "text-destructive/80";
      case 'medium': return "text-warning";
      default: return "text-success";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Smart Pest & Disease Alerts
          </CardTitle>
          <CardDescription>
            AI-powered pest outbreak predictions based on weather and regional conditions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Location Input */}
          <div className="space-y-2">
            <Label>Your Location</Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g., Pune, Maharashtra"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="flex-1"
              />
              <Button variant="outline" onClick={detectLocation}>
                <MapPin className="w-4 h-4 mr-2" />
                Detect
              </Button>
            </div>
          </div>

          {/* Crop Selection */}
          <div className="space-y-2">
            <Label>Your Crops</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {COMMON_CROPS.map(crop => (
                <Button
                  key={crop}
                  variant={selectedCrops.includes(crop) ? "default" : "outline"}
                  size="sm"
                  onClick={() => selectedCrops.includes(crop) ? removeCrop(crop) : addCrop(crop)}
                >
                  {crop}
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add custom crop..."
                value={customCrop}
                onChange={(e) => setCustomCrop(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCrop(customCrop)}
              />
              <Button variant="outline" onClick={() => addCrop(customCrop)}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Selected Crops Display */}
          {selectedCrops.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedCrops.map(crop => (
                <Badge key={crop} variant="secondary" className="gap-1">
                  {crop}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => removeCrop(crop)} />
                </Badge>
              ))}
            </div>
          )}

          <Button onClick={handleGetAlerts} disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Analyzing Conditions...
              </>
            ) : (
              <>
                <Shield className="w-4 h-4 mr-2" />
                Get Pest Alerts
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          {/* Weather & Risk Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {result.currentWeather?.temperature !== undefined && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <Thermometer className="w-6 h-6 mx-auto mb-2 text-orange-500" />
                  <div className="text-2xl font-bold">{result.currentWeather.temperature}°C</div>
                  <div className="text-xs text-muted-foreground">Temperature</div>
                </CardContent>
              </Card>
            )}
            {result.currentWeather?.humidity !== undefined && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <Droplets className="w-6 h-6 mx-auto mb-2 text-blue-500" />
                  <div className="text-2xl font-bold">{result.currentWeather.humidity}%</div>
                  <div className="text-xs text-muted-foreground">Humidity</div>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="pt-6 text-center">
                <AlertTriangle className={`w-6 h-6 mx-auto mb-2 ${getRiskLevelColor(result.overallRiskLevel)}`} />
                <div className={`text-lg font-bold ${getRiskLevelColor(result.overallRiskLevel)}`}>
                  {result.overallRiskLevel?.toUpperCase()}
                </div>
                <div className="text-xs text-muted-foreground">Risk Level</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <Bug className="w-6 h-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">{result.alerts?.length || 0}</div>
                <div className="text-xs text-muted-foreground">Active Alerts</div>
              </CardContent>
            </Card>
          </div>

          {/* Weather Risk Analysis */}
          {result.weatherRiskAnalysis && (
            <Card className="bg-warning/10 border-warning/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  Weather Risk Analysis
                </h4>
                <p className="text-sm">{result.weatherRiskAnalysis}</p>
              </CardContent>
            </Card>
          )}

          {/* Pest Alerts */}
          {result.alerts && result.alerts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Active Pest & Disease Alerts</h3>
              {result.alerts.map((alert, idx) => (
                <Card key={idx} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        {getTypeIcon(alert.type)}
                        {alert.pest}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{alert.type}</Badge>
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity?.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                    <CardDescription className="flex items-center gap-2">
                      <span>{alert.probability}% probability</span>
                      {alert.timeWindow && (
                        <>
                          <span>•</span>
                          <Clock className="w-3 h-3" />
                          <span>{alert.timeWindow}</span>
                        </>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Affected Crops */}
                    {alert.affectedCrops && alert.affectedCrops.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {alert.affectedCrops.map((crop, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">{crop}</Badge>
                        ))}
                      </div>
                    )}

                    {/* Symptoms */}
                    {alert.symptoms && alert.symptoms.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium mb-1">Symptoms to Watch</h5>
                        <ul className="text-sm space-y-1 text-muted-foreground">
                          {alert.symptoms.map((symptom, i) => (
                            <li key={i}>• {symptom}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Treatments Grid */}
                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Organic Treatment */}
                      {alert.organicTreatment && alert.organicTreatment.length > 0 && (
                        <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                          <h5 className="text-sm font-medium text-success flex items-center gap-2 mb-2">
                            <Leaf className="w-4 h-4" />
                            Organic Treatment
                          </h5>
                          <ul className="text-xs space-y-1">
                            {alert.organicTreatment.map((treatment, i) => (
                              <li key={i}>• {treatment}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Chemical Treatment */}
                      {alert.chemicalTreatment && alert.chemicalTreatment.length > 0 && (
                        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                          <h5 className="text-sm font-medium text-destructive flex items-center gap-2 mb-2">
                            <AlertTriangle className="w-4 h-4" />
                            Chemical Treatment
                          </h5>
                          <ul className="text-xs space-y-1">
                            {alert.chemicalTreatment.map((treatment, i) => (
                              <li key={i}>• {treatment}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Best Spray Time & Economic Impact */}
                    <div className="flex flex-wrap gap-4 text-sm">
                      {alert.bestSprayTime && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-primary" />
                          <span><strong>Best Spray Time:</strong> {alert.bestSprayTime}</span>
                        </div>
                      )}
                      {alert.economicImpact && (
                        <div className="flex items-center gap-2 text-warning">
                          <AlertTriangle className="w-4 h-4" />
                          <span>{alert.economicImpact}</span>
                        </div>
                      )}
                    </div>

                    {/* Preventive Measures */}
                    {alert.preventiveMeasures && alert.preventiveMeasures.length > 0 && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <h5 className="text-sm font-medium flex items-center gap-2 mb-2">
                          <Shield className="w-4 h-4 text-primary" />
                          Preventive Measures
                        </h5>
                        <ul className="text-xs space-y-1">
                          {alert.preventiveMeasures.map((measure, i) => (
                            <li key={i}>• {measure}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* General Recommendations */}
          {result.generalRecommendations && result.generalRecommendations.length > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  General Recommendations
                </h4>
                <ul className="space-y-2">
                  {result.generalRecommendations.map((rec, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Monitoring Schedule */}
          {result.monitoringSchedule && (
            <Card className="bg-accent/10 border-accent/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Monitoring Schedule
                </h4>
                <p className="text-sm text-muted-foreground">{result.monitoringSchedule}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
