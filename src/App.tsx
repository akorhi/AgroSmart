import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { ThemeProvider } from "@/components/layout/AppThemeProvider";
import { ProtectedRoute } from "@/components/security/RequireAuthRoute";
import { ScrollToTop } from "@/components/shared/ScrollToTopOnRouteChange";
import { GlobalTranslate } from "@/components/shared/GlobalLanguageTranslator";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppLanguageProvider } from "@/contexts/AppLanguageContext";

const Home = lazy(() => import("./pages/home/HomePage"));
const AIChat = lazy(() => import("./pages/ai/AiChatPage"));
const Weather = lazy(() => import("./pages/weather/WeatherPage"));
const KrishiDoctor = lazy(() => import("./pages/doctor/KrishiDoctorPage"));
const Videos = lazy(() => import("./pages/learning/FarmingVideosPage"));
const MarketPrices = lazy(() => import("./pages/market/MarketPricesPage"));
const MLFeatures = lazy(() => import("./pages/ai/MlFeaturesPage"));
const Dashboard = lazy(() => import("./pages/dashboard/DashboardPage"));
const Profile = lazy(() => import("./pages/profile/ProfilePage"));
const Auth = lazy(() => import("./pages/auth/AuthPage"));
const NotFound = lazy(() => import("./pages/not-found/NotFoundPage"));

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider defaultTheme="system" storageKey="agrosmart-theme">
    <AuthProvider>
      <AppLanguageProvider>
        <QueryClientProvider client={queryClient}>
          <Toaster />
          <Sonner />
          <GlobalTranslate />
          <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<div className="app-main text-center text-muted-foreground">Loading...</div>}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/ai-chat" element={<ProtectedRoute><AIChat /></ProtectedRoute>} />
                <Route path="/weather" element={<ProtectedRoute><Weather /></ProtectedRoute>} />
                <Route path="/krishi-doctor" element={<ProtectedRoute><KrishiDoctor /></ProtectedRoute>} />
                <Route path="/videos" element={<ProtectedRoute><Videos /></ProtectedRoute>} />
                <Route path="/market-prices" element={<ProtectedRoute><MarketPrices /></ProtectedRoute>} />
                <Route path="/ml-features" element={<ProtectedRoute><MLFeatures /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </QueryClientProvider>
      </AppLanguageProvider>
    </AuthProvider>
  </ThemeProvider>
);

export default App;
