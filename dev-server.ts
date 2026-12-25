// Local development server — runs Hono app on Node.js via @hono/node-server
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"
import app from "./src/server/index"

// Load .env.local
const envPath = resolve(import.meta.dirname!, ".env.local")
try {
  const envContent = readFileSync(envPath, "utf-8")
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIdx = trimmed.indexOf("=")
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx)
    const value = trimmed.slice(eqIdx + 1)
    process.env[key] = value
  }
} catch {
  console.warn("No .env.local found, using existing environment variables")
}

// Map NEXT_PUBLIC_ prefixed vars to non-prefixed versions for server code
if (!process.env.SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL) {
  process.env.SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
}
if (!process.env.SUPABASE_ANON_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  process.env.SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
}

// Serve static files from public/ directory
app.use("/*", serveStatic({ root: "./public" }))

const port = Number(process.env.PORT || 3000)

console.log(`Shaman sanctuary running at http://localhost:${port}`)

serve({ fetch: app.fetch, port })
