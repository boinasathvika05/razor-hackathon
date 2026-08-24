# Razorpay Re:Pay — AI-Powered Payment Recovery & Decision Engine

> **Tagline:** *« Recover. Route. Complete. »*

Razorpay Re:Pay is a production-grade payment recovery and decision engine that transforms failed checkout transactions from a dead-end drop-off into an autonomous, safe, and high-probability recovery event.

---

## 🎯 Executive Summary & The Problem

In modern Indian digital commerce, **15% to 30% of all payment transactions fail** due to transient issuing bank downtimes, network socket resets, 3DS authentication timeouts, or misrouted acquiring switches.

Current payment gateways handle failures naively:
1. They display a static error message: *"Payment failed. Please try again."*
2. If retries are implemented, they fire **immediate blind retries**, hammering congested bank queues and achieving less than **38% recovery**.
3. Customers abandon their carts, resulting in billions in lost merchant revenue.

### The Re:Pay Solution
Razorpay Re:Pay intercepts failed authorizations in real time and activates an autonomous **5-Agent Intelligence Pipeline** paired with a **Deterministic Decision Engine**:
- **Diagnoses** the true failure cause beyond basic error codes.
- **Predicts** recovery probability curves using historical payment telemetry and statistical models.
- **Optimizes** acquiring bank routes using a 5-factor composite scoring formula.
- **Enforces strict risk guardrails** (retry budgets, velocity locks, fraud filters).
- **Executes intelligent recovery** (e.g., delayed backoff windows + smart tokenized card fallback), delivering an **expected +49 percentage points recovery uplift**.

---

## 🏛️ Multi-Agent Architecture

```
[ Failed Payment Event ]
          │
          ▼
┌─────────────────────────┐
│ 1. Failure Detective    │ ── Classifies failure (Issuer Transient vs Permanent)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ 2. Recovery Strategist  │ ── Generates & scores candidate strategies (Immediate vs Delayed Cascade)
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ 3. Route Optimizer      │ ── Ranks acquiring switches via 5-factor scoring formula
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ 4. Safety Guardrail     │ ── Enforces retry budgets, velocity limits, anti-fraud rules
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ 5. Decision Engine      │ ── Deterministic policy validator & lock
└──────────┬──────────────┘
           │
     ┌─────┴───────────────────────┐
     ▼                             ▼
┌─────────────────────────┐   ┌─────────────────────────┐
│ 6. Merchant Explainer   │   │ 7. Recovery Runner      │
│ (Business Intelligence) │   │ (Execution & Replay)    │
└─────────────────────────┘   └─────────────────────────┘
```

---

## 🧮 Mathematical & Probability Foundations

### 1. Recovery Probability Formula
$$P(\text{Recovery}) = \text{BaseRate}(\text{Category}, \text{Strategy}) \times \text{HealthMod} \times \text{DelayMod} \times \text{TierMod} \times \text{PenaltyMod}$$

Where:
- $\text{BaseRate}$ is derived from 1,000+ historical banking telemetry records.
- $\text{DelayMod}$ rewards optimal settling intervals (e.g. $+0.12$ for 45s bank queue relief).
- $\text{PenaltyMod} = 0.85^{\text{retryCount}}$ degrades repeated retry attempts.

### 2. Acquiring Route Optimization Equation
$$\text{Score} = 0.40 \cdot S_{\text{hist}} + 0.25 \cdot H_{\text{route}} + 0.20 \cdot P_{\text{rec}} + 0.10 \cdot L_{\text{score}} + 0.05 \cdot R_{\text{score}}$$

Where:
- $S_{\text{hist}}$: Historical route success rate.
- $H_{\text{route}}$: Real-time route health & availability.
- $P_{\text{rec}}$: Predicted recovery probability on target instrument.
- $L_{\text{score}}$: Latency efficiency ($1 - \text{LatencyMs}/1000$).
- $R_{\text{score}}$: Long-term reliability index.

---

## ⚡ 3-Minute Hackathon Demo Script

1. **The Hook (Command Center):** Open the app. The KPI cards show **₹38.4L in recovered revenue** from 1,050+ transactions.
2. **Prepared Demo Case (1-Click):** Click **"Inspect Demo Deep Dive"** on the hero banner for `TXN_847291` (₹24,999 UPI Issuer Timeout).
3. **The Multi-Agent Analysis:**
   - **Failure Detective:** Diagnoses `ISSUER_TRANSIENT` (92% confidence) with bank timeout evidence.
   - **Recovery Strategist:** Identifies that a naive immediate retry only has **38% probability**, whereas **Delayed Retry (45s) → Smart Card Cascade** offers **87% probability (+49 pp uplift)**.
   - **"Why Not?" Engine:** Explains why immediate retry was rejected and card-switch tradeoffs.
   - **Route Optimizer:** Ranks `HDFC Direct UPI` at score **0.940**.
   - **Safety Agent:** Validates 5 guardrails (Retry budget 0/3, velocity check, risk: LOW).
4. **Interactive What-If Simulator:** Switch to **What-If Simulator**, drag the retry delay and route health sliders to see live probability curves update in real time.
5. **Replay Studio:** Open **Replay Studio** to watch the millisecond-accurate visual trace from failure to autonomous recovery.

---

## 🛡️ Safety Guardrails & Compliance

- **Retry Limit:** Max 3 retries per transaction.
- **Anti-Spam Delay:** Enforces minimum 15s delay on transient outages.
- **Fraud Blocking:** Any risk engine flag triggers immediate, non-overridable block.
- **Human-in-the-Loop:** Merchant operators can manually override AI recommendations with a mandatory reason logged in the immutable audit trail.

---

## 🧪 Running Unit & Integration Tests

```bash
npx tsx test/decisionEngine.test.ts
```

All tests verify statistical model bounds, safety guardrails, retry limits, and route ranking equations.
