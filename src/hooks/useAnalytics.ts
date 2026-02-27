import { useEffect } from "react";
import { apiPost } from "@/lib/api";

export const useAnalytics = () => {
  const trackQuery = async () => {
    try {
      await apiPost<{ ok: boolean }>("/analytics/increment-query", {}, true);
    } catch (error) {
      console.error("Error tracking query:", error);
    }
  };

  const updateUserAnalytics = async (location?: { village?: string; district?: string; state?: string }) => {
    try {
      if (location) {
        await apiPost<{ ok: boolean }>("/analytics/location", {
          village: location.village,
          district: location.district,
          state: location.state,
        }, true);
      } else {
        await apiPost<{ ok: boolean }>("/analytics/page-view", {}, true);
      }
    } catch (error) {
      console.error("Error updating analytics:", error);
    }
  };

  const incrementQueryCount = async () => {
    try {
      await apiPost<{ ok: boolean }>("/analytics/increment-query", {}, true);
    } catch (error) {
      console.error("Error incrementing query count:", error);
    }
  };

  return {
    trackQuery,
    updateUserAnalytics,
    incrementQueryCount,
  };
};

export const usePageTracking = () => {
  useEffect(() => {
    apiPost<{ ok: boolean }>("/analytics/page-view", {}, true).catch(() => {
      // Ignore for guests
    });
  }, []);
};
