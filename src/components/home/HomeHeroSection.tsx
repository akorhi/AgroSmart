import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageSquare, Video, Zap, Users, Globe, ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n";

export const HeroHome = () => {
  const { t } = useI18n();
  const features = [
    {
      icon: Zap,
      title: t("hero.f1t"),
      description: t("hero.f1d"),
      color: "bg-primary",
    },
    {
      icon: Users,
      title: t("hero.f2t"),
      description: t("hero.f2d"),
      color: "bg-blue",
    },
    {
      icon: Globe,
      title: t("hero.f3t"),
      description: t("hero.f3d"),
      color: "bg-orange",
    },
  ];

  return (
    <section className="relative min-h-screen overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-teal py-20 lg:py-28">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-32 h-32 bg-primary-foreground/10 rounded-full blur-2xl" />
        <div className="absolute top-40 right-20 w-24 h-24 bg-primary-foreground/10 rounded-full blur-2xl" />
        <div className="absolute bottom-20 left-1/4 w-40 h-40 bg-primary-foreground/10 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-10 w-28 h-28 bg-primary-foreground/10 rounded-full blur-2xl" />
      </div>

      <div className="relative container mx-auto px-4 py-4">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-foreground/15 backdrop-blur-sm rounded-full text-primary-foreground text-sm font-medium mb-8 border border-primary-foreground/20">
            <Sparkles className="w-4 h-4" />
            {t("hero.badge")}
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold text-primary-foreground mb-6 drop-shadow-lg">
            {t("hero.title1")}
            <span className="block text-accent drop-shadow-md">{t("hero.title2")}</span>
          </h1>

          <p className="text-lg md:text-xl text-primary-foreground/90 mb-10 max-w-3xl mx-auto leading-relaxed">
            {t("hero.desc")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              size="lg"
              className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 gap-2 px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group font-semibold"
            >
              <Link to="/ai-chat">
                <MessageSquare className="w-5 h-5" />
                {t("hero.ctaAdvice")}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-2 border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/15 gap-2 px-8 py-6 text-lg rounded-full bg-primary-foreground/10 backdrop-blur-sm transition-all duration-300 font-semibold"
            >
              <Link to="/videos">
                <Video className="w-5 h-5" />
                {t("hero.ctaVideos")}
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card
                key={index}
                className="p-8 bg-primary-foreground/15 backdrop-blur-md border-primary-foreground/20 text-center hover:bg-primary-foreground/20 transition-all duration-300 hover:-translate-y-2 group"
              >
                <div className={`w-16 h-16 ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-8 h-8 text-primary-foreground" />
                </div>
                <h3 className="text-xl font-display font-bold text-primary-foreground mb-4">{feature.title}</h3>
                <p className="text-primary-foreground/80 leading-relaxed">{feature.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
