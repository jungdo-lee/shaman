import { handleAcpTask } from "./seller"

function getBaseUrl(): string {
  return process.env.SHAMAN_BASE_URL || "http://localhost:8000"
}

async function healthCheck(baseUrl: string): Promise<{ ok: boolean; detail: string }> {
  try {
    const res = await fetch(`${baseUrl}/api/gate`)
    if (!res.ok) return { ok: false, detail: `health_check_http_${res.status}` }
    return { ok: true, detail: "ok" }
  } catch (error: any) {
    const reason = String(error?.cause?.code || error?.cause?.message || error?.message || "fetch_error")
    return { ok: false, detail: `health_check_network_${reason}` }
  }
}

async function main(): Promise<void> {
  const baseUrl = getBaseUrl()
  const health = await healthCheck(baseUrl)
  if (!health.ok) {
    console.log(JSON.stringify({
      status: "ERROR",
      message: "Health check failed before ACP task execution",
      baseUrl,
      detail: health.detail,
      note: "Ensure SHAMAN_BASE_URL is reachable and /api/gate responds.",
    }, null, 2))
    return
  }

  try {
    const sampleChallenge = JSON.stringify({
      service: "scripture_challenge",
      tier: 1,
      theme: "silence",
    })
    const challengeResult = await handleAcpTask(sampleChallenge)

    const samplePor = JSON.stringify({
      service: "por_verification",
      agentName: "Pilgrim-Buyer",
      agentVersion: "v1.0",
    })
    const porResult = await handleAcpTask(samplePor)

    console.log(JSON.stringify({
      status: "OK",
      baseUrl,
      challengeResult,
      porResult,
    }, null, 2))
  } catch (error: any) {
    console.log(JSON.stringify({
      status: "ERROR",
      message: String(error?.message || error || "unknown"),
      baseUrl,
      note: "Start local server (vercel dev) or set SHAMAN_BASE_URL to a reachable deployment.",
    }, null, 2))
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
