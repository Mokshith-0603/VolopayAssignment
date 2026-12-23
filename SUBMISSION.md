# WeGoVroom — Volopay submission

- Live app: https://volopayassignment-seven.vercel.app
- MCP connector: https://volopayassignment-seven.vercel.app/api/mcp
- Source: https://github.com/Mokshith-0603/VolopayAssignment
- Reviewer login: supplied privately, separately from this public repository.

## Connect and demonstrate

1. In Claude, add the MCP URL as a custom connector. Sign into WeGoVroom and approve access. Custom connector availability depends on the user's Claude account and workspace settings.
2. Ask: “Create a shared ride draft from Koramangala, Bengaluru to Whitefield, Bengaluru for tomorrow at 5 PM, with 3 seats at ₹100 each. Save it to WeGoVroom for me to review.”
3. Open the draft link returned by Claude, or use **My Rides → Drafts**.
4. Change the fare or description, then publish. Open the published ride in the marketplace.

Claude supplies the reasoning and text using the customer's own subscription. WeGoVroom authenticates users, saves drafts, supports human edits and publication, and serves the resulting ride listings. The app makes no LLM API calls.

## Five-minute video checklist

- 45 seconds: founder introduction and real background.
- 30 seconds: best previous work with truthful evidence.
- 60 seconds: target community, commuting problem, and why persistent inventory needs an app.
- 120 seconds: real Claude prompt → saved draft → human edit → published listing.
- 45 seconds: hosting/database costs, proposed pricing, first 100 customers, and one-/three-year goals. Describe forecasts as assumptions.

Submit the video link, live app URL, private reviewer credentials, and MCP URL through the form in the assignment email. Recording and submitting the video remain founder actions.

## Operational notes

Firebase Admin credentials and the MCP signing secret are stored in Vercel environment variables. Local environment files, keys, caches, and generated output are excluded from Git and deployment uploads. Firebase browser configuration is intentionally public; Firestore rules enforce data access.

Private-driver requests require an administrator-issued `driver: true` Firebase Auth custom claim. Photo storage is not configured on the current Firebase project. These are outside the core Claude-to-editable-draft demonstration.
