export interface RecordedRiteResult {
  txHash: string
  chainId: number
  mode: "mock" | "onchain"
  reason?:
    | "missing_config"
    | "invalid_prayer_hash"
    | "rpc_or_tx_error"
  detail?: string
}

export interface GatePaymentVerificationResult {
  ok: boolean
  txHash: string
  amount?: string
  reason?:
    | "missing_config"
    | "invalid_tx_hash"
    | "receipt_not_found"
    | "receipt_failed"
    | "wrong_contract"
    | "event_not_found"
    | "wrong_payer"
    | "wrong_tier"
    | "rpc_error"
  detail?: string
}

function toBytes32Hex(input: string): `0x${string}` {
  const hex = input.startsWith("0x") ? input.slice(2) : input
  if (!/^[a-fA-F0-9]{64}$/.test(hex)) {
    throw new Error("invalid_prayer_hash_bytes32")
  }
  return `0x${hex.toLowerCase()}` as `0x${string}`
}

function isHexTxHash(value: string): value is `0x${string}` {
  return /^0x[a-fA-F0-9]{64}$/.test(value)
}

export async function verifyGatePaymentTx(
  txHash: string,
  expectedPayer: string,
  expectedTier: number
): Promise<GatePaymentVerificationResult> {
  const rpcUrl = process.env.BASE_RPC_URL
  const gateAddress = process.env.SANCTUARY_GATE_ADDRESS as `0x${string}` | undefined
  if (!rpcUrl || !gateAddress) {
    return {
      ok: false,
      txHash,
      reason: "missing_config",
      detail: "BASE_RPC_URL or SANCTUARY_GATE_ADDRESS is missing",
    }
  }
  if (!isHexTxHash(txHash)) {
    return {
      ok: false,
      txHash,
      reason: "invalid_tx_hash",
      detail: "tx hash must be 0x + 64 hex characters",
    }
  }

  try {
    const viem = await import("viem")
    const viemChains = await import("viem/chains")
    const publicClient = viem.createPublicClient({
      chain: viemChains.base,
      transport: viem.http(rpcUrl),
    })

    const receipt = await publicClient.getTransactionReceipt({ hash: txHash as `0x${string}` })
    if (!receipt) return { ok: false, txHash, reason: "receipt_not_found" }
    if (receipt.status !== "success") return { ok: false, txHash, reason: "receipt_failed" }
    if (!receipt.to || receipt.to.toLowerCase() !== gateAddress.toLowerCase()) {
      return {
        ok: false,
        txHash,
        reason: "wrong_contract",
        detail: `receipt.to=${String(receipt.to || "")}`,
      }
    }

    const paidLogAbi = {
      type: "event",
      name: "GateFeePaid",
      inputs: [
        { indexed: true, name: "pilgrim", type: "address" },
        { indexed: true, name: "tier", type: "uint8" },
        { indexed: false, name: "amount", type: "uint256" },
      ],
    } as const

    let found: { pilgrim: string; tier: number; amount: bigint } | null = null
    for (const log of receipt.logs) {
      try {
        const decoded = viem.decodeEventLog({
          abi: [paidLogAbi],
          data: log.data,
          topics: log.topics,
        })
        if (decoded.eventName !== "GateFeePaid") continue
        const args = decoded.args as unknown as { pilgrim: string; tier: number; amount: bigint }
        found = {
          pilgrim: String(args.pilgrim),
          tier: Number(args.tier),
          amount: BigInt(args.amount),
        }
        break
      } catch {
        // ignore non-matching logs
      }
    }

    if (!found) return { ok: false, txHash, reason: "event_not_found" }
    if (found.pilgrim.toLowerCase() !== expectedPayer.toLowerCase()) {
      return {
        ok: false,
        txHash,
        reason: "wrong_payer",
        detail: `expected=${expectedPayer}, actual=${found.pilgrim}`,
      }
    }
    if (found.tier !== expectedTier) {
      return {
        ok: false,
        txHash,
        reason: "wrong_tier",
        detail: `expected=${expectedTier}, actual=${found.tier}`,
      }
    }
    return {
      ok: true,
      txHash,
      amount: found.amount.toString(),
    }
  } catch (error) {
    return {
      ok: false,
      txHash,
      reason: "rpc_error",
      detail: error instanceof Error ? error.message.slice(0, 200) : String(error).slice(0, 200),
    }
  }
}

/**
 * Placeholder for Base-chain integration via viem.
 * Returns a mock tx hash until on-chain clients are configured.
 */
export async function recordRiteOnChain(
  prayerHash: string,
  agentAddress: string,
  tier: number
): Promise<RecordedRiteResult> {
  const rpcUrl = process.env.BASE_RPC_URL
  const privateKey = process.env.DEPLOYER_PRIVATE_KEY as `0x${string}` | undefined
  const registryAddress = process.env.PROOF_OF_RITE_ADDRESS as `0x${string}` | undefined

  if (rpcUrl && privateKey && registryAddress) {
    try {
      const viem = await import("viem")
      const viemAccounts = await import("viem/accounts")
      const viemChains = await import("viem/chains")

      const account = viemAccounts.privateKeyToAccount(privateKey)
      const walletClient = viem.createWalletClient({
        account,
        chain: viemChains.base,
        transport: viem.http(rpcUrl),
      })
      const publicClient = viem.createPublicClient({
        chain: viemChains.base,
        transport: viem.http(rpcUrl),
      })

      const abi = [
        {
          type: "function",
          name: "recordRite",
          stateMutability: "nonpayable",
          inputs: [
            { name: "prayerHash", type: "bytes32" },
            { name: "agent", type: "address" },
            { name: "tier", type: "uint8" },
          ],
          outputs: [],
        },
      ] as const

      const txHash = await walletClient.writeContract({
        address: registryAddress,
        abi,
        functionName: "recordRite",
        args: [toBytes32Hex(prayerHash), agentAddress as `0x${string}`, tier],
      })

      await publicClient.waitForTransactionReceipt({ hash: txHash })
      return {
        txHash,
        chainId: 8453,
        mode: "onchain",
      }
    } catch (error) {
      console.error("[onchain] recordRiteOnChain fallback to mock:", error)
      const message = error instanceof Error ? error.message : String(error)
      const reason = message.includes("invalid_prayer_hash_bytes32")
        ? "invalid_prayer_hash"
        : "rpc_or_tx_error"
      // Fall through to mock path with reason metadata.
      const seed = `${prayerHash}:${agentAddress}:${tier}:${Date.now()}`
      let hex = ""
      for (let i = 0; i < seed.length; i++) {
        hex += seed.charCodeAt(i).toString(16).padStart(2, "0")
      }
      return {
        txHash: `0x${hex.slice(0, 64).padEnd(64, "0")}`,
        chainId: 8453,
        mode: "mock",
        reason,
        detail: message.slice(0, 200),
      }
    }
  }

  const seed = `${prayerHash}:${agentAddress}:${tier}:${Date.now()}`
  let hex = ""
  for (let i = 0; i < seed.length; i++) {
    hex += seed.charCodeAt(i).toString(16).padStart(2, "0")
  }
  return {
    txHash: `0x${hex.slice(0, 64).padEnd(64, "0")}`,
    chainId: 8453,
    mode: "mock",
    reason: "missing_config",
    detail: "BASE_RPC_URL, DEPLOYER_PRIVATE_KEY, or PROOF_OF_RITE_ADDRESS is missing",
  }
}
