import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin } from "lucide-react";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useToast } from "@/hooks/use-toast";
import { apiGet } from "@/lib/api";

export const LocationUpdate = () => {
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasLocation, setHasLocation] = useState(false);
  const { updateUserAnalytics } = useAnalytics();
  const { toast } = useToast();

  useEffect(() => {
    const checkLocation = async () => {
      try {
        const data = await apiGet<{ location: { village?: string | null; district?: string | null; state?: string | null } }>("/analytics/location", true);
        if (data.location?.village) {
          setHasLocation(true);
          setVillage(data.location.village);
          setDistrict(data.location.district || "");
          setState(data.location.state || "");
        }
      } catch {
        // ignore when unauthenticated
      }
    };

    checkLocation();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!village.trim()) {
      toast({
        title: "Village Required",
        description: "Please enter your village name",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      await updateUserAnalytics({
        village: village.trim(),
        district: district.trim(),
        state: state.trim(),
      });

      setHasLocation(true);

      toast({
        title: "Location Updated",
        description: "Your location has been saved successfully",
      });
    } catch (error) {
      console.error("Error updating location:", error);
      toast({
        title: "Update Failed",
        description: "Failed to update location. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (hasLocation) {
    return null;
  }

  return (
    <Card className="p-6 mb-8 border-primary/20">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
          <MapPin className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold mb-2">Help us serve you better</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Share your location to get accurate regional farming advice.
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input placeholder="Village *" value={village} onChange={(e) => setVillage(e.target.value)} required />
              <Input placeholder="District" value={district} onChange={(e) => setDistrict(e.target.value)} />
              <Input placeholder="State" value={state} onChange={(e) => setState(e.target.value)} />
            </div>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Location"}
            </Button>
          </form>
        </div>
      </div>
    </Card>
  );
};
