# Office Survivor 3D — Production Backend

Market-ready REST API built with **Node.js 22 + TypeScript**, **Express 5**, **Prisma ORM (PostgreSQL)**, **OpenAPI/Swagger UI**, and a dual-driver repository pattern (`postgres` for production/Docker, `sqlite` for zero-setup local dev).

## Architecture Overview

- `server/config/env.ts` — Zod-validated environment configuration (`loadConfig`)
- `server/repositories/GameRepository.ts` — Storage-agnostic async repository interface
- `server/repositories/PrismaGameRepository.ts` — PostgreSQL + Prisma transactional driver
- `server/repositories/SqliteGameRepository.ts` — Local/in-memory `node:sqlite` driver
- `server/services/` — Business logic (`authService`, `gameService`, `storeService`, `configService`)
- `server/middleware/` — JWT Access authentication, Helmet, Rate Limiting, Pino error handling
- `server/routes/` — Express 5 modular routers
- `server/docs/openapi.ts` — OpenAPI 3.0.3 specification served at `/api/docs`

## Quick Start

### 1. Local Windows / Zero-Setup Dev (`sqlite` driver)
```powershell
npm install
npm run dev:all
```
- API listens on `http://localhost:4000`
- Swagger UI: `http://localhost:4000/api/docs`

### 2. Production Docker Stack (`PostgreSQL 16` + API)
```powershell
Copy-Item .env.example .env
# Edit .env and set strong 32+ char JWT_ACCESS_SECRET and JWT_REFRESH_SECRET
docker compose up -d --build
```

## CH Play / Google Play Compliance Checklist
1. **In-App Account Deletion**: `DELETE /api/auth/account` permanently removes the user and cascades all personal data (`user_sessions`, `player_profiles`, `run_history`, `active_saves`, `entitlements`, `iap_receipts`). Exposed inside `ProfileModal -> Security / Bảo mật`.
2. **Rotating Refresh Tokens & Reuse Detection**: Short-lived Access JWT (`15m`) paired with SHA-256 hashed Refresh Tokens in `user_sessions`. Reusing a revoked token revokes all active sessions for that user.
3. **Google Play IAP Verification**: `POST /api/store/verify-purchase` verifies Play Store tokens (`sandbox` mode for dev, `google_api` using Google Service Account for production), enforces idempotency, and prevents receipt replay across accounts.
4. **Anti-Cheat Shift Sessions**: Clients open a shift session via `POST /api/game/sessions/start` and submit runs with `shiftSessionId`; the backend validates run bounds and single-use session integrity before updating the leaderboard.
