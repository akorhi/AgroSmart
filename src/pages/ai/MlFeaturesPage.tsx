import { useMemo, useState } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { usePageTracking } from "@/hooks/useAnalytics";
import { apiGet, apiPost } from "@/lib/api";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Brain,
  Calculator,
  CalendarDays,
  Camera,
  Droplets,
  Languages,
  LineChart,
  Radar,
  Sparkles,
  Sprout,
  Volume2,
} from "lucide-react";

type DiseaseResponse = {
  crop: string;
  disease: string;
  severity: string;
  confidence: number;
  gradcam_heatmap: string;
  advisory?: string;
  evaluation: Record<string, number | string>;
};

type ForecastPoint = { day: number; predicted_price: number; lower_ci: number; upper_ci: number };

type ForecastResponse = {
  crop: string;
  model: string;
  forecast_days: number;
  forecast: ForecastPoint[];
  evaluation: Record<string, number>;
};

type YieldResponse = {
  crop: string;
  predicted_yield_t_ha: number;
  predicted_total_tons: number;
  feature_importance: Record<string, number>;
  top_factors: { feature: string; importance: number }[];
  recommendations: string[];
  evaluation: Record<string, number>;
};

type RiskResponse = {
  crop: string;
  location: string;
  pest_risk_score: number;
  pest_risk_level: string;
  market_risk_score: number;
  market_risk_level: string;
  actions: string[];
};

type NDVIResponse = {
  ndvi_health_score: number;
  zones: {
    stressed_pct: number;
    moderate_pct: number;
    healthy_pct: number;
  };
  ndvi_overlay: string;
};

type VoiceResponse = {
  language: string;
  response_text: string;
  tts_text: string;
  intent: string;
};

type AdminResponse = {
  overview: Record<string, number>;
  model_usage: Array<{ model_name: string; runs: number; avg_latency: number }>;
  evaluation_snapshot: Record<string, number>;
};

type IrrigationResponse = {
  recommended_mm_next_5_days: number;
  total_liters_for_farm: number;
  schedule: Array<{ day: string; water_liters: number }>;
  method_suggestion: string;
};

type HarvestResponse = {
  recommended_harvest_day: string;
  harvest_confidence_score: number;
  daily_scores: Array<{ day: string; score: number; rain_mm: number }>;
};

type ProfitResponse = {
  gross_revenue_inr: number;
  total_cost_inr: number;
  net_profit_inr: number;
  roi_pct: number;
  breakeven_price_per_quintal: number;
};

const MLFeatures = () => {
  usePageTracking();
  const { toast } = useToast();

  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const [diseaseImage, setDiseaseImage] = useState("");
  const [diseaseCrop, setDiseaseCrop] = useState("Tomato");
  const [diseaseResult, setDiseaseResult] = useState<DiseaseResponse | null>(null);

  const [forecastCrop, setForecastCrop] = useState("Wheat");
  const [forecastHistory, setForecastHistory] = useState("2900,3000,2950,3050,3100,3150,3180,3220,3200,3250");
  const [forecastResult, setForecastResult] = useState<ForecastResponse | null>(null);

  const [yieldForm, setYieldForm] = useState({
    crop: "Wheat",
    area_ha: 2,
    rainfall_mm: 760,
    temperature_c: 28,
    humidity_pct: 64,
    soil_ph: 6.8,
    nitrogen: 45,
    phosphorus: 25,
    potassium: 35,
    irrigation_score: 0.75,
    seed_quality_score: 0.82,
    pest_pressure: 0.25,
  });
  const [yieldResult, setYieldResult] = useState<YieldResponse | null>(null);

  const [riskForm, setRiskForm] = useState({
    crop: "Tomato",
    location: "Pune",
    temperature_c: 30,
    humidity_pct: 70,
    rainfall_mm: 5,
    wind_kmph: 8,
    pest_reports_last_week: 3,
    market_volatility: 0.18,
  });
  const [riskResult, setRiskResult] = useState<RiskResponse | null>(null);

  const [ndviImage, setNdviImage] = useState("");
  const [ndviResult, setNdviResult] = useState<NDVIResponse | null>(null);

  const [voiceQuery, setVoiceQuery] = useState("My tomato leaves are curling and yellow. What should I do today?");
  const [voiceLanguage, setVoiceLanguage] = useState("en");
  const [voiceResult, setVoiceResult] = useState<VoiceResponse | null>(null);

  const [adminResult, setAdminResult] = useState<AdminResponse | null>(null);

  const [irrigationForm, setIrrigationForm] = useState({
    crop: "Wheat",
    growth_stage: "Vegetative",
    area_ha: 1.5,
    soil_moisture_pct: 36,
    temperature_c: 31,
    humidity_pct: 60,
    rainfall_forecast_mm: 2,
  });
  const [irrigationResult, setIrrigationResult] = useState<IrrigationResponse | null>(null);

  const [harvestForm, setHarvestForm] = useState({
    crop: "Wheat",
    days_to_maturity: 6,
    rain_next_7_days_mm: "0,0,2,4,1,0,0",
    market_trend_pct: 1.5,
  });
  const [harvestResult, setHarvestResult] = useState<HarvestResponse | null>(null);

  const [profitForm, setProfitForm] = useState({
    crop: "Wheat",
    area_ha: 1.8,
    expected_yield_t_ha: 3.6,
    market_price_per_quintal: 3000,
    input_cost_inr: 62000,
    labour_cost_inr: 21000,
  });
  const [profitResult, setProfitResult] = useState<ProfitResponse | null>(null);

  const setBusy = (key: string, value: boolean) => setLoading((prev) => ({ ...prev, [key]: value }));

  const readFileAsDataUri = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const runDisease = async () => {
    if (!diseaseImage) {
      toast({ title: "Image required", description: "Upload a crop image first.", variant: "destructive" });
      return;
    }
    setBusy("disease", true);
    try {
      const data = await apiPost<DiseaseResponse>("/advanced/disease-detection", { image: diseaseImage, crop: diseaseCrop });
      setDiseaseResult(data);
    } catch (error: any) {
      toast({ title: "Disease detection failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("disease", false);
    }
  };

  const runForecast = async () => {
    setBusy("forecast", true);
    try {
      const history = forecastHistory
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((v) => Number.isFinite(v) && v > 0);
      const data = await apiPost<ForecastResponse>("/advanced/market-forecast", { crop: forecastCrop, history, days: 7 });
      setForecastResult(data);
    } catch (error: any) {
      toast({ title: "Forecast failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("forecast", false);
    }
  };

  const runYield = async () => {
    setBusy("yield", true);
    try {
      const data = await apiPost<YieldResponse>("/advanced/yield-prediction", yieldForm);
      setYieldResult(data);
    } catch (error: any) {
      toast({ title: "Yield prediction failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("yield", false);
    }
  };

  const runRisk = async () => {
    setBusy("risk", true);
    try {
      const data = await apiPost<RiskResponse>("/advanced/risk-prediction", riskForm);
      setRiskResult(data);
    } catch (error: any) {
      toast({ title: "Risk prediction failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("risk", false);
    }
  };

  const runNDVI = async () => {
    if (!ndviImage) {
      toast({ title: "Image required", description: "Upload field image for NDVI simulation.", variant: "destructive" });
      return;
    }
    setBusy("ndvi", true);
    try {
      const data = await apiPost<NDVIResponse>("/advanced/ndvi-simulation", { image: ndviImage });
      setNdviResult(data);
    } catch (error: any) {
      toast({ title: "NDVI failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("ndvi", false);
    }
  };

  const runVoiceAssistant = async () => {
    setBusy("voice", true);
    try {
      const data = await apiPost<VoiceResponse>(
        "/advanced/voice-assistant",
        { query: voiceQuery, language: voiceLanguage, farmer_profile: { crop: riskForm.crop, location: riskForm.location } },
      );
      setVoiceResult(data);
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(data.tts_text);
        utterance.lang = voiceLanguage === "hi" ? "hi-IN" : voiceLanguage === "mr" ? "mr-IN" : "en-IN";
        window.speechSynthesis.speak(utterance);
      }
    } catch (error: any) {
      toast({ title: "Voice assistant failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("voice", false);
    }
  };

  const runAdmin = async () => {
    setBusy("admin", true);
    try {
      const data = await apiGet<AdminResponse>("/advanced/admin/analytics", true);
      setAdminResult(data);
    } catch (error: any) {
      toast({ title: "Admin access", description: error.message || "Admin only endpoint.", variant: "destructive" });
    } finally {
      setBusy("admin", false);
    }
  };

  const runIrrigation = async () => {
    setBusy("irrigation", true);
    try {
      const data = await apiPost<IrrigationResponse>("/advanced/irrigation-plan", irrigationForm);
      setIrrigationResult(data);
    } catch (error: any) {
      toast({ title: "Irrigation plan failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("irrigation", false);
    }
  };

  const runHarvest = async () => {
    setBusy("harvest", true);
    try {
      const rain_next_7_days_mm = harvestForm.rain_next_7_days_mm
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((v) => Number.isFinite(v) && v >= 0)
        .slice(0, 7);
      const data = await apiPost<HarvestResponse>(
        "/advanced/harvest-window",
        { ...harvestForm, rain_next_7_days_mm },
      );
      setHarvestResult(data);
    } catch (error: any) {
      toast({ title: "Harvest recommender failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("harvest", false);
    }
  };

  const runProfit = async () => {
    setBusy("profit", true);
    try {
      const data = await apiPost<ProfitResponse>("/advanced/profit-simulation", profitForm);
      setProfitResult(data);
    } catch (error: any) {
      toast({ title: "Profit simulation failed", description: error.message || "Try again.", variant: "destructive" });
    } finally {
      setBusy("profit", false);
    }
  };

  const sortedImportance = useMemo(() => {
    if (!yieldResult) return [] as Array<{ feature: string; score: number }>;
    return Object.entries(yieldResult.feature_importance)
      .map(([feature, score]) => ({ feature, score }))
      .sort((a, b) => b.score - a.score);
  }, [yieldResult]);

  return (
    <div className="app-page">
      <Header />
      <main className="app-main">
        <SectionHeader
          icon={Brain}
          badge="AI Decision Support"
          title="Advanced Agricultural Intelligence"
          description="Disease diagnostics, market forecasting, yield analytics, risk scoring, NDVI simulation, and multilingual voice advisory."
        />

        <div className="mx-auto mb-6 grid max-w-6xl gap-4 md:grid-cols-3">
          <Card className="border border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-primary"><Sparkles className="h-4 w-4" />Smart Model Stack</div>
              <p className="text-sm text-muted-foreground">Severity scoring, forecasting, risk signals, and explainability in one workflow.</p>
            </CardContent>
          </Card>
          <Card className="border border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-primary"><Bot className="h-4 w-4" />Farmer-ready Outputs</div>
              <p className="text-sm text-muted-foreground">Simple recommendations, confidence values, and practical next actions.</p>
            </CardContent>
          </Card>
          <Card className="border border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-primary"><Activity className="h-4 w-4" />Research Metrics</div>
              <p className="text-sm text-muted-foreground">Module-level evaluation metrics for project demo and research documentation.</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="disease" className="mx-auto max-w-6xl">
          <div className="mb-4 overflow-x-auto pb-2">
            <TabsList className="flex min-w-max h-auto gap-2 bg-transparent">
            <TabsTrigger value="disease" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Camera className="h-4 w-4" />Disease</TabsTrigger>
            <TabsTrigger value="forecast" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><LineChart className="h-4 w-4" />Forecast</TabsTrigger>
            <TabsTrigger value="yield" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Sprout className="h-4 w-4" />Yield</TabsTrigger>
            <TabsTrigger value="risk" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><AlertTriangle className="h-4 w-4" />Risk</TabsTrigger>
            <TabsTrigger value="irrigation" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Droplets className="h-4 w-4" />Irrigation</TabsTrigger>
            <TabsTrigger value="harvest" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><CalendarDays className="h-4 w-4" />Harvest</TabsTrigger>
            <TabsTrigger value="profit" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Calculator className="h-4 w-4" />Profit</TabsTrigger>
            <TabsTrigger value="ndvi" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Radar className="h-4 w-4" />NDVI</TabsTrigger>
            <TabsTrigger value="voice" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Languages className="h-4 w-4" />Voice</TabsTrigger>
            <TabsTrigger value="admin" className="gap-2 border data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><BarChart3 className="h-4 w-4" />Admin</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="disease" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Disease Detection + Severity + Grad-CAM</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Crop</Label>
                    <Input value={diseaseCrop} onChange={(e) => setDiseaseCrop(e.target.value)} />
                  </div>
                  <div>
                    <Label>Crop Image</Label>
                    <Input type="file" accept="image/*" onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setDiseaseImage(await readFileAsDataUri(f));
                    }} />
                  </div>
                </div>
                <Button onClick={runDisease} disabled={!!loading.disease}>{loading.disease ? "Analyzing..." : "Run Disease Analysis"}</Button>

                {diseaseResult && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge>{diseaseResult.disease}</Badge>
                      <Badge variant="secondary">Severity: {diseaseResult.severity}</Badge>
                      <Badge variant="outline">Confidence: {(diseaseResult.confidence * 100).toFixed(1)}%</Badge>
                    </div>
                    <img src={diseaseResult.gradcam_heatmap} alt="Grad-CAM heatmap" className="max-h-80 rounded-xl border" />
                    {diseaseResult.advisory && (
                      <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">{diseaseResult.advisory}</p>
                    )}
                    <p className="text-sm text-muted-foreground">Evaluation: {Object.entries(diseaseResult.evaluation).map(([k,v]) => `${k}: ${v}`).join(" | ")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="forecast" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>LSTM-based 7-Day Market Forecast</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Crop</Label>
                    <Input value={forecastCrop} onChange={(e) => setForecastCrop(e.target.value)} />
                  </div>
                  <div>
                    <Label>History (comma separated)</Label>
                    <Input value={forecastHistory} onChange={(e) => setForecastHistory(e.target.value)} />
                  </div>
                </div>
                <Button onClick={runForecast} disabled={!!loading.forecast}>{loading.forecast ? "Forecasting..." : "Generate 7-Day Forecast"}</Button>
                {forecastResult && (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-3">
                      {forecastResult.forecast.map((f) => (
                        <Card key={f.day}><CardContent className="p-3"><p className="font-semibold">Day {f.day}</p><p>₹{f.predicted_price.toFixed(0)}</p><p className="text-xs text-muted-foreground">CI: {f.lower_ci.toFixed(0)} - {f.upper_ci.toFixed(0)}</p></CardContent></Card>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground">Metrics: {Object.entries(forecastResult.evaluation).map(([k, v]) => `${k}: ${v}`).join(" | ")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="yield" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Crop Yield Regression + Explainable AI</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(yieldForm).map(([k, v]) => (
                    <div key={k}>
                      <Label>{k}</Label>
                      <Input
                        value={String(v)}
                        onChange={(e) => setYieldForm((prev) => ({ ...prev, [k]: k === "crop" ? e.target.value : Number(e.target.value) }))}
                      />
                    </div>
                  ))}
                </div>
                <Button onClick={runYield} disabled={!!loading.yield}>{loading.yield ? "Predicting..." : "Predict Yield"}</Button>
                {yieldResult && (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Yield / ha</p><p className="text-2xl font-bold">{yieldResult.predicted_yield_t_ha} t/ha</p></CardContent></Card>
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Yield</p><p className="text-2xl font-bold">{yieldResult.predicted_total_tons} tons</p></CardContent></Card>
                    </div>
                    <Card>
                      <CardContent className="p-4 space-y-2">
                        <p className="font-semibold">Feature Importance</p>
                        {sortedImportance.map((f) => (
                          <div key={f.feature}>
                            <div className="flex justify-between text-sm"><span>{f.feature}</span><span>{(f.score * 100).toFixed(1)}%</span></div>
                            <div className="h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${Math.max(4, f.score * 100)}%` }} /></div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="risk" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Pest + Market Risk Prediction</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(riskForm).map(([k, v]) => (
                    <div key={k}>
                      <Label>{k}</Label>
                      <Input value={String(v)} onChange={(e) => setRiskForm((prev) => ({ ...prev, [k]: typeof v === "string" ? e.target.value : Number(e.target.value) }))} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <Button onClick={runRisk} disabled={!!loading.risk}>{loading.risk ? "Scoring..." : "Run Risk Prediction"}</Button>
                  <Button variant="outline" onClick={async () => {
                    try {
                      await apiPost("/advanced/alerts/generate", { location: riskForm.location, crops: [riskForm.crop] }, true);
                      toast({ title: "Alerts triggered", description: "Smart alerts generated (admin only)." });
                    } catch (e: any) {
                      toast({ title: "Alert generation", description: e.message || "Admin only endpoint.", variant: "destructive" });
                    }
                  }}>Trigger Smart Alerts</Button>
                </div>
                {riskResult && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Pest Risk</p><p className="text-2xl font-bold">{riskResult.pest_risk_score}% ({riskResult.pest_risk_level})</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Market Risk</p><p className="text-2xl font-bold">{riskResult.market_risk_score}% ({riskResult.market_risk_level})</p></CardContent></Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="irrigation" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Smart Irrigation Planner</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(irrigationForm).map(([k, v]) => (
                    <div key={k}>
                      <Label>{k}</Label>
                      <Input
                        value={String(v)}
                        onChange={(e) => setIrrigationForm((prev) => ({ ...prev, [k]: typeof v === "string" ? e.target.value : Number(e.target.value) }))}
                      />
                    </div>
                  ))}
                </div>
                <Button onClick={runIrrigation} disabled={!!loading.irrigation}>
                  {loading.irrigation ? "Planning..." : "Generate Irrigation Plan"}
                </Button>
                {irrigationResult && (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Water Need (5 days)</p><p className="text-2xl font-bold">{irrigationResult.recommended_mm_next_5_days} mm</p></CardContent></Card>
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total Water Volume</p><p className="text-2xl font-bold">{irrigationResult.total_liters_for_farm.toLocaleString()} L</p></CardContent></Card>
                    </div>
                    <Card>
                      <CardContent className="p-4 space-y-2">
                        <p className="font-semibold">Irrigation Schedule</p>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                          {irrigationResult.schedule.map((d) => (
                            <div key={d.day} className="rounded-lg border bg-background p-3">
                              <p className="text-sm font-medium">{d.day}</p>
                              <p className="text-sm text-muted-foreground">{d.water_liters.toLocaleString()} L</p>
                            </div>
                          ))}
                        </div>
                        <p className="text-sm text-muted-foreground">{irrigationResult.method_suggestion}</p>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="harvest" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Harvest Window Recommender</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(harvestForm).map(([k, v]) => (
                    <div key={k}>
                      <Label>{k}</Label>
                      <Input
                        value={String(v)}
                        onChange={(e) => setHarvestForm((prev) => ({ ...prev, [k]: k === "crop" || k === "rain_next_7_days_mm" ? e.target.value : Number(e.target.value) }))}
                      />
                    </div>
                  ))}
                </div>
                <Button onClick={runHarvest} disabled={!!loading.harvest}>
                  {loading.harvest ? "Analyzing..." : "Recommend Harvest Day"}
                </Button>
                {harvestResult && (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Best Harvest Day</p><p className="text-2xl font-bold">{harvestResult.recommended_harvest_day}</p></CardContent></Card>
                      <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Confidence</p><p className="text-2xl font-bold">{(harvestResult.harvest_confidence_score * 100).toFixed(1)}%</p></CardContent></Card>
                    </div>
                    <Card>
                      <CardContent className="p-4">
                        <p className="mb-2 font-semibold">7-Day Scorecard</p>
                        <div className="space-y-2">
                          {harvestResult.daily_scores.map((d) => (
                            <div key={d.day} className="grid grid-cols-3 items-center gap-3 rounded-lg border p-2 text-sm">
                              <span className="font-medium">{d.day}</span>
                              <span>Rain: {d.rain_mm} mm</span>
                              <span>Score: {d.score}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profit" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Profit Simulator</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(profitForm).map(([k, v]) => (
                    <div key={k}>
                      <Label>{k}</Label>
                      <Input
                        value={String(v)}
                        onChange={(e) => setProfitForm((prev) => ({ ...prev, [k]: k === "crop" ? e.target.value : Number(e.target.value) }))}
                      />
                    </div>
                  ))}
                </div>
                <Button onClick={runProfit} disabled={!!loading.profit}>
                  {loading.profit ? "Simulating..." : "Run Profit Simulation"}
                </Button>
                {profitResult && (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
                    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Gross Revenue</p><p className="text-xl font-bold">₹{profitResult.gross_revenue_inr.toLocaleString()}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Cost</p><p className="text-xl font-bold">₹{profitResult.total_cost_inr.toLocaleString()}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Net Profit</p><p className="text-xl font-bold">₹{profitResult.net_profit_inr.toLocaleString()}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">ROI</p><p className="text-xl font-bold">{profitResult.roi_pct.toFixed(1)}%</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Breakeven Price</p><p className="text-xl font-bold">₹{profitResult.breakeven_price_per_quintal.toLocaleString()}/qtl</p></CardContent></Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ndvi" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>NDVI-based Crop Health Simulation</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Input type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setNdviImage(await readFileAsDataUri(f));
                }} />
                <Button onClick={runNDVI} disabled={!!loading.ndvi}>{loading.ndvi ? "Simulating..." : "Run NDVI Simulation"}</Button>
                {ndviResult && (
                  <div className="space-y-2">
                    <p className="font-semibold">Health Score: {ndviResult.ndvi_health_score}%</p>
                    <p className="text-sm text-muted-foreground">Zones: Healthy {ndviResult.zones.healthy_pct}% | Moderate {ndviResult.zones.moderate_pct}% | Stressed {ndviResult.zones.stressed_pct}%</p>
                    <img src={ndviResult.ndvi_overlay} alt="NDVI Overlay" className="max-h-96 rounded-xl border" />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="voice" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Voice-Enabled Multilingual AI Assistant</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Language (en/hi/mr/ta/te)</Label>
                    <Input value={voiceLanguage} onChange={(e) => setVoiceLanguage(e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <Button className="w-full gap-2" onClick={runVoiceAssistant} disabled={!!loading.voice}><Volume2 className="h-4 w-4" />{loading.voice ? "Processing..." : "Speak Advisory"}</Button>
                  </div>
                </div>
                <Textarea value={voiceQuery} onChange={(e) => setVoiceQuery(e.target.value)} rows={4} />
                {voiceResult && (
                  <Card className="bg-primary/5 border-primary/20"><CardContent className="p-4"><p className="font-medium">{voiceResult.response_text}</p><p className="text-xs text-muted-foreground mt-2">Intent: {voiceResult.intent}</p></CardContent></Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="admin" className="space-y-4">
            <Card className="border border-primary/20 shadow-md">
              <CardHeader><CardTitle>Admin Analytics Dashboard</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Button className="gap-2" onClick={runAdmin} disabled={!!loading.admin}><Activity className="h-4 w-4" />{loading.admin ? "Loading..." : "Load Admin Analytics"}</Button>
                {adminResult && (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-3">
                      {Object.entries(adminResult.overview).map(([k, v]) => (
                        <Card key={k}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{k}</p><p className="text-2xl font-bold">{v}</p></CardContent></Card>
                      ))}
                    </div>
                    <Card>
                      <CardContent className="p-4">
                        <p className="font-semibold mb-2">Model Usage</p>
                        <div className="space-y-2">
                          {adminResult.model_usage.map((m) => (
                            <div key={m.model_name} className="flex justify-between text-sm border-b pb-1">
                              <span>{m.model_name}</span>
                              <span>{m.runs} runs | {m.avg_latency?.toFixed?.(1)} ms</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                    <p className="text-sm text-muted-foreground">Eval Snapshot: {Object.entries(adminResult.evaluation_snapshot).map(([k, v]) => `${k}: ${v}`).join(" | ")}</p>
                  </div>
                )}
                {!adminResult && <p className="text-sm text-muted-foreground">Admin-only analytics. Set admin email in backend env: AGROSMART_ADMIN_EMAILS.</p>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mx-auto mt-8 max-w-6xl border border-primary/20 bg-primary/5">
          <CardContent className="p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground mb-1">Research-ready metrics included</p>
            <p>
              Each module returns evaluation metrics (F1/precision/recall, MAPE/RMSE, R2/MAE), explainability outputs, and logged model runs for reporting and paper documentation.
            </p>
          </CardContent>
        </Card>
      </main>
      <MobileNav />
    </div>
  );
};

export default MLFeatures;
