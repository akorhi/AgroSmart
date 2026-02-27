import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, TrendingDown, Minus, BarChart3, AlertTriangle, Calendar, IndianRupee, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { apiPost } from "@/lib/api";

interface PricePredictionResult {
  currentPrice: number;
  predictions: {
    month: string;
    predictedPrice: number;
    confidence: number;
    range: { low: number; high: number };
  }[];
  trend: 'bullish' | 'bearish' | 'stable';
  trendPercentage: number;
  factors: {
    factor: string;
    impact: 'positive' | 'negative' | 'neutral';
    description: string;
  }[];
  recommendation: string;
  riskLevel: 'low' | 'medium' | 'high';
  bestTimeToSell: string;
  marketInsights: string;
  historicalPrices: { month: string; price: number }[];
}

const CROPS = [
  "Wheat", "Rice", "Onion", "Potato", "Tomato", 
  "Cotton", "Soybean", "Maize", "Sugarcane", "Chilli"
];

const TIMEFRAMES = [
  { value: "1", label: "1 Month" },
  { value: "3", label: "3 Months" },
  { value: "6", label: "6 Months" }
];

export const PricePrediction = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PricePredictionResult | null>(null);
  const [selectedCrop, setSelectedCrop] = useState("");
  const [timeframe, setTimeframe] = useState("3");
  const { toast } = useToast();

  const handlePredict = async () => {
    if (!selectedCrop) {
      toast({
        title: "Select a Crop",
        description: "Please select a crop to predict prices.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const data = await apiPost<PricePredictionResult>('/price-prediction', {
        crop: selectedCrop,
        timeframe: `${timeframe} months`,
      });

      setResult(data);
      toast({
        title: "Prediction Ready!",
        description: `AI has predicted ${selectedCrop} prices for the next ${timeframe} months.`,
      });
    } catch (err: any) {
      console.error('Error:', err);
      toast({
        title: "Prediction Failed",
        description: err.message || "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'bullish': return <TrendingUp className="w-5 h-5 text-success" />;
      case 'bearish': return <TrendingDown className="w-5 h-5 text-destructive" />;
      default: return <Minus className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'bullish': return "bg-success/20 text-success border-success/30";
      case 'bearish': return "bg-destructive/20 text-destructive border-destructive/30";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return "bg-destructive/20 text-destructive";
      case 'medium': return "bg-warning/20 text-warning";
      default: return "bg-success/20 text-success";
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'positive': return "text-success";
      case 'negative': return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  // Combine historical and predicted data for chart
  const chartData = result ? [
    ...(result.historicalPrices || []).map(p => ({
      month: p.month,
      price: p.price,
      type: 'historical'
    })),
    ...(result.predictions || []).map(p => ({
      month: p.month,
      price: p.predictedPrice,
      low: p.range?.low,
      high: p.range?.high,
      type: 'predicted'
    }))
  ] : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            AI Price Prediction
          </CardTitle>
          <CardDescription>
            Predict future crop prices using machine learning analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                <SelectTrigger>
                  <SelectValue placeholder="Select crop" />
                </SelectTrigger>
                <SelectContent>
                  {CROPS.map(crop => (
                    <SelectItem key={crop} value={crop}>{crop}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger>
                  <SelectValue placeholder="Prediction timeframe" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEFRAMES.map(tf => (
                    <SelectItem key={tf.value} value={tf.value}>{tf.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handlePredict} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Predicting...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4 mr-2" />
                  Predict Prices
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <IndianRupee className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Current Price</span>
                </div>
                <div className="text-2xl font-bold">₹{result.currentPrice}</div>
                <div className="text-xs text-muted-foreground">per quintal</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  {getTrendIcon(result.trend)}
                  <span className="text-sm text-muted-foreground">Trend</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getTrendColor(result.trend)}>
                    {result.trend?.toUpperCase()}
                  </Badge>
                  <span className={`text-sm font-medium ${result.trendPercentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {result.trendPercentage >= 0 ? '+' : ''}{result.trendPercentage}%
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <span className="text-sm text-muted-foreground">Risk Level</span>
                </div>
                <Badge className={getRiskColor(result.riskLevel)}>
                  {result.riskLevel?.toUpperCase()}
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-success" />
                  <span className="text-sm text-muted-foreground">Best Time to Sell</span>
                </div>
                <div className="text-sm font-medium">{result.bestTimeToSell}</div>
              </CardContent>
            </Card>
          </div>

          {/* Price Chart */}
          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Price Forecast Chart</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        formatter={(value: number) => [`₹${value}`, 'Price']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="price" 
                        stroke="hsl(var(--primary))" 
                        fillOpacity={1} 
                        fill="url(#colorPrice)" 
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Factors Analysis */}
          {result.factors && result.factors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Market Factors Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {result.factors.map((factor, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                      <div className={`mt-0.5 ${getImpactColor(factor.impact)}`}>
                        {factor.impact === 'positive' ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : factor.impact === 'negative' ? (
                          <TrendingDown className="w-4 h-4" />
                        ) : (
                          <Minus className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-sm">{factor.factor}</div>
                        <div className="text-xs text-muted-foreground">{factor.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recommendation */}
          {result.recommendation && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-primary" />
                  AI Recommendation
                </h4>
                <p className="text-sm">{result.recommendation}</p>
              </CardContent>
            </Card>
          )}

          {/* Market Insights */}
          {result.marketInsights && (
            <Card className="bg-accent/10 border-accent/20">
              <CardContent className="pt-6">
                <h4 className="font-medium mb-2">Market Insights</h4>
                <p className="text-sm text-muted-foreground">{result.marketInsights}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
