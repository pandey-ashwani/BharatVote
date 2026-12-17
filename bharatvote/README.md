# BharatVote – Digital Election & Voting Management Simulation Platform

> **IMPORTANT DISCLAIMER:** BharatVote is an **educational and demonstration election simulation platform** inspired by India's democratic processes. It is **NOT** an officially authorized Election Commission of India (ECI) system, cannot replace ECI / EVM / VVPAT infrastructure, and must never be used to conduct legally valid public elections. All pre-seeded constituencies, political parties, candidates, and election results are fictional sample data.

---

## Architecture Overview

```text
bharatvote/
├── backend/          # Node.js + Express + MongoDB Atlas + Socket.IO + Cloudinary
│   ├── config/       # Environment, MongoDB connection, Cloudinary uploader
│   ├── controllers/  # Business logic across all 11 API domains
│   ├── middleware/   # JWT auth, RBAC, Zod validation, rate limiting, Multer upload
│   ├── models/       # 12 Mongoose schemas with indexes & timestamps
│   ├── routes/       # REST API routes (/api/auth ... /api/admin)
│   ├── services/     # Atomic anonymous voting, tallying, audit logging, notifications
│   ├── tests/        # End-to-end integration test suite
│   └── utils/        # JWT helper & fictional Indian demo data seeder
├── admin/            # React + Vite + TypeScript + Tailwind CSS + Recharts
│   └── src/
│       ├── components/
│       ├── layouts/
│       ├── pages/    # Overview, Elections, Voters, Candidates, Constituencies, Live Turnout, Results, Reports
│       └── services/
└── mobile/           # React Native + Expo + TypeScript + React Navigation + SVG Charts
    └── src/
        ├── components/
        ├── context/
        ├── hooks/
        ├── navigation/
        ├── screens/  # 18 complete screens covering Voter & Candidate workflows
        ├── services/
        ├── types/
        └── utils/
```

---

## Security & Ballot Anonymity Design

1. **Strict Separation of Identity and Choice**:
   - `VotingParticipation` records only `(voterId, voterProfileId, electionId, constituencyId, receiptCode, participatedAt)` with a unique compound index `{ voterId: 1, electionId: 1 }`. **No `candidateId` is ever stored.**
   - `AnonymousBallot` records only `(electionId, constituencyId, candidateId, ballotToken, castAt)`. **No `userId` or `voterId` is ever stored.**
2. **Atomic Vote Recording & Duplicate Prevention**:
   - Uses MongoDB session transactions when connected to a replica set (such as MongoDB Atlas), and automatically falls back to a database-level unique index guard with compensating rollback on standalone MongoDB instances.
   - All eligibility checks, election window checks, and duplicate-vote checks run server-side.
3. **Result Sealing**:
   - While an election is `upcoming` or `active`, candidate vote counts are sealed and never returned by public or admin turnout endpoints. Only aggregate turnout statistics are broadcast over Socket.IO.
   - Candidate-wise tallies and winners are generated and revealed only after the Election Commission Admin ends the election and publishes results.

---

## Setup Instructions

### Prerequisites

- **Node.js** v18+ (tested with Node v22)
- **MongoDB Atlas** cluster URI (or local MongoDB 7+)
- **Cloudinary** account (optional — local development uses an automatic base64 preview fallback if omitted)
- **Expo Go** app on Android/iOS or Android Studio / Xcode simulator

### 1. Backend Setup (`bharatvote/backend`)

```bash
cd bharatvote/backend
npm install
```

Configure `bharatvote/backend/.env` (copy from `.env.example`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/bharatvote?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:5173,http://localhost:8081,http://localhost:19006
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Seed fictional sample data (auto-runs if the database is empty, or force re-seed anytime):

```bash
npm run seed
# Or force reset & re-seed:
node utils/seedData.js --force
```

Start the API server:

```bash
npm run dev
```

Run backend integration tests:

```bash
npm test
```

### 2. Admin Web Dashboard Setup (`bharatvote/admin`)

```bash
cd bharatvote/admin
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

For production build:

```bash
npm run build
```

### 3. Mobile App Setup (`bharatvote/mobile` — Expo SDK 58)

```bash
cd bharatvote/mobile
npm install
```

Optional environment variable for physical devices (replace with your computer's LAN IP):

```env
EXPO_PUBLIC_API_URL=http://192.168.1.50:5000/api
```

Start Expo (use `-c` to clear Metro cache after dependency updates):

```bash
npx expo start -c
```

Type-check mobile TypeScript:

```bash
npm run typecheck
```

---

## Pre-Seeded Demo Accounts

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Election Commission (Admin)** | `admin@bharatvote.demo` | `Admin@1234` | Full admin web console access |
| **Voter (Citizen)** | `aarav.voter@bharatvote.demo` | `Voter@1234` | Assigned to *Indraprastha Central (Demo)*; ready to vote in the active 2026 simulation |
| **Voter (Citizen)** | `priya.voter@bharatvote.demo` | `Voter@1234` | Already participated in active 2026 simulation (demonstrates duplicate-vote prevention) |
| **Candidate** | `ananya.verma@bharatvote.demo` | `Candidate@1234` | Accesses Candidate Portal, manifesto editor, and nomination tracking |

---

## Deployment Notes

- **Backend**: Deploy to Render, Railway, Fly.io, or AWS ECS with `MONGODB_URI` pointing to MongoDB Atlas (enable IP allowlist and TLS) and `NODE_ENV=production`.
- **Admin Web**: Deploy `bharatvote/admin/dist` (from `npm run build`) to Vercel, Netlify, or Cloudflare Pages with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your deployed backend.
- **Mobile App**: Build standalone Android/iOS binaries via **EAS Build** (`eas build`) with `EXPO_PUBLIC_API_URL` set to your HTTPS backend endpoint.
