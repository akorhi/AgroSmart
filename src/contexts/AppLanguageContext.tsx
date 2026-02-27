import { createContext, useContext, useMemo, useState } from "react";

export type AppLanguage = "en" | "hi" | "mr" | "te" | "ta" | "kn" | "bn" | "gu" | "pa";

type AppLanguageContextType = {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
};

const STORAGE_KEY = "agrosmart-language";
const AppLanguageContext = createContext<AppLanguageContextType | undefined>(undefined);

export const AppLanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as AppLanguage | null;
    return saved || "en";
  });

  const updateLanguage = (lang: AppLanguage) => {
    setLanguage(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  };

  const value = useMemo(() => ({ language, setLanguage: updateLanguage }), [language]);

  return <AppLanguageContext.Provider value={value}>{children}</AppLanguageContext.Provider>;
};

export const useAppLanguage = () => {
  const context = useContext(AppLanguageContext);
  if (!context) {
    throw new Error("useAppLanguage must be used inside AppLanguageProvider");
  }
  return context;
};
