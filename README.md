# WeGoVroom

Live: https://volopayassignment-seven.vercel.app · [Submission and demo steps](./SUBMISSION.md)

Use Node.js 24 and `npm ci` for reproducible installation.

**Ride Together. Go Further.** — Your complete everyday mobility platform.

WeGoVroom combines **private ride booking** (Uber/Ola-inspired), **community ride pooling** (seat sharing & expense splitting), and a genuine **remote Claude MCP integration** backed by **Firebase Authentication & Cloud Firestore** — with **zero embedded AI or AI API keys** inside the application.

> **"Tell Claude where you're going. WeGoVroom handles the ride."**

## Key Architecture

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Leaflet + OpenStreetMap.
- **Backend:** Firebase Authentication (Email/Password + Google), Cloud Firestore (with atomic transactions for seat inventory & draft publishing), Firestore Security Rules, Storage Security Rules.
- **Claude Integration:** Official `@modelcontextprotocol/sdk` remote MCP server at `/api/mcp` using Streamable HTTP transport and OAuth 2.1 + PKCE (`S256`) discovery.
- **Zero Embedded AI:** No OpenAI, Anthropic, Gemini, or LLM APIs exist anywhere in this codebase.

## Coverage & Defaults

- **Coverage:** All over India (featured hub: **Bengaluru** — Koramangala, Indiranagar, Electronic City, Whitefield, BLR Airport, Majestic; plus Mumbai, Delhi NCR, Hyderabad, Chennai, Pune, Kolkata, Amaravati, Vijayawada, Guntur).
- **Currency:** INR (stored internally as integer paise)
- **Timezone:** IST (`Asia/Kolkata`)

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Firebase project credentials (already configured for `volopayassignment`).
3. **Deploy Firestore & Storage rules** in the Firebase Console (or via Firebase CLI: `firebase deploy --only firestore:rules,storage`).
4. **Run the development server:**
   ```bash
   npm run dev
   ```
5. **Run verification checks:**
   ```bash
   npm run typecheck
   npm run test:core
   npm run build
   ```

## Core Human-in-the-Loop Workflow

1. Connect your existing Claude subscription to `https://<your-domain>/api/mcp`.
2. Ask Claude to create a shared ride draft.
3. Claude invokes `create_pool_ride_draft` → saved in Firestore `rideDrafts` with `source: "CLAUDE_MCP"`.
4. Open `/my-rides/drafts` in WeGoVroom, edit the time/fare/seats, and click **Publish**.
5. Sign in with a second account, search `/pool`, and reserve a seat.
6. Firestore atomically decrements `availableSeats` and notifies the host.

See [MCP_SETUP.md](./MCP_SETUP.md), [DEMO_GUIDE.md](./DEMO_GUIDE.md), [BUSINESS_MODEL.md](./BUSINESS_MODEL.md), and [FOUNDER_PITCH.md](./FOUNDER_PITCH.md) for details.
