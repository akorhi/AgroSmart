import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiPost } from "@/lib/api";
import {
  Cloud,
  Sun,
  CloudRain,
  Droplets,
  Wind,
  Sunrise,
  Sunset,
  MapPin,
  Search,
  Loader2,
  Thermometer,
  Sparkles,
  RefreshCw,
  CloudSun,
  Umbrella,
  Navigation,
} from "lucide-react";

type WeatherPayload = {
  location: string;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily: {
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
  farmingTips: { title: string; description: string; priority: "High" | "Medium" | "Low" }[];
};

const POPULAR_LOCATIONS = [
  "Pune",
  "Nashik",
  "Bengaluru",
  "Hyderabad",
  "Mumbai",
  "Delhi",
  "Patna",
  "Chandigarh",
];

const LS_KEY = "agrosmart_recent_weather_locations";

const Weather = () => {
  const [location, setLocation] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoDetecting, setAutoDetecting] = useState(true);
  const [geoDenied, setGeoDenied] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherPayload | null>(null);
  const [recentLocations, setRecentLocations] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      try {
        setRecentLocations(JSON.parse(saved));
      } catch {
        setRecentLocations([]);
      }
    }
    detectLocation();
  }, []);

  const saveRecent = (loc: string) => {
    const normalized = loc.trim();
    if (!normalized) return;
    const next = [normalized, ...recentLocations.filter((x) => x.toLowerCase() !== normalized.toLowerCase())].slice(0, 6);
    setRecentLocations(next);
    localStorage.setItem(LS_KEY, JSON.stringify(next));
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setAutoDetecting(false);
      setGeoDenied(true);
      toast({ title: "Location unavailable", description: "Please search location manually." });
      return;
    }

    setAutoDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          const detectedLocation = data.address?.city || data.address?.town || data.address?.village || data.display_name;

          setLocation(detectedLocation);
          setGeoDenied(false);
          setAutoDetecting(false);
          await fetchWeatherForLocation(detectedLocation);
        } catch {
          setAutoDetecting(false);
          setGeoDenied(true);
          toast({ title: "Location detection failed", description: "Please search location manually." });
        }
      },
      () => {
        setAutoDetecting(false);
        setGeoDenied(true);
        toast({ title: "Location access denied", description: "Please search location manually." });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  const fetchWeatherForLocation = async (loc: string) => {
    if (!loc.trim()) return;

    setLoading(true);
    try {
      const data = await apiPost<WeatherPayload>("/weather-insights", { location: loc });
      setWeatherData(data);
      setLocation(data.location);
      saveRecent(data.location);
      toast({ title: "Weather Updated", description: `Showing weather for ${data.location}` });
    } catch {
      toast({ title: "Error", description: "Failed to fetch weather data. Please try another location.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (code: number) => {
    if (code === 0) return Sun;
    if (code <= 3) return CloudSun;
    if (code >= 50 && code <= 99) return CloudRain;
    return Cloud;
  };

  const getWeatherDescription = (code: number) => {
    const descriptions: Record<number, string> = {
      0: "Clear sky",
      1: "Mainly clear",
      2: "Partly cloudy",
      3: "Overcast",
      45: "Foggy",
      48: "Foggy",
      51: "Light drizzle",
      61: "Light rain",
      80: "Rain showers",
      95: "Thunderstorm",
    };
    return descriptions[code] || "Partly cloudy";
  };

  const handleSearch = async () => {
    const searchTerm = searchLocation.trim() || location;
    if (!searchTerm) {
      toast({ title: "Location required", description: "Please enter a location.", variant: "destructive" });
      return;
    }
    setSearchLocation("");
    await fetchWeatherForLocation(searchTerm);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  const forecast = useMemo(() => {
    if (!weatherData?.daily) return [];
    return weatherData.daily.temperature_2m_max.slice(0, 7).map((temp, idx) => {
      const date = new Date();
      date.setDate(date.getDate() + idx);
      const dayName = idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : date.toLocaleDateString("en-US", { weekday: "short" });
      return {
        day: dayName,
        high: Math.round(temp),
        low: Math.round(weatherData.daily.temperature_2m_min[idx]),
        condition: getWeatherDescription(weatherData.daily.weather_code[idx]),
        icon: getWeatherIcon(weatherData.daily.weather_code[idx]),
        precipitation: weatherData.daily.precipitation_sum?.[idx] || 0,
      };
    });
  }, [weatherData]);

  return (
    <div className="app-page">
      <Header />

      <main className="app-main">
        <div className="max-w-6xl mx-auto">
          <SectionHeader
            icon={Cloud}
            badge="Live Forecast"
            title="Weather Insights"
            description="Search any city for weather and farming recommendations."
          />

          <Card className="p-6 mb-6 shadow-lg border border-primary/20 bg-card/95 backdrop-blur-sm">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto w-full">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Enter city or location..."
                    className="pl-10 h-12 text-base rounded-xl border"
                    disabled={loading}
                  />
                </div>
                <Button onClick={handleSearch} className="h-12 px-6 gap-2 rounded-xl" disabled={loading || autoDetecting}>
                  {loading || autoDetecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                  {autoDetecting ? "Detecting..." : "Search"}
                </Button>
                <Button variant="outline" onClick={detectLocation} className="h-12 px-4 rounded-xl" disabled={loading || autoDetecting}>
                  <Navigation className={`w-5 h-5 ${autoDetecting ? "animate-spin" : ""}`} />
                </Button>
              </div>

              <div className="flex flex-wrap gap-2 justify-center pt-1">
                {POPULAR_LOCATIONS.map((city) => (
                  <Button key={city} variant="outline" size="sm" className="rounded-full" onClick={() => fetchWeatherForLocation(city)} disabled={loading}>
                    {city}
                  </Button>
                ))}
              </div>

              {recentLocations.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center pt-1">
                  <span className="text-xs text-muted-foreground self-center">Recent:</span>
                  {recentLocations.map((city) => (
                    <Button key={city} variant="ghost" size="sm" className="rounded-full text-primary" onClick={() => fetchWeatherForLocation(city)} disabled={loading}>
                      {city}
                    </Button>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
                Tip: If browser location is blocked, search by city name directly. Weather and recommendations still work.
              </div>
            </div>
          </Card>

          {!weatherData && (
            <Card className="p-10 border border-dashed border-primary/25 text-center bg-card/70">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
                <Cloud className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold text-foreground mb-2">No Weather Data Yet</h3>
              <p className="text-muted-foreground max-w-xl mx-auto mb-5">
                Search a city name or use location detection to view current weather, 7-day forecast, and AI farming tips.
              </p>
              {geoDenied && (
                <p className="text-sm text-destructive mb-4">
                  Location permission is blocked in browser. Please search manually.
                </p>
              )}
              <div className="flex gap-3 justify-center flex-wrap">
                <Button onClick={() => fetchWeatherForLocation("Pune")}>Try Pune</Button>
                <Button variant="outline" onClick={detectLocation}>Use My Location</Button>
              </div>
            </Card>
          )}

          {weatherData && (
            <>
              <Card className="p-8 mb-8 shadow-xl border border-primary/20 overflow-hidden relative">
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-foreground">{location}</h2>
                      <p className="text-sm text-muted-foreground">
                        {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="text-center lg:text-left">
                      <div className="flex items-center justify-center lg:justify-start gap-6 mb-4">
                        {(() => {
                          const IconComponent = getWeatherIcon(weatherData.current.weather_code);
                          return (
                            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary to-teal flex items-center justify-center shadow-lg">
                              <IconComponent className="w-12 h-12 text-white" />
                            </div>
                          );
                        })()}
                        <div>
                          <div className="text-5xl md:text-6xl font-bold text-foreground">{Math.round(weatherData.current.temperature_2m)}°</div>
                          <div className="text-lg text-muted-foreground">{getWeatherDescription(weatherData.current.weather_code)}</div>
                          <div className="text-sm text-muted-foreground mt-1">Feels like {Math.round(weatherData.current.apparent_temperature)}°C</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                        <div className="flex items-center gap-2 mb-2"><Droplets className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">Humidity</span></div>
                        <div className="text-2xl font-bold text-foreground">{weatherData.current.relative_humidity_2m}%</div>
                      </div>
                      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                        <div className="flex items-center gap-2 mb-2"><Wind className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">Wind</span></div>
                        <div className="text-2xl font-bold text-foreground">{Math.round(weatherData.current.wind_speed_10m)} km/h</div>
                      </div>
                      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                        <div className="flex items-center gap-2 mb-2"><Sun className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">UV Index</span></div>
                        <div className="text-2xl font-bold text-foreground">{weatherData.daily.uv_index_max[0]}</div>
                      </div>
                      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                        <div className="flex items-center gap-2 mb-2"><Umbrella className="w-5 h-5 text-primary" /><span className="text-sm text-muted-foreground">Rain</span></div>
                        <div className="text-2xl font-bold text-foreground">{weatherData.daily.precipitation_sum?.[0] || 0} mm</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-border">
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-primary/10 border border-primary/20">
                      <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center"><Sunrise className="w-6 h-6 text-white" /></div>
                      <div>
                        <div className="text-sm text-muted-foreground">Sunrise</div>
                        <div className="text-xl font-bold text-foreground">{new Date(weatherData.daily.sunrise[0]).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-primary/10 border border-primary/20">
                      <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center"><Sunset className="w-6 h-6 text-white" /></div>
                      <div>
                        <div className="text-sm text-muted-foreground">Sunset</div>
                        <div className="text-xl font-bold text-foreground">{new Date(weatherData.daily.sunset[0]).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="p-6 shadow-lg border border-primary/20">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><Thermometer className="w-5 h-5 text-primary" /></div>
                    <h2 className="text-xl font-semibold text-foreground">7-Day Forecast</h2>
                  </div>
                  <div className="space-y-3">
                    {forecast.map((day, index) => {
                      const IconComponent = day.icon;
                      return (
                        <div key={index} className={`flex items-center justify-between p-4 rounded-xl border ${index === 0 ? "bg-primary/10 border-primary/20" : "bg-muted/50 border-border/50"}`}>
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-background flex items-center justify-center">
                              <IconComponent className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <div className="font-semibold text-foreground">{day.day}</div>
                              <div className="text-sm text-muted-foreground">{day.condition}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-foreground">{day.high}° / <span className="text-muted-foreground">{day.low}°</span></div>
                            {day.precipitation > 0 && (
                              <div className="text-xs text-primary flex items-center gap-1 justify-end"><Droplets className="w-3 h-3" />{day.precipitation}mm</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-6 shadow-lg border border-primary/20">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><Sparkles className="w-5 h-5 text-primary" /></div>
                    <h2 className="text-xl font-semibold text-foreground">Farming Recommendations</h2>
                  </div>
                  <div className="space-y-4">
                    {weatherData.farmingTips?.map((tip, index) => (
                      <div key={index} className="p-4 rounded-xl border border-border/60 bg-card">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-foreground">{tip.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${tip.priority === "High" ? "bg-red-100 text-red-700" : tip.priority === "Medium" ? "bg-yellow-100 text-yellow-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {tip.priority}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">{tip.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </main>

      <MobileNav />
    </div>
  );
};

export default Weather;
