import { calculateRecoveryProbability, scorePaymentRoutes } from '../server/ml/probabilityModel.js';
import { runSafetyAgent } from '../server/agents/safetyAgent.js';
import { runDecisionEngine } from '../server/agents/decisionEngine.js';
import { Transaction, RecoveryStrategyOption } from '../src/types/index.js';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`  ✓ ${msg}`);
}

console.log('--- RUNNING RAZORPAY RE:PAY DECISION ENGINE TESTS ---');

// 1. Probability scoring tests
console.log('\n[1] ML Probability Calculation Tests:');
const probImmediate = calculateRecoveryProbability({
  paymentMethod: 'UPI',
  failureCategory: 'ISSUER_TRANSIENT',
  strategyType: 'IMMEDIATE_RETRY',
  delaySeconds: 0,
  retryCount: 0,
  routeHealth: 0.82,
  customerTier: 'RETURNING',
  amount: 24999,
});
assert(probImmediate.probability >= 0.25 && probImmediate.probability <= 0.45, `Immediate retry on issuer timeout is low (${probImmediate.probability})`);

const probDelayedCascade = calculateRecoveryProbability({
  paymentMethod: 'UPI',
  failureCategory: 'ISSUER_TRANSIENT',
  strategyType: 'FALLBACK_CASCADE',
  delaySeconds: 45,
  retryCount: 0,
  routeHealth: 0.82,
  customerTier: 'RETURNING',
  amount: 24999,
});
assert(probDelayedCascade.probability >= 0.80 && probDelayedCascade.probability <= 0.98, `Delayed cascade provides high probability (${probDelayedCascade.probability})`);

// 2. Safety Agent Tests
console.log('\n[2] Safety Agent Guardrail Tests:');
const mockTxn: Transaction = {
  id: 'TXN_TEST_01',
  externalReference: 'REF_01',
  amount: 24999,
  currency: 'INR',
  paymentMethod: 'UPI',
  merchantId: 'merch_01',
  merchantName: 'Test Merch',
  customerHash: 'hash123',
  customerTier: 'RETURNING',
  status: 'FAILED',
  failureCategory: 'ISSUER_TRANSIENT',
  retryCount: 0,
  maxRetries: 3,
  routeId: 'route_hdfc_upi_v1',
  routeName: 'HDFC UPI',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockStrat: RecoveryStrategyOption = {
  id: 'strat_test',
  name: 'Delayed Retry',
  type: 'DELAYED_RETRY',
  delaySeconds: 45,
  estimatedProbability: 0.87,
  expectedBenefit: '87% recovery',
  risks: [],
  explanation: 'Test',
  isRecommended: true,
  expectedRevenueUpliftPercent: 49,
  frictionScore: 'LOW',
};

const safeRes = runSafetyAgent(mockTxn, mockStrat);
assert(safeRes.approved === true, 'Standard transaction is approved by Safety Agent');

// Exceed retry limit test
const exhaustedTxn: Transaction = { ...mockTxn, retryCount: 3 };
const exhaustRes = runSafetyAgent(exhaustedTxn, mockStrat);
assert(exhaustRes.approved === false, 'Transaction with retryCount >= maxRetries is blocked');

// Fraud block test
const fraudTxn: Transaction = { ...mockTxn, failureCategory: 'FRAUD_RISK_BLOCK' };
const fraudRes = runSafetyAgent(fraudTxn, mockStrat);
assert(fraudRes.approved === false, 'Fraud risk transaction is blocked strictly');

// 3. Decision Engine validation
console.log('\n[3] Decision Engine Validation Layer Tests:');
const decisionApproved = runDecisionEngine(mockTxn, mockStrat, safeRes);
assert(decisionApproved.actionAllowed === true, 'Decision engine allows valid safety approved action');

const decisionBlocked = runDecisionEngine(exhaustedTxn, mockStrat, exhaustRes);
assert(decisionBlocked.actionAllowed === false, 'Decision engine prevents safety blocked action');

// 4. Route scoring test
console.log('\n[4] Route Scoring Formula Test:');
const mockRoutes = [
  {
    id: 'r1',
    routeName: 'Route 1',
    provider: 'P1',
    paymentMethod: 'UPI' as const,
    successRate: 0.94,
    latencyMs: 150,
    availability: 99,
    reliabilityScore: 0.95,
    recentIncidents: 0,
    status: 'HEALTHY' as const,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'r2',
    routeName: 'Route 2',
    provider: 'P2',
    paymentMethod: 'UPI' as const,
    successRate: 0.80,
    latencyMs: 450,
    availability: 80,
    reliabilityScore: 0.75,
    recentIncidents: 2,
    status: 'DEGRADED' as const,
    lastUpdated: new Date().toISOString(),
  },
];
const scoredRoutes = scorePaymentRoutes(mockRoutes, 0.85);
assert(scoredRoutes[0].routeId === 'r1', 'Healthy route with higher metrics wins top rank');
assert(scoredRoutes[0].finalScore > scoredRoutes[1].finalScore, 'Scoring equation ranks r1 above r2');

console.log('\n✅ ALL DECISION ENGINE TESTS PASSED SUCCESSFULLY!\n');
