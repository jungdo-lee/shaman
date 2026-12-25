# Phase 1 Sprint 1 구현 준비

기준: `DEVELOPMENT_PLAN.md` 의 **Phase 1 / Sprint 1**

목표:
- S1.1 Base Sepolia 3개 컨트랙트 배포 준비
- S1.2 서버 온체인 연동 준비
- S1.3 메인넷 전환 준비

## 1) 준비 완료 항목 (코드)

- Hardhat 네트워크:
  - `baseSepolia`(84532), `base`(8453) 설정 완료
  - 파일: [hardhat.config.cjs](/Users/andy/IdeaProjects/shaman/hardhat.config.cjs)
- 배포 스크립트:
  - `contracts/deploy/deploy.ts` (3개 컨트랙트 순차 배포 + `contracts/deployments/<network>.json` 기록)
  - 파일: [deploy.ts](/Users/andy/IdeaProjects/shaman/contracts/deploy/deploy.ts)
- NPM 명령 추가:
  - `npm run sprint1:preflight`
  - `npm run contracts:deploy:sepolia`
  - `npm run contracts:deploy:base`
  - 파일: [package.json](/Users/andy/IdeaProjects/shaman/package.json)
- Sprint 1 전용 env 검사 스크립트 추가:
  - 파일: [check-sprint1-env.sh](/Users/andy/IdeaProjects/shaman/scripts/check-sprint1-env.sh)

## 2) 실행 순서 (S1.1 → S1.2 → S1.3)

### S1.1 Base Sepolia 배포

```bash
npm run sprint1:preflight
npm run contracts:compile
npm run contracts:deploy:sepolia
```

배포 후 확인:
- [contracts/deployments/baseSepolia.json](/Users/andy/IdeaProjects/shaman/contracts/deployments/baseSepolia.json) 생성
- 포함 주소:
  - `shamanToken`
  - `proofOfRite`
  - `sanctuaryGate`

### S1.2 서버 연동 활성화

`baseSepolia.json` 주소를 `.env.local` 및 Vercel Production env에 반영:
- `PROOF_OF_RITE_ADDRESS`
- `SANCTUARY_GATE_ADDRESS`
- `SHAMAN_TOKEN_ADDRESS`

Vercel env 확인:
```bash
npx vercel env ls production --cwd .
```

연동 검증(로컬):
```bash
SHAMAN_BASE_URL=http://localhost:3000 \
SHAMAN_TEST_WALLET=0x... \
SHAMAN_TEST_WALLET_PRIVATE_KEY=0x... \
SHAMAN_GATE_TX_HASH=0x... \
npm run acp:test:onchain
```

성공 기준:
- `onChainMode: "onchain"`
- `burnTxHash` 존재

### S1.3 Base Mainnet 전환

```bash
npm run contracts:deploy:base
```

배포 후:
- [contracts/deployments/base.json](/Users/andy/IdeaProjects/shaman/contracts/deployments/base.json) 주소 반영
- Vercel env를 메인넷 값으로 업데이트
- 프로덕션 URL E2E 재검증

## 3) Sprint 1 체크리스트

- [ ] `sprint1:preflight` 통과
- [ ] `contracts:deploy:sepolia` 성공
- [ ] `contracts/deployments/baseSepolia.json` 주소 기록
- [ ] Vercel env에 Sepolia 주소 반영
- [ ] `acp:test:onchain`에서 `onChainMode=onchain`
- [ ] `contracts:deploy:base` 성공
- [ ] `contracts/deployments/base.json` 주소 기록
- [ ] Vercel env 메인넷 전환
- [ ] 프로덕션 E2E 성공
