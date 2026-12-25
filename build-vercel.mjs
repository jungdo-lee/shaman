import { build } from "esbuild"
import { mkdirSync, writeFileSync, cpSync, existsSync, rmSync } from "node:fs"

const funcDir = ".vercel/output/functions/api/[[...route]].func"

// Clean previous output
rmSync(".vercel/output", { recursive: true, force: true })
mkdirSync(funcDir, { recursive: true })
mkdirSync(".vercel/output/static", { recursive: true })

// Bundle the API entry point with all dependencies into a single file
await build({
  entryPoints: ["api/[[...route]].ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: `${funcDir}/index.mjs`,
  banner: {
    js: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);',
  },
  jsx: "automatic",
  jsxImportSource: "hono",
  minify: false,
  sourcemap: false,
  // Mark nothing as external - bundle everything
  external: [],
})

// Write .vc-config.json for the function
writeFileSync(
  `${funcDir}/.vc-config.json`,
  JSON.stringify({
    runtime: "nodejs20.x",
    handler: "index.mjs",
    launcherType: "Nodejs",
  })
)

// Write Vercel Build Output config
writeFileSync(
  ".vercel/output/config.json",
  JSON.stringify({
    version: 3,
    routes: [
      { handle: "filesystem" },
      { src: "/api/(.*)", dest: "/api/[[...route]]" },
      { src: "/(.*)", dest: "/api/[[...route]]" },
    ],
  })
)

// Copy static files from public/ if exists
if (existsSync("public")) {
  cpSync("public", ".vercel/output/static", { recursive: true })
}

console.log("Build complete!")
