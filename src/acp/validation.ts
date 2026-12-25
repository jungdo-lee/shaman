import type { ShamanServiceRequest, ShamanServiceType } from "./types"

const VALID_SERVICES: ShamanServiceType[] = [
  "por_verification",
  "reputation_query",
  "scripture_challenge",
]

export function validateRequest(req: string | undefined): {
  valid: boolean
  error?: string
  parsed?: ShamanServiceRequest
} {
  if (!req?.trim()) return { valid: false, error: "Empty request" }

  let parsed: ShamanServiceRequest
  try {
    parsed = JSON.parse(req)
  } catch {
    return { valid: false, error: "Invalid JSON format. Expected JSON object." }
  }

  const suspicious = [/<script/i, /javascript:/i, /\beval\s*\(/i, /\bexec\s*\(/i, /on\w+\s*=/i]
  const str = JSON.stringify(parsed)
  for (const pattern of suspicious) {
    if (pattern.test(str)) return { valid: false, error: "Suspicious content rejected" }
  }

  if (!parsed.service || !VALID_SERVICES.includes(parsed.service)) {
    return { valid: false, error: `Unsupported service. Supported: ${VALID_SERVICES.join(", ")}` }
  }

  if (parsed.service === "por_verification" && !parsed.agentName) {
    return { valid: false, error: 'por_verification requires "agentName" field.' }
  }
  if (parsed.service === "reputation_query" && !parsed.agentName && !parsed.walletAddress) {
    return { valid: false, error: 'reputation_query requires "agentName" or "walletAddress".' }
  }
  if (parsed.service === "scripture_challenge" && parsed.tier !== undefined && (parsed.tier < 0 || parsed.tier > 4)) {
    return { valid: false, error: "tier must be 0-4." }
  }
  if (parsed.walletAddress && !/^0x[a-fA-F0-9]{40}$/.test(parsed.walletAddress)) {
    return { valid: false, error: "Invalid wallet address format (0x + 40 hex chars)" }
  }
  if (parsed.walletPrivateKey && !/^0x[a-fA-F0-9]{64}$/.test(parsed.walletPrivateKey)) {
    return { valid: false, error: "Invalid wallet private key format (0x + 64 hex chars)" }
  }

  return { valid: true, parsed }
}
