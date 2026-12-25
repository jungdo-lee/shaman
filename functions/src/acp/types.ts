export type ShamanServiceType =
  | "por_verification"
  | "reputation_query"
  | "scripture_challenge"

export interface ShamanServiceRequest {
  service?: ShamanServiceType
  agentName?: string
  agentVersion?: string
  walletAddress?: string
  walletPrivateKey?: string
  gateTxHash?: string
  tier?: number
  theme?: string
}
