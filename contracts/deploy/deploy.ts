import { writeFileSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import hre from "hardhat"

type DeploymentSummary = {
  network: string
  chainId: number
  deployer: string
  gasVault: string
  infraTreasury: string
  feeBps: { gas: number; infra: number; burn: number }
  shamanToken: string
  proofOfRite: string
  sanctuaryGate: string
  deployedAt: string
}

async function main(): Promise<void> {
  const [deployer] = await hre.ethers.getSigners()
  const network = await hre.ethers.provider.getNetwork()
  const deployerAddress = await deployer.getAddress()
  const initialHolder = process.env.TOKEN_INITIAL_HOLDER || deployerAddress
  const gasVault = process.env.SHAMAN_GAS_VAULT || deployerAddress
  const infraTreasury = process.env.SHAMAN_INFRA_TREASURY || deployerAddress
  const gasBps = Number(process.env.GATE_GAS_BPS || 4000)
  const infraBps = Number(process.env.GATE_INFRA_BPS || 4000)
  const burnBps = Number(process.env.GATE_BURN_BPS || 2000)

  console.log("Deploying with:", deployerAddress)
  console.log("Network:", hre.network.name, "chainId:", Number(network.chainId))
  console.log("Token initial holder:", initialHolder)
  console.log("Gas vault:", gasVault)
  console.log("Infra treasury:", infraTreasury)
  console.log("Fee split bps:", { gasBps, infraBps, burnBps })

  const Token = await hre.ethers.getContractFactory("ShamanToken")
  const token = await Token.deploy(initialHolder)
  await token.waitForDeployment()
  const tokenAddress = await token.getAddress()
  console.log("ShamanToken:", tokenAddress)

  const PoR = await hre.ethers.getContractFactory("ProofOfRite")
  const por = await PoR.deploy()
  await por.waitForDeployment()
  const porAddress = await por.getAddress()
  console.log("ProofOfRite:", porAddress)

  const Gate = await hre.ethers.getContractFactory("SanctuaryGate")
  const gate = await Gate.deploy(tokenAddress, gasVault, infraTreasury, gasBps, infraBps, burnBps)
  await gate.waitForDeployment()
  const gateAddress = await gate.getAddress()
  console.log("SanctuaryGate:", gateAddress)

  const summary: DeploymentSummary = {
    network: hre.network.name,
    chainId: Number(network.chainId),
    deployer: deployerAddress,
    gasVault,
    infraTreasury,
    feeBps: { gas: gasBps, infra: infraBps, burn: burnBps },
    shamanToken: tokenAddress,
    proofOfRite: porAddress,
    sanctuaryGate: gateAddress,
    deployedAt: new Date().toISOString(),
  }

  const outDir = join(process.cwd(), "contracts", "deployments")
  mkdirSync(outDir, { recursive: true })
  const outFile = join(outDir, `${hre.network.name}.json`)
  writeFileSync(outFile, JSON.stringify(summary, null, 2))
  console.log("Wrote deployment summary:", outFile)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
