# CloudVault — Secure Cloud-Based File Storage System

A full-stack **TypeScript** cloud file storage application (similar to Google Drive) built with **React + Vite + Tailwind CSS**, **Node.js + Express + Prisma**, **PostgreSQL**, and **Amazon S3** (presigned URLs).

Designed cleanly for university cloud computing coursework and AWS Free Tier demonstrations.

## Tech Stack
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, Zod, Winston, bcryptjs, JWT
- **Database:** **PostgreSQL** via Prisma ORM (local PostgreSQL / Docker for dev, **AWS RDS PostgreSQL** in production)
- **Cloud Storage:** **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) with SSE-S3 encryption and private buckets
- **Production AWS Stack:** S3, IAM (EC2 Role), EC2 (Nginx + PM2), RDS (PostgreSQL), VPC Security Groups, CloudWatch Logs

## Storage Modes (Honest Separation)
CloudVault supports two explicit modes via `STORAGE_PROVIDER` in `backend/.env`:
- `local` *(default for instant local dev)* — Uses HMAC-signed local upload/download endpoints that mirror the exact S3 presigned URL flow, clearly labeled **Local Dev Storage** (amber badge) in the UI.
- `s3` *(real AWS S3)* — Uses AWS SDK v3 presigned URLs directly against your private S3 bucket, labeled **AWS S3 Connected** (green badge) in the UI.

## Quick Start (Local Development)

### 1. Start PostgreSQL
You can use either an existing local PostgreSQL instance **or** Docker:
```bash
docker compose up -d
```

### 2. Configure environment files
Copy `.env.example` values into `backend/.env`:
```bash
cp .env.example backend/.env
```
Update `DATABASE_URL` in `backend/.env` to match your PostgreSQL username/password.

### 3. Install dependencies & push schema
```bash
npm --prefix backend install
npm --prefix frontend install

npm --prefix backend run prisma:generate
npm --prefix backend run prisma:push
npm --prefix backend run prisma:seed   # Optional starter user: demo@cloudvault.local / DemoPass123!
```

### 4. Run Backend & Frontend
Terminal 1:
```bash
npm run dev:backend
```
Terminal 2:
```bash
npm run dev:frontend
```
Open `http://localhost:5173`.

## Scripts
- `npm run build` — Build both backend (`tsc`) and frontend (`vite build`)
- `npm run test:backend` — Run Vitest + Supertest automated test suite
- `npm run db:push` — Push Prisma schema to PostgreSQL
- `npm run db:seed` — Seed optional demo account and starter folders

## AWS Deployment & Docs
- [AWS Free Tier Deployment Guide](./aws/deployment-guide.md)
- [Architecture & ER Diagram](./docs/architecture.md)
- [REST API Documentation](./docs/api-documentation.md)
- [Testing Report & Demo Checklist](./docs/testing-report.md)
- [Standalone PostgreSQL DDL](./database/schema.sql)
