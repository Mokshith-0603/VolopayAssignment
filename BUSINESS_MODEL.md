# WeGoVroom Business Model

> Note: All pricing and fee figures below are **proposed demonstration assumptions**, clearly distinguished from actual operating revenue.

## Problem

- Private cabs for daily campus/intercity corridors (e.g., VIT-AP ↔ Vijayawada/Guntur) are expensive for solo students and commuters.
- Vehicles frequently travel with 2–4 empty seats.
- Coordinating shared rides over WhatsApp groups is chaotic, ephemeral, and lacks persistent seat inventory.

## Why WeGoVroom Beats "Just Using Claude"

Claude can understand a travel request and write a listing description, **but Claude cannot maintain a live marketplace, persistent seat inventory, atomic overbooking protection, or multi-user transactions**. WeGoVroom is the real system of record.

## Revenue Model (Proposed Demo Assumptions)

| Segment | Mechanism | Demonstration Rate |
| --- | --- | --- |
| Shared Rides | Platform fee per confirmed seat reservation | ₹5 / seat |
| Private Rides | Commission on completed private booking value | 8% |

## Cost Structure Advantage

- **AI Inference Cost:** **₹0** (customers use their own existing Claude subscription via MCP).
- **Infrastructure:** Firebase Spark/Blaze + serverless Next.js hosting (minimal fixed cost at early scale).

## Go-To-Market

- **First 100 customers:** University communities (starting at VIT-AP), student WhatsApp travel groups, railway station/airport weekend peaks, and local driver partnerships.
- **Year 1:** Establish reliable corridor density in Amaravati–Vijayawada–Guntur.
- **Year 3:** Expand to additional university towns and intercity routes across India.
