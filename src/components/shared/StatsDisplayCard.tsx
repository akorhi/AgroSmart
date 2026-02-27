import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";

interface StatDisplayProps {
  statKey: string;
  className?: string;
}

interface StatItem {
  stat_key: string;
  stat_value: string;
}

export const StatsDisplay = ({ statKey, className = "" }: StatDisplayProps) => {
  const [value, setValue] = useState<string>("0");

  useEffect(() => {
    const fetchStat = async () => {
      try {
        const data = await apiGet<{ stats: StatItem[] }>("/app-statistics");
        const item = data.stats.find((s) => s.stat_key === statKey);
        if (item) setValue(item.stat_value);
      } catch (error) {
        console.error("Failed to load stat", error);
      }
    };

    fetchStat();
  }, [statKey]);

  return <span className={className}>{value}</span>;
};
