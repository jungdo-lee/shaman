# SHAMAN 배포 가이드 (Vercel, 최신)

이 문서는 현재 저장소 기준의 **실서비스 배포 절차**입니다.

## 1) 배포 구조

- Vercel 엔트리: `api/[[...route]].ts`
- 엔트리가 직접 참조하는 앱: `src/server/index.tsx`
- `functions/dist` 의존 없이 소스 기준으로 실행

## 2) 사전 준비

```bash
npm install
npx vercel login
```

## 3) 프로덕션 환경변수

필수:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`

권장(클라이언트 초기화용):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

옵션(온체인):
- `BASE_RPC_URL`
- `DEPLOYER_PRIVATE_KEY`
- `PROOF_OF_RITE_ADDRESS`
- `SANCTUARY_GATE_ADDRESS`
- `SHAMAN_TOKEN_ADDRESS`
- `SHAMAN_GAS_VAULT`
- `SHAMAN_INFRA_TREASURY`
- `GATE_GAS_BPS` / `GATE_INFRA_BPS` / `GATE_BURN_BPS`

확인:

```bash
npx vercel env ls production --cwd .
```

## 4) 공개 배포

로그인 리다이렉트 없이 바로 접근 가능한 공개 배포:

```bash
npm run deploy:vercel:public
```

동일 명령 직접 실행:

```bash
npx vercel deploy --prod --public --yes --cwd .
```

## 5) 배포 직후 스모크 테스트

```bash
npm run smoke -- https://<your-domain>
```

점검 항목:
- `GET /api/healthz`
- `GET /api/gate`
- `GET /api/stats`
- `GET /`

## 5.1) DB 마이그레이션 확인(필수)

Supabase에 아래까지 적용되어야 합니다:
- `supabase/migrations/006_prayer_onchain_fields.sql`
- `supabase/migrations/007_gate_tx_uniqueness.sql`
- `supabase/migrations/008_pilgrim_offering_fields.sql`
- `supabase/migrations/009_wallet_proof_nonces.sql`

미적용 시 영향:
- onchain 메타 필드 누락 저장
- `gateTxHash` 재사용 방지 미동작

## 6) 장애 대응

### 500 / FUNCTION_INVOCATION_FAILED

1. 배포 로그 확인:
```bash
npx vercel logs <deployment-url> --since 1h --cwd .
```
2. 환경변수 누락 여부 확인 (`vercel env ls production`)
3. `/api/healthz` 결과 확인 (`ok` 또는 `degraded`)

### 로그인 페이지로 이동됨

- Deployment Protection/SSO가 켜진 상태입니다.
- `--public`으로 재배포하거나, Vercel 대시보드에서 보호 설정을 끄세요.
