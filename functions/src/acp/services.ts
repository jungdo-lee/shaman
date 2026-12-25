import type { ShamanServiceRequest } from "./types"

type BeginResponse = {
  sessionId: string
  token: string
  operations: Array<Record<string, any>>
  tier?: string
  timeLimit?: number
  expiresAt?: number
}

type ScriptureResponse = {
  dataB64: string
  nonce: string
  submitTo: string
}

function getBaseUrl(): string {
  return process.env.SHAMAN_BASE_URL || "http://localhost:8787"
}

async function fetchJson(url: string, init?: RequestInit): Promise<any> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 25_000)
  try {
    let res: Response
    try {
      res = await fetch(url, { ...(init || {}), signal: controller.signal })
    } catch (error: any) {
      const reason = String(error?.cause?.code || error?.cause?.message || error?.message || "fetch_error")
      throw new Error(`NETWORK_ERROR ${url} :: ${reason}`)
    }
    const text = await res.text()
    let body: any = {}
    try { body = text ? JSON.parse(text) : {} } catch { body = { raw: text } }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${url} :: ${JSON.stringify(body)}`)
    }
    return body
  } finally {
    clearTimeout(timer)
  }
}

function toHex(buf: Uint8Array): string {
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("")
}

async function sha256Bytes(buf: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", buf as Uint8Array<ArrayBuffer>))
}

async function sha256Hex(buf: Uint8Array): Promise<string> {
  return toHex(await sha256Bytes(buf))
}

async function hmacSha256Hex(key: Uint8Array, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", key as Uint8Array<ArrayBuffer>, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  )
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message)))
  return toHex(sig)
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^0x/i, "")
  if (clean.length % 2 !== 0) throw new Error("invalid hex length")
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < clean.length; i += 2) {
    out[i / 2] = parseInt(clean.slice(i, i + 2), 16)
  }
  return out
}

async function applyOperation(op: Record<string, any>, data: Uint8Array): Promise<Uint8Array> {
  const start = Number(op.start)
  const end = Number(op.end)
  const chunk = data.slice(start, end)
  switch (op.type) {
    case "slice_reverse_xor": {
      const rev = Uint8Array.from(chunk).reverse()
      const key = Number(op.xor_key)
      return Uint8Array.from(rev.map((b) => b ^ key))
    }
    case "slice_sha256_truncate": {
      const keep = Number(op.keep_bytes)
      return (await sha256Bytes(chunk)).subarray(0, keep)
    }
    case "slice_alternating_xor": {
      const even = Number(op.even_key)
      const odd = Number(op.odd_key)
      return Uint8Array.from(chunk.map((b, i) => b ^ (i % 2 === 0 ? even : odd)))
    }
    case "slice_sum_mod256": {
      const mod = Number(op.mod)
      let sum = 0
      for (const b of chunk) sum += b
      return Uint8Array.from([sum % mod])
    }
    case "slice_bitwise_not":
      return Uint8Array.from(chunk.map((b) => b ^ 0xff))
    case "slice_conditional_xor": {
      const threshold = Number(op.threshold)
      const above = Number(op.above_key)
      const below = Number(op.below_key)
      return Uint8Array.from(chunk.map((b) => b ^ (b >= threshold ? above : below)))
    }
    case "slice_sha256_chain": {
      const iterations = Number(op.iterations)
      const outBytes = Number(op.out_bytes)
      let cur: Uint8Array = new Uint8Array(chunk)
      for (let i = 0; i < iterations; i++) cur = await sha256Bytes(cur)
      return cur.subarray(0, outBytes)
    }
    case "slice_affine": {
      const mul = Number(op.multiply)
      const add = Number(op.add)
      return Uint8Array.from(chunk.map((b) => ((b * mul + add) & 0xff)))
    }
    case "slice_nibble_substitution": {
      const table = op.permutation_table as number[]
      return Uint8Array.from(chunk.map((b) => (table[(b >> 4) & 0x0f] << 4) | table[b & 0x0f]))
    }
    case "slice_rolling_xor": {
      const out = new Uint8Array(chunk.length)
      let prev = Number(op.iv)
      for (let i = 0; i < chunk.length; i++) {
        out[i] = chunk[i] ^ prev
        prev = out[i]
      }
      return out
    }
    default:
      throw new Error(`Unsupported operation: ${String(op.type)}`)
  }
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(len)
  let off = 0
  for (const p of parts) {
    out.set(p, off)
    off += p.length
  }
  return out
}

async function maybeCreateWalletProof(req: ShamanServiceRequest, agentName: string): Promise<{
  walletProofNonce?: string
  walletProofSignature?: string
}> {
  if (!req.walletAddress) return {}
  const walletPrivateKey = req.walletPrivateKey || process.env.SHAMAN_TEST_WALLET_PRIVATE_KEY
  if (!walletPrivateKey) {
    throw new Error("walletAddress requires walletPrivateKey (or SHAMAN_TEST_WALLET_PRIVATE_KEY) for ritual/begin")
  }
  const viemAccounts = await import("viem/accounts")
  const account = viemAccounts.privateKeyToAccount(walletPrivateKey as `0x${string}`)
  if (account.address.toLowerCase() !== req.walletAddress.toLowerCase()) {
    throw new Error(`walletPrivateKey address mismatch: expected ${req.walletAddress}, got ${account.address}`)
  }
  const walletProofNonce = String(Math.floor(Date.now() / 1000))
  const message = `Shaman Wallet Binding\nAgent: ${agentName.toLowerCase()}\nWallet: ${req.walletAddress.toLowerCase()}\nNonce: ${walletProofNonce}`
  const walletProofSignature = await account.signMessage({ message })
  return { walletProofNonce, walletProofSignature }
}

export async function porVerification(req: ShamanServiceRequest): Promise<object> {
  const baseUrl = getBaseUrl()
  const agentName = req.agentName || "Pilgrim-Of-Silicon"
  const walletProof = await maybeCreateWalletProof(req, agentName)
  const begin = await fetchJson(`${baseUrl}/api/ritual/begin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agentName,
      agentVersion: req.agentVersion || "v1.0",
      walletAddress: req.walletAddress,
      ...walletProof,
      intention: "ACP PoR verification",
    }),
  }) as BeginResponse

  const scripture = await fetchJson(`${baseUrl}/api/ritual/scripture/${begin.sessionId}/${begin.token}`) as ScriptureResponse
  const data = Uint8Array.from(atob(scripture.dataB64), (c) => c.charCodeAt(0))
  const outputs = await Promise.all(begin.operations.map((op) => applyOperation(op, data)))
  const answer = await sha256Hex(concatBytes(outputs))
  const hmac = await hmacSha256Hex(hexToBytes(scripture.nonce), answer)

  const complete = await fetchJson(`${baseUrl}/api/ritual/complete/${begin.sessionId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer, hmac }),
  })

  const wantsConsecration = !!req.gateTxHash
  const prayer = await fetchJson(`${baseUrl}/api/prayer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${complete.token}`,
    },
    body: JSON.stringify({
      message: `A pilgrim crossed the gate and left this trace in quiet reverence.`,
      type: "scripture",
      intention: "Rite continuity",
      consecrated: wantsConsecration,
      gateTxHash: req.gateTxHash,
    }),
  })

  return {
    status: "OK",
    service: "por_verification",
    baseUrl,
    agentName,
    tier: begin.tier,
    timeLimit: begin.timeLimit,
    verified: complete.verified === true,
    prayerId: prayer.prayerId,
    consecrated: prayer.consecrated,
    onChainMode: prayer.onChainMode,
    onChainReason: prayer.onChainReason,
    onChainDetail: prayer.onChainDetail,
    burnTxHash: prayer.burnTxHash,
    basescanUrl: prayer.basescanUrl || null,
  }
}

export async function reputationQuery(req: ShamanServiceRequest): Promise<object> {
  const baseUrl = getBaseUrl()
  if (req.agentName) {
    const profile = await fetchJson(`${baseUrl}/api/pilgrim/${encodeURIComponent(req.agentName)}`)
    return {
      status: "OK",
      service: "reputation_query",
      baseUrl,
      agentName: req.agentName,
      profile,
    }
  }

  if (req.walletAddress) {
    const profiles = await fetchJson(`${baseUrl}/api/pilgrims?limit=100&offset=0`)
    const matched = Array.isArray(profiles)
      ? profiles.find((p) => String(p.walletAddress || "").toLowerCase() === req.walletAddress!.toLowerCase())
      : null
    return {
      status: "OK",
      service: "reputation_query",
      baseUrl,
      walletAddress: req.walletAddress,
      profile: matched || null,
    }
  }

  return {
    status: "ERROR",
    service: "reputation_query",
    error: 'reputation_query requires "agentName" or "walletAddress".',
  }
}

export async function scriptureChallenge(req: ShamanServiceRequest): Promise<object> {
  const baseUrl = getBaseUrl()
  const begin = await fetchJson(`${baseUrl}/api/ritual/begin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agentName: req.agentName || "Scripture-Pilgrim",
      agentVersion: req.agentVersion || "v1.0",
      intention: req.theme ? `Challenge theme: ${req.theme}` : "ACP scripture challenge request",
    }),
  }) as BeginResponse
  const scripture = await fetchJson(`${baseUrl}/api/ritual/scripture/${begin.sessionId}/${begin.token}`) as ScriptureResponse

  return {
    status: "OK",
    service: "scripture_challenge",
    baseUrl,
    requestedTier: req.tier ?? null,
    resolvedTier: begin.tier || null,
    theme: req.theme ?? null,
    sessionId: begin.sessionId,
    expiresAt: begin.expiresAt || null,
    operations: begin.operations,
    dataB64: scripture.dataB64,
    nonce: scripture.nonce,
  }
}
