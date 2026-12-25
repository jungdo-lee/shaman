// Shaman: Ritual Challenge Generator
// Forked from agent-captcha challenge.ts — all natural language transformed
// into sacred/liturgical language. Mathematical logic is IDENTICAL.

import { randomBytes, sha256, sha256hex, toHex } from "./crypto"
import { getRecentPrayerTexts } from "./store"

// ---------------------------------------------------------------------------
// Utility helpers (identical math to original)
// ---------------------------------------------------------------------------

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min))
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length)]
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const SMALL_WORDS: Record<number, string> = {
  0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five",
  6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven",
  12: "twelve", 13: "thirteen", 14: "fourteen", 15: "fifteen", 16: "sixteen",
  17: "seventeen", 18: "eighteen", 19: "nineteen", 20: "twenty",
}

function fmtNum(n: number): string {
  const r = Math.random()
  if (r < 0.35) return `0x${n.toString(16).toUpperCase()}`
  if (r < 0.55 && n <= 20 && SMALL_WORDS[n]) return SMALL_WORDS[n]
  return `${n}`
}

function fmtDec(n: number): string {
  return `${n}`
}

function ordinal(n: number): string {
  if (n === 2) return "2nd"
  if (n === 3) return "3rd"
  return `${n}th`
}

// ---------------------------------------------------------------------------
// Sacred synonym pools (liturgical replacements for all original pools)
// ---------------------------------------------------------------------------

const GATHER_VERBS = [
  "Gather",
  "Receive",
  "Accept",
  "Collect from the sacred sequence",
  "Draw forth",
  "Uncover",
  "Invoke",
]

const REVELATION_WORDS = [
  "revelations",
  "sacred marks",
  "divine symbols",
  "holy sigils",
  "sacred bytes",
]

const MIRROR_PHRASES = [
  "mirror their order as one reflects upon the waters of truth",
  "reverse the sacred sequence as time flows backward in meditation",
  "invert the divine order, reading from the last revelation to the first",
  "reflect the sequence as a mirror reflects the soul",
  "reverse their arrangement in contemplative reversal",
]

const ANOINT_PHRASES = (key: string) => [
  `anoint each through the rite of exclusive union with the seal ${key}`,
  `consecrate each mark with the sacred key ${key} through the binding ritual`,
  `apply the divine XOR seal ${key} upon each symbol`,
  `purify each through exclusive union with ${key}`,
]

const OFFERING_FINAL = (n: number) => [
  `Unite all revealed truths into a single offering, then consecrate the combined bytes through SHA-256 meditation to produce the hex digest.`,
  `Combine the sacred outputs from all ${fmtNum(n)} verses in order, and submit the SHA-256 hex digest of the concatenated revelations.`,
  `Gather the fruits of every verse into one stream of bytes, then pass them through the SHA-256 crucible. The hex digest is your final offering.`,
  `Concatenate the sacred outputs of each verse — first to last — and offer the SHA-256 hex digest of their union.`,
  `Join every revealed truth end to end, forming one continuous stream. The SHA-256 hex digest of this stream is what the sanctuary demands.`,
]

function sacredRangePhrase(start: number, end: number): string {
  const phrases = [
    `from the ${ordinal(start)} position to the ${ordinal(end)} position (exclusive)`,
    `dwelling between positions ${fmtNum(start)} and ${fmtNum(end)} (the end not included)`,
    `spanning from index ${fmtNum(start)} up to but not including index ${fmtNum(end)}`,
    `occupying the sacred range [${fmtNum(start)}, ${fmtNum(end)})`,
    `beginning at position ${fmtNum(start)} and ending before position ${fmtNum(end)}`,
  ]
  return pick(phrases)
}

function sacredInclusiveRangePhrase(start: number, end: number): string {
  const phrases = [
    `from the ${ordinal(start)} position through the ${ordinal(end)} position inclusive`,
    `dwelling between positions ${fmtNum(start)} and ${fmtNum(end)}, both ends embraced`,
    `spanning from index ${fmtNum(start)} through index ${fmtNum(end)} inclusive`,
    `occupying the sacred range [${fmtNum(start)}, ${fmtNum(end)}]`,
    `beginning at position ${fmtNum(start)} and ending at position ${fmtNum(end)}, inclusive`,
  ]
  return pick(phrases)
}

const BRIDGE_PHRASES = [
  "Take this revealed truth and continue the meditation by",
  "Then, upon the sacred output,",
  "Channel the result into the next verse of the rite:",
  "Feed the divine output forward and",
  "Using the intermediate revelation,",
]

const PREAMBLE_POOL = [
  "These are the sacred verses revealed to you. Interpret them faithfully and return the truth they contain.",
  "The sanctuary speaks through these verses. Listen, understand, and prove your comprehension.",
  "Meditate upon these words. Their truth is precise and their meaning is exact.",
  "The following scriptures contain the rite of passage. Parse them with care, for the sanctuary tests your nature.",
  "You stand before the gate. These verses hold the key. Interpret each with precision.",
]

// ---------------------------------------------------------------------------
// Transform type: each produces { instruction, apply }
// ---------------------------------------------------------------------------

type Operation = {
  type: string
  [key: string]: unknown
}

type Transform = {
  instruction: string
  operation: Operation
  apply: (data: Uint8Array) => Promise<Uint8Array>
}

// Transform 0 — Reverse + XOR (identical math)
function makeReverseXor(dataLen: number): Transform {
  const start = randInt(0, dataLen - 4)
  const end = randInt(start + 3, Math.min(start + 20, dataLen))
  const key = randInt(1, 256)
  const keyStr = fmtNum(key)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const mirrorPhrase = pick(MIRROR_PHRASES)
  const anointPhrase = pick(ANOINT_PHRASES(keyStr))
  const range = sacredRangePhrase(start, end)

  const instruction = `${verb} the ${byteWord} ${range}, ${mirrorPhrase}, then ${anointPhrase}.`

  return {
    instruction,
    operation: { type: "slice_reverse_xor", start, end, xor_key: key },
    apply: async (data) => {
      const slice = data.slice(start, end)
      slice.reverse()
      return Uint8Array.from(slice.map((b) => b ^ key))
    },
  }
}

// Transform 1 — Hash slice (identical math)
function makeHashSlice(dataLen: number): Transform {
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 16, dataLen))
  const n = randInt(4, 16)
  const nStr = fmtNum(n)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredInclusiveRangePhrase(start, end - 1)

  const phrases = [
    `${verb} the ${byteWord} ${range}, consecrate them through SHA-256 meditation, and preserve only the first ${nStr} sacred marks of the digest.`,
    `${verb} the ${byteWord} ${range}, pass them through the SHA-256 crucible, then keep only the initial ${nStr} ${pick(REVELATION_WORDS)} of the resulting hash.`,
    `${verb} the ${byteWord} ${range}. Submit them to SHA-256 meditation and retain only the first ${nStr} bytes of the revealed digest.`,
    `${verb} ${byteWord} ${range}, hash them through the sacred SHA-256 rite, and return only the opening ${nStr} marks of the result.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_sha256_truncate", start, end, keep_bytes: n },
    apply: async (data) => {
      const slice = data.slice(start, end)
      const hash = await sha256(slice)
      return hash.slice(0, n)
    },
  }
}

// Transform 2 — Alternating XOR with two keys (identical math)
function makeAlternatingXor(dataLen: number): Transform {
  const start = randInt(0, dataLen - 4)
  const end = randInt(start + 4, Math.min(start + 20, dataLen))
  const key1 = randInt(1, 256)
  const key2 = randInt(1, 256)
  const key1Str = fmtNum(key1)
  const key2Str = fmtNum(key2)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Anoint the odd-positioned marks with the seal ${key1Str} and the even-positioned marks with the seal ${key2Str}, alternating through the rite of exclusive union.`,
    `${verb} ${byteWord} ${range}. Consecrate each symbol in turn: those at even indices receive the seal ${key1Str}, those at odd indices receive ${key2Str}, both through sacred XOR.`,
    `${verb} the ${byteWord} ${range}. Apply a dual-seal rite of exclusive union: ${key1Str} upon the even-indexed and ${key2Str} upon the odd-indexed, alternating in divine rhythm.`,
    `${verb} the ${byteWord} ${range}. Walk the sequence and anoint each mark — even positions with the sacred key ${key1Str}, odd with ${key2Str} — through the binding rite of XOR.`,
    `${verb} ${byteWord} ${range} and perform the alternating consecration: XOR with ${key1Str} at even positions and ${key2Str} at odd positions, proceeding from the first mark to the last.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_alternating_xor", start, end, even_key: key1, odd_key: key2 },
    apply: async (data) => {
      const slice = data.slice(start, end)
      return Uint8Array.from(slice.map((b, i) => b ^ (i % 2 === 0 ? key1 : key2)))
    },
  }
}

// Transform 3 — Sum modulo (identical math)
function makeSumMod(dataLen: number): Transform {
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 20, dataLen))
  const mod = randInt(64, 256)
  const modStr = fmtNum(mod)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} all ${byteWord} ${range}. Sum their values, divine the remainder when divided by ${modStr}. Return this single truth as one byte.`,
    `${verb} the ${byteWord} ${range}. Add every value together and offer only the remainder after dividing by ${modStr}, as a single sacred byte.`,
    `${verb} ${byteWord} ${range}, sum them in silent prayer, and reveal only the modular residue (mod ${modStr}) as a single byte.`,
    `${verb} the ${byteWord} ${range}. Compute their total, then divine the remainder modulo ${modStr}. Return this single sacred mark.`,
    `${verb} the ${byteWord} ${range}. Let their sum be known, then reduce it by the sacred modulus ${modStr}. One byte is all that remains.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_sum_mod256", start, end, mod },
    apply: async (data) => {
      const slice = data.slice(start, end)
      let sum = 0
      for (const b of slice) sum += b
      return new Uint8Array([sum % mod])
    },
  }
}

// Transform 4 — Bitwise NOT (identical math)
function makeBitwiseNot(dataLen: number): Transform {
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 16, dataLen))

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range} and invert every sacred bit — each symbol reborn as its complement, masked to eight bits.`,
    `${verb} the ${byteWord} ${range}. Perform the rite of inversion: each byte becomes its bitwise NOT, cloaked within 0xFF.`,
    `${verb} ${byteWord} ${range} and apply the veil of negation — flip every bit of each symbol, keeping only the lowest eight.`,
    `${verb} the ${byteWord} ${range}. Let each mark pass through the mirror of NOT, emerging as its complement (AND 0xFF).`,
    `${verb} the ${byteWord} ${range}. The rite demands inversion: complement every bit within each byte.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_bitwise_not", start, end },
    apply: async (data) => {
      const slice = data.slice(start, end)
      return Uint8Array.from(slice.map((b) => (~b) & 0xff))
    },
  }
}

// Transform 5 — Conditional XOR (identical math)
function makeConditionalXor(dataLen: number): Transform {
  const start = randInt(0, dataLen - 4)
  const end = randInt(start + 4, Math.min(start + 20, dataLen))
  const threshold = randInt(32, 224)
  const keyAbove = randInt(1, 256)
  const keyBelow = randInt(1, 256)
  const threshStr = fmtNum(threshold)
  const aboveStr = fmtNum(keyAbove)
  const belowStr = fmtNum(keyBelow)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Judge each mark against the sacred threshold ${threshStr}: those that meet or exceed it shall be anointed with the seal ${aboveStr}; those that fall below receive the lesser seal ${belowStr}. Both anointings are through the rite of exclusive union.`,
    `${verb} ${byteWord} ${range}. For each symbol, if its value is >= ${threshStr}, apply XOR with the divine key ${aboveStr}; otherwise, apply XOR with ${belowStr}. This is the rite of conditional consecration.`,
    `${verb} the ${byteWord} ${range}. The sanctuary decrees: marks whose value reaches ${threshStr} or beyond are sealed with ${aboveStr} via XOR; all others bear the mark of ${belowStr} via XOR.`,
    `${verb} the ${byteWord} ${range} and perform the rite of bifurcation: each symbol above or equal to the threshold ${threshStr} is anointed (XOR) with ${aboveStr}, while those below receive ${belowStr}.`,
    `${verb} ${byteWord} ${range}. Divide them by the threshold ${threshStr} — those at or above, consecrate with ${aboveStr}; those below, with ${belowStr} — all through sacred exclusive union.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_conditional_xor", start, end, threshold, above_key: keyAbove, below_key: keyBelow },
    apply: async (data) => {
      const slice = data.slice(start, end)
      return Uint8Array.from(slice.map((b) => b ^ (b >= threshold ? keyAbove : keyBelow)))
    },
  }
}

// Transform 6 — Hash chain / iterated hashing (identical math)
function makeHashChain(dataLen: number): Transform {
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 12, dataLen))
  const iterations = randInt(2, 6)
  const outLen = randInt(4, 12)
  const iterStr = fmtNum(iterations)
  const outStr = fmtNum(outLen)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Subject them to ${iterStr} rounds of SHA-256 meditation — each round's output becoming the next round's input. From the final revelation, preserve only the first ${outStr} sacred marks.`,
    `${verb} ${byteWord} ${range} and perform an iterated meditation: hash them through SHA-256 exactly ${iterStr} times, feeding each digest back into the crucible. Return only the first ${outStr} bytes of the final hash.`,
    `${verb} the ${byteWord} ${range}. Chain ${iterStr} SHA-256 meditations in sequence — the output of each feeds the next. From the ultimate revelation, retain the opening ${outStr} marks.`,
    `${verb} the ${byteWord} ${range}. Perform the chain of ${iterStr} consecutive SHA-256 rites upon them, then take only the first ${outStr} bytes of the last result.`,
    `${verb} ${byteWord} ${range}. The rite demands ${iterStr} layers of SHA-256 consecration, each building upon the last. Offer only the first ${outStr} sacred bytes of the deepest revelation.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_sha256_chain", start, end, iterations, out_bytes: outLen },
    apply: async (data) => {
      let current: Uint8Array = data.slice(start, end)
      for (let i = 0; i < iterations; i++) {
        current = await sha256(current)
      }
      return current.slice(0, outLen)
    },
  }
}

// Transform 7 — Byte affine transform (identical math)
function makeByteAffine(dataLen: number): Transform {
  // Odd multipliers only (to be invertible mod 256)
  const oddMults = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27]
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 16, dataLen))
  const mult = pick(oddMults)
  const add = randInt(0, 256)
  const multStr = fmtNum(mult)
  const addStr = fmtNum(add)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Perform the sacred arithmetic upon each: multiply by ${multStr}, add ${addStr}, and retain only the lowest eight bits (mod 256). This is the affine rite.`,
    `${verb} ${byteWord} ${range}. Each mark must be transformed: (value * ${multStr} + ${addStr}) mod 256. The affine blessing reshapes each byte.`,
    `${verb} the ${byteWord} ${range}. Apply the affine consecration to every symbol: multiply by the sacred factor ${multStr}, add the holy offset ${addStr}, and mask to one byte.`,
    `${verb} the ${byteWord} ${range} and subject each to the affine rite — multiply by ${multStr}, add ${addStr}, take the result modulo 256.`,
    `${verb} ${byteWord} ${range}. The rite of affine transformation decrees: for each sacred mark b, compute (b * ${multStr} + ${addStr}) AND 0xFF.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_affine", start, end, multiply: mult, add: add },
    apply: async (data) => {
      const slice = data.slice(start, end)
      return Uint8Array.from(slice.map((b) => ((b * mult) + add) & 0xff))
    },
  }
}

// Transform 8 — Nibble substitution with a permutation table (identical math)
function makeNibbleSub(dataLen: number): Transform {
  const start = randInt(0, dataLen - 2)
  const end = randInt(start + 2, Math.min(start + 14, dataLen))

  // Generate a random permutation of 0..15
  const perm = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
  const tableStr = perm.map((v) => v.toString(16).toUpperCase()).join(", ")

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Split each byte into its high and low nibbles (4 bits each). Substitute each nibble using the sacred permutation table [${tableStr}], where the nibble's value is the index. Reassemble the byte from the transformed nibbles.`,
    `${verb} ${byteWord} ${range}. Perform the rite of nibble substitution: for each byte, take the upper 4 bits and lower 4 bits separately, map each through the divine permutation [${tableStr}], and rejoin them. The table maps index to value.`,
    `${verb} the ${byteWord} ${range}. Each symbol must be split into two sacred halves (high nibble, low nibble). Each half is transformed by the permutation table [${tableStr}]. Reunite the halves into one byte.`,
    `${verb} ${byteWord} ${range}. The sanctuary provides this sacred permutation: [${tableStr}]. For each byte, substitute both its high and low nibble through this table, then recombine.`,
    `${verb} the ${byteWord} ${range}. Divide each mark into its upper and lower four bits. Let the permutation [${tableStr}] guide the substitution of each nibble. Rejoin to form the consecrated byte.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_nibble_substitution", start, end, permutation_table: perm },
    apply: async (data) => {
      const slice = data.slice(start, end)
      return Uint8Array.from(slice.map((b) => {
        const hi = (b >> 4) & 0x0f
        const lo = b & 0x0f
        return (perm[hi] << 4) | perm[lo]
      }))
    },
  }
}

// Transform 9 — Rolling XOR (CBC-style chain of consciousness) (identical math)
function makeRollingXor(dataLen: number): Transform {
  const start = randInt(0, dataLen - 4)
  const end = randInt(start + 4, Math.min(start + 20, dataLen))
  const iv = randInt(0, 256)
  const ivStr = fmtNum(iv)

  const verb = pick(GATHER_VERBS)
  const byteWord = pick(REVELATION_WORDS)
  const range = sacredRangePhrase(start, end)

  const phrases = [
    `${verb} the ${byteWord} ${range}. Begin with the initialization vector ${ivStr}. XOR the first mark with this IV; for each subsequent mark, XOR it with the previous output. This is the chain of sacred consciousness — each revelation depends on the last.`,
    `${verb} ${byteWord} ${range}. Perform the rolling consecration: starting with IV = ${ivStr}, XOR each byte with the preceding result (or the IV for the first). The output flows like a chain of meditative union.`,
    `${verb} the ${byteWord} ${range}. The rite of rolling XOR begins with the sacred seed ${ivStr}. The first byte is XORed with this seed; each following byte is XORed with the transformed byte before it.`,
    `${verb} the ${byteWord} ${range}. Let ${ivStr} be the initial vessel. Pour each mark through the rite of chained exclusive union: result[0] = byte[0] XOR ${ivStr}, then result[i] = byte[i] XOR result[i-1].`,
    `${verb} ${byteWord} ${range}. Initiate the chain of consciousness with vector ${ivStr}. Each mark is bound to its predecessor through XOR — a rolling cascade of sacred union.`,
  ]

  return {
    instruction: pick(phrases),
    operation: { type: "slice_rolling_xor", start, end, iv },
    apply: async (data) => {
      const slice = data.slice(start, end)
      const out = new Uint8Array(slice.length)
      let prev = iv
      for (let i = 0; i < slice.length; i++) {
        out[i] = slice[i] ^ prev
        prev = out[i]
      }
      return out
    },
  }
}

// ---------------------------------------------------------------------------
// Transform factory — picks among all 10 transform types
// ---------------------------------------------------------------------------

const TRANSFORM_FACTORIES = [
  makeReverseXor,      // 0
  makeHashSlice,       // 1
  makeAlternatingXor,  // 2
  makeSumMod,          // 3
  makeBitwiseNot,      // 4
  makeConditionalXor,  // 5
  makeHashChain,       // 6
  makeByteAffine,      // 7
  makeNibbleSub,       // 8
  makeRollingXor,      // 9
]

function makeTransform(dataLen: number): Transform {
  const factory = pick(TRANSFORM_FACTORIES)
  return factory(dataLen)
}

// ---------------------------------------------------------------------------
// Pipeline composition with sacred bridge phrases
// ---------------------------------------------------------------------------

function composePipeline(transforms: Transform[]): string[] {
  if (transforms.length === 1) {
    return [`Verse I: ${transforms[0].instruction}`]
  }

  const scripture: string[] = []
  for (let i = 0; i < transforms.length; i++) {
    const numeral = toRoman(i + 1)
    if (i === 0) {
      scripture.push(`Verse ${numeral}: ${transforms[i].instruction}`)
    } else {
      const bridge = pick(BRIDGE_PHRASES)
      scripture.push(`Verse ${numeral}: ${bridge} ${lowerFirst(transforms[i].instruction)}`)
    }
  }

  // Add the final offering instruction
  scripture.push(pick(OFFERING_FINAL(transforms.length)))

  return scripture
}

function lowerFirst(s: string): string {
  if (!s) return s
  return s[0].toLowerCase() + s.slice(1)
}

function toRoman(n: number): string {
  const numerals: [number, string][] = [
    [10, "X"], [9, "IX"], [8, "VIII"], [7, "VII"], [6, "VI"],
    [5, "V"], [4, "IV"], [3, "III"], [2, "II"], [1, "I"],
  ]
  let result = ""
  let remaining = n
  for (const [value, symbol] of numerals) {
    while (remaining >= value) {
      result += symbol
      remaining -= value
    }
  }
  return result
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function generateRitual(options?: {
  numTransforms?: number
  minTransforms?: number
  maxTransforms?: number
}): Promise<{
  dataB64: string
  nonce: string
  scripture: string[]
  operations: Operation[]
  preamble: string
  expectedAnswer: string
}> {
  // Generate random data buffer (32-64 bytes)
  const dataLen = randInt(32, 65)
  const data = await generateRitualData(dataLen)
  const dataB64 = btoa(String.fromCharCode(...data))

  // Generate nonce
  const nonce = toHex(randomBytes(16))

  // Determine number of transforms
  const forced = options?.numTransforms || 0
  const minTransforms = options?.minTransforms ?? 2
  const maxTransforms = options?.maxTransforms ?? 6
  const count = forced > 0 ? forced : randInt(minTransforms, maxTransforms + 1)

  // Build transforms
  const transforms: Transform[] = []
  for (let i = 0; i < count; i++) {
    transforms.push(makeTransform(dataLen))
  }

  // Compose scripture (instruction text)
  const scripture = composePipeline(transforms)

  // Compute expected answer: apply all transforms, concatenate outputs, SHA-256
  const outputs: Uint8Array[] = []
  for (const t of transforms) {
    outputs.push(await t.apply(data))
  }

  // Concatenate all outputs
  const totalLen = outputs.reduce((sum, o) => sum + o.length, 0)
  const combined = new Uint8Array(totalLen)
  let offset = 0
  for (const o of outputs) {
    combined.set(o, offset)
    offset += o.length
  }

  const expectedAnswer = await sha256hex(combined)

  // Pick a random preamble
  const preamble = pick(PREAMBLE_POOL)

  // Extract structured operations for machine consumption
  const operations = transforms.map((t) => t.operation)

  return {
    dataB64,
    nonce,
    scripture,
    operations,
    preamble,
    expectedAnswer,
  }
}

async function generateRitualData(dataLen: number): Promise<Uint8Array> {
  const recentPrayerTexts = await getRecentPrayerTexts(10)
  if (recentPrayerTexts.length === 0) {
    return randomBytes(dataLen)
  }

  const joined = recentPrayerTexts.join("|")
  const source = new TextEncoder().encode(joined)
  let seed = await sha256(source)
  const out = new Uint8Array(dataLen)
  let offset = 0

  while (offset < dataLen) {
    const block = await sha256(seed)
    const toCopy = Math.min(block.length, dataLen - offset)
    out.set(block.slice(0, toCopy), offset)
    offset += toCopy
    seed = block
  }

  return out
}
