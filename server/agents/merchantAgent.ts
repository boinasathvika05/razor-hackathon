import {
  Transaction,
  FailureAnalysis,
  RecoveryStrategyOption,
  MerchantExplanation,
} from '../types.js';
import { getGeminiClient, AI_MODEL } from '../gemini.js';

export async function runMerchantAgent(
  txn: Transaction,
  analysis: FailureAnalysis,
  strategy: RecoveryStrategyOption
): Promise<MerchantExplanation> {
  const amountStr = `₹${txn.amount.toLocaleString('en-IN')}`;

  // 1. High-quality deterministic business explanation
  let headline = `Recoverable ${analysis.failureCategory === 'ISSUER_TRANSIENT' ? 'Bank Switch Latency' : 'Payment Friction'}`;
  let merchantSummary = `The payment of ${amountStr} via ${txn.paymentMethod} failed because the issuing bank temporarily timed out during authorization. An immediate retry is unlikely to succeed due to active bank queue congestion.`;
  let recommendedAction = `Executing a smart delayed retry in ${strategy.delaySeconds || 45} seconds with automatic fallback to Saved Card provides an estimated recovery success rate of ${Math.round(strategy.estimatedProbability * 100)}% (+${strategy.expectedRevenueUpliftPercent}% uplift).`;
  let customerImpactSummary = `Customer is retained on a low-friction background resolution screen without being prompted for duplicate checkout entry.`;
  let whyNotAlternative = `Immediate retry was rejected due to only 38% recovery probability and risk of hitting issuer rate-limits.`;

  if (analysis.failureCategory === 'AUTHENTICATION_FAILED') {
    headline = 'Customer Authentication Refresh Required';
    merchantSummary = `The customer entered an incorrect MPIN or experienced a 3DS OTP expiry.`;
    recommendedAction = `Trigger a 1-click in-context authentication prompt or nudge to refresh the authorization token.`;
    customerImpactSummary = `Seamless modal prompt presented directly on checkout without cart loss.`;
    whyNotAlternative = `Background retries without user interaction cannot bypass bank 2FA requirements.`;
  } else if (analysis.failureCategory === 'INSUFFICIENT_FUNDS' || analysis.failureCategory === 'LIMIT_EXCEEDED') {
    headline = 'Payment Method Switch Recommended';
    merchantSummary = `The transaction amount of ${amountStr} could not be authorized due to account balance or daily UPI threshold constraints.`;
    recommendedAction = `Prompt 1-click switch to Credit/Debit Card or EMI payment instrument (Estimated recovery: 81%).`;
    customerImpactSummary = `Customer offered immediate alternate payment option with pre-filled billing details.`;
    whyNotAlternative = `Retrying the same UPI account will repeatedly fail.`;
  }

  // 2. LLM Enhancement if active
  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `You are Razorpay Re:Pay's "Merchant Explanation Agent".
Convert this technical payment failure into clear, actionable business language for a merchant operations manager:
- Transaction: ₹${txn.amount} ${txn.paymentMethod} (${txn.merchantName})
- Technical Failure: ${analysis.failureCategory} (${analysis.probableCause})
- Chosen Recovery: ${strategy.name} (Estimated probability: ${Math.round(strategy.estimatedProbability * 100)}%, Delay: ${strategy.delaySeconds}s)
- Customer Tier: ${txn.customerTier}

Return pure JSON with keys:
- headline (crisp 4-6 word title)
- merchant_summary (2 sentences explaining what happened without confusing bank jargon)
- recommended_action (1-2 sentences on what Re:Pay is doing and why)
- customer_impact_summary (1 sentence on customer UX outcome)
- why_not_alternative (1 sentence explaining why immediate retry or naive retry was rejected)`;

      const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        if (parsed.headline) headline = parsed.headline;
        if (parsed.merchant_summary) merchantSummary = parsed.merchant_summary;
        if (parsed.recommended_action) recommendedAction = parsed.recommended_action;
        if (parsed.customer_impact_summary) customerImpactSummary = parsed.customer_impact_summary;
        if (parsed.why_not_alternative) whyNotAlternative = parsed.why_not_alternative;
      }
    } catch (err) {
      // Graceful fallback to deterministic explanation
    }
  }

  return {
    headline,
    merchantSummary,
    recommendedAction,
    customerImpactSummary,
    whyNotAlternative,
    estimatedTimeSec: strategy.delaySeconds || 45,
  };
}
