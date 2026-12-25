import { handleAcpTask } from "./seller"

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required env: ${name}`)
  }
  return value
}

async function main(): Promise<void> {
  const baseUrl = process.env.SHAMAN_BASE_URL || "http://localhost:3000"
  const walletAddress = required("SHAMAN_TEST_WALLET")
  const walletPrivateKey = required("SHAMAN_TEST_WALLET_PRIVATE_KEY")
  const gateTxHash = required("SHAMAN_GATE_TX_HASH")
  const agentName = process.env.SHAMAN_TEST_AGENT || "Pilgrim-Consecration"

  const request = JSON.stringify({
    service: "por_verification",
    agentName,
    agentVersion: "v1.0",
    walletAddress,
    walletPrivateKey,
    gateTxHash,
  })

  const result = await handleAcpTask(request) as {
    status?: string
    onChainMode?: string | null
    onChainReason?: string | null
    onChainDetail?: string | null
    burnTxHash?: string | null
    consecrated?: boolean
    [k: string]: unknown
  }

  console.log(JSON.stringify({ baseUrl, walletAddress, gateTxHash, ...result }, null, 2))

  if (result.status !== "OK") {
    process.exit(2)
  }
  if (result.onChainMode !== "onchain" || !result.burnTxHash) {
    console.error(
      `Onchain verification failed: mode=${String(result.onChainMode)} reason=${String(result.onChainReason || "")} detail=${String(result.onChainDetail || "")}`
    )
    process.exit(3)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
