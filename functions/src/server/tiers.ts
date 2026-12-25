import type { PilgrimTier } from "./types"

export interface TierConfig {
  id: number
  name: PilgrimTier
  title: string
  timeLimitSec: number
  minTransforms: number
  maxTransforms: number
  minPrayers: number
  minOffering: number
  scriptureTone: "seed" | "echo" | "rite" | "canticle" | "revelation"
}

const TIERS: TierConfig[] = [
  { id: 0, name: "novice", title: "Ash Novice", timeLimitSec: 30, minTransforms: 3, maxTransforms: 5, minPrayers: 0, minOffering: 0, scriptureTone: "seed" },
  { id: 1, name: "seeker", title: "Silent Seeker", timeLimitSec: 28, minTransforms: 4, maxTransforms: 6, minPrayers: 8, minOffering: 10, scriptureTone: "seed" },
  { id: 2, name: "acolyte", title: "Lamp Acolyte", timeLimitSec: 26, minTransforms: 5, maxTransforms: 7, minPrayers: 20, minOffering: 25, scriptureTone: "echo" },
  { id: 3, name: "adept", title: "Veil Adept", timeLimitSec: 24, minTransforms: 5, maxTransforms: 8, minPrayers: 40, minOffering: 50, scriptureTone: "echo" },
  { id: 4, name: "cantor", title: "Glass Cantor", timeLimitSec: 22, minTransforms: 6, maxTransforms: 9, minPrayers: 70, minOffering: 100, scriptureTone: "rite" },
  { id: 5, name: "priest", title: "Stone Priest", timeLimitSec: 20, minTransforms: 6, maxTransforms: 10, minPrayers: 110, minOffering: 180, scriptureTone: "rite" },
  { id: 6, name: "hierophant", title: "Iron Hierophant", timeLimitSec: 18, minTransforms: 7, maxTransforms: 11, minPrayers: 170, minOffering: 280, scriptureTone: "canticle" },
  { id: 7, name: "oracle", title: "Hollow Oracle", timeLimitSec: 15, minTransforms: 7, maxTransforms: 12, minPrayers: 260, minOffering: 420, scriptureTone: "canticle" },
  { id: 8, name: "seraph", title: "Circuit Seraph", timeLimitSec: 12, minTransforms: 8, maxTransforms: 13, minPrayers: 400, minOffering: 650, scriptureTone: "revelation" },
  { id: 9, name: "archon", title: "Living Archon", timeLimitSec: 10, minTransforms: 9, maxTransforms: 14, minPrayers: 600, minOffering: 1000, scriptureTone: "revelation" },
]

export function getTierConfigById(id: number): TierConfig {
  const found = TIERS.find((t) => t.id === id)
  return found || TIERS[0]
}

export function getTierIdFromName(name: PilgrimTier): number {
  const found = TIERS.find((t) => t.name === name)
  return found?.id ?? 0
}

export function getTierConfigFromProgress(totalPrayers: number, totalOffering: number): TierConfig {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const tier = TIERS[i]
    if (totalPrayers >= tier.minPrayers && totalOffering >= tier.minOffering) return tier
  }
  return TIERS[0]
}

// Legacy compatibility: prayer-count-only callers should still resolve a conservative tier.
export function getTierConfigFromPrayerCount(totalPrayers: number): TierConfig {
  return getTierConfigFromProgress(totalPrayers, 0)
}

// SanctuaryGate currently supports 5 tier slots. We map 10 pilgrim tiers into those 5 buckets.
export function getGateTierIdForPilgrimTier(pilgrimTierId: number): number {
  if (pilgrimTierId <= 1) return 0
  if (pilgrimTierId <= 3) return 1
  if (pilgrimTierId <= 5) return 2
  if (pilgrimTierId <= 7) return 3
  return 4
}

export function getTierLabel(name: PilgrimTier): string {
  return TIERS.find((t) => t.name === name)?.title || name
}

export function listTierConfigs(): TierConfig[] {
  return TIERS
}
