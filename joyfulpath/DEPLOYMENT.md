# JoyfulPath Deployment Guide

This document outlines the steps required to deploy the JoyfulPath platform to production.

## 1. Requirements
- Node.js v20+
- PostgreSQL v14+
- Redis (Optional, for caching if implemented)
- Supabase (for File Storage only)

## 2. Database Setup
Ensure PostgreSQL is running.
Create a production database:
```sql
CREATE DATABASE joyfulpath;
```

## 3. Environment Variables
Create a `.env` file in the root based on `.env.example`:
```env
# Postgres Database Config
DATABASE_URL=postgresql://user:password@localhost:5432/joyfulpath?schema=public

# JWT Auth
JWT_SECRET=  # generate with: openssl rand -base64 48 (at least 32 characters)

# Supabase Storage (for avatars/lessons)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Next.js Config
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

## 4. Prisma Migration
Apply the database schema to your production database:
```bash
npx prisma generate
npx prisma migrate deploy
```

Create the first admin (never run the demo seeds in production; they refuse to run when NODE_ENV=production):
```bash
SEED_ADMIN_USERNAME=... SEED_ADMIN_PASSWORD=... npm run seed:admin -w @joyfulpath/database
```

## 5. Storage Setup
Ensure that your Supabase Storage buckets are created:
- `avatars`
- `lessons`
- `homework`

Set bucket policies to allow public reads if required, and authenticated uploads.

## 6. Backend Deployment
Deploy the NestJS API:
```bash
cd apps/api
npm install
npm run build
npm run start:prod
```

## 7. Frontend Deployment
Deploy the Next.js Web App:
```bash
cd apps/web
npm install
npm run build
npm run start
```
*Note: Next.js can easily be deployed on Vercel by linking the `apps/web` directory.*

## 8. Domain Configuration
- API Domain: `api.yourdomain.com` pointing to the NestJS server.
- Web Domain: `www.yourdomain.com` pointing to the Next.js server.

## 9. CORS
Ensure the NestJS backend allows CORS for your production web domain. Update `apps/api/src/main.ts` if necessary:
```typescript
app.enableCors({ origin: 'https://www.yourdomain.com', credentials: true });
```

## 10. Production Verification
- Run `npm audit` to check for dependency vulnerabilities.
- Ensure all automated tests pass (`npm run test` in `apps/api`).
- Run a manual end-to-end check by registering a student, instructor, and admin.

## 11. Backup Strategy
Set up automated daily `pg_dump` cron jobs for the PostgreSQL database. Store backups securely (e.g. AWS S3).

## 12. Rollback Strategy
If a deployment fails:
1. Revert to the previous Git commit.
2. If database schema was altered, rollback using Prisma down migrations or restore from the latest `pg_dump`.

## 13. Troubleshooting
- **Dynamic Server Usage Error (Next.js):** Ensure cookies/headers are accessed inside server components properly.
- **Prisma Client not found:** Ensure `npx prisma generate` was run before building the API.
- **Unauthorized (401) on API calls:** Check if the JWT secret in `apps/api` matches the one used by `apps/web`.

## 14. Mobile App (apps/mobile)

The Expo app talks to the same API as the website. Its address is set per build:

- `EXPO_PUBLIC_API_URL`: the API's address, for example `https://api.your-domain.org` (`/api` is added if missing). Set it in `apps/mobile/.env` for local runs or in the `env` block of each profile in `apps/mobile/eas.json` for builds. The `preview` and `production` profiles hold a placeholder that must be replaced before building.
- With nothing set, a development build uses `http://10.0.2.2:3001/api` on the Android emulator and `http://localhost:3001/api` on the iOS simulator. On a real phone, use the computer's LAN address (for example `http://192.168.1.20:3001`) and make sure `CORS_ORIGINS` is not blocking it (the app sends no Origin header, so CORS normally does not apply).

App identity is in `apps/mobile/app.json`: name JoyfulPath, slug `joyfulpath`, bundle id and package `org.joyfulpath.app`. Change the ids before the first store upload if you want different ones; they can't change after release.

Build with EAS (needs an Expo account and, for stores, Apple and Google developer accounts):

```
cd apps/mobile
npx eas build --profile preview --platform android   # installable APK for testing
npx eas build --profile production --platform all    # store builds
```

Checks that run without a phone:

```
cd apps/mobile && npx tsc --noEmit
cd apps/mobile && EXPO_PUBLIC_API_URL=https://api.example.org npx expo export --platform android
API=http://localhost:3001/api node apps/api/test/mobile.e2e.mjs   # dev API with the demo seed only
```
