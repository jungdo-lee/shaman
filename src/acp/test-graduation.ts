import { validateRequest } from "./validation"

const cases = [
  undefined,
  "",
  '{"service":"por_verification"}',
  '{"service":"reputation_query","walletAddress":"0x123"}',
  '{"service":"scripture_challenge","tier":2}',
]

for (const c of cases) {
  const res = validateRequest(c as string | undefined)
  console.log(c ?? "undefined", "=>", JSON.stringify(res))
}
