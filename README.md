# WeGoVroom

[Open the live app](https://volopayassignment-seven.vercel.app) · [Watch or download the founder pitch and demo (3:52)](./WeGoVroom-Final.mp4) · [Claude setup](./MCP_SETUP.md)

WeGoVroom helps commuters share the cost of a trip. Drivers can list empty seats, passengers can search for rides, and users can compare pooling with a private ride estimate. Prices are displayed in INR and stored in paise. Trip times use India Standard Time (Asia/Kolkata).

A driver can describe a trip in Claude and get a link to an editable WeGoVroom draft. The draft persists in Firestore after the conversation ends. The driver decides when to publish it. Claude handles natural language in the user's own session. WeGoVroom runs the marketplace and exposes tools through the Model Context Protocol (MCP). The app needs no AI provider key.

## Review the submission

| Start | What to watch in the [final video](./WeGoVroom-Final.mp4) |
| --- | --- |
| 0:00 | Founder introduction and the ride-sharing problem |
| 1:15 | Existing Claude connector and available tools |
| 1:37 | Request a shared ride draft in Claude |
| 2:26 | Follow the review link into WeGoVroom |
| 2:48 | Change the fare and pickup instructions, then save |
| 3:25 | Publish the ride and check the marketplace listing |

The recording uses an already connected account. For a first-time connection, follow the steps below. The original clips are [part one](./1.mp4), [part two](./2.mp4) and the [narrated screen recording](./WeGoVroom-Claude-Full-Demo-With-Voice.mp4). If GitHub cannot preview a video, select **Download raw file**.

## Try the live workflow

1. [Open WeGoVroom](https://volopayassignment-seven.vercel.app) and sign in with Google or email and password.
2. In Claude, open the connector settings and add a custom remote connector if your account supports it. Use the exact URL below. Sign in to the same WeGoVroom account and approve access.

   ```text
   https://volopayassignment-seven.vercel.app/api/mcp
   ```

3. Enable the connector in a chat and try this request. Use a future date if Claude asks for clarification.

   > Create a WeGoVroom shared ride draft from Koramangala to Whitefield in Bengaluru for tomorrow at 5 PM IST. Offer three seats at ₹100 per seat. Meet at the main entrance. Save the draft and give me the review link.

4. Open the link or visit [My drafts](https://volopayassignment-seven.vercel.app/my-rides/drafts). Change the fare to ₹120, save and reload. Confirm the saved values are still there and the ride remains a draft.
5. **Publish to Marketplace** makes the ride visible to others. Only publish a genuine ride on the live site. Use a separate Firebase test project for simulated bookings.
6. To test booking, sign in as a second user in a separate browser profile. Search [the pool](https://volopayassignment-seven.vercel.app/pool) for the route and date. Reserve one seat and check that availability drops from three to two.

## How the integration works

| Layer | Implementation |
| --- | --- |
| Website | Next.js App Router, React, TypeScript and Tailwind CSS. Maps use Leaflet and OpenStreetMap. |
| User identity | Firebase Authentication supports Google and email/password. OAuth consent links the connector to a WeGoVroom user. |
| Remote tools | The MCP SDK serves Streamable HTTP at /api/mcp. OAuth uses PKCE with S256. |
| Ride data | Firestore stores drafts, published rides and bookings. Transactions coordinate seat inventory. |

The **create_pool_ride_draft** tool writes a user-owned document in **rideDrafts** with the source **CLAUDE_MCP**. Claude can list drafts and request versioned edits. A reservation preview does not consume seats. See [the full list of 12 tools and OAuth endpoints](./MCP_SETUP.md).

## Local development

Use Node.js 24, npm and a Firebase project you control.

```sh
git clone https://github.com/Mokshith-0603/VolopayAssignment.git
cd VolopayAssignment
npm ci
node -e "require('fs').copyFileSync('.env.example','.env.local',1)"
```

The copy command preserves an existing local configuration by failing if the file exists.

1. Register a Firebase web app, create a Firestore database and enable the sign-in providers you will use. Add localhost to the authorized domains if needed.
2. Fill in [.env.example](./.env.example)'s placeholders in your local **.env.local** file using the settings below.
3. Install and authenticate the Firebase CLI. Explicitly select your project when deploying rules and indexes. Wait for index creation to finish before testing search.

```sh
firebase deploy --project YOUR_PROJECT_ID --only firestore:rules,firestore:indexes
npm run dev
```

Visit [localhost:3000](http://localhost:3000). Remote Claude connections require a publicly reachable HTTPS deployment. Firebase Storage is optional for the draft workflow. If you enable it, review and deploy [storage.rules](./storage.rules) before accepting uploads.

### Configuration

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_FIREBASE_* | Web app configuration from the Firebase console. These values are visible to browsers. |
| NEXT_PUBLIC_APP_URL | http://localhost:3000 locally or the canonical HTTPS origin in production. |
| FIREBASE_SERVICE_ACCOUNT_JSON | Server-only Firebase Admin service account JSON for the same project. |
| FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY | Alternative to the JSON variable. Preserve private key line breaks. |
| MCP_TOKEN_SECRET | Server-only signing secret generated from at least 32 random bytes. Use a separate value per environment. |
| OAUTH_ALLOWED_REDIRECT_URIS | Approved OAuth callback URLs. The example includes Claude's callback. |

Keep Admin credentials and signing secrets out of browser variables, commits, screenshots and logs. Firestore rules govern client access. Server code using the Admin SDK must independently verify the caller and ownership.

## Checks and deployment

```sh
npm run typecheck
npm run test:core
npm run build
```

For Vercel, import the repository as a Next.js project using the repository root, Node.js 24 and the main production branch. Configure the variables above in Vercel, add the production hostname to Firebase Authentication's authorized domains and redeploy. Firestore rules and indexes are deployed separately.

After deployment, check [OAuth discovery](https://volopayassignment-seven.vercel.app/.well-known/oauth-authorization-server) and repeat the draft and reload steps. These exercise the live connector beyond the local build checks.

| Symptom | First check |
| --- | --- |
| Google sign-in rejects the domain | Verify the exact hostname in Firebase Authentication. |
| Claude cannot connect | Check the HTTPS endpoint, public app origin, allowed callback and server credentials. |
| The draft list is empty | Compare the account used for consent with the account signed in to the website. |
| A query reports a missing index | Verify that the indexes were deployed to the same project and finished building. |

## Repository guide

- [Pages and API routes](./src/app) and [shared UI](./src/components)
- [MCP tools](./src/lib/mcp), [Firebase integration](./src/lib/firebase) and [ride services](./src/lib/services)
- [Firestore rules](./firestore.rules), [indexes](./firestore.indexes.json) and [core tests](./scripts/test-core.ts)
- [Business model](./BUSINESS_MODEL.md), [demo guide](./DEMO_GUIDE.md) and [submission checklist](./SUBMISSION.md)
