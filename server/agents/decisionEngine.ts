import { Transaction, RecoveryStrategyOption, SafetyCheckResult } from '../types.js';

export interface DecisionEngineOutput {
  actionAllowed: boolean;
  finalStrategy: RecoveryStrategyOption;
  decisionStatus: 'APPROVED' | 'REJECTED' | 'OVERRIDDEN' | 'DOWNGRADED';
  rejectionReason?: string;
  executionPlan: {
    targetMethod: string;
    targetRoute: string;
    delaySeconds: number;
    fallbackMethod?: string;
  };
  validatedAt: string;
}

export function runDecisionEngine(
  txn: Transaction,
  recommendedStrategy: RecoveryStrategyOption,
  safetyCheck: SafetyCheckResult
): DecisionEngineOutput {
  const validatedAt = new Date().toISOString();

  // If safety guardrails explicitly failed
  if (!safetyCheck.approved) {
    return {
      actionAllowed: false,
      finalStrategy: recommendedStrategy,
      decisionStatus: 'REJECTED',
      rejectionReason: safetyCheck.reason,
      executionPlan: {
        targetMethod: txn.paymentMethod,
        targetRoute: txn.routeId,
        delaySeconds: 0,
      },
      validatedAt,
    };
  }

  // Enforce deterministic business rule bounds:
  // Rule: If strategy is immediate retry but bank is in transient downtime, enforce minimum 15s delay
  let enforcedStrategy = { ...recommendedStrategy };
  let decisionStatus: DecisionEngineOutput['decisionStatus'] = 'APPROVED';

  if (enforcedStrategy.type === 'IMMEDIATE_RETRY' && txn.failureCategory === 'ISSUER_TRANSIENT') {
    enforcedStrategy.delaySeconds = 15;
    decisionStatus = 'DOWNGRADED';
  }

  return {
    actionAllowed: true,
    finalStrategy: enforcedStrategy,
    decisionStatus,
    executionPlan: {
      targetMethod: enforcedStrategy.targetMethod || txn.paymentMethod,
      targetRoute: enforcedStrategy.targetRouteId || txn.routeId,
      delaySeconds: enforcedStrategy.delaySeconds,
      fallbackMethod: enforcedStrategy.type === 'FALLBACK_CASCADE' ? 'CARD' : undefined,
    },
    validatedAt,
  };
}
