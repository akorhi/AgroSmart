import { Link, useLocation } from "react-router-dom";
import { Home, MessageSquare, Cloud, Stethoscope, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/ai-chat", icon: MessageSquare, label: "AI Chat" },
  { path: "/weather", icon: Cloud, label: "Weather" },
  { path: "/krishi-doctor", icon: Stethoscope, label: "Doctor" },
  { path: "/market-prices", icon: TrendingUp, label: "Market" },
  { path: "/ml-features", icon: Sparkles, label: "Tools" },
];

export const MobileNav = () => {
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-background/95 backdrop-blur-md border-t border-border">
      <div className="flex items-center justify-around px-1 py-1.5 pb-safe">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-all duration-200 min-w-[50px]",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-95"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive && "animate-bounce-subtle")} />
              <span className="text-[9px] font-medium leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
