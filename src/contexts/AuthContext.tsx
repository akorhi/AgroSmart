import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, authToken, refreshToken } from "@/lib/api";

export interface AppUser {
  id: number;
  email: string;
  created_at: string;
  display_name?: string | null;
}

type AuthContextType = {
  user: AppUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithOtp: (email: string, otp: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signInWithGoogle: (idToken: string) => Promise<void>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const token = authToken.get();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const data = await apiGet<{ user: AppUser }>("/auth/me", true);
      setUser(data.user);
    } catch {
      authToken.clear();
      refreshToken.clear();
      setUser(null);
    }
  };

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, []);

  const signIn = async (email: string, password: string) => {
    const data = await apiPost<{ token: string; refresh_token?: string; user: AppUser }>("/auth/login", { email, password });
    authToken.set(data.token);
    if (data.refresh_token) refreshToken.set(data.refresh_token);
    setUser(data.user);
  };

  const signInWithOtp = async (email: string, otp: string) => {
    const data = await apiPost<{ token: string; refresh_token?: string; user: AppUser }>("/auth/login-otp", { email, otp });
    authToken.set(data.token);
    if (data.refresh_token) refreshToken.set(data.refresh_token);
    setUser(data.user);
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const data = await apiPost<{ token: string; refresh_token?: string; user: AppUser }>("/auth/signup", {
      email,
      password,
      display_name: displayName,
    });
    authToken.set(data.token);
    if (data.refresh_token) refreshToken.set(data.refresh_token);
    setUser(data.user);
  };

  const signInWithGoogle = async (idToken: string) => {
    const data = await apiPost<{ token: string; refresh_token?: string; user: AppUser }>("/auth/google", { id_token: idToken });
    authToken.set(data.token);
    if (data.refresh_token) refreshToken.set(data.refresh_token);
    setUser(data.user);
  };

  const signOut = () => {
    const currentRefreshToken = refreshToken.get();
    if (currentRefreshToken) {
      void apiPost("/auth/logout", { refresh_token: currentRefreshToken }).catch(() => {
        // Best effort logout; local token cleanup below is authoritative on client side.
      });
    }
    authToken.clear();
    refreshToken.clear();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      signIn,
      signInWithOtp,
      signUp,
      signInWithGoogle,
      signOut,
      refreshUser,
    }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
