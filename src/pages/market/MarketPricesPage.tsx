import { useCallback, useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  BarChart3,
  ArrowUpDown,
  Leaf,
  Apple,
  Wheat,
  CircleDot,
  Sparkles,
  RefreshCw,
  MapPin,
  Clock,
  Info,
  X,
  AlertTriangle,
} from "lucide-react";
import { usePageTracking } from "@/hooks/useAnalytics";

type CropPrice = {
  name: string;
  price: string;
  priceValue: number;
  unit: string;
  change: number;
  market: string;
  lastUpdated: string;
  image: string;
  emoji: string;
  category: "grain" | "vegetable" | "fruit" | "spice" | "pulse" | "cash";
  wikiTitle: string;
  hasPrice: boolean;
  source: "Live" | "Indicative";
};

type CsvRow = {
  date: string;
  market: string;
  commodity: string;
  unit: string;
  modalPrice: number;
};

type SortOption = "name" | "price-high" | "price-low" | "change-high" | "change-low";
type CategoryFilter = "all" | "grain" | "vegetable" | "fruit" | "spice" | "pulse" | "cash";

const CATEGORIES = [
  { value: "all", label: "All Crops", icon: Sparkles },
  { value: "grain", label: "Grains", icon: Wheat },
  { value: "vegetable", label: "Vegetables", icon: Leaf },
  { value: "fruit", label: "Fruits", icon: Apple },
  { value: "spice", label: "Spices", icon: CircleDot },
  { value: "pulse", label: "Pulses", icon: CircleDot },
  { value: "cash", label: "Cash Crops", icon: BarChart3 },
] as const;

const COMMODITY_META: Record<
  string,
  { emoji: string; category: CropPrice["category"]; wikiTitle: string }
> = {
  apple: { emoji: "🍎", category: "fruit", wikiTitle: "Apple" },
  banana: { emoji: "🍌", category: "fruit", wikiTitle: "Banana" },
  mango: { emoji: "🥭", category: "fruit", wikiTitle: "Mango" },
  orange: { emoji: "🍊", category: "fruit", wikiTitle: "Orange_(fruit)" },
  grapes: { emoji: "🍇", category: "fruit", wikiTitle: "Grape" },
  papaya: { emoji: "🧡", category: "fruit", wikiTitle: "Papaya" },
  pomegranate: { emoji: "❤️", category: "fruit", wikiTitle: "Pomegranate" },
  guava: { emoji: "🟢", category: "fruit", wikiTitle: "Guava" },
  pineapple: { emoji: "🍍", category: "fruit", wikiTitle: "Pineapple" },
  watermelon: { emoji: "🍉", category: "fruit", wikiTitle: "Watermelon" },
  muskmelon: { emoji: "🍈", category: "fruit", wikiTitle: "Cucumis_melo" },
  lemon: { emoji: "🍋", category: "fruit", wikiTitle: "Lemon" },
  coconut: { emoji: "🥥", category: "fruit", wikiTitle: "Coconut" },

  rice: { emoji: "🍚", category: "grain", wikiTitle: "Rice" },
  wheat: { emoji: "🌾", category: "grain", wikiTitle: "Wheat" },
  maize: { emoji: "🌽", category: "grain", wikiTitle: "Maize" },
  barley: { emoji: "🌾", category: "grain", wikiTitle: "Barley" },
  jowar: { emoji: "🌾", category: "grain", wikiTitle: "Sorghum" },
  bajra: { emoji: "🌾", category: "grain", wikiTitle: "Pearl_millet" },
  ragi: { emoji: "🌾", category: "grain", wikiTitle: "Finger_millet" },
  millet: { emoji: "🌾", category: "grain", wikiTitle: "Millet" },

  tomato: { emoji: "🍅", category: "vegetable", wikiTitle: "Tomato" },
  potato: { emoji: "🥔", category: "vegetable", wikiTitle: "Potato" },
  onion: { emoji: "🧅", category: "vegetable", wikiTitle: "Onion" },
  cabbage: { emoji: "🥬", category: "vegetable", wikiTitle: "Cabbage" },
  cauliflower: { emoji: "🥦", category: "vegetable", wikiTitle: "Cauliflower" },
  carrot: { emoji: "🥕", category: "vegetable", wikiTitle: "Carrot" },
  cucumber: { emoji: "🥒", category: "vegetable", wikiTitle: "Cucumber" },
  pumpkin: { emoji: "🎃", category: "vegetable", wikiTitle: "Pumpkin" },
  spinach: { emoji: "🥬", category: "vegetable", wikiTitle: "Spinach" },
  peas: { emoji: "🫛", category: "vegetable", wikiTitle: "Pea" },
  bottlegourd: { emoji: "🥒", category: "vegetable", wikiTitle: "Calabash" },
  ridgegourd: { emoji: "🥒", category: "vegetable", wikiTitle: "Luffa_acutangula" },
  radish: { emoji: "🥕", category: "vegetable", wikiTitle: "Radish" },
  beetroot: { emoji: "🟣", category: "vegetable", wikiTitle: "Beetroot" },
  beans: { emoji: "🫛", category: "vegetable", wikiTitle: "Bean" },
  bittergourd: { emoji: "🥒", category: "vegetable", wikiTitle: "Momordica_charantia" },
  brinjal: { emoji: "🍆", category: "vegetable", wikiTitle: "Eggplant" },
  drumstick: { emoji: "🥬", category: "vegetable", wikiTitle: "Moringa_oleifera" },
  ladyfinger: { emoji: "🥒", category: "vegetable", wikiTitle: "Okra" },

  chilli: { emoji: "🌶️", category: "spice", wikiTitle: "Chili_pepper" },
  greenchilli: { emoji: "🌶️", category: "spice", wikiTitle: "Chili_pepper" },
  garlic: { emoji: "🧄", category: "spice", wikiTitle: "Garlic" },
  ginger: { emoji: "🫚", category: "spice", wikiTitle: "Ginger" },
  turmeric: { emoji: "🟡", category: "spice", wikiTitle: "Turmeric" },
  pepper: { emoji: "🌶️", category: "spice", wikiTitle: "Black_pepper" },
  coriander: { emoji: "🌿", category: "spice", wikiTitle: "Coriander" },
  cumin: { emoji: "🌿", category: "spice", wikiTitle: "Cumin" },
  cardamom: { emoji: "🌿", category: "spice", wikiTitle: "Cardamom" },
  clove: { emoji: "🌿", category: "spice", wikiTitle: "Clove" },
  fenugreek: { emoji: "🌿", category: "spice", wikiTitle: "Fenugreek" },

  groundnut: { emoji: "🥜", category: "pulse", wikiTitle: "Peanut" },
  soybean: { emoji: "🫘", category: "pulse", wikiTitle: "Soybean" },
  chickpea: { emoji: "🫘", category: "pulse", wikiTitle: "Chickpea" },
  lentil: { emoji: "🫘", category: "pulse", wikiTitle: "Lentil" },
  blackgram: { emoji: "🫘", category: "pulse", wikiTitle: "Vigna_mungo" },
  greengram: { emoji: "🫘", category: "pulse", wikiTitle: "Mung_bean" },
  pigeonpea: { emoji: "🫘", category: "pulse", wikiTitle: "Pigeon_pea" },

  cotton: { emoji: "🧶", category: "cash", wikiTitle: "Cotton" },
  tea: { emoji: "🍵", category: "cash", wikiTitle: "Tea" },
  coffee: { emoji: "☕", category: "cash", wikiTitle: "Coffee" },
  sugarcane: { emoji: "🎋", category: "cash", wikiTitle: "Sugarcane" },
  mustard: { emoji: "🌼", category: "cash", wikiTitle: "Mustard_plant" },
  sesame: { emoji: "🌾", category: "cash", wikiTitle: "Sesame" },
  sunflower: { emoji: "🌻", category: "cash", wikiTitle: "Sunflower" },
  jute: { emoji: "🧵", category: "cash", wikiTitle: "Jute" },
  rubber: { emoji: "🌳", category: "cash", wikiTitle: "Natural_rubber" },
  tobacco: { emoji: "🍂", category: "cash", wikiTitle: "Tobacco" },
};

const DEFAULT_META = {
  emoji: "🌱",
  category: "cash" as CropPrice["category"],
  wikiTitle: "Crop",
};

const INDICATIVE_PRICE_OVERRIDES: Record<string, { value: number; unit: string }> = {
  mango: { value: 4200, unit: "Quintal" },
  orange: { value: 3600, unit: "Quintal" },
  grapes: { value: 5000, unit: "Quintal" },
  papaya: { value: 2600, unit: "Quintal" },
  pomegranate: { value: 7000, unit: "Quintal" },
  guava: { value: 2800, unit: "Quintal" },
  pineapple: { value: 3400, unit: "Quintal" },
  watermelon: { value: 1800, unit: "Quintal" },
  muskmelon: { value: 2200, unit: "Quintal" },
  lemon: { value: 6000, unit: "Quintal" },
  maize: { value: 2300, unit: "Quintal" },
  barley: { value: 2500, unit: "Quintal" },
  jowar: { value: 2900, unit: "Quintal" },
  bajra: { value: 2600, unit: "Quintal" },
  ragi: { value: 3400, unit: "Quintal" },
  millet: { value: 3000, unit: "Quintal" },
  cucumber: { value: 2100, unit: "Quintal" },
  pumpkin: { value: 1700, unit: "Quintal" },
  spinach: { value: 1500, unit: "Quintal" },
  peas: { value: 3200, unit: "Quintal" },
  bottlegourd: { value: 1800, unit: "Quintal" },
  ridgegourd: { value: 2400, unit: "Quintal" },
  radish: { value: 1900, unit: "Quintal" },
  beetroot: { value: 2600, unit: "Quintal" },
  coriander: { value: 8200, unit: "Quintal" },
  cumin: { value: 29000, unit: "Quintal" },
  cardamom: { value: 125000, unit: "Quintal" },
  clove: { value: 80000, unit: "Quintal" },
  fenugreek: { value: 6200, unit: "Quintal" },
  chickpea: { value: 6100, unit: "Quintal" },
  lentil: { value: 7000, unit: "Quintal" },
  blackgram: { value: 7800, unit: "Quintal" },
  greengram: { value: 7600, unit: "Quintal" },
  pigeonpea: { value: 8300, unit: "Quintal" },
  coffee: { value: 18000, unit: "Quintal" },
  sugarcane: { value: 360, unit: "Quintal" },
  mustard: { value: 6200, unit: "Quintal" },
  sesame: { value: 14500, unit: "Quintal" },
  sunflower: { value: 5600, unit: "Quintal" },
  jute: { value: 5100, unit: "Quintal" },
  rubber: { value: 16500, unit: "Quintal" },
  tobacco: { value: 23000, unit: "Quintal" },
};

const INDICATIVE_BY_CATEGORY: Record<CropPrice["category"], { value: number; unit: string }> = {
  grain: { value: 2800, unit: "Quintal" },
  vegetable: { value: 2400, unit: "Quintal" },
  fruit: { value: 3600, unit: "Quintal" },
  spice: { value: 9000, unit: "Quintal" },
  pulse: { value: 6800, unit: "Quintal" },
  cash: { value: 6500, unit: "Quintal" },
};

const EXPANDED_MARKET_CROPS = [
  "Apple", "Banana", "Mango", "Orange", "Grapes", "Papaya", "Pomegranate", "Guava", "Pineapple", "Watermelon", "Muskmelon", "Lemon",
  "Rice", "Wheat", "Maize", "Barley", "Jowar", "Bajra", "Ragi", "Millet",
  "Tomato", "Potato", "Onion", "Cabbage", "Cauliflower", "Carrot", "Cucumber", "Pumpkin", "Spinach", "Peas", "Bottle Gourd", "Ridge Gourd", "Radish", "Beetroot", "Beans", "Bitter Gourd", "Brinjal", "Drumstick", "Lady Finger",
  "Chilli", "Green Chilli", "Garlic", "Ginger", "Turmeric", "Pepper", "Coriander", "Cumin", "Cardamom", "Clove", "Fenugreek",
  "Groundnut", "Soybean", "Chickpea", "Lentil", "Black Gram", "Green Gram", "Pigeon Pea",
  "Cotton", "Tea", "Coffee", "Sugarcane", "Mustard", "Sesame", "Sunflower", "Jute", "Rubber", "Tobacco", "Coconut",
];

const CATEGORY_COLORS: Record<CropPrice["category"], { from: string; to: string }> = {
  grain: { from: "#22C55E", to: "#16A34A" },
  vegetable: { from: "#16A34A", to: "#15803D" },
  fruit: { from: "#34D399", to: "#10B981" },
  spice: { from: "#4ADE80", to: "#22C55E" },
  pulse: { from: "#15803D", to: "#166534" },
  cash: { from: "#10B981", to: "#059669" },
};

const numberFormatter = new Intl.NumberFormat("en-IN");
const DEFAULT_REAL_CROP_IMAGE =
  "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80";
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const normalizeCommodity = (commodity: string) =>
  commodity.toLowerCase().replace(/[^a-z0-9]/g, "");

const toTitleCase = (text: string) =>
  text
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const createCommodityImage = (_commodityName?: string) => DEFAULT_REAL_CROP_IMAGE;

const getCommodityMeta = (commodityName: string) => {
  const normalized = normalizeCommodity(commodityName);
  return COMMODITY_META[normalized] ?? {
    ...DEFAULT_META,
    wikiTitle: commodityName,
  };
};

const buildUnavailableCrop = (commodityName: string): CropPrice => {
  const meta = getCommodityMeta(commodityName);
  const displayName = toTitleCase(commodityName);
  const override = INDICATIVE_PRICE_OVERRIDES[normalizeCommodity(commodityName)];
  const base = override ?? INDICATIVE_BY_CATEGORY[meta.category];
  return {
    name: displayName,
    priceValue: base.value,
    price: `₹${numberFormatter.format(base.value)}`,
    unit: `per ${base.unit.toLowerCase()}`,
    change: 0,
    market: "Indicative India average",
    lastUpdated: dateFormatter.format(new Date()),
    image: createCommodityImage(displayName),
    emoji: meta.emoji,
    category: meta.category,
    wikiTitle: meta.wikiTitle,
    hasPrice: true,
    source: "Indicative",
  };
};

const mergeWithExpandedCatalog = (items: CropPrice[]) => {
  const byName = new Map(items.map((item) => [normalizeCommodity(item.name), item]));
  const merged = [...items];

  for (const cropName of EXPANDED_MARKET_CROPS) {
    const key = normalizeCommodity(cropName);
    if (!byName.has(key)) {
      merged.push(buildUnavailableCrop(cropName));
    }
  }

  return merged.sort((a, b) => a.name.localeCompare(b.name));
};

const parseCsvData = (csv: string): CsvRow[] => {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const rows: CsvRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const columns = lines[i].split(",");
    if (columns.length < 10) continue;

    const date = columns[0]?.trim();
    const market = columns[1]?.trim();
    const commodity = columns[4]?.trim();
    const modalPrice = Number(columns[8]);
    const unit = columns[9]?.trim();

    if (!date || !market || !commodity || Number.isNaN(modalPrice) || !unit) continue;

    rows.push({
      date,
      market,
      commodity,
      unit,
      modalPrice,
    });
  }

  return rows;
};

const aggregateCropPrices = (rows: CsvRow[]): CropPrice[] => {
  if (!rows.length) return [];

  const byCommodity = new Map<string, CsvRow[]>();
  rows.forEach((row) => {
    const key = row.commodity.trim();
    const existing = byCommodity.get(key) ?? [];
    existing.push(row);
    byCommodity.set(key, existing);
  });

  return Array.from(byCommodity.entries())
    .map(([commodity, commodityRows]) => {
      const byDate = new Map<
        string,
        { totalPrice: number; count: number; unit: string; markets: Set<string> }
      >();

      commodityRows.forEach((row) => {
        const snapshot = byDate.get(row.date);
        if (snapshot) {
          snapshot.totalPrice += row.modalPrice;
          snapshot.count += 1;
          snapshot.markets.add(row.market);
          return;
        }
        byDate.set(row.date, {
          totalPrice: row.modalPrice,
          count: 1,
          unit: row.unit,
          markets: new Set([row.market]),
        });
      });

      const sortedDates = Array.from(byDate.keys()).sort(
        (a, b) => new Date(b).getTime() - new Date(a).getTime(),
      );
      const latestDate = sortedDates[0];
      const previousDate = sortedDates[1] ?? sortedDates[0];
      const latestSnapshot = byDate.get(latestDate);
      const previousSnapshot = byDate.get(previousDate);

      if (!latestSnapshot || !previousSnapshot) return null;

      const latestAvg = latestSnapshot.totalPrice / latestSnapshot.count;
      const previousAvg = previousSnapshot.totalPrice / previousSnapshot.count;
      const change = previousAvg > 0 ? ((latestAvg - previousAvg) / previousAvg) * 100 : 0;

      const meta = getCommodityMeta(commodity);
      const marketList = Array.from(latestSnapshot.markets);
      const market =
        marketList.length > 1
          ? `${marketList.length} markets (${marketList[0]}...)`
          : marketList[0] ?? "Unknown Market";
      const displayName = toTitleCase(commodity);

      return {
        name: displayName,
        priceValue: Math.round(latestAvg),
        price: `₹${numberFormatter.format(Math.round(latestAvg))}`,
        unit: `per ${latestSnapshot.unit.toLowerCase()}`,
        change: Number(change.toFixed(1)),
        market,
        lastUpdated: dateFormatter.format(new Date(latestDate)),
        image: createCommodityImage(displayName),
        emoji: meta.emoji,
        category: meta.category,
        wikiTitle: meta.wikiTitle,
        hasPrice: true,
        source: "Live",
      };
    })
    .filter((item): item is CropPrice => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
};

const MarketPrices = () => {
  usePageTracking();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortOption, setSortOption] = useState<SortOption>("name");
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [wikiImages, setWikiImages] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [csvDataError, setCsvDataError] = useState<string | null>(null);
  const [cropPrices, setCropPrices] = useState<CropPrice[]>([]);

  const loadMarketData = useCallback(async () => {
    try {
      const response = await fetch("/data/market_prices.csv");
      if (!response.ok) {
        throw new Error(`Unable to read market data (HTTP ${response.status})`);
      }
      const csv = await response.text();
      const parsedRows = parseCsvData(csv);
      const aggregated = aggregateCropPrices(parsedRows);
      setCropPrices(mergeWithExpandedCatalog(aggregated));
      setCsvDataError(null);
    } catch (error) {
      console.error("Failed to load market prices:", error);
      setCsvDataError("Live CSV unavailable. Showing indicative mode.");
      setCropPrices(mergeWithExpandedCatalog([]));
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await loadMarketData();
      setIsLoading(false);
    };
    void load();
  }, [loadMarketData]);

  useEffect(() => {
    const fetchWikipediaImages = async () => {
      const pending = cropPrices.filter((crop) => !wikiImages[crop.name]);
      if (!pending.length) return;

      const results = await Promise.all(
        pending.map(async (crop) => {
          try {
            const res = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&titles=${encodeURIComponent(
                crop.wikiTitle || crop.name,
              )}&format=json&pithumbsize=1000&origin=*`,
            );
            if (!res.ok) return [crop.name, ""] as const;
            const json = await res.json();
            const pages = json?.query?.pages || {};
            const page = pages[Object.keys(pages)[0]];
            const thumb = page?.thumbnail?.source || "";
            return [crop.name, thumb] as const;
          } catch {
            return [crop.name, ""] as const;
          }
        }),
      );

      const next: Record<string, string> = {};
      for (const [name, url] of results) {
        if (url) next[name] = url;
      }
      if (Object.keys(next).length) {
        setWikiImages((prev) => ({ ...prev, ...next }));
      }
    };

    void fetchWikipediaImages();
  }, [cropPrices, wikiImages]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadMarketData();
    setIsRefreshing(false);
  };

  const getTrendIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4" />;
    if (change < 0) return <TrendingDown className="h-4 w-4" />;
    return <Minus className="h-4 w-4" />;
  };

  const getTrendColor = (change: number) => {
    if (change > 0) return "text-primary";
    if (change < 0) return "text-destructive";
    return "text-muted-foreground";
  };

  const getTrendBgColor = (change: number) => {
    if (change > 0) return "bg-primary/10";
    if (change < 0) return "bg-destructive/10";
    return "bg-muted";
  };

  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setSortOption("name");
  };

  const hasActiveFilters = searchQuery !== "" || categoryFilter !== "all" || sortOption !== "name";

  const marketStats = useMemo(() => {
    const pricedCrops = cropPrices.filter((c) => c.source === "Live");
    if (!pricedCrops.length) {
      return {
        gainers: 0,
        losers: 0,
        unchanged: 0,
        avgChange: 0,
        topGainer: null as CropPrice | null,
        topLoser: null as CropPrice | null,
      };
    }

    const gainers = pricedCrops.filter((c) => c.change > 0).length;
    const losers = pricedCrops.filter((c) => c.change < 0).length;
    const unchanged = pricedCrops.filter((c) => c.change === 0).length;
    const avgChange = pricedCrops.reduce((sum, c) => sum + c.change, 0) / pricedCrops.length;
    const topGainer = [...pricedCrops].sort((a, b) => b.change - a.change)[0];
    const topLoser = [...pricedCrops].sort((a, b) => a.change - b.change)[0];

    return { gainers, losers, unchanged, avgChange, topGainer, topLoser };
  }, [cropPrices]);

  const filteredCrops = useMemo(() => {
    let filtered = cropPrices.filter(
      (crop) =>
        (crop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          crop.market.toLowerCase().includes(searchQuery.toLowerCase())) &&
        (categoryFilter === "all" || crop.category === categoryFilter),
    );

    switch (sortOption) {
      case "price-high":
        filtered = [...filtered].sort((a, b) =>
          Number(b.hasPrice) - Number(a.hasPrice) || b.priceValue - a.priceValue,
        );
        break;
      case "price-low":
        filtered = [...filtered].sort((a, b) =>
          Number(b.hasPrice) - Number(a.hasPrice) || a.priceValue - b.priceValue,
        );
        break;
      case "change-high":
        filtered = [...filtered].sort((a, b) =>
          Number(b.hasPrice) - Number(a.hasPrice) || b.change - a.change,
        );
        break;
      case "change-low":
        filtered = [...filtered].sort((a, b) =>
          Number(b.hasPrice) - Number(a.hasPrice) || a.change - b.change,
        );
        break;
      default:
        filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }, [cropPrices, searchQuery, categoryFilter, sortOption]);

  const liveCount = useMemo(
    () => cropPrices.filter((crop) => crop.source === "Live").length,
    [cropPrices],
  );

  const CardSkeleton = () => (
    <Card className="overflow-hidden">
      <Skeleton className="h-36 w-full" />
      <CardHeader className="pb-2">
        <div className="flex justify-between">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-16" />
        </div>
      </CardHeader>
      <CardContent>
        <Skeleton className="mb-2 h-8 w-24" />
        <Skeleton className="h-3 w-16" />
      </CardContent>
    </Card>
  );

  return (
    <TooltipProvider>
      <div className="app-page">
        <Header />

        <main className="flex-1">
          <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-primary/5 to-background py-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.1),transparent_50%)]" />
            <div className="container relative z-10 mx-auto px-4">
              <SectionHeader
                align="left"
                icon={BarChart3}
                badge="Market Data"
                title="Market Price Intelligence"
                description="Clean commodity trends from your market dataset with clear daily direction."
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRefresh()}
                    disabled={isRefreshing}
                    className="gap-2 self-start sm:self-auto"
                    aria-label="Refresh prices"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                    {isRefreshing ? "Refreshing..." : "Refresh"}
                  </Button>
                }
                className="mb-4"
              />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="border-primary/20 bg-primary/10 text-primary">
                  <RefreshCw
                    className="mr-1 h-3 w-3 animate-spin"
                    style={{ animationDuration: "3s" }}
                    aria-hidden="true"
                  />
                  CSV Live Mode
                </Badge>
                <Badge variant="outline" className="border-border">
                  {liveCount} live / {cropPrices.length - liveCount} indicative
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" className="cursor-help">
                      <Badge variant="outline" className="pointer-events-none border-border">
                        <Info className="mr-1 h-3 w-3" />
                        Data Source
                      </Badge>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="z-50 border border-border bg-popover shadow-lg">
                    <p className="text-xs">Loaded from `/public/data/market_prices.csv`</p>
                  </TooltipContent>
                </Tooltip>
                {csvDataError && (
                  <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning">
                    <AlertTriangle className="mr-1 h-3 w-3" />
                    Indicative mode
                  </Badge>
                )}
              </div>
            </div>
          </section>

          <section className="container relative z-20 mx-auto -mt-6 px-4">
            <Card className="border-border bg-card/95 shadow-lg backdrop-blur-sm">
              <CardContent className="p-4 sm:p-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-6">
                  <div className="rounded-lg bg-primary/5 p-3 text-center">
                    <p className="text-xl font-bold text-primary sm:text-2xl">{marketStats.gainers}</p>
                    <p className="text-xs text-muted-foreground">Gainers</p>
                  </div>

                  <div className="rounded-lg bg-destructive/5 p-3 text-center">
                    <p className="text-xl font-bold text-destructive sm:text-2xl">{marketStats.losers}</p>
                    <p className="text-xs text-muted-foreground">Losers</p>
                  </div>

                  <div className="hidden rounded-lg bg-muted p-3 text-center sm:block">
                    <p className="text-xl font-bold text-muted-foreground sm:text-2xl">
                      {marketStats.unchanged}
                    </p>
                    <p className="text-xs text-muted-foreground">Unchanged</p>
                  </div>

                  <div className="col-span-2 rounded-lg bg-secondary p-3 text-center sm:col-span-1">
                    <p
                      className={`text-xl font-bold sm:text-2xl ${
                        marketStats.avgChange >= 0 ? "text-primary" : "text-destructive"
                      }`}
                    >
                      {marketStats.avgChange >= 0 ? "+" : ""}
                      {marketStats.avgChange.toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground">Avg Change</p>
                  </div>

                  <div className="hidden rounded-lg bg-primary/5 p-3 text-center lg:block">
                    <p className="truncate text-base font-bold text-primary">
                      {marketStats.topGainer
                        ? `${marketStats.topGainer.name}`
                        : "No Data"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Top Gainer{" "}
                      {marketStats.topGainer ? `(+${marketStats.topGainer.change.toFixed(1)}%)` : ""}
                    </p>
                  </div>

                  <div className="hidden rounded-lg bg-destructive/5 p-3 text-center lg:block">
                    <p className="truncate text-base font-bold text-destructive">
                      {marketStats.topLoser
                        ? `${marketStats.topLoser.name}`
                        : "No Data"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Top Loser{" "}
                      {marketStats.topLoser ? `(${marketStats.topLoser.change.toFixed(1)}%)` : ""}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          <div className="app-main">
            <div className="mb-4 flex flex-wrap gap-2 sm:mb-6" role="group" aria-label="Filter by category">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Button
                    key={cat.value}
                    variant={categoryFilter === cat.value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCategoryFilter(cat.value as CategoryFilter)}
                    className="gap-1.5 text-xs sm:text-sm"
                    aria-pressed={categoryFilter === cat.value}
                  >
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    <span>{cat.label}</span>
                  </Button>
                );
              })}
            </div>

            <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:gap-4">
              <div className="relative max-w-md flex-1">
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Search crops or markets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 bg-card pl-9 text-sm sm:h-12 sm:pl-10"
                  aria-label="Search crops or markets"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 p-0"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <Select value={sortOption} onValueChange={(v) => setSortOption(v as SortOption)}>
                <SelectTrigger className="h-10 w-full bg-card text-sm sm:h-12 sm:w-48" aria-label="Sort options">
                  <ArrowUpDown className="mr-2 h-4 w-4" aria-hidden="true" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name (A-Z)</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="change-high">Change: High to Low</SelectItem>
                  <SelectItem value="change-low">Change: Low to High</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-10 text-muted-foreground hover:text-foreground sm:h-12"
                >
                  <X className="mr-1 h-4 w-4" />
                  Clear all
                </Button>
              )}
            </div>

            <p className="mb-4 text-xs text-muted-foreground sm:text-sm" aria-live="polite">
              Showing {filteredCrops.length} of {cropPrices.length} crops
              {categoryFilter !== "all" && ` in ${CATEGORIES.find((c) => c.value === categoryFilter)?.label}`}
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
              ) : (
                filteredCrops.map((crop, index) => (
                  <Card
                    key={`${crop.name}-${crop.market}`}
                    className="group animate-fade-in overflow-hidden border-border/50 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl"
                    style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
                    tabIndex={0}
                    role="article"
                    aria-label={`${crop.name}: ${crop.price} ${crop.unit}, ${crop.hasPrice ? `${crop.change > 0 ? "up" : crop.change < 0 ? "down" : "unchanged"} ${Math.abs(crop.change)}%` : "price unavailable"}`}
                  >
                    <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-muted to-muted/50 sm:h-36">
                      <div className="absolute right-2 top-2 z-10">
                        <Badge variant="secondary" className="border-0 bg-background/80 text-xs backdrop-blur-sm">
                          <span className="capitalize">{crop.category}</span>
                        </Badge>
                      </div>

                      {imageErrors[crop.name] ? (
                        <img
                          loading="lazy"
                          src={DEFAULT_REAL_CROP_IMAGE}
                          alt={`${crop.name} crop`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <img
                          loading="lazy"
                          src={wikiImages[crop.name] || crop.image}
                          alt={crop.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          onError={() => setImageErrors((prev) => ({ ...prev, [crop.name]: true }))}
                        />
                      )}

                      <div
                        className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent opacity-60"
                        aria-hidden="true"
                      />
                    </div>

                    <CardHeader className="pb-2 pt-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="truncate text-base transition-colors group-hover:text-primary sm:text-lg">
                            {crop.name}
                          </CardTitle>
                          <CardDescription className="mt-1 flex items-center gap-1 truncate text-xs">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            {crop.market}
                          </CardDescription>
                        </div>
                        <Badge
                          variant="secondary"
                          className={`${crop.hasPrice ? `${getTrendBgColor(crop.change)} ${getTrendColor(crop.change)}` : "bg-muted text-muted-foreground"} shrink-0 border-0 text-xs`}
                        >
                          {crop.source === "Live" ? (
                            <>
                              {getTrendIcon(crop.change)}
                              <span className="ml-1">
                                {crop.change > 0 ? "+" : ""}
                                {crop.change.toFixed(1)}%
                              </span>
                            </>
                          ) : (
                            <span>Indicative</span>
                          )}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="pb-4 pt-0">
                      <div className="space-y-2">
                        <div>
                          <p className={`text-xl font-bold sm:text-2xl ${crop.source === "Live" ? "text-foreground" : "text-muted-foreground"}`}>
                            {crop.price}
                          </p>
                          <p className="text-xs text-muted-foreground">{crop.unit}</p>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/50 pt-2">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                            <span className="text-xs text-muted-foreground">{crop.lastUpdated}</span>
                          </div>
                          <div
                            className={`h-2 w-2 animate-pulse rounded-full ${crop.source !== "Live" ? "bg-warning" : crop.change > 0 ? "bg-primary" : crop.change < 0 ? "bg-destructive" : "bg-muted-foreground"}`}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {!isLoading && filteredCrops.length === 0 && (
              <div className="animate-fade-in py-12 text-center sm:py-16">
                <div className="mb-4 text-5xl sm:text-6xl" aria-hidden="true">
                  🔍
                </div>
                <p className="text-base font-medium text-muted-foreground sm:text-lg">No crops found</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Try adjusting your search term or changing the category filter
                </p>
                <Button variant="outline" className="mt-6" onClick={clearFilters}>
                  <X className="mr-2 h-4 w-4" />
                  Clear All Filters
                </Button>
              </div>
            )}

            <Card className="mt-8 border-border/50 bg-gradient-to-br from-muted/50 to-muted/30 sm:mt-10">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Info className="h-5 w-5 text-primary" aria-hidden="true" />
                  About Market Prices
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Live prices come from your local market CSV file. For crops that are not available in the CSV,
                  indicative India-average reference prices are shown so farmers can still compare crops in one place.
                  Live and indicative entries are clearly labeled on each card.
                </p>
              </CardContent>
            </Card>
          </div>
        </main>

        <MobileNav />
      </div>
    </TooltipProvider>
  );
};

export default MarketPrices;
