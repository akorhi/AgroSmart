import { useState, useEffect, useRef } from "react";
import { Header } from "@/components/layout/AppHeader";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { PageTransition } from "@/components/shared/RoutePageTransition";
import { SectionHeader } from "@/components/shared/PageSectionHeader";
import { ProfileSkeleton } from "@/components/ui/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { User, Bell, Shield, Save, Camera, Mail, Phone, MapPin, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usePageTracking } from "@/hooks/useAnalytics";
import { apiGet, apiPost, apiPut } from "@/lib/api";

interface NotificationPreferences {
  pest_alerts: boolean;
  weather_alerts: boolean;
  price_alerts: boolean;
  email_notifications: boolean;
}

interface Profile {
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  location: string | null;
  farm_size_ha: number | null;
  primary_crops: string | null;
  farming_type: string | null;
  irrigation_type: string | null;
  preferred_language: string;
  notification_preferences: NotificationPreferences;
}

const defaultNotificationPreferences: NotificationPreferences = {
  pest_alerts: true,
  weather_alerts: true,
  price_alerts: true,
  email_notifications: false,
};

const defaultProfile: Profile = {
  display_name: null,
  avatar_url: null,
  bio: null,
  phone: null,
  location: null,
  farm_size_ha: null,
  primary_crops: null,
  farming_type: null,
  irrigation_type: null,
  preferred_language: "en",
  notification_preferences: defaultNotificationPreferences,
};

const Profile = () => {
  usePageTracking();
  const { toast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [user, setUser] = useState<{ email: string; created_at: string } | null>(null);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const me = await apiGet<{ user: { email: string; created_at: string } }>("/auth/me", true);
        setUser(me.user);

        const data = await apiGet<{ profile: Profile }>("/profile", true);
        setProfile({
          display_name: data.profile.display_name,
          avatar_url: data.profile.avatar_url,
          bio: data.profile.bio || null,
          phone: data.profile.phone || null,
          location: data.profile.location || null,
          farm_size_ha: data.profile.farm_size_ha ?? null,
          primary_crops: data.profile.primary_crops || null,
          farming_type: data.profile.farming_type || null,
          irrigation_type: data.profile.irrigation_type || null,
          preferred_language: data.profile.preferred_language || "en",
          notification_preferences: data.profile.notification_preferences || defaultNotificationPreferences,
        });
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast({
          title: "Error",
          description: "Failed to load profile data.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [toast]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    try {
      const profileData = {
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        bio: profile.bio,
        phone: profile.phone,
        location: profile.location,
        farm_size_ha: profile.farm_size_ha,
        primary_crops: profile.primary_crops,
        farming_type: profile.farming_type,
        irrigation_type: profile.irrigation_type,
        preferred_language: profile.preferred_language,
        notification_preferences: profile.notification_preferences,
      };

      await apiPut<{ message: string }>("/profile", profileData, true);

      toast({
        title: "Profile saved",
        description: "Your profile has been updated successfully.",
      });
    } catch (error) {
      console.error("Error saving profile:", error);
      toast({
        title: "Error",
        description: "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    const currentPassword = prompt("Enter current password");
    const newPassword = prompt("Enter new password (min 8 chars)");
    if (!currentPassword || !newPassword) return;
    setResettingPassword(true);

    try {
      await apiPost<{ message: string }>("/auth/change-password", {
        currentPassword,
        newPassword,
      }, true);

      toast({
        title: "Password updated",
        description: "Your password has been changed successfully.",
      });
    } catch (error) {
      console.error("Error sending reset email:", error);
      toast({
        title: "Error",
        description: "Failed to send reset email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setResettingPassword(false);
    }
  };

  const updateNotificationPreference = (key: keyof NotificationPreferences, value: boolean) => {
    setProfile(prev => ({
      ...prev,
      notification_preferences: {
        ...prev.notification_preferences,
        [key]: value,
      },
    }));
  };

  const getInitials = () => {
    if (profile.display_name) {
      return profile.display_name
        .split(" ")
        .map(n => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return user?.email?.[0].toUpperCase() || "U";
  };

  const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const resizeImage = (dataUrl: string, maxSize = 420): Promise<string> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Unable to process image."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.onerror = () => reject(new Error("Invalid image file."));
      img.src = dataUrl;
    });

  const handleAvatarFile = async (file?: File) => {
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image file.", variant: "destructive" });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please upload an image smaller than 8MB.", variant: "destructive" });
      return;
    }

    setUploadingAvatar(true);
    try {
      const rawDataUrl = await fileToDataUrl(file);
      const optimizedDataUrl = await resizeImage(rawDataUrl);
      const nextProfile = { ...profile, avatar_url: optimizedDataUrl };
      setProfile(nextProfile);
      await apiPut<{ message: string }>("/profile", nextProfile, true);
      toast({ title: "Profile photo updated", description: "Your photo is saved permanently." });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error?.message || "Could not upload profile photo.",
        variant: "destructive",
      });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="app-page">
        <Header />
        <main className="app-main-compact max-w-3xl">
          <ProfileSkeleton />
        </main>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="app-page">
      <Header />
      <PageTransition>
        <main className="app-main-compact max-w-3xl">
          <SectionHeader
            align="left"
            badge="Account"
            title="Profile Settings"
            description="Manage your account details, alerts, and security preferences."
          />

          {/* Profile Header */}
          <Card className="mb-6 overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent" />
            <CardContent className="p-6 -mt-12">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative group">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleAvatarFile(e.target.files?.[0])}
                  />
                  <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                    <AvatarImage src={profile.avatar_url || undefined} />
                    <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute bottom-0 right-0 h-8 w-8 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar}
                  >
                    {uploadingAvatar ? <span className="text-[10px]">...</span> : <Camera className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="text-center sm:text-left flex-1">
                  <h2 className="text-xl font-semibold text-foreground">
                    {profile.display_name || "Set your name"}
                  </h2>
                  <div className="flex items-center gap-2 justify-center sm:justify-start mt-1">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <p className="text-muted-foreground text-sm">{user?.email}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Member since {new Date(user?.created_at || "").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 h-12">
              <TabsTrigger value="profile" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Profile</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Alerts</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Security</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="animate-fade-in">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>Update your personal details and contact information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="display_name" className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        Display Name
                      </Label>
                      <Input
                        id="display_name"
                        value={profile.display_name || ""}
                        onChange={(e) => setProfile(prev => ({ ...prev, display_name: e.target.value }))}
                        placeholder="Enter your name"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                        Phone Number
                      </Label>
                      <Input
                        id="phone"
                        value={profile.phone || ""}
                        onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91 XXXXX XXXXX"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="farm_size">Farm Size (hectares)</Label>
                      <Input
                        id="farm_size"
                        type="number"
                        step="0.1"
                        value={profile.farm_size_ha ?? ""}
                        onChange={(e) =>
                          setProfile((prev) => ({
                            ...prev,
                            farm_size_ha: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                        placeholder="e.g. 2.5"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="primary_crops">Primary Crops</Label>
                      <Input
                        id="primary_crops"
                        value={profile.primary_crops || ""}
                        onChange={(e) => setProfile((prev) => ({ ...prev, primary_crops: e.target.value }))}
                        placeholder="e.g. Wheat, Tomato, Onion"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="farming_type">Farming Type</Label>
                      <Input
                        id="farming_type"
                        value={profile.farming_type || ""}
                        onChange={(e) => setProfile((prev) => ({ ...prev, farming_type: e.target.value }))}
                        placeholder="e.g. Organic / Conventional / Mixed"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="irrigation_type">Irrigation Type</Label>
                      <Input
                        id="irrigation_type"
                        value={profile.irrigation_type || ""}
                        onChange={(e) => setProfile((prev) => ({ ...prev, irrigation_type: e.target.value }))}
                        placeholder="e.g. Drip / Sprinkler / Canal"
                        className="h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location" className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={profile.location || ""}
                      onChange={(e) => setProfile(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="Your village, district, or state"
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">About You</Label>
                    <Textarea
                      id="bio"
                      value={profile.bio || ""}
                      onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                      placeholder="Tell us about your farming experience, crops you grow, etc."
                      rows={4}
                      className="resize-none"
                    />
                    <p className="text-xs text-muted-foreground">
                      {(profile.bio?.length || 0)}/500 characters
                    </p>
                  </div>

                  <Separator />

                  <Button onClick={handleSave} disabled={saving} className="gap-2 w-full sm:w-auto">
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notifications" className="animate-fade-in">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-primary" />
                    Notification Preferences
                  </CardTitle>
                  <CardDescription>Choose what alerts and updates you want to receive</CardDescription>
                </CardHeader>
                <CardContent className="space-y-1">
                  <div className="flex items-center justify-between p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label className="text-base">🐛 Pest Alerts</Label>
                      <p className="text-sm text-muted-foreground">
                        Get notified about pest outbreaks in your area
                      </p>
                    </div>
                    <Switch
                      checked={profile.notification_preferences.pest_alerts}
                      onCheckedChange={(checked) => updateNotificationPreference("pest_alerts", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label className="text-base">🌤️ Weather Alerts</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive severe weather warnings and forecasts
                      </p>
                    </div>
                    <Switch
                      checked={profile.notification_preferences.weather_alerts}
                      onCheckedChange={(checked) => updateNotificationPreference("weather_alerts", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label className="text-base">💰 Price Alerts</Label>
                      <p className="text-sm text-muted-foreground">
                        Get updates on significant market price changes
                      </p>
                    </div>
                    <Switch
                      checked={profile.notification_preferences.price_alerts}
                      onCheckedChange={(checked) => updateNotificationPreference("price_alerts", checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="space-y-0.5">
                      <Label className="text-base">📧 Email Notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications via email
                      </p>
                    </div>
                    <Switch
                      checked={profile.notification_preferences.email_notifications}
                      onCheckedChange={(checked) => updateNotificationPreference("email_notifications", checked)}
                    />
                  </div>

                  <Separator className="my-4" />

                  <Button onClick={handleSave} disabled={saving} className="gap-2 w-full sm:w-auto">
                    <Save className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Preferences"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="animate-fade-in">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    Security Settings
                  </CardTitle>
                  <CardDescription>Manage your account security and authentication</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Email Verified</p>
                        <p className="text-sm text-muted-foreground">{user?.email}</p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-foreground mb-1">Change Password</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        We'll send you an email with a secure link to reset your password.
                      </p>
                      <Button 
                        variant="outline" 
                        onClick={handleResetPassword}
                        disabled={resettingPassword}
                        className="gap-2"
                      >
                        <Mail className="h-4 w-4" />
                        {resettingPassword ? "Sending..." : "Send Reset Link"}
                      </Button>
                    </div>
                  </div>

                  <Separator />

                  <div className="p-4 rounded-lg bg-muted/50 border border-border">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="font-medium text-foreground text-sm">Account Protection</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Your account is protected with industry-standard security measures. 
                          Keep your email secure and use a strong, unique password.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </PageTransition>
      <MobileNav />
    </div>
  );
};

export default Profile;
