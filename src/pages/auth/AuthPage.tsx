import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Leaf, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAnalytics } from "@/hooks/useAnalytics";

const Auth = () => {
  const { updateUserAnalytics } = useAnalytics();
  const { isAuthenticated, signIn, signUp } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard");
  }, [isAuthenticated, navigate]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signUp(email, password, displayName);
      await updateUserAnalytics();
      toast({ title: "Account created", description: "You are now signed in." });
      navigate("/dashboard");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to create account.";
      toast({ variant: "destructive", title: "Sign up failed", description: message });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signIn(email, password);
      await updateUserAnalytics();
      toast({ title: "Welcome back", description: "Successfully logged in to AgroSmart." });
      navigate("/dashboard");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to sign in.";
      toast({ variant: "destructive", title: "Login failed", description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page-grid lg:grid-cols-[1.05fr_0.95fr]">
        <section className="auth-visual-panel">
          <div className="absolute -left-20 top-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />

          <div className="relative z-10 max-w-xl">
            <div className="mb-8 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur">
              <Leaf className="h-8 w-8 text-emerald-300" />
            </div>
            <h1 className="text-6xl font-extrabold leading-[1.05] tracking-tight text-white">AgroSmart</h1>
            <p className="mt-6 text-2xl font-semibold text-white/90">AI support for everyday farming decisions.</p>

            <div className="mt-10 grid grid-cols-2 gap-4">
              <Card className="border-white/15 bg-white/5 p-5 text-white backdrop-blur">
                <Sparkles className="mb-2 h-5 w-5 text-emerald-300" />
                <p className="text-sm text-white/85">Crop disease support with actionable recommendations.</p>
              </Card>
              <Card className="border-white/15 bg-white/5 p-5 text-white backdrop-blur">
                <Sparkles className="mb-2 h-5 w-5 text-cyan-300" />
                <p className="text-sm text-white/85">Weather, prices, alerts, and AI tools in one place.</p>
              </Card>
            </div>
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="w-full max-w-xl">
            <Card className="auth-card">
              <h2 className="mb-6 text-3xl font-bold text-white">Log in to AgroSmart</h2>

              <Tabs defaultValue="signin" className="w-full">
                <TabsList className="mb-5 grid w-full grid-cols-2 bg-white/5">
                  <TabsTrigger value="signin" className="text-white/85 data-[state=active]:bg-white/95 data-[state=active]:text-slate-900">Sign In</TabsTrigger>
                  <TabsTrigger value="signup" className="text-white/85 data-[state=active]:bg-white/95 data-[state=active]:text-slate-900">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="signin">
                  <form onSubmit={handlePasswordSignIn} className="space-y-3">
                    <Input className="auth-input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <Input className="auth-input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    <Button type="submit" className="mt-2 w-full bg-emerald-500 text-white hover:bg-emerald-400" disabled={isLoading}>
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : "Log in"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form onSubmit={handleSignUp} className="space-y-3">
                    <Input className="auth-input" placeholder="Full name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                    <Input className="auth-input" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <Input className="auth-input" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
                    <Button type="submit" className="w-full bg-emerald-500 text-white hover:bg-emerald-400" disabled={isLoading}>
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating account...</> : "Create new account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Auth;
