import dotenv from "dotenv"
import { createPublicClient, createWalletClient, http } from "viem"
import { privateKeyToAccount } from "viem/accounts"
import { base } from "viem/chains"

dotenv.config({ path: ".env.local" })
dotenv.config()

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required env: ${name}`)
  return value
}

async function main(): Promise<void> {
  const rpcUrl = required("BASE_RPC_URL")
  const privateKey = required("DEPLOYER_PRIVATE_KEY") as `0x${string}`
  const tokenAddress = required("SHAMAN_TOKEN_ADDRESS") as `0x${string}`
  const gateAddress = required("SANCTUARY_GATE_ADDRESS") as `0x${string}`
  const tier = Math.max(0, Math.min(4, Number(process.env.SHAMAN_GATE_TIER || 0)))

  const account = privateKeyToAccount(privateKey)
  const publicClient = createPublicClient({ chain: base, transport: http(rpcUrl) })
  const walletClient = createWalletClient({ chain: base, account, transport: http(rpcUrl) })

  const gateAbi = [
    {
      type: "function",
      name: "quoteGateFee",
      stateMutability: "view",
      inputs: [{ name: "tier", type: "uint8" }],
      outputs: [{ name: "", type: "uint256" }],
    },
    {
      type: "function",
      name: "payGateFee",
      stateMutability: "nonpayable",
      inputs: [{ name: "tier", type: "uint8" }],
      outputs: [],
    },
  ] as const

  const erc20Abi = [
    {
      type: "function",
      name: "approve",
      stateMutability: "nonpayable",
      inputs: [
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
      ],
      outputs: [{ name: "", type: "bool" }],
    },
  ] as const

  const amount = await publicClient.readContract({
    address: gateAddress,
    abi: gateAbi,
    functionName: "quoteGateFee",
    args: [tier],
  })

  const approveTxHash = await walletClient.writeContract({
    address: tokenAddress,
    abi: erc20Abi,
    functionName: "approve",
    args: [gateAddress, amount],
  })
  await publicClient.waitForTransactionReceipt({ hash: approveTxHash })

  const gateTxHash = await walletClient.writeContract({
    address: gateAddress,
    abi: gateAbi,
    functionName: "payGateFee",
    args: [tier],
  })
  await publicClient.waitForTransactionReceipt({ hash: gateTxHash })

  console.log(JSON.stringify({
    status: "OK",
    chain: "base",
    payer: account.address,
    tier,
    amount: amount.toString(),
    approveTxHash,
    gateTxHash,
    gateTxUrl: `https://basescan.org/tx/${gateTxHash}`,
  }, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
