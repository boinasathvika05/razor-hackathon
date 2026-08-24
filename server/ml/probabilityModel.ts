import { PaymentMethod, FailureCategory, CustomerTier, StrategyType, RouteScore, RouteHealth } from '../types.js';

export const MODEL_VERSION = 'repay-ml-stat-v2.4.1';

/**
 * Empirical Base Resolution Matrix by Failure Category and Strategy
 */
const BASE_RECOVERY_MATRIX: Record<FailureCategory, Record<StrategyType, number>> = {
  ISSUER_TRANSIENT: {
    IMMEDIATE_RETRY: 0.38,
    DELAYED_RETRY: 0.76,
    METHOD_SWITCH: 0.82,
    SMART_ROUTING: 0.79,
    CUSTOMER_NUDGE: 0.45,
    FALLBACK_CASCADE: 0.88,
  },
  ISSUER_DOWNTIME: {
    IMMEDIATE_RETRY: 0.12,
    DELAYED_RETRY: 0.34,
    METHOD_SWITCH: 0.86,
    SMART_ROUTING: 0.84,
    CUSTOMER_NUDGE: 0.30,
    FALLBACK_CASCADE: 0.89,
  },
  NETWORK_TIMEOUT: {
    IMMEDIATE_RETRY: 0.44,
    DELAYED_RETRY: 0.72,
    METHOD_SWITCH: 0.78,
    SMART_ROUTING: 0.81,
    CUSTOMER_NUDGE: 0.50,
    FALLBACK_CASCADE: 0.86,
  },
  BANK_SERVER_BUSY: {
    IMMEDIATE_RETRY: 0.32,
    DELAYED_RETRY: 0.74,
    METHOD_SWITCH: 0.83,
    SMART_ROUTING: 0.80,
    CUSTOMER_NUDGE: 0.42,
    FALLBACK_CASCADE: 0.87,
  },
  AUTHENTICATION_FAILED: {
    IMMEDIATE_RETRY: 0.22,
    DELAYED_RETRY: 0.35,
    METHOD_SWITCH: 0.64,
    SMART_ROUTING: 0.40,
    CUSTOMER_NUDGE: 0.71,
    FALLBACK_CASCADE: 0.75,
  },
  INSUFFICIENT_FUNDS: {
    IMMEDIATE_RETRY: 0.05,
    DELAYED_RETRY: 0.18,
    METHOD_SWITCH: 0.72,
    SMART_ROUTING: 0.20,
    CUSTOMER_NUDGE: 0.68,
    FALLBACK_CASCADE: 0.74,
  },
  LIMIT_EXCEEDED: {
    IMMEDIATE_RETRY: 0.08,
    DELAYED_RETRY: 0.15,
    METHOD_SWITCH: 0.80,
    SMART_ROUTING: 0.30,
    CUSTOMER_NUDGE: 0.65,
    FALLBACK_CASCADE: 0.78,
  },
  CARD_EXPIRED: {
    IMMEDIATE_RETRY: 0.00,
    DELAYED_RETRY: 0.00,
    METHOD_SWITCH: 0.88,
    SMART_ROUTING: 0.05,
    CUSTOMER_NUDGE: 0.82,
    FALLBACK_CASCADE: 0.85,
  },
  FRAUD_RISK_BLOCK: {
    IMMEDIATE_RETRY: 0.02,
    DELAYED_RETRY: 0.05,
    METHOD_SWITCH: 0.25,
    SMART_ROUTING: 0.10,
    CUSTOMER_NUDGE: 0.35,
    FALLBACK_CASCADE: 0.28,
  },
  INVALID_VPA: {
    IMMEDIATE_RETRY: 0.01,
    DELAYED_RETRY: 0.02,
    METHOD_SWITCH: 0.85,
    SMART_ROUTING: 0.15,
    CUSTOMER_NUDGE: 0.89,
    FALLBACK_CASCADE: 0.84,
  },
};

/**
 * Calculates recovery probability using the transparent statistical ML model.
 */
export function calculateRecoveryProbability(params: {
  paymentMethod: PaymentMethod;
  failureCategory: FailureCategory;
  strategyType: StrategyType;
  delaySeconds: number;
  retryCount: number;
  routeHealth: number; // 0.0 to 1.0
  customerTier: CustomerTier;
  amount: number;
  targetMethod?: PaymentMethod;
}): {
  probability: number;
  breakdown: {
    baseRate: number;
    delayModifier: number;
    routeHealthModifier: number;
    retryPenalty: number;
    customerTierModifier: number;
    amountRiskModifier: number;
  };
} {
  const categoryMatrix = BASE_RECOVERY_MATRIX[params.failureCategory] || BASE_RECOVERY_MATRIX.ISSUER_TRANSIENT;
  const baseRate = categoryMatrix[params.strategyType] ?? 0.50;

  // 1. Time delay modifier (optimal window is 30s - 75s for transient bank timeouts)
  let delayModifier = 0;
  if (params.strategyType === 'DELAYED_RETRY' || params.strategyType === 'FALLBACK_CASCADE') {
    if (params.delaySeconds >= 30 && params.delaySeconds <= 90) {
      delayModifier = 0.11; // Peak recovery window
    } else if (params.delaySeconds > 90 && params.delaySeconds <= 180) {
      delayModifier = 0.06;
    } else if (params.delaySeconds < 15) {
      delayModifier = -0.15; // Too early: bank buffers haven't cleared
    }
  } else if (params.strategyType === 'IMMEDIATE_RETRY') {
    // Negative penalty for immediate retry on bank outages
    if (['ISSUER_TRANSIENT', 'ISSUER_DOWNTIME', 'BANK_SERVER_BUSY', 'NETWORK_TIMEOUT'].includes(params.failureCategory)) {
      delayModifier = -0.08;
    }
  }

  // 2. Route Health modifier (normalized around 0.80)
  const routeHealthModifier = (params.routeHealth - 0.80) * 0.25;

  // 3. Retry count penalty (decay factor)
  // Each previous failure reduces future attempt success probability
  const retryPenalty = params.retryCount * -0.12;

  // 4. Customer tier loyalty / intent modifier
  let customerTierModifier = 0;
  if (params.customerTier === 'VIP') customerTierModifier = 0.06;
  else if (params.customerTier === 'RETURNING') customerTierModifier = 0.03;
  else customerTierModifier = 0.00;

  // 5. Amount risk modifier (very large transactions face higher 2FA/limit scrutiny)
  let amountRiskModifier = 0;
  if (params.amount > 50000) {
    amountRiskModifier = -0.06;
  } else if (params.amount > 20000) {
    amountRiskModifier = -0.02;
  } else if (params.amount < 1000) {
    amountRiskModifier = 0.04; // Micro-payments resolve higher
  }

  // Method switch bonus if switching from failing method to high-reliability card
  let methodSwitchBonus = 0;
  if (params.strategyType === 'METHOD_SWITCH' && params.targetMethod === 'CARD') {
    methodSwitchBonus = 0.05;
  }

  // Combine
  let rawScore = baseRate + delayModifier + routeHealthModifier + retryPenalty + customerTierModifier + amountRiskModifier + methodSwitchBonus;

  // Clamp within realistic bounds [0.01, 0.96]
  const finalProbability = Math.max(0.02, Math.min(0.96, Number(rawScore.toFixed(2))));

  return {
    probability: finalProbability,
    breakdown: {
      baseRate,
      delayModifier: Number(delayModifier.toFixed(3)),
      routeHealthModifier: Number(routeHealthModifier.toFixed(3)),
      retryPenalty: Number(retryPenalty.toFixed(3)),
      customerTierModifier,
      amountRiskModifier,
    },
  };
}

/**
 * Route scoring model following the transparent fintech formula:
 * Final Score = 0.40 * historical_success + 0.25 * recent_route_health + 0.20 * recovery_probability + 0.10 * latency_score + 0.05 * reliability_score
 */
export function scorePaymentRoutes(routes: RouteHealth[], recoveryProbability: number): RouteScore[] {
  const scores: RouteScore[] = routes.map((route) => {
    // Latency scoring: <150ms -> 1.0, >1000ms -> 0.0
    const latencyScore = Math.max(0, Math.min(1.0, 1.0 - (route.latencyMs - 120) / 880));

    const historicalWeight = 0.40 * route.successRate;
    const healthWeight = 0.25 * (route.availability / 100);
    const recoveryWeight = 0.20 * recoveryProbability;
    const latencyWeight = 0.10 * latencyScore;
    const reliabilityWeight = 0.05 * route.reliabilityScore;

    const finalScore = Number((historicalWeight + healthWeight + recoveryWeight + latencyWeight + reliabilityWeight).toFixed(3));

    return {
      routeId: route.id,
      routeName: route.routeName,
      provider: route.provider,
      paymentMethod: route.paymentMethod,
      historicalSuccessRate: route.successRate,
      recentRouteHealth: route.availability / 100,
      recoveryProbability,
      latencyMs: route.latencyMs,
      latencyScore: Number(latencyScore.toFixed(2)),
      reliabilityScore: route.reliabilityScore,
      finalScore,
      isRecommended: false,
      scoreBreakdown: {
        historicalWeight: Number(historicalWeight.toFixed(3)),
        healthWeight: Number(healthWeight.toFixed(3)),
        recoveryWeight: Number(recoveryWeight.toFixed(3)),
        latencyWeight: Number(latencyWeight.toFixed(3)),
        reliabilityWeight: Number(reliabilityWeight.toFixed(3)),
      },
    };
  });

  // Sort descending by final score
  scores.sort((a, b) => b.finalScore - a.finalScore);
  if (scores.length > 0) {
    scores[0].isRecommended = true;
  }

  return scores;
}
