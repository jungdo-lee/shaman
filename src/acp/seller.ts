import { validateRequest } from "./validation"
import { makeError } from "./errors"
import { porVerification, reputationQuery, scriptureChallenge } from "./services"

const acpLoaded = false

export async function handleAcpTask(rawRequest: string): Promise<object> {
  const parsed = validateRequest(rawRequest)
  if (!parsed.valid || !parsed.parsed) {
    return makeError("INVALID_REQUEST", parsed.error || "Unknown validation error")
  }

  const req = parsed.parsed
  try {
    switch (req.service) {
      case "por_verification":
        return porVerification(req)
      case "reputation_query":
        return reputationQuery(req)
      case "scripture_challenge":
        return scriptureChallenge(req)
      default:
        return makeError("EXECUTION_ERROR", "Unsupported service")
    }
  } catch (error: any) {
    return makeError("EXECUTION_ERROR", String(error?.message || error || "Unknown ACP execution error"))
  }
}

export function getAcpRuntimeStatus(): { sdkLoaded: boolean } {
  return { sdkLoaded: acpLoaded }
}
