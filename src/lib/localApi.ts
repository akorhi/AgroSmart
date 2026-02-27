type AnyObj = Record<string, any>;
type LocalProfile = {
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  location: string | null;
  farm_size_ha: number | null;
  primary_crops: string[] | null;
  farming_type: string | null;
  irrigation_type: string | null;
  preferred_language: string;
  notification_preferences: {
    pest_alerts: boolean;
    weather_alerts: boolean;
    price_alerts: boolean;
    email_notifications: boolean;
  };
};

const LS_USERS = "agrosmart_local_users";
const LS_SESSION = "agrosmart_local_session";
const LS_PROFILE_PREFIX = "agrosmart_local_profile_";
const LS_ANALYTICS_PREFIX = "agrosmart_local_analytics_";
const LS_NOTIF_PREFIX = "agrosmart_local_notifications_";

function nowIso() {
  return new Date().toISOString();
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function enc(s: string) {
  return btoa(unescape(encodeURIComponent(s)));
}

function getUsers() {
  return readJson<Array<{ id: number; email: string; password_hash: string; created_at: string }>>(LS_USERS, []);
}

function saveUsers(users: Array<{ id: number; email: string; password_hash: string; created_at: string }>) {
  writeJson(LS_USERS, users);
}

function issueTokens(user: { id: number; email: string }) {
  const token = `local.${enc(`${user.id}:${user.email}:${Date.now()}`)}`;
  const refresh_token = `local_refresh.${enc(`${user.id}:${user.email}:${Date.now()}:refresh`)}`;
  writeJson(LS_SESSION, { token, refresh_token, user_id: user.id, email: user.email });
  return { token, refresh_token };
}

function currentSession() {
  return readJson<{ token: string; refresh_token?: string; user_id: number; email: string } | null>(LS_SESSION, null);
}

function getUserById(id: number) {
  return getUsers().find((u) => u.id === id) || null;
}

function ensureProfile(userId: number, displayName = "") {
  const key = `${LS_PROFILE_PREFIX}${userId}`;
  const existing = readJson<AnyObj | null>(key, null);
  if (!existing) {
    writeJson(key, {
      display_name: displayName || "",
      avatar_url: null,
      bio: null,
      phone: null,
      location: null,
      farm_size_ha: null,
      primary_crops: null,
      farming_type: null,
      irrigation_type: null,
      preferred_language: "en",
      notification_preferences: {
        pest_alerts: true,
        weather_alerts: true,
        price_alerts: true,
        email_notifications: false,
      },
    });
  }
}

function getProfile(userId: number) {
  ensureProfile(userId);
  return readJson<LocalProfile>(`${LS_PROFILE_PREFIX}${userId}`, {
    display_name: "",
    avatar_url: null,
    bio: null,
    phone: null,
    location: null,
    farm_size_ha: null,
    primary_crops: null,
    farming_type: null,
    irrigation_type: null,
    preferred_language: "en",
    notification_preferences: {
      pest_alerts: true,
      weather_alerts: true,
      price_alerts: true,
      email_notifications: false,
    },
  });
}

function saveProfile(userId: number, value: AnyObj) {
  ensureProfile(userId);
  writeJson(`${LS_PROFILE_PREFIX}${userId}`, value);
}

function getAnalytics(userId: number) {
  const key = `${LS_ANALYTICS_PREFIX}${userId}`;
  const existing = readJson<AnyObj | null>(key, null);
  if (!existing) {
    writeJson(key, {
      queries_count: 0,
      last_active: nowIso(),
      village: "",
      district: "",
      state: "",
    });
  }
  return readJson<AnyObj>(key, {});
}

function saveAnalytics(userId: number, value: AnyObj) {
  writeJson(`${LS_ANALYTICS_PREFIX}${userId}`, value);
}

function getNotifications(userId: number) {
  return readJson<Array<AnyObj>>(`${LS_NOTIF_PREFIX}${userId}`, [
    {
      id: 1,
      title: "Welcome to AgroSmart",
      message: "Local mode is active because backend is unavailable.",
      type: "info",
      is_read: 0,
      link: "/dashboard",
      created_at: nowIso(),
    },
  ]);
}

function saveNotifications(userId: number, list: Array<AnyObj>) {
  writeJson(`${LS_NOTIF_PREFIX}${userId}`, list);
}

function requireSession() {
  const session = currentSession();
  if (!session) throw new Error("Missing authorization token");
  const user = getUserById(session.user_id);
  if (!user) throw new Error("User not found");
  return { session, user };
}

function pseudoFromText(text: string) {
  return [...text].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
}

function buildLocalWeather(location: string) {
  const seed = pseudoFromText(location || "default");
  const baseTemp = 22 + (seed % 11);
  const humidity = 45 + (seed % 45);
  const wind = 6 + (seed % 20);
  const code = seed % 4 === 0 ? 0 : seed % 4 === 1 ? 2 : 61;

  const dailyMax: number[] = [];
  const dailyMin: number[] = [];
  const dailyCode: number[] = [];
  const precipitation: number[] = [];
  const uv: number[] = [];
  const sunrise: string[] = [];
  const sunset: string[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const max = baseTemp + ((i % 3) - 1) * 2;
    const min = max - (6 + (i % 3));
    dailyMax.push(max);
    dailyMin.push(min);
    dailyCode.push(i % 3 === 0 ? code : i % 3 === 1 ? 2 : 61);
    precipitation.push(i % 3 === 2 ? 4 + (seed % 4) : 0);
    uv.push(5 + (i % 4));
    sunrise.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 6, 20).toISOString());
    sunset.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 5).toISOString());
  }

  return {
    location: location || "Your Location",
    current: {
      temperature_2m: baseTemp,
      apparent_temperature: baseTemp - 1,
      relative_humidity_2m: humidity,
      weather_code: code,
      wind_speed_10m: wind,
      wind_direction_10m: 140,
      precipitation: precipitation[0],
    },
    daily: {
      weather_code: dailyCode,
      temperature_2m_max: dailyMax,
      temperature_2m_min: dailyMin,
      precipitation_sum: precipitation,
      uv_index_max: uv,
      sunrise,
      sunset,
    },
    farmingTips: [
      {
        title: "Irrigation Timing",
        description: "Water early morning and avoid over-irrigation if rainfall is expected.",
        priority: "High",
      },
      {
        title: "Pest Monitoring",
        description: "Scout leaves every 2 days, especially after humid weather.",
        priority: "Medium",
      },
      {
        title: "Field Planning",
        description: "Use low-wind hours for spraying and fertilizer application.",
        priority: "Low",
      },
    ],
  };
}

export function handleLocalApi(path: string, method: string, body: any): any {
  if (path === "/auth/signup" && method === "POST") {
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const displayName = String(body?.display_name || "");
    if (password.length < 8) throw new Error("Password must be at least 8 characters");
    const users = getUsers();
    if (users.some((u) => u.email === email)) throw new Error("Email already registered");
    const user = { id: Date.now(), email, password_hash: enc(password), created_at: nowIso() };
    users.push(user);
    saveUsers(users);
    ensureProfile(user.id, displayName);
    const { token, refresh_token } = issueTokens({ id: user.id, email: user.email });
    return { token, refresh_token, user: { id: user.id, email: user.email, created_at: user.created_at, display_name: displayName } };
  }

  if (path === "/auth/login" && method === "POST") {
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const user = getUsers().find((u) => u.email === email);
    if (!user || user.password_hash !== enc(password)) throw new Error("Invalid email or password");
    const { token, refresh_token } = issueTokens({ id: user.id, email: user.email });
    return { token, refresh_token, user: { id: user.id, email: user.email, created_at: user.created_at } };
  }

  if (path === "/auth/refresh" && method === "POST") {
    const session = currentSession();
    if (!session || !session.refresh_token) throw new Error("Missing refresh token");
    const requestRefreshToken = String(body?.refresh_token || "").trim();
    if (!requestRefreshToken || requestRefreshToken !== session.refresh_token) throw new Error("Invalid refresh token");
    const user = getUserById(session.user_id);
    if (!user) throw new Error("User not found");
    const { token, refresh_token } = issueTokens({ id: user.id, email: user.email });
    return { token, refresh_token };
  }

  if (path === "/auth/logout" && method === "POST") {
    localStorage.removeItem(LS_SESSION);
    return { message: "Signed out" };
  }

  if (path === "/auth/me" && method === "GET") {
    const { user } = requireSession();
    const profile = getProfile(user.id);
    return { user: { id: user.id, email: user.email, created_at: user.created_at, display_name: profile.display_name || null } };
  }

  if (path === "/auth/change-password" && method === "POST") {
    const { user } = requireSession();
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) throw new Error("User not found");
    if (users[idx].password_hash !== enc(String(body?.currentPassword || ""))) throw new Error("Current password is incorrect");
    users[idx].password_hash = enc(String(body?.newPassword || ""));
    saveUsers(users);
    return { message: "Password changed successfully" };
  }

  if (path === "/profile" && method === "GET") {
    const { user } = requireSession();
    return { profile: getProfile(user.id) };
  }

  if (path === "/profile" && method === "PUT") {
    const { user } = requireSession();
    saveProfile(user.id, body || {});
    return { message: "Profile updated" };
  }

  if (path === "/dashboard" && method === "GET") {
    const { user } = requireSession();
    const p = getProfile(user.id);
    const a = getAnalytics(user.id);
    return {
      user: { email: user.email, display_name: p.display_name || null, created_at: user.created_at },
      stats: {
        queriesCount: a.queries_count || 0,
        lastActive: a.last_active || nowIso(),
        location: a.district || a.state || a.village || null,
      },
    };
  }

  if (path === "/analytics/page-view" && method === "POST") {
    const { user } = requireSession();
    const a = getAnalytics(user.id);
    a.last_active = nowIso();
    saveAnalytics(user.id, a);
    return { ok: true };
  }

  if (path === "/analytics/location" && method === "POST") {
    const { user } = requireSession();
    const a = getAnalytics(user.id);
    a.village = body?.village || "";
    a.district = body?.district || "";
    a.state = body?.state || "";
    a.last_active = nowIso();
    saveAnalytics(user.id, a);
    return { ok: true };
  }

  if (path === "/analytics/location" && method === "GET") {
    const { user } = requireSession();
    const a = getAnalytics(user.id);
    return { location: { village: a.village || null, district: a.district || null, state: a.state || null } };
  }

  if (path === "/analytics/increment-query" && method === "POST") {
    const { user } = requireSession();
    const a = getAnalytics(user.id);
    a.queries_count = (a.queries_count || 0) + 1;
    a.last_active = nowIso();
    saveAnalytics(user.id, a);
    return { ok: true };
  }

  if (path === "/app-statistics" && method === "GET") {
    return {
      stats: [
        { stat_key: "farmers_empowered", stat_value: "1,250+", stat_title: "Farmers Empowered", stat_subtitle: "Actively using AgroSmart tools", display_order: 1 },
        { stat_key: "villages_covered", stat_value: "180+", stat_title: "Villages Covered", stat_subtitle: "Across multiple agricultural zones", display_order: 2 },
        { stat_key: "queries_answered", stat_value: "15,000+", stat_title: "Queries Answered", stat_subtitle: "AI-guided farming support", display_order: 3 },
        { stat_key: "yield_improvement", stat_value: "18%", stat_title: "Avg Yield Improvement", stat_subtitle: "By better planning and diagnosis", display_order: 4 },
      ],
    };
  }

  if (path === "/weather-insights" && method === "POST") {
    return buildLocalWeather(String(body?.location || "Your Location"));
  }

  if (path === "/crop-recommendation" && method === "POST") {
    return {
      recommendations: [
        {
          crop: "Wheat",
          confidenceScore: 84,
          expectedYield: "18-22 quintal/acre",
          profitMargin: "22-30%",
          growingDuration: "110-130 days",
          requiredInputs: ["Certified seeds", "Balanced fertilizer", "Irrigation schedule"],
          riskFactors: ["Delayed rainfall", "Aphid attack"],
          marketDemand: "High",
          sustainabilityTips: ["Use crop rotation", "Add organic compost"],
          reasoning: "Good compatibility with your climate and water profile.",
        },
        {
          crop: "Maize",
          confidenceScore: 78,
          expectedYield: "16-22 quintal/acre",
          profitMargin: "18-24%",
          growingDuration: "95-120 days",
          requiredInputs: ["Hybrid seeds", "NPK plan", "Weed control"],
          riskFactors: ["Stem borer", "Heat stress"],
          marketDemand: "Medium",
          sustainabilityTips: ["Mulching", "Drip irrigation"],
          reasoning: "Stable performance and moderate market demand.",
        },
      ],
      generalAdvice: "Split land between top 2 crops to reduce risk.",
      seasonalTips: "Align sowing with local rainfall start.",
    };
  }

  if (path === "/price-prediction" && method === "POST") {
    return {
      currentPrice: 2200,
      predictions: [
        { month: "Next", predictedPrice: 2280, confidence: 82, range: { low: 2140, high: 2390 } },
        { month: "Month+2", predictedPrice: 2335, confidence: 78, range: { low: 2200, high: 2460 } },
        { month: "Month+3", predictedPrice: 2380, confidence: 74, range: { low: 2240, high: 2500 } },
      ],
      trend: "bullish",
      trendPercentage: 8.2,
      factors: [
        { factor: "Seasonal demand", impact: "positive", description: "Procurement demand is expected to rise." },
        { factor: "Weather uncertainty", impact: "negative", description: "Rainfall volatility may affect arrivals." },
      ],
      recommendation: "Sell in batches over the next 2-3 weeks.",
      riskLevel: "medium",
      bestTimeToSell: "Month+2",
      marketInsights: "Track mandi arrivals and compare local trader quotes.",
      historicalPrices: [
        { month: "Jul", price: 2100 },
        { month: "Aug", price: 2150 },
        { month: "Sep", price: 2200 },
        { month: "Oct", price: 2180 },
        { month: "Nov", price: 2250 },
        { month: "Dec", price: 2300 },
      ],
    };
  }

  if (path === "/pest-alerts" && method === "POST") {
    const crops = Array.isArray(body?.crops) && body.crops.length > 0 ? body.crops : ["Rice"];
    return {
      alerts: crops.slice(0, 3).map((crop: string, i: number) => ({
        id: `local-alert-${i + 1}`,
        pest: crop.toLowerCase() === "rice" ? "Stem Borer" : "Whitefly",
        type: "pest",
        severity: i === 0 ? "high" : "medium",
        affectedCrops: [crop],
        probability: 72 - i * 8,
        symptoms: ["Leaf damage", "Reduced growth"],
        preventiveMeasures: ["Field scouting", "Trap setup", "Balanced fertilizer use"],
        organicTreatment: ["Neem oil spray", "Biocontrol agents"],
        chemicalTreatment: ["Use recommended pesticide if threshold exceeded"],
        bestSprayTime: "Early morning or evening",
        economicImpact: "Possible 10-15% yield loss if untreated",
        timeWindow: "Next 7-10 days",
      })),
      weatherRiskAnalysis: "Humidity and moderate temperatures may increase pest activity.",
      overallRiskLevel: "medium",
      generalRecommendations: ["Inspect field every 2 days", "Use integrated pest management"],
      monitoringSchedule: "Twice weekly",
      currentWeather: { temperature: 29, humidity: 70, precipitation: 0 },
    };
  }

  if (path === "/diagnose-plant-disease" && method === "POST") {
    if (body?.image) {
      return {
        diagnosis:
          "Image diagnosis needs live backend ML and is currently offline.\n\n" +
          "Do this to enable accurate image analysis:\n" +
          "- Run: npm run dev:full\n" +
          "- Confirm backend health: http://127.0.0.1:8000/api/health\n\n" +
          "For now, you can use 'Describe Symptoms' for text-based guidance.",
      };
    }
    const text = String(body?.description || "").toLowerCase();
    const likelyWhitefly =
      text.includes("white") ||
      text.includes("sticky") ||
      text.includes("yellow") ||
      text.includes("curl");
    const likelyFungal =
      text.includes("spot") ||
      text.includes("fung") ||
      text.includes("powder") ||
      text.includes("mildew");
    const diagnosis = likelyWhitefly
      ? "Likely Issue: Whitefly infestation with possible secondary viral stress.\n\nImmediate Action:\n- Install yellow sticky traps and inspect leaf undersides.\n- Spray neem-based formulation in low-wind evening hours.\n- Remove heavily infected leaves and maintain field hygiene.\n\nFollow-up:\n- Recheck in 3-5 days; escalate to local extension support if spread increases."
      : likelyFungal
        ? "Likely Issue: Early fungal leaf disease (moderate severity).\n\nImmediate Action:\n- Remove affected leaves and improve airflow.\n- Avoid late-evening irrigation and leaf wetness.\n- Apply suitable fungicidal/biological spray as per crop guidance.\n\nFollow-up:\n- Monitor progression every 2-3 days."
        : "Likely Issue: General crop stress with possible pest/disease onset.\n\nImmediate Action:\n- Check soil moisture and avoid over/under irrigation.\n- Scout for pests under leaves and on new shoots.\n- Use integrated pest management and balanced nutrition.\n\nFollow-up:\n- Track changes for 3-5 days and seek field diagnosis if symptoms worsen.";
    return { diagnosis };
  }

  if (path === "/diagnose-soil" && method === "POST") {
    if (body?.image) {
      return {
        diagnosis:
          "Soil image analysis needs live backend ML and is currently offline.\n\n" +
          "Do this to enable accurate analysis:\n" +
          "- Run: npm run dev:full\n" +
          "- Confirm backend health: http://127.0.0.1:8000/api/health\n\n" +
          "You can still use text-based soil description mode.",
      };
    }
    const text = String(body?.description || "").toLowerCase();
    const lowOrganicMatter = text.includes("pale") || text.includes("hard") || text.includes("crust");
    const drainageIssue = text.includes("water") || text.includes("sticky") || text.includes("clay");
    const diagnosis = drainageIssue
      ? "Likely Soil Condition: Poor drainage / compaction risk.\n\nRecommendations:\n- Improve drainage channels and avoid standing water.\n- Add organic matter (compost/FYM) to improve structure.\n- Avoid field operations when soil is very wet."
      : lowOrganicMatter
        ? "Likely Soil Condition: Low organic matter and reduced biological activity.\n\nRecommendations:\n- Apply compost or well-decomposed FYM.\n- Use mulching and cover crops to restore structure.\n- Schedule soil testing for NPK and micronutrients."
        : "Likely Soil Condition: Moderate fertility with standard management needs.\n\nRecommendations:\n- Continue balanced nutrient plan.\n- Monitor moisture and avoid compaction.\n- Test soil periodically for precise fertilizer planning.";
    return { diagnosis };
  }

  if (path === "/notifications" && method === "GET") {
    const { user } = requireSession();
    return { notifications: getNotifications(user.id) };
  }

  if (path === "/notifications/read-all" && method === "PATCH") {
    const { user } = requireSession();
    const list = getNotifications(user.id).map((n) => ({ ...n, is_read: 1 }));
    saveNotifications(user.id, list);
    return { ok: true };
  }

  if (path === "/notifications" && method === "DELETE") {
    const { user } = requireSession();
    saveNotifications(user.id, []);
    return { ok: true };
  }

  const notifReadMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (notifReadMatch && method === "PATCH") {
    const { user } = requireSession();
    const id = Number(notifReadMatch[1]);
    const list = getNotifications(user.id).map((n) => (n.id === id ? { ...n, is_read: 1 } : n));
    saveNotifications(user.id, list);
    return { ok: true };
  }

  const notifDelMatch = path.match(/^\/notifications\/(\d+)$/);
  if (notifDelMatch && method === "DELETE") {
    const { user } = requireSession();
    const id = Number(notifDelMatch[1]);
    const list = getNotifications(user.id).filter((n) => n.id !== id);
    saveNotifications(user.id, list);
    return { ok: true };
  }

  throw new Error("Local fallback not implemented for this endpoint");
}
