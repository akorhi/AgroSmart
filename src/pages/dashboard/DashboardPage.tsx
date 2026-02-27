import { useState, useEffect } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { PageTransition } from "@/components/shared/RoutePageTransition";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { DashboardSkeleton } from "@/components/ui/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  MessageSquare, 
  Stethoscope, 
  Cloud, 
  TrendingUp, 
  Sparkles, 
  Video,
  ArrowRight,
  Activity,
  Calendar,
  Zap,
  MapPin,
  Target,
  Award
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePageTracking } from "@/hooks/useAnalytics";
import { apiGet } from "@/lib/api";

interface DashboardStats {
  queriesCount: number;
  lastActive: string;
  location: string | null;
}

interface AdvancedDashboard {
  smart_alert_summary?: {
    unread_alerts?: number;
    priority_alerts?: Array<{ title: string; message: string }>;
  };
  recommended_modules?: string[];
}

const quickActions = [
  {
    title: "AI Chat",
    description: "Ask farming questions",
    icon: MessageSquare,
    path: "/ai-chat",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    iconBg: "bg-blue-500",
  },
  {
    title: "Krishi Doctor",
    description: "Diagnose crop issues",
    icon: Stethoscope,
    path: "/krishi-doctor",
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500",
  },
  {
    title: "Weather",
    description: "Check forecasts",
    icon: Cloud,
    path: "/weather",
    color: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    iconBg: "bg-sky-500",
  },
  {
    title: "Market Prices",
    description: "View current prices",
    icon: TrendingUp,
    path: "/market-prices",
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    iconBg: "bg-amber-500",
  },
  {
    title: "ML Features",
    description: "AI predictions",
    icon: Sparkles,
    path: "/ml-features",
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    iconBg: "bg-purple-500",
  },
  {
    title: "Videos",
    description: "Learn farming tips",
    icon: Video,
    path: "/videos",
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    iconBg: "bg-rose-500",
  },
];

const Dashboard = () => {
  usePageTracking();
  const [user, setUser] = useState<{ email: string; created_at: string } | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [advanced, setAdvanced] = useState<AdvancedDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiGet<{
          user: { email: string; created_at: string; display_name?: string | null };
          stats: DashboardStats;
        }>("/dashboard", true);
        setUser({ email: data.user.email, created_at: data.user.created_at });
        setStats(data.stats);
        setDisplayName(data.user.display_name || null);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    apiGet<AdvancedDashboard>("/advanced/dashboard", true)
      .then((data) => setAdvanced(data))
      .catch(() => setAdvanced(null));
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const getUserName = () => {
    if (displayName) return displayName.split(" ")[0];
    return user?.email?.split("@")[0] || "Farmer";
  };

  const getQueryProgress = () => {
    const count = stats?.queriesCount || 0;
    const milestones = [10, 25, 50, 100, 250, 500];
    const nextMilestone = milestones.find(m => m > count) || 1000;
    return { current: count, target: nextMilestone, progress: (count / nextMilestone) * 100 };
  };

  if (loading) {
    return (
      <div className="app-page">
        <Header />
        <main className="app-main-compact">
          <DashboardSkeleton />
        </main>
        <MobileNav />
      </div>
    );
  }

  const queryProgress = getQueryProgress();

  return (
    <div className="app-page">
      <Header />
      <PageTransition>
        <main className="app-main-compact">
          <SectionHeader
            align="left"
            badge="Overview"
            title={`${getGreeting()}, ${getUserName()}!`}
            description="A simple view of today’s farm support and next actions."
          />

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 mb-8">
            <Card className="card-hover border-l-4 border-l-primary">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-primary/10">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">
                      {stats?.queriesCount || 0}
                    </p>
                    <p className="text-xs text-muted-foreground">Questions Asked</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/10">
                    <Calendar className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {stats?.lastActive ? formatDate(stats.lastActive) : "Today"}
                    </p>
                    <p className="text-xs text-muted-foreground">Last Used</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover border-l-4 border-l-emerald-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10">
                    <Zap className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">6</p>
                    <p className="text-xs text-muted-foreground">Tools Available</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover border-l-4 border-l-amber-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/10">
                    <MapPin className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground truncate max-w-[100px]">
                      {stats?.location || "Set Location"}
                    </p>
                    <p className="text-xs text-muted-foreground">Farm Location</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {advanced?.smart_alert_summary && (
            <Card className="mb-8 border border-primary/20 bg-primary/5">
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Important Alerts</p>
                    <p className="text-xl font-bold text-foreground">
                      {advanced.smart_alert_summary.unread_alerts || 0} unread alerts
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(advanced.recommended_modules || []).slice(0, 4).map((module) => (
                      <Badge key={module} variant="secondary">{module}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Progress Card */}
          <Card className="mb-8 overflow-hidden">
            <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <Target className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Usage Progress</h3>
                    <p className="text-sm text-muted-foreground">
                      {queryProgress.current} / {queryProgress.target} questions
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="gap-1">
                  <Award className="h-3 w-3" />
                  Stage {Math.floor(queryProgress.current / 10) + 1}
                </Badge>
              </div>
              <Progress value={queryProgress.progress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">
                {queryProgress.target - queryProgress.current} more questions to reach the next stage.
              </p>
            </div>
          </Card>

          {/* Quick Actions */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Quick Actions</h2>
              <Badge variant="outline" className="text-xs">
                {quickActions.length} tools
              </Badge>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link key={action.path} to={action.path}>
                    <Card className="card-hover h-full cursor-pointer group overflow-hidden">
                      <CardContent className="p-4 flex flex-col items-center text-center">
                        <div className={`p-3 rounded-xl ${action.color} mb-3 transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg`}>
                          <Icon className="h-6 w-6" />
                        </div>
                        <h3 className="font-medium text-sm text-foreground mb-1 group-hover:text-primary transition-colors">
                          {action.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {action.description}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Featured Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="feature-highlight card-hover overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-primary via-purple to-blue" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  ML-Powered Insights
                </CardTitle>
                <CardDescription>
                  Get crop recommendations, market outlook, and early pest risk signals.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="gap-2 group">
                  <Link to="/ml-features">
                    Open Smart Tools
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="feature-highlight card-hover overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal to-primary" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-500/10">
                    <Stethoscope className="h-5 w-5 text-emerald-500" />
                  </div>
                  Crop Health Diagnosis
                </CardTitle>
                <CardDescription>
                  Upload crop images to detect likely disease or pest problems quickly.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="secondary" className="gap-2 group">
                  <Link to="/krishi-doctor">
                    Start Diagnosis
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </PageTransition>
      <MobileNav />
    </div>
  );
};

export default Dashboard;
