// Firebase Cloud Functions entry point for Shaman
import { onRequest } from "firebase-functions/v2/https"
import { defineString } from "firebase-functions/params"
import honoApp from "./server/index"

// Firebase parameterized config
const supabaseUrl = defineString("SUPABASE_URL")
const supabaseAnonKey = defineString("SUPABASE_ANON_KEY")
const supabaseServiceKey = defineString("SUPABASE_SERVICE_ROLE_KEY")
const jwtSecret = defineString("JWT_SECRET")

export const app = onRequest(
  {
    region: "asia-northeast3",
    memory: "256MiB",
    minInstances: 0,
    maxInstances: 10,
  },
  async (req, res) => {
    // Inject environment variables from Firebase config
    process.env.SUPABASE_URL = supabaseUrl.value()
    process.env.SUPABASE_ANON_KEY = supabaseAnonKey.value()
    process.env.SUPABASE_SERVICE_ROLE_KEY = supabaseServiceKey.value()
    process.env.JWT_SECRET = jwtSecret.value()

    // Build a fetch-API Request from the Express-style req
    const url = new URL(req.url, `https://${req.headers.host}`)
    const headers = new Headers()
    for (const [key, value] of Object.entries(req.headers)) {
      if (value) headers.set(key, Array.isArray(value) ? value.join(", ") : value)
    }

    const fetchInit: RequestInit = {
      method: req.method,
      headers,
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      // Firebase already parses JSON bodies — re-serialize
      fetchInit.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body)
    }

    const response = await honoApp.fetch(new Request(url.toString(), fetchInit))

    res.status(response.status)
    response.headers.forEach((value, key) => {
      res.setHeader(key, value)
    })
    res.send(await response.text())
  }
)
