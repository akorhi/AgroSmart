import { Card } from "@/components/ui/card";
import { TrendingUp, MapPin, MessageSquare, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

interface Statistic {
  stat_key: string;
  stat_value: string;
  stat_title: string;
  stat_subtitle: string | null;
  display_order: number;
}

export const ImpactSection = () => {
  const [stats, setStats] = useState<Statistic[]>([]);
  const [loading, setLoading] = useState(true);

  const iconMap: Record<string, any> = {
    farmers_empowered: TrendingUp,
    villages_covered: MapPin,
    queries_answered: MessageSquare,
    yield_improvement: Sprout,
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await apiGet<{ stats: Statistic[] }>("/app-statistics");
        setStats(data.stats || []);
      } catch (error) {
        console.error("Error fetching statistics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-primary font-medium text-lg mb-4">Live Impact</p>
            <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
              Real Farmers. Real Usage.
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="p-8 text-center animate-pulse">
                <div className="w-12 h-12 bg-muted rounded-full mx-auto mb-6" />
                <div className="h-10 bg-muted rounded mb-2" />
                <div className="h-6 bg-muted rounded mb-2" />
                <div className="h-4 bg-muted rounded" />
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-4">
          <p className="text-primary font-medium text-lg">Live Impact</p>
        </div>

        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Real Farmers. Real Usage.
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Transparent platform numbers updated from real activity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto mb-16">
          {stats.map((stat) => {
            const IconComponent = iconMap[stat.stat_key] || TrendingUp;
            return (
              <Card key={stat.stat_key} className="p-8 text-center hover:shadow-lg transition-shadow duration-300">
                <IconComponent className="w-12 h-12 text-primary mx-auto mb-6" />
                <div className="text-4xl font-bold text-primary mb-2">{stat.stat_value}</div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{stat.stat_title}</h3>
                <p className="text-muted-foreground">{stat.stat_subtitle}</p>
              </Card>
            );
          })}
        </div>

        <div className="text-center max-w-4xl mx-auto">
          <h3 className="text-2xl font-bold text-foreground mb-4">Built for Daily Farm Decisions</h3>
          <p className="text-lg text-muted-foreground leading-relaxed">
            AgroSmart helps farmers reduce guesswork, save input cost, and take timely action in the field.
          </p>
        </div>
      </div>
    </section>
  );
};
