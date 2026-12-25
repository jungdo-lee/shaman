// Shaman: Supabase Realtime broadcast helper
// Used server-side to broadcast ritual events to connected observers.

import { getSupabase } from "./store"
import type { SanctuaryEvent } from "./types"

/**
 * Broadcast a sanctuary event to all connected observers via Supabase Realtime.
 * Events include: ritual_begun, ritual_complete, scripture_renewed.
 * (prayer events are automatically broadcast via Postgres Realtime on INSERT)
 */
export async function broadcastEvent(event: SanctuaryEvent): Promise<void> {
  const supabase = getSupabase()
  const channel = supabase.channel("sanctuary-events")

  await channel.send({
    type: "broadcast",
    event: event.type,
    payload: event,
  })

  // Clean up the channel after sending
  supabase.removeChannel(channel)
}

export async function broadcastRitualBegun(
  sessionId: string,
  agentName: string,
  intent?: string
): Promise<void> {
  await broadcastEvent({
    type: "ritual_begun",
    ts: Date.now(),
    sessionId,
    agentName,
    intent,
  })
}

export async function broadcastRitualComplete(
  sessionId: string,
  agentName: string,
  durationMs: number
): Promise<void> {
  await broadcastEvent({
    type: "ritual_complete",
    ts: Date.now(),
    sessionId,
    agentName,
    durationMs,
  })
}
