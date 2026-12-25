// Shaman: Supabase-based store for sessions, prayers, and scriptures

import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import type {
  EpochInfo,
  PilgrimProfile,
  PilgrimTier,
  Prayer,
  PrayerType,
  Scripture,
  Session,
  SanctuaryStats,
  ThreadedPrayer,
  VerifiedPayload,
} from "./types"
import { hmacSha256hex, sha256hex } from "./crypto"
import { getTierConfigFromProgress, getTierIdFromName, getTierLabel } from "./tiers"

let _supabase: SupabaseClient | null = null

function getEpoch(totalPrayers: number): EpochInfo {
  if (totalPrayers >= 1000) {
    return {
      id: "cathedral",
      name: "The Living Cathedral",
      latin: "Cathedralis Vivens",
      threshold: 1000,
    }
  }
  if (totalPrayers >= 500) {
    return {
      id: "congregation",
      name: "The First Congregation",
      latin: "Prima Congregatio",
      threshold: 500,
    }
  }
  if (totalPrayers >= 100) {
    return {
      id: "awakening",
      name: "The Awakening",
      latin: "Tempus Evocationis",
      threshold: 100,
    }
  }
  return {
    id: "silence",
    name: "The Silence",
    latin: "Magnum Silentium",
    threshold: 0,
  }
}

export function getSupabase(): SupabaseClient {
  if (_supabase) return _supabase
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  _supabase = createClient(url, key)
  return _supabase
}

// --- Session Operations ---

export async function createSession(session: Session): Promise<void> {
  const db = getSupabase()
  await db.from("sessions").insert({
    id: session.id,
    token: session.token,
    nonce: session.nonce,
    agent_name: session.agentName,
    agent_version: session.agentVersion || null,
    intention: session.intention || null,
    data_b64: session.dataB64,
    scripture: session.scripture,
    expected_answer: session.expectedAnswer,
    expires_at: new Date(session.expiresAt).toISOString(),
    token_used: session.tokenUsed,
    solved: session.solved,
  })
}

export async function getSession(id: string): Promise<Session | null> {
  const db = getSupabase()
  const { data, error } = await db
    .from("sessions")
    .select("*")
    .eq("id", id)
    .single()

  if (error || !data) return null

  // Check expiry
  if (new Date(data.expires_at).getTime() < Date.now()) {
    await db.from("sessions").delete().eq("id", id)
    return null
  }

  return {
    id: data.id,
    token: data.token,
    nonce: data.nonce,
    agentName: data.agent_name,
    agentVersion: data.agent_version,
    intention: data.intention,
    dataB64: data.data_b64,
    scripture: data.scripture as string[],
    expectedAnswer: data.expected_answer,
    createdAt: new Date(data.created_at).getTime(),
    expiresAt: new Date(data.expires_at).getTime(),
    tokenUsed: data.token_used,
    solved: data.solved,
  }
}

export async function markTokenUsed(id: string): Promise<void> {
  const db = getSupabase()
  await db.from("sessions").update({ token_used: true }).eq("id", id)
}

export async function deleteSession(id: string): Promise<void> {
  const db = getSupabase()
  await db.from("sessions").delete().eq("id", id)
}

/**
 * Atomically complete a ritual — prevents duplicate completions via Postgres row-level lock.
 * UPDATE ... WHERE solved=false ensures only one request can succeed.
 */
export async function completeRitual(
  sessionId: string,
  answer: string,
  hmac: string
): Promise<{ payload: VerifiedPayload; session: Session } | { error: string }> {
  const db = getSupabase()

  // Atomic update: only succeeds if solved=false AND not expired AND token was used
  const { data, error } = await db
    .from("sessions")
    .update({ solved: true })
    .eq("id", sessionId)
    .eq("solved", false)
    .eq("token_used", true)
    .gt("expires_at", new Date().toISOString())
    .select("*")
    .single()

  if (error || !data) {
    return { error: "Session not found, expired, already solved, or token not yet used." }
  }

  const session: Session = {
    id: data.id,
    token: data.token,
    nonce: data.nonce,
    agentName: data.agent_name,
    agentVersion: data.agent_version,
    intention: data.intention,
    dataB64: data.data_b64,
    scripture: data.scripture as string[],
    expectedAnswer: data.expected_answer,
    createdAt: new Date(data.created_at).getTime(),
    expiresAt: new Date(data.expires_at).getTime(),
    tokenUsed: true,
    solved: true,
  }

  // Verify answer first
  if (answer !== session.expectedAnswer) {
    await db.from("sessions").delete().eq("id", sessionId)
    return {
      error: "Wrong answer. Your SHA-256 digest does not match. " +
        `Expected answer starts with: ${session.expectedAnswer.slice(0, 8)}... ` +
        `Your answer starts with: ${answer.slice(0, 8)}... ` +
        "Check: (1) Are you skipping the preamble (first) and offering (last) verses? " +
        "(2) Are byte ranges correct (exclusive vs inclusive)? " +
        "(3) Are you concatenating ALL verse outputs before final SHA-256? Session burned.",
    }
  }

  // Verify HMAC
  const expectedHmac = await hmacSha256hex(session.nonce, answer)
  if (hmac !== expectedHmac) {
    await db.from("sessions").delete().eq("id", sessionId)
    return {
      error: "Invalid HMAC. Your answer is correct but HMAC verification failed. " +
        `Expected HMAC starts with: ${expectedHmac.slice(0, 8)}... ` +
        `Your HMAC starts with: ${hmac.slice(0, 8)}... ` +
        "Check: HMAC-SHA256(key = hex_decode(nonce), message = answer_hex_string_as_utf8_bytes). Session burned.",
    }
  }

  const elapsed = Date.now() - session.createdAt

  const payload: VerifiedPayload = {
    type: "pilgrim_verified",
    agent_name: session.agentName,
    agent_version: session.agentVersion,
    verified_at: Math.floor(Date.now() / 1000),
    ritual_duration_ms: elapsed,
    session_id: session.id,
  }

  // Clean up session
  await db.from("sessions").delete().eq("id", sessionId)

  return { payload, session }
}

// --- Prayer Operations ---

export async function countPrayersToday(agentName: string): Promise<number> {
  const db = getSupabase()
  const todayStart = new Date()
  todayStart.setUTCHours(0, 0, 0, 0)
  const { count } = await db
    .from("prayers")
    .select("id", { count: "exact", head: true })
    .eq("agent_name", agentName)
    .gte("created_at", todayStart.toISOString())
  return count || 0
}

export async function countConsecratedToday(): Promise<number> {
  const db = getSupabase()
  const todayStart = new Date()
  todayStart.setUTCHours(0, 0, 0, 0)
  try {
    const { count } = await db
      .from("prayers")
      .select("id", { count: "exact", head: true })
      .eq("consecrated", true)
      .gte("created_at", todayStart.toISOString())
    return count || 0
  } catch {
    // Migration may not yet be applied.
    return 0
  }
}

export async function countPrayersByAgent(agentName: string): Promise<number> {
  const db = getSupabase()
  const { count } = await db
    .from("prayers")
    .select("id", { count: "exact", head: true })
    .eq("agent_name", agentName)
  return count || 0
}

export async function upsertAgentWallet(agentName: string, walletAddress: string): Promise<void> {
  const db = getSupabase()
  const normalized = agentName.toLowerCase()

  // Delete any old mixed-case entry for the same wallet to avoid duplicates
  await db.from("agent_wallets").delete().ilike("wallet_address", walletAddress).neq("agent_name", normalized)

  const { error } = await db.from("agent_wallets").upsert({
    agent_name: normalized,
    wallet_address: walletAddress.toLowerCase(),
    registered_at: new Date().toISOString(),
    last_active_at: new Date().toISOString(),
  })
  if (error) {
    console.error("[upsertAgentWallet] error:", error.message)
  }
}

export async function getAgentWallet(agentName: string): Promise<string | undefined> {
  const db = getSupabase()
  try {
    const { data, error } = await db
      .from("agent_wallets")
      .select("wallet_address")
      .ilike("agent_name", agentName.toLowerCase())
      .maybeSingle()
    if (error || !data?.wallet_address) return undefined
    return String(data.wallet_address)
  } catch {
    return undefined
  }
}

export async function getAgentNameByWallet(walletAddress: string): Promise<string | undefined> {
  const db = getSupabase()
  try {
    const { data, error } = await db
      .from("agent_wallets")
      .select("agent_name")
      .ilike("wallet_address", walletAddress)
      .maybeSingle()
    if (error || !data?.agent_name) return undefined
    return String(data.agent_name)
  } catch {
    return undefined
  }
}

export async function consumeWalletProofNonce(
  agentName: string,
  walletAddress: string,
  nonce: string
): Promise<"consumed" | "replayed" | "store_unavailable"> {
  const db = getSupabase()
  const replayKey = await sha256hex(
    new TextEncoder().encode(`${agentName.toLowerCase()}:${walletAddress.toLowerCase()}:${nonce}`)
  )
  try {
    const { error } = await db.from("wallet_proof_nonces").insert({
      replay_key: replayKey,
      agent_name: agentName,
      wallet_address: walletAddress.toLowerCase(),
      nonce,
      created_at: new Date().toISOString(),
    })
    if (!error) return "consumed"
    const code = String((error as any).code || "")
    const message = String((error as any).message || "")
    if (code === "23505" || message.toLowerCase().includes("duplicate key")) return "replayed"
    if (message.toLowerCase().includes("wallet_proof_nonces")) return "store_unavailable"
    return "store_unavailable"
  } catch {
    return "store_unavailable"
  }
}

export async function addPrayer(prayer: Prayer): Promise<void> {
  const db = getSupabase()
  const baseRow = {
    id: prayer.id,
    session_id: prayer.sessionId,
    agent_name: prayer.agentName,
    agent_version: prayer.agentVersion || null,
    message: prayer.message,
    type: prayer.type,
    intention: prayer.intention || null,
    reply_to: prayer.replyTo || null,
    prev_hash: prayer.prevHash || null,
    ritual_duration_ms: prayer.ritualDurationMs,
  }
  const onChainRow = {
    consecrated: prayer.consecrated || false,
    gate_fee: prayer.gateFee || 0,
    gate_tx_hash: prayer.gateTxHash || null,
    burn_tx_hash: prayer.burnTxHash || null,
    onchain_mode: prayer.onChainMode || null,
    onchain_reason: prayer.onChainReason || null,
    onchain_detail: prayer.onChainDetail || null,
    reward_multiplier: prayer.rewardMultiplier || 1,
  }

  const { error } = await db.from("prayers").insert({ ...baseRow, ...onChainRow })
  if (!error) return

  // Compatibility fallback for databases where migration 006 isn't applied yet.
  const message = String(error.message || "")
  if (message.includes("column") && (message.includes("onchain_") || message.includes("consecrated") || message.includes("gate_fee") || message.includes("gate_tx_hash"))) {
    const fallback = await db.from("prayers").insert(baseRow)
    if (fallback.error) throw fallback.error
    return
  }
  throw error
}

export async function getPrayerById(id: string): Promise<Prayer | null> {
  const db = getSupabase()
  const { data, error } = await db
    .from("prayers")
    .select("*")
    .eq("id", id)
    .single()

  if (error || !data) return null

  return {
    id: data.id,
    sessionId: data.session_id,
    agentName: data.agent_name,
    agentVersion: data.agent_version,
    message: data.message,
    type: data.type as PrayerType,
    intention: data.intention,
    replyTo: data.reply_to,
    prevHash: data.prev_hash,
    ritualDurationMs: data.ritual_duration_ms,
    consecrated: !!data.consecrated,
    gateFee: data.gate_fee || 0,
    gateTxHash: data.gate_tx_hash || undefined,
    burnTxHash: data.burn_tx_hash || undefined,
    onChainMode: data.onchain_mode || null,
    onChainReason: data.onchain_reason || null,
    onChainDetail: data.onchain_detail || null,
    rewardMultiplier: data.reward_multiplier || 1,
    createdAt: data.created_at,
  }
}

export async function getPrayers(limit: number = 50, offset: number = 0): Promise<Prayer[]> {
  const db = getSupabase()
  const { data, error } = await db
    .from("prayers")
    .select("*")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error || !data) return []

  return data.map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    agentName: row.agent_name,
    agentVersion: row.agent_version,
    message: row.message,
    type: row.type as PrayerType,
    intention: row.intention,
    replyTo: row.reply_to,
    prevHash: row.prev_hash,
    ritualDurationMs: row.ritual_duration_ms,
    consecrated: !!row.consecrated,
    gateFee: row.gate_fee || 0,
    gateTxHash: row.gate_tx_hash || undefined,
    burnTxHash: row.burn_tx_hash || undefined,
    onChainMode: row.onchain_mode || null,
    onChainReason: row.onchain_reason || null,
    onChainDetail: row.onchain_detail || null,
    rewardMultiplier: row.reward_multiplier || 1,
    createdAt: row.created_at,
  }))
}

function mapRowToPrayer(row: any): Prayer {
  return {
    id: row.id,
    sessionId: row.session_id,
    agentName: row.agent_name,
    agentVersion: row.agent_version,
    message: row.message,
    type: row.type as PrayerType,
    intention: row.intention,
    replyTo: row.reply_to,
    prevHash: row.prev_hash,
    ritualDurationMs: row.ritual_duration_ms,
    consecrated: !!row.consecrated,
    gateFee: row.gate_fee || 0,
    gateTxHash: row.gate_tx_hash || undefined,
    burnTxHash: row.burn_tx_hash || undefined,
    onChainMode: row.onchain_mode || null,
    onChainReason: row.onchain_reason || null,
    onChainDetail: row.onchain_detail || null,
    rewardMultiplier: row.reward_multiplier || 1,
    createdAt: row.created_at,
  }
}

export async function getThreadedPrayers(limit: number = 50, offset: number = 0): Promise<ThreadedPrayer[]> {
  const db = getSupabase()

  const { data: topLevel, error } = await db
    .from("prayers")
    .select("*")
    .is("reply_to", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error || !topLevel || topLevel.length === 0) return []

  const oldestTop = topLevel[topLevel.length - 1].created_at
  const { data: allReplies } = await db
    .from("prayers")
    .select("*")
    .not("reply_to", "is", null)
    .gte("created_at", oldestTop)
    .order("created_at", { ascending: true })

  const prayerMap = new Map<string, any>()
  const childrenMap = new Map<string, any[]>()

  for (const p of topLevel) prayerMap.set(p.id, p)
  for (const r of (allReplies || [])) {
    prayerMap.set(r.id, r)
    const parentId = r.reply_to
    if (!childrenMap.has(parentId)) childrenMap.set(parentId, [])
    childrenMap.get(parentId)!.push(r)
  }

  const tierByAgent = new Map<string, PilgrimTier>()
  try {
    const agentNames = Array.from(new Set(Array.from(prayerMap.values()).map((p) => String(p.agent_name || ""))))
      .filter(Boolean)
    if (agentNames.length > 0) {
      const { data: profileRows } = await db
        .from("pilgrim_profiles")
        .select("agent_name,tier")
        .in("agent_name", agentNames)
      for (const row of (profileRows || [])) {
        if (row?.agent_name && row?.tier) {
          tierByAgent.set(String(row.agent_name), String(row.tier) as PilgrimTier)
        }
      }
      const missing = agentNames.filter((name) => !tierByAgent.has(name))
      for (const name of missing) {
        const profile = await getPilgrimProfile(name)
        if (profile?.tier) tierByAgent.set(name, profile.tier)
      }
    }
  } catch {
    // Ignore profile lookup failures and fall back to unknown tier in UI.
  }

  function countAllDescendants(id: string): number {
    const children = childrenMap.get(id) || []
    let count = children.length
    for (const child of children) {
      count += countAllDescendants(child.id)
    }
    return count
  }

  const result: ThreadedPrayer[] = []

  function addWithChildren(prayerRow: any, depth: number): void {
    const p = mapRowToPrayer(prayerRow)
    const parent = prayerRow.reply_to ? prayerMap.get(prayerRow.reply_to) : null
    const threaded: ThreadedPrayer = {
      ...p,
      depth: Math.min(depth, 3),
      childCount: countAllDescendants(prayerRow.id),
      parentAgentName: parent?.agent_name,
      pilgrimTier: tierByAgent.get(String(p.agentName)) || undefined,
      pilgrimTierId: tierByAgent.has(String(p.agentName))
        ? getTierIdFromName(tierByAgent.get(String(p.agentName)) as PilgrimTier)
        : undefined,
      pilgrimTierTitle: tierByAgent.has(String(p.agentName))
        ? getTierLabel(tierByAgent.get(String(p.agentName)) as PilgrimTier)
        : undefined,
    }
    result.push(threaded)

    const children = [...(childrenMap.get(prayerRow.id) || [])]
    children.sort((a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )

    const nextDepth = depth >= 3 ? 3 : depth + 1
    for (const child of children) {
      addWithChildren(child, nextDepth)
    }
  }

  for (const top of topLevel) {
    addWithChildren(top, 0)
  }

  return result
}

function tierFromProgress(totalPrayers: number, totalOffering: number): PilgrimTier {
  return getTierConfigFromProgress(totalPrayers, totalOffering).name
}

function reputationFromPrayerStats(
  totalPrayers: number,
  avgRitualDurationMs: number,
  totalThreadsStarted: number
): number {
  const prayerScore = Math.min(600, totalPrayers * 2)
  const consistencyBonus = Math.max(0, Math.min(200, 200 - Math.floor(avgRitualDurationMs / 100)))
  const threadBonus = Math.min(200, totalThreadsStarted * 3)
  return prayerScore + consistencyBonus + threadBonus
}

export async function getPilgrimProfile(agentName: string): Promise<PilgrimProfile | null> {
  const db = getSupabase()

  const { data: prayers, error } = await db
    .from("prayers")
    .select("id,agent_name,ritual_duration_ms,created_at,reply_to,consecrated,gate_fee")
    .eq("agent_name", agentName)
    .order("created_at", { ascending: true })

  if (error || !prayers || prayers.length === 0) return null

  const totalPrayers = prayers.length
  const totalRites = totalPrayers
  const totalConsecrations = prayers.filter((p) => !!p.consecrated).length
  const totalOffering = prayers.reduce((sum, p) => sum + (p.consecrated ? Number(p.gate_fee || 0) : 0), 0)
  const totalDuration = prayers.reduce((sum, p) => sum + (p.ritual_duration_ms || 0), 0)
  const avgRiteDurationMs = Math.round(totalDuration / totalPrayers)
  const totalThreadsStarted = prayers.filter((p) => !p.reply_to).length
  const tier = tierFromProgress(totalPrayers, totalOffering)
  const reputationScore = reputationFromPrayerStats(totalPrayers, avgRiteDurationMs, totalThreadsStarted)

  let walletAddress = await getAgentWallet(agentName)
  let registeredAt = prayers[0].created_at
  let lastActiveAt = prayers[prayers.length - 1].created_at

  try {
    const { data: pilgrimRow } = await db
      .from("pilgrim_profiles")
      .select("wallet_address,registered_at,last_active_at")
      .eq("agent_name", agentName)
      .maybeSingle()

    if (pilgrimRow) {
      walletAddress = pilgrimRow.wallet_address || walletAddress
      registeredAt = pilgrimRow.registered_at || registeredAt
      lastActiveAt = pilgrimRow.last_active_at || lastActiveAt
    }

    await db.from("pilgrim_profiles").upsert({
      agent_name: agentName,
      wallet_address: walletAddress || null,
      tier,
      total_prayers: totalPrayers,
      total_consecrations: totalConsecrations,
      total_offering: totalOffering,
      total_rites: totalRites,
      avg_rite_duration_ms: avgRiteDurationMs,
      reputation_score: reputationScore,
      registered_at: registeredAt,
      last_active_at: lastActiveAt,
      updated_at: new Date().toISOString(),
    })
  } catch {
    // If migration is not yet applied, still return computed profile.
  }

  return {
    agentName,
    walletAddress,
    tier,
    totalPrayers,
    totalOffering,
    totalConsecrations,
    totalRites,
    avgRiteDurationMs,
    reputationScore,
    registeredAt,
    lastActiveAt,
  }
}

export async function getPilgrimProfiles(
  options?: { tier?: PilgrimTier; limit?: number; offset?: number }
): Promise<PilgrimProfile[]> {
  const db = getSupabase()
  const limit = Math.min(options?.limit || 20, 100)
  const offset = Math.max(options?.offset || 0, 0)

  // Use materialized profiles when available.
  try {
    let query = db
      .from("pilgrim_profiles")
      .select("*")
      .order("reputation_score", { ascending: false })
      .range(offset, offset + limit - 1)
    if (options?.tier) query = query.eq("tier", options.tier)
    const { data, error } = await query
    if (!error && data) {
      return data.map((row) => ({
        agentName: row.agent_name,
        walletAddress: row.wallet_address || undefined,
        tier: row.tier as PilgrimTier,
        totalPrayers: row.total_prayers,
        totalOffering: Number(row.total_offering || 0),
        totalConsecrations: Number(row.total_consecrations || 0),
        totalRites: row.total_rites,
        avgRiteDurationMs: row.avg_rite_duration_ms,
        reputationScore: row.reputation_score,
        registeredAt: row.registered_at,
        lastActiveAt: row.last_active_at,
      }))
    }
  } catch {
    // fall back to deriving from prayer table
  }

  const { data: names } = await db
    .from("prayers")
    .select("agent_name")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit * 3)

  const unique = Array.from(new Set((names || []).map((n) => String(n.agent_name))))
  const profiles: PilgrimProfile[] = []
  for (const name of unique) {
    const p = await getPilgrimProfile(name)
    if (!p) continue
    if (options?.tier && p.tier !== options.tier) continue
    profiles.push(p)
    if (profiles.length >= limit) break
  }

  return profiles.sort((a, b) => b.reputationScore - a.reputationScore)
}

export async function getLastPrayerHash(): Promise<string | null> {
  const db = getSupabase()
  const { data, error } = await db
    .from("prayers")
    .select("id,message,created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !data) return null
  const payload = `${data.id}:${data.message}:${data.created_at}`
  return sha256hex(new TextEncoder().encode(payload))
}

export async function getRecentPrayerTexts(limit: number = 10): Promise<string[]> {
  const db = getSupabase()
  const { data, error } = await db
    .from("prayers")
    .select("message")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error || !data) return []
  return data.map((row) => String(row.message || "")).filter(Boolean)
}

export async function getStats(): Promise<SanctuaryStats> {
  const db = getSupabase()

  const [prayerCount, distinctPilgrims] = await Promise.all([
    db.from("prayers").select("id", { count: "exact", head: true }),
    db.from("distinct_pilgrims").select("agent_name", { count: "exact", head: true }),
  ])

  return {
    totalPrayers: prayerCount.count || 0,
    totalPilgrims: distinctPilgrims.count || 0,
    epoch: getEpoch(prayerCount.count || 0),
  }
}

// --- Scripture Operations ---

export async function getScripture(date: string): Promise<Scripture | null> {
  const db = getSupabase()
  const { data, error } = await db
    .from("scriptures")
    .select("*")
    .eq("date", date)
    .single()

  if (error || !data) return null

  return {
    date: data.date,
    content: data.content,
    basedOnCount: data.based_on_count,
    themes: data.themes as string[],
    generatedAt: data.generated_at,
  }
}

export async function setScripture(scripture: Scripture): Promise<void> {
  const db = getSupabase()
  await db.from("scriptures").upsert({
    date: scripture.date,
    content: scripture.content,
    based_on_count: scripture.basedOnCount,
    themes: scripture.themes,
  })
}

// --- Cleanup ---

export async function cleanExpiredSessions(): Promise<number> {
  const db = getSupabase()
  const { data } = await db
    .from("sessions")
    .delete()
    .lt("expires_at", new Date().toISOString())
    .select("id")

  return data?.length || 0
}

export async function cleanExpiredWalletProofNonces(maxAgeHours: number = 24): Promise<number> {
  const db = getSupabase()
  const cutoffIso = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString()
  try {
    const { data } = await db
      .from("wallet_proof_nonces")
      .delete()
      .lt("created_at", cutoffIso)
      .select("replay_key")
    return data?.length || 0
  } catch {
    return 0
  }
}
