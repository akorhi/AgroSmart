import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Leaf, Home, MessageSquare, Cloud, Stethoscope, LogOut, User, Menu, Sparkles, LayoutDashboard, TrendingUp, Video } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/layout/ThemeModeToggle";
import { NotificationCenter } from "@/components/shared/UserNotificationCenter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useAppLanguage, type AppLanguage } from "@/contexts/AppLanguageContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/lib/i18n";

const navItems = [
  { path: "/", icon: Home, labelKey: "nav.home" as const },
  { path: "/ai-chat", icon: MessageSquare, labelKey: "nav.aiChat" as const },
  { path: "/weather", icon: Cloud, labelKey: "nav.weather" as const },
  { path: "/krishi-doctor", icon: Stethoscope, labelKey: "nav.cropDoctor" as const },
  { path: "/ml-features", icon: Sparkles, labelKey: "nav.smartTools" as const },
  { path: "/videos", icon: Video, labelKey: "nav.videos" as const },
  { path: "/market-prices", icon: TrendingUp, labelKey: "nav.marketPrices" as const },
];

export const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const { language, setLanguage } = useAppLanguage();
  const { t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const languageOptions: { value: AppLanguage; label: string }[] = [
    { value: "en", label: "English" },
    { value: "hi", label: "Hindi" },
    { value: "mr", label: "Marathi" },
    { value: "te", label: "Telugu" },
    { value: "ta", label: "Tamil" },
    { value: "kn", label: "Kannada" },
    { value: "bn", label: "Bengali" },
    { value: "gu", label: "Gujarati" },
    { value: "pa", label: "Punjabi" },
  ];

  const handleSignOut = () => {
    signOut();
    setMobileMenuOpen(false);
    toast({ title: t("header.signOut"), description: "You have been successfully signed out." });
    navigate("/auth");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-primary/20 bg-background/85 backdrop-blur-xl shadow-[0_8px_24px_hsl(var(--primary)/0.08)]">
      <div className="container mx-auto px-3 py-3 sm:px-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex items-center justify-center w-10 h-10 bg-primary rounded-xl shadow-md group-hover:shadow-glow transition-all duration-300">
              <Leaf className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-foreground">AgroSmart</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">{t("header.smartAgriculture")}</p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Button key={item.path} asChild variant={isActive ? "default" : "ghost"} size="sm"
                  className={`rounded-full px-4 gap-2 transition-all duration-200 ${isActive ? "bg-gradient-to-r from-primary to-primary/85 text-primary-foreground shadow-lg shadow-primary/25" : "hover:bg-primary/10 hover:text-primary"}`}>
                  <Link to={item.path}>
                    <Icon className="w-4 h-4" />
                    {t(item.labelKey)}
                  </Link>
                </Button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <div className="relative flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <NotificationCenter />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="rounded-full h-9 w-9 p-0">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">
                            {(user.display_name || user.email || "U")[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 bg-popover border border-border">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
                        <p className="text-xs text-muted-foreground">{t("header.loggedIn")}</p>
                      </div>
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link to="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" />{t("nav.dashboard")}</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="cursor-pointer">
                        <Link to="/profile"><User className="mr-2 h-4 w-4" />{t("header.profile")}</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive cursor-pointer">
                        <LogOut className="mr-2 h-4 w-4" />{t("header.signOut")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="absolute right-0 top-full mt-1">
                  <Select value={language} onValueChange={(v) => setLanguage(v as AppLanguage)}>
                    <SelectTrigger className="h-9 w-[132px] rounded-full border-primary/20 bg-background/95">
                      <SelectValue placeholder={t("header.language")} />
                    </SelectTrigger>
                    <SelectContent>
                      {languageOptions.map((lang) => (
                        <SelectItem key={lang.value} value={lang.value}>
                          {lang.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <>
                <Button asChild size="sm" className="rounded-full shadow-md">
                  <Link to="/auth">{t("header.signIn")}</Link>
                </Button>
                <Select value={language} onValueChange={(v) => setLanguage(v as AppLanguage)}>
                  <SelectTrigger className="h-9 w-[132px] rounded-full border-primary/20">
                    <SelectValue placeholder={t("header.language")} />
                  </SelectTrigger>
                  <SelectContent>
                    {languageOptions.map((lang) => (
                      <SelectItem key={lang.value} value={lang.value}>
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <ThemeToggle />
            {user && <NotificationCenter />}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] p-0">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                <div className="flex flex-col h-full">
                  <div className="flex items-center gap-2 p-4 border-b border-border">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <Leaf className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <span className="font-display font-bold">AgroSmart</span>
                  </div>
                  <nav className="flex-1 p-4 space-y-2">
                    <div className="px-1 pb-3">
                      <Select value={language} onValueChange={(v) => setLanguage(v as AppLanguage)}>
                        <SelectTrigger>
                          <SelectValue placeholder={t("header.language")} />
                        </SelectTrigger>
                        <SelectContent>
                          {languageOptions.map((lang) => (
                            <SelectItem key={lang.value} value={lang.value}>
                              {lang.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;
                      return (
                        <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive ? "bg-primary text-primary-foreground shadow-md" : "hover:bg-muted text-foreground"}`}>
                          <Icon className="w-5 h-5" />
                          <span className="font-medium">{t(item.labelKey)}</span>
                        </Link>
                      );
                    })}
                  </nav>
                  <div className="p-4 border-t border-border">
                    {user ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-lg">
                          <User className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground truncate">{user.email}</span>
                        </div>
                        <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-lg transition-colors">
                          <LayoutDashboard className="w-4 h-4" />{t("nav.dashboard")}
                        </Link>
                        <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted rounded-lg transition-colors">
                          <User className="w-4 h-4" />{t("header.profile")}
                        </Link>
                        <Button variant="outline" className="w-full justify-start gap-2 mt-2" onClick={handleSignOut}>
                          <LogOut className="w-4 h-4" />{t("header.signOut")}
                        </Button>
                      </div>
                    ) : (
                      <Button asChild className="w-full">
                        <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>{t("header.signIn")}</Link>
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};
