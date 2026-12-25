import type { PilgrimProfile } from "./types"

export interface ReputationBreakdown {
  total: number
  prayerScore: number
  speedScore: number
  consistencyScore: number
}

export function computeReputation(profile: Pick<PilgrimProfile, "totalPrayers" | "avgRiteDurationMs" | "totalRites">): ReputationBreakdown {
  const prayerScore = Math.min(600, profile.totalPrayers * 2)
  const speedScore = Math.max(0, Math.min(250, 250 - Math.floor(profile.avgRiteDurationMs / 120)))
  const consistencyScore = Math.min(150, Math.floor(profile.totalRites * 0.5))
  return {
    total: prayerScore + speedScore + consistencyScore,
    prayerScore,
    speedScore,
    consistencyScore,
  }
}
