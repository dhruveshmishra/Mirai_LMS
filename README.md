# Mirai LMS & Online Judge

A full-stack Learning Management System and Online Judge designed for institutions. This repository uses a modern **Monorepo** architecture to separate concerns while sharing core components.

## 🏗 Architecture

The repository is structured as follows:

```
├── apps/
│   ├── student/       # React SPA (Port 3000) - Student Portal & Arena
│   ├── admin/         # React SPA (Port 3001) - College Admin Dashboard
│   └── superadmin/    # React SPA (Port 3002) - Global Platform Management
├── packages/
│   └── shared/        # Shared UI components, layouts, and utilities
├── server/            # Node.js + Express Backend
```

## 🚀 Getting Started Locally

### 1. Start Infrastructure Services
Start PostgreSQL, Redis, MinIO (S3), and Judge0 using Docker:
```bash
docker-compose up -d
```

### 2. Install Dependencies
Install packages for the entire monorepo from the root directory:
```bash
npm install
```

### 3. Initialize Database
Navigate to the server directory to push the Prisma schema and seed initial demo data:
```bash
cd server
npx prisma db push
npm run seed
cd ..
```
*(The seed script provisions test colleges, problems, and demo submissions).*

### 4. Start Everything
From the **root directory**, you can start the backend and all three frontend portals concurrently:
```bash
npm run dev
```

This single command will boot:
- **Backend API:** `http://localhost:5000` (along with auth/superadmin APIs)
- **Student Portal:** `http://localhost:3000`
- **Admin Portal:** `http://localhost:3001`
- **SuperAdmin Portal:** `http://localhost:3002`

## 🔐 Demo Credentials

The `npm run seed` command automatically creates these accounts for you to test the platform:

- **Super Admin:** `harsh@algonexus.com` / `password123`
- **College Admin:** `admin@mirai.edu` / `password123`
- **Student:** `student@mirai.edu` / `password123`
