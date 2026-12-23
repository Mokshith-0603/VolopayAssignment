# WeGoVroom — 5-Minute Founder Pitch Script

> Fill in the bracketed `[PLACEHOLDER]` fields with your verified personal details and real app metrics before recording.

## Part 1 — Who You Are (0:00 – 0:45)
- Hi, I'm `[Your Name]`, studying `[Your Degree / University]`, and I built **WeGoVroom**.
- `[Share your technical background and why you care about everyday student and commuter mobility.]`

## Part 2 — Your Best Work (0:45 – 1:15)
- Before this assignment, I built `[Existing WeGoVroom mobile app details]`.
- Verified traction: `[Insert only real, verified downloads / users / screenshots — no fabricated numbers]`.

## Part 3 — Why This Business Will Win (1:15 – 2:15)
- Every weekend, students pay high fares for private cabs while other cars travel with empty seats.
- WeGoVroom unifies **private ride booking** and **community ride pooling** in one Firebase-backed marketplace.
- Why not just Claude? Because Claude cannot store live rides, prevent double-booking, or connect two strangers for a real transaction.
- And because we connect to Claude via **remote MCP**, we pay **zero AI inference costs**.

## Part 4 — Live Demonstration (2:15 – 4:15)
1. Show Claude connected to WeGoVroom via `/api/mcp`.
2. Enter the VIT-AP → Vijayawada Railway Station prompt (3 seats, ₹150, Rock Plaza).
3. Show the real `create_pool_ride_draft` MCP tool call returning a `draftId` and `editUrl`.
4. Open the link in WeGoVroom (`/my-rides/drafts/[id]`) and show **"Created via Claude"**.
5. Edit time (`17:00 → 17:30`), fare (`₹150 → ₹120`), seats (`3 → 2`), and click **Publish**.
6. Switch to Account B, search `/pool`, and **Reserve 1 Seat**.
7. Show live seat inventory dropping from **2 → 1**, and confirm via Claude (`get_my_hosted_rides`).

## Part 5 — The Money (4:15 – 5:00)
- **Zero AI cost:** customers bring their own Claude subscription.
- **Proposed revenue:** ₹5 platform fee per shared-ride seat reservation + 8% commission on private bookings (demo assumptions).
- **First 100 customers:** campus WhatsApp travel groups, weekend railway/airport rush, and local driver onboarding.
- **1-year / 3-year vision:** own the Amaravati–Vijayawada–Guntur corridor, then expand to university hubs across India.
