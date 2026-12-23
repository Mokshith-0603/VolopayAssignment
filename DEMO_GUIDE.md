# WeGoVroom Demo Guide

## Prerequisites

- Live Firestore rules deployed from `firestore.rules`.
- Two test accounts (Host Account A and Passenger Account B) created via `/register` or Google Sign-In.
- Optional: Run `npm run seed` with `FIREBASE_SERVICE_ACCOUNT_JSON` configured to populate 8 sample shared rides.

## Exact Claude Prompt (Primary Demo)

> "I'm travelling from Koramangala, Bengaluru to Kempegowda International Airport this Friday at 5 PM. I have three empty seats in my car. I want to charge ₹250 per person. The pickup point is Sony World Signal. Create a friendly description and save this as a draft."

## Expected End-to-End Sequence

1. Claude invokes `create_pool_ride_draft` over `/api/mcp`.
2. WeGoVroom saves a real Firestore document in `rideDrafts` with `source: "CLAUDE_MCP"`, `status: "DRAFT"`, and returns `draftId` + `editUrl`.
3. Host Account A opens `/my-rides/drafts` → sees badge **"Created via Claude"**.
4. Click **Edit** → change departure time to `17:30`, fare to `₹120`, seats to `2`. Click **Save Changes**.
5. Click **Publish to Marketplace** → ride moves to `rides` collection with `status: "PUBLISHED"`.
6. Passenger Account B opens `/pool` → finds the newly published ride → clicks **Reserve Seat**.
7. Reserves `1` seat → Firestore transaction decrements `availableSeats` from `2` to `1` and sends a notification to Host Account A.
8. Host Account A can ask Claude: *"How many seats are available on my ride?"* → Claude invokes `get_my_hosted_rides` and reports **1 seat remaining**.
