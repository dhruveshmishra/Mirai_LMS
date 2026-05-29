# Online-Judge LMS Backend

## Milestone 1: Bootstrap

This repository contains the backend for the Online-Judge LMS, built using Node.js, Express, TypeScript, Prisma, and Postgres.

### Running Locally

1. **Start the Infrastructure**
   ```bash
   docker-compose up -d
   ```
   This starts PostgreSQL, Redis, MinIO, and Judge0.

2. **Configure Environment Variables**
   ```bash
   cd server
   cp .env.example .env
   ```
   (No secrets need changing for local development to boot up).

3. **Install Dependencies**
   ```bash
   cd server
   npm install
   ```

4. **Initialize Database**
   ```bash
   npx prisma generate
   # npx prisma db push (to create tables after ensuring postgres is up)
   ```

5. **Start the Development Server**
   ```bash
   npm run dev
   ```

6. **Verify Health Check**
   ```bash
   curl http://localhost:3000/health
   ```
   Expected response:
   ```json
   {"status":"ok","message":"LMS Backend is running"}
   ```
