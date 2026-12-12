import type { CoachDataSource } from "./types";

// Real Hevy API client behind the same interface as the demo source.
// OAuth + data fetch land in Task 5; apply-in-place in Task 7.
// Server-only: tokens never reach the client bundle.

const HEVY_API = "https://api.hevyapp.com";

export function hevySource(accessToken: string): CoachDataSource {
  async function get(path: string) {
    const res = await fetch(`${HEVY_API}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Hevy API ${res.status} on ${path}`);
    return res.json();
  }
  return {
    async getProfile() {
      const me = await get("/v1/user/info");
      return { username: me?.data?.name ?? "hevy-user", unit: "kg" as const };
    },
    async getWorkouts() {
      throw new Error("Hevy workout fetch lands in Task 5");
    },
    async getRoutines() {
      throw new Error("Hevy routine fetch lands in Task 5");
    },
    async getTemplates() {
      throw new Error("Hevy template fetch lands in Task 5");
    },
    async applyRoutine() {
      throw new Error("Hevy write-back lands in Task 7");
    },
  };
}
