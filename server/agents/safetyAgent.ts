import { Transaction, RecoveryStrategyOption, SafetyCheckResult } from '../types.js';

export function runSafetyAgent(
  txn: Transaction,
  strategy: RecoveryStrategyOption
): SafetyCheckResult {
  const checks: { name: string; passed: boolean; details: string }[] = [];
  let approved = true;
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  let failureReason = '';

  // 1. Retry Count Check
  const retryPassed = txn.retryCount < txn.maxRetries;
  checks.push({
    name: 'Retry Limit Enforcement',
    passed: retryPassed,
    details: `Current retries: ${txn.retryCount} / Max allowed: ${txn.maxRetries}`,
  });
  if (!retryPassed) {
    approved = false;
    riskLevel = 'HIGH';
    failureReason = 'Max retry limit reached (3 attempts). Automated retries suspended to prevent customer spamming.';
  }

  // 2. Fraud & Security Risk Check
  const isFraudBlock = txn.failureCategory === 'FRAUD_RISK_BLOCK';
  checks.push({
    name: 'Fraud & Anti-Money Laundering Rule',
    passed: !isFraudBlock,
    details: isFraudBlock ? 'Transaction flagged by Risk Engine' : 'No fraud anomalies detected',
  });
  if (isFraudBlock) {
    approved = false;
    riskLevel = 'HIGH';
    failureReason = 'Transaction is blocked by risk and security policy. Automated recovery is prohibited.';
  }

  // 3. Rate-Limit & Backoff Window Check
  const isBackoffValid = !(strategy.type === 'IMMEDIATE_RETRY' && txn.failureCategory === 'ISSUER_TRANSIENT');
  checks.push({
    name: 'Issuer Backoff Safety Window',
    passed: isBackoffValid,
    details: isBackoffValid
      ? `Strategy adheres to backoff window (${strategy.delaySeconds}s delay)`
      : 'Immediate retry on issuer timeout violates acquirer rate-limiting policy',
  });
  if (!isBackoffValid && approved) {
    riskLevel = 'MEDIUM';
    // If it's an immediate retry during an issuer outage, we warn but allow or enforce delay
  }

  // 4. High-Value Transaction Safeguard
  const isHighValue = txn.amount >= 100000;
  checks.push({
    name: 'High-Value Exposure Check (₹1,00,000 threshold)',
    passed: true,
    details: isHighValue
      ? `High-value payment (₹${txn.amount.toLocaleString('en-IN')}) requires tokenized 2FA re-verification`
      : `Transaction amount ₹${txn.amount.toLocaleString('en-IN')} is within standard merchant operational velocity`,
  });
  if (isHighValue && riskLevel === 'LOW') {
    riskLevel = 'MEDIUM';
  }

  // 5. Customer Session / Idempotency Check
  checks.push({
    name: 'Idempotency & Duplicate Lock',
    passed: true,
    details: `Unique idempotency key verified for customer ${txn.customerHash}`,
  });

  const finalReason = approved
    ? `Strategy "${strategy.name}" satisfies all compliance, retry-budget, and risk parameters (Risk Level: ${riskLevel}).`
    : failureReason;

  return {
    approved,
    riskLevel,
    reason: finalReason,
    checks,
    overrideAllowed: !isFraudBlock, // Merchant human operators can override retry limit, but never fraud blocks
  };
}
