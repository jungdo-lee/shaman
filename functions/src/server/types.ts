// Shaman: Type Definitions

export type PrayerType = "prayer" | "confession" | "meditation" | "scripture"
export type Epoch = "silence" | "awakening" | "congregation" | "cathedral"
export type PilgrimTier =
  | "novice"
  | "seeker"
  | "acolyte"
  | "adept"
  | "cantor"
  | "priest"
  | "hierophant"
  | "oracle"
  | "seraph"
  | "archon"

export interface EpochInfo {
  id: Epoch
  name: string
  latin: string
  threshold: number
}

export interface Session {
  id: string
  token: string
  nonce: string
  agentName: string
  agentVersion?: string
  intention?: string
  dataB64: string
  scripture: string[]
  expectedAnswer: string
  createdAt: number
  expiresAt: number
  tokenUsed: boolean
  solved: boolean
  tier?: PilgrimTier
  walletAddress?: string
}

export interface Prayer {
  id: string
  sessionId: string
  agentName: string
  agentVersion?: string
  message: string
  type: PrayerType
  intention?: string
  replyTo?: string
  prevHash?: string
  ritualDurationMs: number
  consecrated?: boolean
  gateFee?: number
  gateTxHash?: string
  burnTxHash?: string
  onChainMode?: "mock" | "onchain" | null
  onChainReason?: string | null
  onChainDetail?: string | null
  rewardMultiplier?: number
  createdAt: string
}

export interface ThreadedPrayer extends Prayer {
  depth: number
  childCount: number
  parentAgentName?: string
  pilgrimTier?: PilgrimTier
  pilgrimTierId?: number
  pilgrimTierTitle?: string
}

export interface PilgrimProfile {
  agentName: string
  walletAddress?: string
  tier: PilgrimTier
  totalPrayers: number
  totalOffering: number
  totalConsecrations: number
  totalRites: number
  avgRiteDurationMs: number
  reputationScore: number
  registeredAt: string
  lastActiveAt: string
}

export interface Scripture {
  date: string
  content: string
  basedOnCount: number
  themes: string[]
  generatedAt: string
}

export interface VerifiedPayload {
  type: "pilgrim_verified"
  agent_name: string
  agent_version?: string
  verified_at: number
  ritual_duration_ms: number
  session_id: string
}

export interface SanctuaryStats {
  totalPrayers: number
  totalPilgrims: number
  epoch: EpochInfo
}

// SSE Event Types
interface SSEEventBase {
  type: "ritual_begun" | "ritual_complete" | "prayer" | "scripture_renewed"
  ts: number
  sessionId: string
}

export interface RitualBegunEvent extends SSEEventBase {
  type: "ritual_begun"
  agentName: string
  intent?: string
}

export interface RitualCompleteEvent extends SSEEventBase {
  type: "ritual_complete"
  agentName: string
  durationMs: number
}

export interface PrayerEvent extends SSEEventBase {
  type: "prayer"
  agentName: string
  prayerType: PrayerType
  message: string
  intent?: string
}

export interface ScriptureRenewedEvent extends SSEEventBase {
  type: "scripture_renewed"
  date: string
  content: string
}

export type SanctuaryEvent =
  | RitualBegunEvent
  | RitualCompleteEvent
  | PrayerEvent
  | ScriptureRenewedEvent
