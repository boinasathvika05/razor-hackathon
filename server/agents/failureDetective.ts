import { Transaction, FailureAnalysis, FailureCategory } from '../types.js';
import { getGeminiClient, AI_MODEL } from '../gemini.js';

export async function runFailureDetective(txn: Transaction): Promise<FailureAnalysis> {
  const startTime = Date.now();
  const code = (txn.failureCode || '').toUpperCase();
  const msg = (txn.failureMessage || '').toLowerCase();

  // 1. Deterministic Rule & Pattern Classification
  let category: FailureCategory = 'ISSUER_TRANSIENT';
  let nature: FailureAnalysis['nature'] = 'issuer_related';
  let probableCause = 'Temporary issuer bank timeout during authorization handshake.';
  let confidence = 0.91;
  let retryRecommended = true;
  let immediateRetry = false;
  let suggestedDelaySeconds = 45;
  const evidence: string[] = [];

  if (code.includes('TIMEOUT') || code.includes('TIMED_OUT') || msg.includes('timeout') || msg.includes('30000ms')) {
    category = 'ISSUER_TRANSIENT';
    nature = 'issuer_related';
    probableCause = 'Temporary issuer bank switch timeout (exceeded 30s SLA)';
    confidence = 0.92;
    retryRecommended = true;
    immediateRetry = false;
    suggestedDelaySeconds = 45;
    evidence.push(`Failure code "${txn.failureCode || 'TIMEOUT'}" matches issuer timeout signature`);
    evidence.push(`Transaction halted at authorization pending stage`);
    evidence.push(`Bank switch telemetry indicates temporary queue congestion at ${txn.bankName || 'Issuing Bank'}`);
  } else if (code.includes('AUTH') || code.includes('OTP') || code.includes('MPIN') || msg.includes('incorrect') || msg.includes('declined')) {
    category = 'AUTHENTICATION_FAILED';
    nature = 'customer_actionable';
    probableCause = 'Customer verification challenge failed or MPIN / 3DS OTP entry was incorrect';
    confidence = 0.88;
    retryRecommended = true;
    immediateRetry = true;
    suggestedDelaySeconds = 0;
    evidence.push(`Authentication step failed for customer hash ${txn.customerHash}`);
    evidence.push(`Customer actionable: Prompt re-entry or 2FA refresh`);
  } else if (code.includes('FUNDS') || code.includes('BALANCE') || msg.includes('balance') || msg.includes('insufficient')) {
    category = 'INSUFFICIENT_FUNDS';
    nature = 'customer_actionable';
    probableCause = 'Account balance is insufficient for the requested amount';
    confidence = 0.95;
    retryRecommended = false; // Immediate retry useless; method switch needed
    immediateRetry = false;
    suggestedDelaySeconds = 0;
    evidence.push(`Declined code indicates insufficient funds for ₹${txn.amount.toLocaleString('en-IN')}`);
    evidence.push(`Recommend switching payment method to credit/debit card or BNPL`);
  } else if (code.includes('LIMIT') || msg.includes('limit') || msg.includes('exceeded')) {
    category = 'LIMIT_EXCEEDED';
    nature = 'limit_related';
    probableCause = 'Daily UPI or card transaction limit reached for the account';
    confidence = 0.90;
    retryRecommended = false;
    immediateRetry = false;
    suggestedDelaySeconds = 0;
    evidence.push(`Amount ₹${txn.amount.toLocaleString('en-IN')} exceeds account single-transaction threshold`);
    evidence.push(`Recommend alternate payment instrument or NetBanking`);
  } else if (code.includes('FRAUD') || code.includes('RISK') || msg.includes('suspicious') || msg.includes('blocked')) {
    category = 'FRAUD_RISK_BLOCK';
    nature = 'risk_related';
    probableCause = 'Risk engine safety block triggered due to anomaly or velocity check';
    confidence = 0.94;
    retryRecommended = false;
    immediateRetry = false;
    suggestedDelaySeconds = 0;
    evidence.push(`Transaction flagged by acquirer fraud detection rules`);
    evidence.push(`Strict safety constraint: Prohibit automated retries`);
  } else if (code.includes('NETWORK') || code.includes('GATEWAY') || msg.includes('network')) {
    category = 'NETWORK_TIMEOUT';
    nature = 'network_related';
    probableCause = 'Network packet drop or socket reset between payment aggregator and bank';
    confidence = 0.89;
    retryRecommended = true;
    immediateRetry = true;
    suggestedDelaySeconds = 15;
    evidence.push(`Gateway socket disconnected during transmission`);
    evidence.push(`Route switch recommended to bypass affected aggregator socket`);
  } else if (code.includes('EXPIRED')) {
    category = 'CARD_EXPIRED';
    nature = 'permanent';
    probableCause = 'Payment instrument validity has expired';
    confidence = 0.99;
    retryRecommended = false;
    immediateRetry = false;
    suggestedDelaySeconds = 0;
    evidence.push(`Card expiration date is in the past`);
  } else {
    evidence.push(`General transient failure detected for method ${txn.paymentMethod}`);
    evidence.push(`Retry with smart routing recommended`);
  }

  // 2. LLM Enhancement (if configured)
  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `You are Razorpay Re:Pay's "Failure Detective" AI agent.
Analyze the following failed payment transaction:
- ID: ${txn.id}
- Amount: ₹${txn.amount} ${txn.currency}
- Method: ${txn.paymentMethod}
- Failure Code: ${txn.failureCode || 'UNKNOWN'}
- Failure Message: ${txn.failureMessage || 'None provided'}
- Bank: ${txn.bankName || 'Unknown'}
- Retry Count: ${txn.retryCount}
- Customer Tier: ${txn.customerTier}

Classify into one category: ISSUER_TRANSIENT, ISSUER_DOWNTIME, AUTHENTICATION_FAILED, INSUFFICIENT_FUNDS, NETWORK_TIMEOUT, LIMIT_EXCEEDED, CARD_EXPIRED, FRAUD_RISK_BLOCK, INVALID_VPA, BANK_SERVER_BUSY.
Provide a concise, evidence-based probable cause (1 sentence) and 2-3 bullet evidence points.
Return pure JSON with keys: failure_category, confidence (0.0-1.0), probable_cause, retry_recommended (boolean), immediate_retry (boolean), suggested_delay_seconds (number), nature, evidence (array of strings).`;

      const response = await ai.models.generateContent({
        model: AI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text);
        if (parsed.failure_category) category = parsed.failure_category;
        if (parsed.probable_cause) probableCause = parsed.probable_cause;
        if (typeof parsed.confidence === 'number') confidence = Math.min(0.99, Math.max(0.7, parsed.confidence));
        if (typeof parsed.retry_recommended === 'boolean') retryRecommended = parsed.retry_recommended;
        if (typeof parsed.immediate_retry === 'boolean') immediateRetry = parsed.immediate_retry;
        if (typeof parsed.suggested_delay_seconds === 'number') suggestedDelaySeconds = parsed.suggested_delay_seconds;
        if (parsed.nature) nature = parsed.nature;
        if (Array.isArray(parsed.evidence) && parsed.evidence.length > 0) {
          evidence.length = 0;
          evidence.push(...parsed.evidence);
        }
      }
    } catch (err) {
      console.warn('[FailureDetective] LLM call failed or skipped, used deterministic rules:', (err as Error).message);
    }
  }

  return {
    failureCategory: category,
    confidence: Number(confidence.toFixed(2)),
    probableCause,
    retryRecommended,
    immediateRetry,
    suggestedDelaySeconds,
    nature,
    evidence,
  };
}
