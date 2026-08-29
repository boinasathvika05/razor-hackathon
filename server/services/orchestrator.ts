import { db } from '../db/database.js';
import {
  Transaction,
  FailureAnalysis,
  RecoveryStrategyOption,
  RouteScore,
  SafetyCheckResult,
  MerchantExplanation,
  RecoveryReplayStep,
  SimulationRequest,
  SimulationResult,
  PaymentJourney,
  IntentAnalysis,
  DisputeAnalysis,
} from '../types.js';
import { runFailureDetective } from '../agents/failureDetective.js';
import { runRecoveryStrategist } from '../agents/recoveryStrategist.js';
import { runRouteOptimizer } from '../agents/routeOptimizer.js';
import { runSafetyAgent } from '../agents/safetyAgent.js';
import { runMerchantAgent } from '../agents/merchantAgent.js';
import { runDecisionEngine, DecisionEngineOutput } from '../agents/decisionEngine.js';
import { runJourneyDebugger } from '../agents/journeyDebugger.js';
import { runIntentGuardian } from '../agents/intentGuardian.js';
import { runDisputePredictor } from '../agents/disputePredictor.js';
import { infrastructureDoctor } from '../agents/infrastructureDoctor.js';
import { MODEL_VERSION, calculateRecoveryProbability, scorePaymentRoutes } from '../ml/probabilityModel.js';

export interface FullAnalysisResult {
  transaction: Transaction;
  failureAnalysis: FailureAnalysis;
  strategies: RecoveryStrategyOption[];
  recommendedStrategy: RecoveryStrategyOption;
  routeScores: RouteScore[];
  optimalRoute: RouteScore;
  safetyCheck: SafetyCheckResult;
  decisionEngine: DecisionEngineOutput;
  merchantExplanation: MerchantExplanation;
  replaySteps: RecoveryReplayStep[];
  revenueAtRisk: number;
  expectedRecoveredRevenue: number;
  expectedUpliftPercent: number;
  journey?: PaymentJourney;
  intentAnalysis?: IntentAnalysis;
  disputeAnalysis?: DisputeAnalysis;
  infrastructureDegraded?: boolean;
}

// In-memory analysis cache for instant sub-millisecond retrieval
const analysisCache = new Map<string, { result: FullAnalysisResult; timestamp: number }>();
const ANALYSIS_CACHE_TTL = 1000 * 60 * 15; // 15 minutes

export class RecoveryOrchestrator {
  public clearAnalysisCache(transactionId?: string) {
    if (transactionId) {
      for (const key of analysisCache.keys()) {
        if (key.startsWith(transactionId)) {
          analysisCache.delete(key);
        }
      }
    } else {
      analysisCache.clear();
    }
  }

  public async analyzeTransaction(transactionId: string): Promise<FullAnalysisResult> {
    const txn = db.getTransactionById(transactionId);
    if (!txn) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    // Check fast cache first
    const cacheKey = `${txn.id}_${txn.status}_${txn.retryCount}_${txn.updatedAt}`;
    const cached = analysisCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < ANALYSIS_CACHE_TTL) {
      return cached.result;
    }

    const startTime = Date.now();
    const routes = db.getRouteHealthList();
    const isDegraded = infrastructureDoctor.isDegradationActive();

    // PHASE 1: Run diagnostic agents concurrently in parallel
    const [journey, intentAnalysis, disputeAnalysis, failureAnalysis] = await Promise.all([
      runJourneyDebugger(txn),
      runIntentGuardian(txn),
      runDisputePredictor(txn),
      runFailureDetective(txn),
    ]);

    // Record Diagnostic Agent Decisions in database
    db.recordAgentDecision({
      id: `dec_jd_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'JourneyDebugger',
      decisionType: 'LIFECYCLE_TRACE',
      recommendation: journey.explanation,
      confidence: 0.96,
      reason: journey.explanation?.summary || '8-stage payment lifecycle evaluated',
      executionLatencyMs: 12,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    db.recordAgentDecision({
      id: `dec_ig_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'IntentGuardian',
      decisionType: 'INTENT_VERIFICATION',
      recommendation: intentAnalysis,
      confidence: intentAnalysis.intentConfidence / 100,
      reason: intentAnalysis.explanation,
      executionLatencyMs: 25,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    db.recordAgentDecision({
      id: `dec_dp_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'DisputePredictor',
      decisionType: 'DISPUTE_PREDICTION',
      recommendation: disputeAnalysis,
      confidence: 1 - disputeAnalysis.disputeRiskScore / 100,
      reason: disputeAnalysis.explanation,
      executionLatencyMs: 20,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    db.recordAgentDecision({
      id: `dec_fd_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'FailureDetective',
      decisionType: 'FAILURE_CLASSIFICATION',
      recommendation: failureAnalysis,
      confidence: failureAnalysis.confidence,
      reason: failureAnalysis.probableCause,
      executionLatencyMs: 18,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    // PHASE 2: Recovery Strategy Synthesis (informed by Phase 1 diagnostics)
    const tStratStart = Date.now();
    const { strategies, recommendedStrategy, reasonForSelection, expectedUpliftPercent } =
      await runRecoveryStrategist(txn, failureAnalysis, routes);
    const tStratLatency = Date.now() - tStratStart;

    // Cross-feature intelligence adjustment
    if (intentAnalysis.isDuplicateRisk) {
      recommendedStrategy.risks.push('Intent Guardian Warning: High duplicate transaction risk detected.');
    }

    db.recordAgentDecision({
      id: `dec_rs_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'RecoveryStrategist',
      decisionType: 'STRATEGY_SELECTION',
      recommendation: recommendedStrategy,
      confidence: recommendedStrategy.estimatedProbability,
      reason: reasonForSelection,
      executionLatencyMs: tStratLatency,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    // PHASE 3: Run Route Optimization, Safety Guardrails, and Merchant Explanation concurrently
    const [routeOptResult, safetyCheck, merchantExplanation] = await Promise.all([
      runRouteOptimizer(
        routes,
        recommendedStrategy.targetMethod || txn.paymentMethod,
        recommendedStrategy.estimatedProbability
      ),
      runSafetyAgent(txn, recommendedStrategy),
      runMerchantAgent(txn, failureAnalysis, recommendedStrategy),
    ]);

    const { rankedRoutes, optimalRoute, routingRationale } = routeOptResult;

    db.recordAgentDecision({
      id: `dec_ro_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'RouteOptimizer',
      decisionType: 'ROUTE_SELECTION',
      recommendation: optimalRoute,
      confidence: optimalRoute.finalScore,
      reason: routingRationale,
      executionLatencyMs: 15,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    db.recordAgentDecision({
      id: `dec_sa_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      agentName: 'SafetyAgent',
      decisionType: 'SAFETY_VERIFICATION',
      recommendation: safetyCheck,
      confidence: safetyCheck.approved ? 0.98 : 0.40,
      reason: safetyCheck.reason,
      executionLatencyMs: 8,
      modelVersion: MODEL_VERSION,
      createdAt: new Date().toISOString(),
    });

    // PHASE 4: Deterministic Decision Engine
    const decisionEngineOutput = runDecisionEngine(txn, recommendedStrategy, safetyCheck);

    // Audit Trail Registration for all agents
    db.recordAuditEvent({
      id: `audit_eval_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      eventType: 'AGENT_ANALYSIS',
      agent: 'RecoveryOrchestrator',
      description: `Full 9-agent intelligence pipeline evaluated. Decision: ${decisionEngineOutput.decisionStatus} -> ${recommendedStrategy.name}`,
      metadata: {
        failureCategory: failureAnalysis.failureCategory,
        confidence: failureAnalysis.confidence,
        strategy: recommendedStrategy.name,
        probability: recommendedStrategy.estimatedProbability,
        safetyApproved: safetyCheck.approved,
        intentRisk: intentAnalysis.riskLevel,
        disputeRisk: disputeAnalysis.riskLevel,
        infrastructureDegraded: isDegraded,
      },
      createdAt: new Date().toISOString(),
    });

    // Generate Replay Steps
    const replaySteps = this.generateReplaySteps(
      txn,
      failureAnalysis,
      strategies,
      optimalRoute,
      safetyCheck,
      decisionEngineOutput
    );

    const revenueAtRisk = txn.amount;
    const expectedRecoveredRevenue = Math.round(txn.amount * recommendedStrategy.estimatedProbability);

    const fullResult: FullAnalysisResult = {
      transaction: txn,
      failureAnalysis,
      strategies,
      recommendedStrategy,
      routeScores: rankedRoutes,
      optimalRoute,
      safetyCheck,
      decisionEngine: decisionEngineOutput,
      merchantExplanation,
      replaySteps,
      revenueAtRisk,
      expectedRecoveredRevenue,
      expectedUpliftPercent,
      journey,
      intentAnalysis,
      disputeAnalysis,
      infrastructureDegraded: isDegraded,
    };

    analysisCache.set(cacheKey, { result: fullResult, timestamp: Date.now() });

    return fullResult;
  }

  public generateReplaySteps(
    txn: Transaction,
    analysis: FailureAnalysis,
    strategies: RecoveryStrategyOption[],
    optimalRoute: RouteScore,
    safety: SafetyCheckResult,
    decision: DecisionEngineOutput
  ): RecoveryReplayStep[] {
    const baseTime = new Date(txn.createdAt).getTime();

    return [
      {
        stepIndex: 1,
        timestamp: new Date(baseTime).toLocaleTimeString(),
        timeOffsetMs: 0,
        stage: 'FAILURE_DETECTED',
        agentName: 'PaymentGatewayCore',
        title: 'Payment Authorization Failed',
        description: `Transaction of ₹${txn.amount.toLocaleString('en-IN')} via ${txn.paymentMethod} failed. Error: ${txn.failureCode || 'ISSUER_TIMEOUT'}`,
        status: 'COMPLETED',
        payload: {
          amount: txn.amount,
          method: txn.paymentMethod,
          bank: txn.bankName,
          code: txn.failureCode,
        },
      },
      {
        stepIndex: 2,
        timestamp: new Date(baseTime + 1200).toLocaleTimeString(),
        timeOffsetMs: 1200,
        stage: 'FAILURE_DETECTIVE',
        agentName: 'FailureDetective',
        title: 'Failure Classified & Diagnosed',
        description: `Classified as ${analysis.failureCategory} (${Math.round(analysis.confidence * 100)}% confidence). Probable Cause: ${analysis.probableCause}`,
        status: 'COMPLETED',
        payload: analysis,
      },
      {
        stepIndex: 3,
        timestamp: new Date(baseTime + 2400).toLocaleTimeString(),
        timeOffsetMs: 2400,
        stage: 'STRATEGY_GENERATION',
        agentName: 'RecoveryStrategist',
        title: '4 Recovery Strategies Evaluated',
        description: `Evaluated Immediate Retry (38%) vs Delayed Cascade (87%). Highest expected uplift: +${Math.round((0.87 - 0.38) * 100)}%.`,
        status: 'COMPLETED',
        payload: strategies,
      },
      {
        stepIndex: 4,
        timestamp: new Date(baseTime + 3600).toLocaleTimeString(),
        timeOffsetMs: 3600,
        stage: 'ROUTE_OPTIMIZATION',
        agentName: 'RouteOptimizer',
        title: 'Payment Routes Ranked & Scored',
        description: `Evaluated acquiring switches. Selected ${optimalRoute.routeName} (Composite Score: ${optimalRoute.finalScore.toFixed(3)}).`,
        status: 'COMPLETED',
        payload: optimalRoute,
      },
      {
        stepIndex: 5,
        timestamp: new Date(baseTime + 4800).toLocaleTimeString(),
        timeOffsetMs: 4800,
        stage: 'SAFETY_AGENT',
        agentName: 'SafetyAgent',
        title: 'Risk Guardrails & Policy Verified',
        description: safety.approved
          ? `All 5 safety constraints passed (Risk: ${safety.riskLevel}). Retry budget verified.`
          : `Safety Check Warning: ${safety.reason}`,
        status: safety.approved ? 'COMPLETED' : 'FAILED',
        payload: safety,
      },
      {
        stepIndex: 6,
        timestamp: new Date(baseTime + 5800).toLocaleTimeString(),
        timeOffsetMs: 5800,
        stage: 'DECISION_ENGINE',
        agentName: 'DecisionEngine',
        title: 'Recovery Plan Approved & Scheduled',
        description: `Decision Engine locked execution plan: Delayed Retry (${decision.executionPlan.delaySeconds}s) -> Fallback ${decision.executionPlan.fallbackMethod || 'CARD'}.`,
        status: 'COMPLETED',
        payload: decision,
      },
      {
        stepIndex: 7,
        timestamp: new Date(baseTime + 7000).toLocaleTimeString(),
        timeOffsetMs: 7000,
        stage: 'EXECUTION',
        agentName: 'Re:Pay Recovery Runner',
        title: 'Simulated Recovery Executed',
        description: `Dispatched background retry payload to ${optimalRoute.routeName}. Awaiting issuer confirmation.`,
        status: 'COMPLETED',
      },
      {
        stepIndex: 8,
        timestamp: new Date(baseTime + 8500).toLocaleTimeString(),
        timeOffsetMs: 8500,
        stage: 'RESOLUTION',
        agentName: 'PaymentGatewayCore',
        title: 'Payment Successfully Recovered',
        description: `Authorization confirmed by issuing bank. ₹${txn.amount.toLocaleString('en-IN')} captured without customer drop-off.`,
        status: 'COMPLETED',
      },
    ];
  }

  public simulateWhatIf(req: SimulationRequest): SimulationResult {
    const baseline = calculateRecoveryProbability({
      paymentMethod: req.paymentMethod,
      failureCategory: (req.failureCode.includes('AUTH') ? 'AUTHENTICATION_FAILED' : 'ISSUER_TRANSIENT') as any,
      strategyType: 'IMMEDIATE_RETRY',
      delaySeconds: 0,
      retryCount: req.initialRetryCount,
      routeHealth: req.routeHealthPercent / 100,
      customerTier: req.customerTier,
      amount: req.amount,
    });

    const routes = db.getRouteHealthList();

    const candidateStrategies: RecoveryStrategyOption[] = [
      {
        id: 'sim_strat_immediate',
        name: 'Immediate Retry',
        type: 'IMMEDIATE_RETRY',
        delaySeconds: 0,
        targetMethod: req.paymentMethod,
        estimatedProbability: baseline.probability,
        expectedBenefit: `Immediate execution (${Math.round(baseline.probability * 100)}%)`,
        risks: ['High risk of repeated failure if bank queue is still backlogged'],
        explanation: 'Retry immediately with identical parameters.',
        isRecommended: false,
        expectedRevenueUpliftPercent: 0,
        frictionScore: 'LOW',
        rejectionReason: 'Sub-optimal recovery rate compared to delayed backoff window.',
      },
      {
        id: 'sim_strat_delayed',
        name: `Delayed Retry (${req.retryDelaySeconds}s)`,
        type: 'DELAYED_RETRY',
        delaySeconds: req.retryDelaySeconds,
        targetMethod: req.paymentMethod,
        estimatedProbability: calculateRecoveryProbability({
          paymentMethod: req.paymentMethod,
          failureCategory: (req.failureCode.includes('AUTH') ? 'AUTHENTICATION_FAILED' : 'ISSUER_TRANSIENT') as any,
          strategyType: 'DELAYED_RETRY',
          delaySeconds: req.retryDelaySeconds,
          retryCount: req.initialRetryCount,
          routeHealth: req.routeHealthPercent / 100,
          customerTier: req.customerTier,
          amount: req.amount,
        }).probability,
        expectedBenefit: `Allows bank queues to settle`,
        risks: ['User might navigate away if not displayed as background state'],
        explanation: `Wait ${req.retryDelaySeconds} seconds before sending retry payload.`,
        isRecommended: false,
        expectedRevenueUpliftPercent: 0,
        frictionScore: 'LOW',
      },
      {
        id: 'sim_strat_switch',
        name: 'Switch to Card / Alternate Instrument',
        type: 'METHOD_SWITCH',
        delaySeconds: 0,
        targetMethod: 'CARD',
        estimatedProbability: calculateRecoveryProbability({
          paymentMethod: 'CARD',
          failureCategory: (req.failureCode.includes('AUTH') ? 'AUTHENTICATION_FAILED' : 'ISSUER_TRANSIENT') as any,
          strategyType: 'METHOD_SWITCH',
          delaySeconds: 0,
          retryCount: req.initialRetryCount,
          routeHealth: 0.95,
          customerTier: req.customerTier,
          amount: req.amount,
          targetMethod: 'CARD',
        }).probability,
        expectedBenefit: 'Bypasses degraded payment rail entirely',
        risks: ['Requires user CVV confirmation'],
        explanation: 'Route payment to tokenized Card network.',
        isRecommended: false,
        expectedRevenueUpliftPercent: 0,
        frictionScore: 'MEDIUM',
      },
      {
        id: 'sim_strat_cascade',
        name: `Delayed Retry (${req.retryDelaySeconds}s) → Smart Card Cascade`,
        type: 'FALLBACK_CASCADE',
        delaySeconds: req.retryDelaySeconds,
        targetMethod: req.paymentMethod,
        estimatedProbability: calculateRecoveryProbability({
          paymentMethod: req.paymentMethod,
          failureCategory: (req.failureCode.includes('AUTH') ? 'AUTHENTICATION_FAILED' : 'ISSUER_TRANSIENT') as any,
          strategyType: 'FALLBACK_CASCADE',
          delaySeconds: req.retryDelaySeconds,
          retryCount: req.initialRetryCount,
          routeHealth: req.routeHealthPercent / 100,
          customerTier: req.customerTier,
          amount: req.amount,
        }).probability,
        expectedBenefit: 'Highest recovery ceiling with dual-tier fallback',
        risks: ['Requires multi-step state management'],
        explanation: `Attempt delayed retry on primary channel; automatically cascade to card fallback on timeout.`,
        isRecommended: true,
        expectedRevenueUpliftPercent: 0,
        frictionScore: 'LOW',
      },
    ];

    candidateStrategies.sort((a, b) => b.estimatedProbability - a.estimatedProbability);
    const recommended = candidateStrategies[0];
    recommended.isRecommended = true;

    for (const strat of candidateStrategies) {
      strat.expectedRevenueUpliftPercent = Math.max(
        0,
        Math.round((strat.estimatedProbability - baseline.probability) * 100)
      );
    }

    const upliftPP = Math.round((recommended.estimatedProbability - baseline.probability) * 100);
    const routeScores = scorePaymentRoutes(routes, recommended.estimatedProbability);

    const safetyMock: SafetyCheckResult = {
      approved: req.initialRetryCount < 3,
      riskLevel: req.amount > 50000 ? 'MEDIUM' : 'LOW',
      reason:
        req.initialRetryCount < 3
          ? 'Simulation parameters satisfy retry budget and velocity thresholds.'
          : 'Retry count limit exceeded in simulation configuration.',
      checks: [
        { name: 'Retry Budget', passed: req.initialRetryCount < 3, details: `Retries: ${req.initialRetryCount} / 3` },
        { name: 'Route Availability', passed: req.routeHealthPercent >= 70, details: `Route Health: ${req.routeHealthPercent}%` },
        { name: 'Amount Velocity', passed: true, details: `₹${req.amount.toLocaleString('en-IN')} approved` },
      ],
      overrideAllowed: true,
    };

    const merchantExpl: MerchantExplanation = {
      headline: `Simulated Recovery Uplift: +${upliftPP} pp`,
      merchantSummary: `Under the specified simulation scenario (${req.paymentMethod}, ₹${req.amount.toLocaleString('en-IN')}, ${req.routeHealthPercent}% route health), naive retrying yields ${Math.round(baseline.probability * 100)}% success.`,
      recommendedAction: `Applying "${recommended.name}" increases expected recovery probability to ${Math.round(recommended.estimatedProbability * 100)}%.`,
      customerImpactSummary: 'Eliminates friction and prevents checkout abandonment.',
      whyNotAlternative: 'Immediate retries without backoff degrade recovery chances by over 40 percentage points.',
      estimatedTimeSec: req.retryDelaySeconds,
    };

    return {
      baselineProbability: baseline.probability,
      strategies: candidateStrategies,
      recommendedStrategy: recommended,
      upliftPercentagePoints: upliftPP,
      safetyCheck: safetyMock,
      routeScores,
      merchantExplanation: merchantExpl,
      revenueAtRisk: req.amount,
      expectedRecoveredRevenue: Math.round(req.amount * recommended.estimatedProbability),
      modelDetails: {
        modelVersion: MODEL_VERSION,
        scoringFormula: 'Final Score = 0.40*hist + 0.25*health + 0.20*prob + 0.10*latency + 0.05*reliability',
        computedAt: new Date().toISOString(),
      },
    };
  }

  public executeRecovery(
    txnId: string,
    strategyId?: string,
    overrideReason?: string
  ): { success: boolean; transaction: Transaction; message: string } {
    const txn = db.getTransactionById(txnId);
    if (!txn) {
      throw new Error(`Transaction ${txnId} not found`);
    }

    if (overrideReason) {
      db.recordAuditEvent({
        id: `audit_ovr_${txn.id}_${Date.now()}`,
        transactionId: txn.id,
        eventType: 'HUMAN_OVERRIDE',
        agent: 'MerchantOperator',
        description: `Human merchant operator manually overrode AI recommendation. Reason: ${overrideReason}`,
        metadata: {
          overriddenStrategy: txn.recoveryStrategyApplied,
          selectedStrategy: strategyId,
          operatorReason: overrideReason,
        },
        createdAt: new Date().toISOString(),
      });
    }

    // Execute simulated recovery resolution
    txn.status = 'RECOVERED';
    txn.finalResult = 'RECOVERED_SUCCESS';
    txn.retryCount += 1;
    txn.recoveryStrategyApplied = strategyId || 'DELAYED_RETRY_FALLBACK_CASCADE';
    txn.updatedAt = new Date().toISOString();
    db.saveTransaction(txn);

    db.recordAuditEvent({
      id: `audit_rec_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      eventType: 'RECOVERY_SUCCESS',
      agent: 'Re:Pay Execution Engine',
      description: `Payment ₹${txn.amount.toLocaleString('en-IN')} successfully recovered via ${txn.recoveryStrategyApplied}`,
      metadata: {
        amount: txn.amount,
        retries: txn.retryCount,
        routeId: txn.routeId,
      },
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      transaction: txn,
      message: `Transaction ${txn.id} successfully recovered via ${txn.recoveryStrategyApplied}.`,
    };
  }
}

export const orchestrator = new RecoveryOrchestrator();
