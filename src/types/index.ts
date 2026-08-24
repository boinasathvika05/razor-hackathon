export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET' | 'EMI';

export type TransactionStatus = 'SUCCESS' | 'FAILED' | 'RECOVERED' | 'RECOVERING' | 'ABANDONED';

export type FailureCategory =
  | 'ISSUER_TRANSIENT'
  | 'ISSUER_DOWNTIME'
  | 'AUTHENTICATION_FAILED'
  | 'INSUFFICIENT_FUNDS'
  | 'NETWORK_TIMEOUT'
  | 'LIMIT_EXCEEDED'
  | 'CARD_EXPIRED'
  | 'FRAUD_RISK_BLOCK'
  | 'INVALID_VPA'
  | 'BANK_SERVER_BUSY';

export type CustomerTier = 'NEW' | 'RETURNING' | 'VIP';

export interface Transaction {
  id: string;
  externalReference: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  merchantId: string;
  merchantName: string;
  customerHash: string;
  customerTier: CustomerTier;
  status: TransactionStatus;
  failureCode?: string;
  failureCategory?: FailureCategory;
  failureMessage?: string;
  failureStage?: string;
  retryCount: number;
  maxRetries: number;
  routeId: string;
  routeName: string;
  createdAt: string;
  updatedAt: string;
  recoveryStrategyApplied?: string;
  finalResult?: 'RECOVERED_SUCCESS' | 'RETRY_FAILED' | 'CANCELLED' | 'PENDING';
  recoveryProbability?: number;
  recoveryUplift?: number;
  deviceType?: 'MOBILE_APP' | 'MOBILE_WEB' | 'DESKTOP_WEB';
  bankName?: string;
  vpaMasked?: string;
  cardNetworkMasked?: string;
}

export type StrategyType =
  | 'IMMEDIATE_RETRY'
  | 'DELAYED_RETRY'
  | 'METHOD_SWITCH'
  | 'SMART_ROUTING'
  | 'CUSTOMER_NUDGE'
  | 'FALLBACK_CASCADE';

export interface RecoveryStrategyOption {
  id: string;
  name: string;
  type: StrategyType;
  delaySeconds: number;
  targetMethod?: PaymentMethod;
  targetRouteId?: string;
  targetRouteName?: string;
  estimatedProbability: number;
  expectedBenefit: string;
  risks: string[];
  explanation: string;
  isRecommended: boolean;
  rejectionReason?: string;
  expectedRevenueUpliftPercent: number;
  frictionScore: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface FailureAnalysis {
  failureCategory: FailureCategory;
  confidence: number;
  probableCause: string;
  retryRecommended: boolean;
  immediateRetry: boolean;
  suggestedDelaySeconds: number;
  nature: 'transient' | 'permanent' | 'customer_actionable' | 'issuer_related' | 'network_related' | 'risk_related' | 'limit_related';
  evidence: string[];
}

export interface RouteScore {
  routeId: string;
  routeName: string;
  provider: string;
  paymentMethod: PaymentMethod;
  historicalSuccessRate: number;
  recentRouteHealth: number;
  recoveryProbability: number;
  latencyMs: number;
  latencyScore: number;
  reliabilityScore: number;
  finalScore: number;
  isRecommended: boolean;
  scoreBreakdown: {
    historicalWeight: number;
    healthWeight: number;
    recoveryWeight: number;
    latencyWeight: number;
    reliabilityWeight: number;
  };
}

export interface SafetyCheckResult {
  approved: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  reason: string;
  checks: {
    name: string;
    passed: boolean;
    details: string;
  }[];
  overrideAllowed: boolean;
}

export interface MerchantExplanation {
  headline: string;
  merchantSummary: string;
  recommendedAction: string;
  customerImpactSummary: string;
  whyNotAlternative: string;
  estimatedTimeSec: number;
}

export interface AgentDecisionRecord {
  id: string;
  transactionId: string;
  agentName:
    | 'FailureDetective'
    | 'RecoveryStrategist'
    | 'RouteOptimizer'
    | 'SafetyAgent'
    | 'MerchantAgent'
    | 'DecisionEngine'
    | 'JourneyDebugger'
    | 'IntentGuardian'
    | 'DisputePredictor'
    | 'InfrastructureDoctor'
    | 'IncidentCommander';
  decisionType: string;
  recommendation: any;
  confidence: number;
  reason: string;
  executionLatencyMs: number;
  modelVersion: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  transactionId: string;
  eventType: 'FAILURE_DETECTED' | 'AGENT_ANALYSIS' | 'STRATEGY_SELECTED' | 'SAFETY_VERIFIED' | 'RECOVERY_TRIGGERED' | 'RECOVERY_SUCCESS' | 'RECOVERY_FAILED' | 'HUMAN_OVERRIDE';
  agent: string;
  description: string;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface RecoveryReplayStep {
  stepIndex: number;
  timestamp: string;
  timeOffsetMs: number;
  stage: 'FAILURE_DETECTED' | 'FAILURE_DETECTIVE' | 'STRATEGY_GENERATION' | 'ROUTE_OPTIMIZATION' | 'SAFETY_AGENT' | 'DECISION_ENGINE' | 'EXECUTION' | 'RESOLUTION';
  agentName: string;
  title: string;
  description: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'OVERRIDDEN' | 'FAILED';
  payload?: any;
}

export interface RouteHealth {
  id: string;
  routeName: string;
  provider: string;
  paymentMethod: PaymentMethod;
  successRate: number;
  latencyMs: number;
  availability: number;
  reliabilityScore: number;
  recentIncidents: number;
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  lastUpdated: string;
}

export interface AnalyticsOverview {
  totalTransactions: number;
  successfulPayments: number;
  failedPayments: number;
  recoveryAttempts: number;
  recoveredPayments: number;
  recoveryRate: number;
  grossFailedRevenue: number;
  estimatedRecoveredRevenue: number;
  avgRecoveryTimeSeconds: number;
  aiRecommendationsToday: number;
  failuresByCategory: {
    category: FailureCategory;
    count: number;
    recovered: number;
    recoveryRate: number;
  }[];
  recoveryByStrategy: {
    strategyType: StrategyType;
    attempts: number;
    successes: number;
    rate: number;
  }[];
  failureTimeline: {
    time: string;
    failed: number;
    recovered: number;
    success: number;
  }[];
  routePerformance: RouteHealth[];
  byFailureCategory?: Record<string, number>;
  byStrategyApplied?: Record<string, number>;
}

export interface SimulationRequest {
  amount: number;
  paymentMethod: PaymentMethod;
  failureCode: string;
  merchantCategory: string;
  customerTier: CustomerTier;
  routeHealthPercent: number;
  retryDelaySeconds: number;
  initialRetryCount: number;
}

export interface SimulationResult {
  baselineProbability: number;
  strategies: RecoveryStrategyOption[];
  recommendedStrategy: RecoveryStrategyOption;
  upliftPercentagePoints: number;
  safetyCheck: SafetyCheckResult;
  routeScores: RouteScore[];
  merchantExplanation: MerchantExplanation;
  revenueAtRisk: number;
  expectedRecoveredRevenue: number;
  modelDetails: {
    modelVersion: string;
    scoringFormula: string;
    computedAt: string;
  };
}

// ==========================================
// 1. PAYMENT JOURNEY DEBUGGER TYPES
// ==========================================
export type PaymentLifecycleStage =
  | 'ORDER_CREATED'
  | 'PAYMENT_INITIATED'
  | 'AUTHENTICATION'
  | 'PROVIDER_REQUEST'
  | 'BANK_REQUEST'
  | 'BANK_RESPONSE'
  | 'WEBHOOK'
  | 'ORDER_UPDATE';

export interface PaymentJourneyEvent {
  stage: PaymentLifecycleStage;
  name: string;
  timestamp: string;
  status: 'COMPLETED' | 'FAILED' | 'SKIPPED' | 'PENDING';
  latencyMs: number;
  provider: string;
  errorCode?: string;
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export interface PaymentJourney {
  transactionId: string;
  overallLatencyMs: number;
  stages: PaymentJourneyEvent[];
  failureStage?: PaymentLifecycleStage;
  explanation?: {
    failurePoint: string;
    probableCause: string;
    evidence: string[];
    observedLatencyMs: number;
    normalLatencyMs: number;
    similarFailuresCount: number;
    summary: string;
  };
}

// ==========================================
// 2. PAYMENT INTENT GUARDIAN TYPES
// ==========================================
export type IntentRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type IntentRecommendation = 'ALLOW' | 'CONFIRM' | 'REVIEW';

export interface IntentSignal {
  name: string;
  score: number;
  flag: boolean;
  description: string;
}

export interface IntentAnalysis {
  transactionId: string;
  intentConfidence: number; // 0 to 100%
  riskLevel: IntentRiskLevel;
  recommendation: IntentRecommendation;
  isDuplicateRisk: boolean;
  normalRange: { min: number; max: number };
  customerAverage: number;
  merchantUsage: 'FREQUENT' | 'OCCASIONAL' | 'RARE' | 'FIRST_TIME';
  signals: IntentSignal[];
  explanation: string;
  simulatedDeviceSignals: {
    deviceTrustScore: number;
    ipLocationMismatch: boolean;
    rapidRepetition: boolean;
  };
  createdAt: string;
}

// ==========================================
// 3. DISPUTE PREDICTOR TYPES
// ==========================================
export type DisputeRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface DisputeSignal {
  name: string;
  weight: number;
  detected: boolean;
  details: string;
}

export interface DisputePreventionAction {
  id: string;
  action: string;
  category: 'CUSTOMER_COMMUNICATION' | 'MERCHANT_ALERT' | 'ORDER_VERIFICATION';
  impact: string;
  reason: string;
  recommended: boolean;
  executed?: boolean;
}

export interface DisputeAnalysis {
  transactionId: string;
  disputeRiskScore: number; // 0 to 100%
  riskLevel: DisputeRiskLevel;
  signals: DisputeSignal[];
  preventionPack: DisputePreventionAction[];
  explanation: string;
  merchantDisputeRate: number;
  customerRefundCount: number;
  orderFulfillmentState: 'DELIVERED' | 'IN_TRANSIT' | 'UNAVAILABLE' | 'DIGITAL_INSTANT';
  createdAt: string;
}

// ==========================================
// 4. INFRASTRUCTURE DOCTOR TYPES
// ==========================================
export type TimeWindow = '1m' | '5m' | '15m' | '1h';

export interface InfrastructureMetric {
  window: TimeWindow;
  successRate: number;
  failureRate: number;
  timeoutRate: number;
  avgLatencyMs: number;
  volume: number;
}

export interface BankDegradationAnomaly {
  id: string;
  bank: string;
  provider: string;
  paymentMethod: PaymentMethod;
  routeId: string;
  successRateBefore: number;
  successRateCurrent: number;
  timeoutRateBefore: number;
  timeoutRateCurrent: number;
  latencyBeforeMs: number;
  latencyCurrentMs: number;
  rootCauseCandidate: string;
  confidence: number;
  detectedAt: string;
  status: 'ACTIVE' | 'MITIGATING' | 'RESOLVED';
}

export interface InfrastructureHealthState {
  overallSuccessRate: number;
  overallTimeoutRate: number;
  avgLatencyMs: number;
  timeWindows: Record<TimeWindow, InfrastructureMetric>;
  routePerformance: RouteHealth[];
  activeAnomalies: BankDegradationAnomaly[];
}

// ==========================================
// 5. INCIDENT COMMANDER TYPES
// ==========================================
export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface IncidentMitigationStrategy {
  id: string;
  name: string;
  description: string;
  trafficShiftPercent: number;
  fromRouteId: string;
  toRouteId: string;
  expectedSuccessRate: number;
  estimatedFailuresPrevented: number;
  revenueProtectedPerHour: number;
  latencyImpactMs: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  isRecommended: boolean;
}

export interface IncidentRecord {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: 'ACTIVE' | 'MITIGATING' | 'RESOLVED';
  bank: string;
  paymentMethod: PaymentMethod;
  affectedTransactions: number;
  affectedMerchants: number;
  affectedRegions: string[];
  revenueAtRiskPerHour: number;
  estimatedDurationMinutes: number;
  rootCause: string;
  confidence: number;
  detectedAt: string;
  candidateMitigations: IncidentMitigationStrategy[];
  appliedMitigation?: IncidentMitigationStrategy;
  appliedAt?: string;
  metricBefore?: {
    successRate: number;
    timeoutRate: number;
    latencyMs: number;
  };
  metricAfter?: {
    successRate: number;
    timeoutRate: number;
    latencyMs: number;
  };
  mitigationStatus?: 'EFFECTIVE' | 'INEFFECTIVE' | 'PENDING';
}

// ==========================================
// 6. EXTENDED AGENT OBSERVABILITY
// ==========================================
export type AgentName =
  | 'IntentGuardian'
  | 'FailureDetective'
  | 'RecoveryStrategist'
  | 'RouteOptimizer'
  | 'SafetyAgent'
  | 'DisputePredictor'
  | 'InfrastructureDoctor'
  | 'IncidentCommander'
  | 'JourneyDebugger'
  | 'MerchantAgent'
  | 'DecisionEngine';

export interface AgentStatusInfo {
  name: AgentName;
  title: string;
  category: 'PREVENTION' | 'RECOVERY' | 'INTELLIGENCE' | 'CORE';
  status: 'ACTIVE' | 'DEGRADED' | 'STANDBY';
  purpose: string;
  decisionsCount: number;
  avgLatencyMs: number;
  avgConfidence: number;
  activeModel: string;
  recentRecommendation?: string;
  rejectedDecisionsCount?: number;
  safetyOverridesCount?: number;
}

export interface FullAnalysisResponse {
  transaction: Transaction;
  failureAnalysis: FailureAnalysis;
  strategies: RecoveryStrategyOption[];
  recommendedStrategy: RecoveryStrategyOption;
  routeScores: RouteScore[];
  optimalRoute: RouteScore;
  safetyCheck: SafetyCheckResult;
  decisionEngine: any;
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

// ==========================================
// 7. REALISTIC PAYMENT INFRASTRUCTURE & ADAPTER LAYER
// ==========================================

export type PaymentLifecycleState =
  | 'PAYMENT_CREATED'
  | 'PAYMENT_INITIATED'
  | 'AUTHENTICATION_STARTED'
  | 'AUTHENTICATION_SUCCESS'
  | 'PROCESSING'
  | 'ROUTE_SELECTED'
  | 'PROVIDER_REQUEST'
  | 'BANK_REQUEST'
  | 'BANK_RESPONSE'
  | 'PAYMENT_AUTHORIZED'
  | 'PAYMENT_CAPTURED'
  | 'WEBHOOK_SENT'
  | 'MERCHANT_UPDATED'
  | 'PAYMENT_FAILED'
  | 'BANK_TIMEOUT'
  | 'AUTHENTICATION_FAILED'
  | 'INSUFFICIENT_FUNDS'
  | 'LIMIT_EXCEEDED'
  | 'PAYMENT_DECLINED'
  | 'PROVIDER_ERROR'
  | 'NETWORK_ERROR'
  | 'ROUTE_UNAVAILABLE'
  | 'DUPLICATE_PAYMENT'
  | 'REFUND_REQUESTED'
  | 'REFUND_PROCESSING'
  | 'REFUNDED';

export interface BankEntity {
  bankId: string;
  name: string;
  code: string;
  status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE' | 'MAINTENANCE';
  successRate: number;
  latencyMs: number;
  timeoutRate: number;
  declineRate: number;
  availability: number;
  lastUpdated: string;
}

export interface PaymentProviderEntity {
  providerId: string;
  name: string;
  code: string;
  status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE';
  availability: number;
  latencyMs: number;
  errorRate: number;
  supportedMethods: PaymentMethod[];
  lastUpdated: string;
}

export interface SimulatedRoute {
  routeId: string;
  routeName: string;
  providerId: string;
  providerName: string;
  paymentMethod: PaymentMethod;
  bankId?: string;
  bankName?: string;
  region: string;
  healthScore: number;
  successRate: number;
  latencyMs: number;
  availability: number;
  timeoutRate: number;
  weight: number;
  status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE';
  activeMitigation?: string;
}

export interface RoutingWeights {
  successRateWeight: number;
  availabilityWeight: number;
  latencyWeight: number;
  reliabilityWeight: number;
}

export interface NormalizedPaymentEvent {
  eventId: string;
  eventType: PaymentLifecycleState | string;
  timestamp: string;
  traceId: string;
  transactionId: string;
  merchantId: string;
  paymentMethod: PaymentMethod;
  providerId?: string;
  routeId?: string;
  bankId?: string;
  amount: number;
  currency: string;
  region?: string;
  status: string;
  failureCode?: string;
  failureCategory?: FailureCategory;
  latencyMs?: number;
  metadata?: Record<string, any>;
}

export interface WebhookDeliveryRecord {
  webhookId: string;
  eventId: string;
  eventType: string;
  transactionId: string;
  traceId: string;
  status: 'DELIVERED' | 'DELAYED' | 'FAILED' | 'RETRYING';
  deliveryAttempts: number;
  scheduledDelayMs: number;
  payload: Record<string, any>;
  timestamp: string;
  responseCode?: number;
  lastError?: string;
}

export interface InfrastructureScenario {
  scenarioId: string;
  title: string;
  description: string;
  type:
    | 'BANK_DEGRADATION'
    | 'PROVIDER_OUTAGE'
    | 'REGIONAL_OUTAGE'
    | 'UPI_DEGRADATION'
    | 'WEBHOOK_DELAY'
    | 'ROUTE_FAILOVER';
  targetEntityId: string;
  targetEntityType: 'BANK' | 'PROVIDER' | 'ROUTE' | 'METHOD' | 'REGION';
  isActive: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  impactSummary: string;
  degradationParams: {
    successRateDelta?: number;
    latencyMsMultiplier?: number;
    timeoutRateDelta?: number;
    availabilityDelta?: number;
    webhookDelayMs?: number;
  };
}

export interface SandboxPaymentRequest {
  idempotencyKey?: string;
  amount: number;
  currency?: string;
  paymentMethod: PaymentMethod;
  merchantId?: string;
  merchantName?: string;
  customerName?: string;
  customerEmail?: string;
  customerHash?: string;
  bankId?: string;
  vpaOrCard?: string;
  region?: string;
  simulateWebhookDelay?: boolean;
  simulateNetworkFailure?: boolean;
  forceFailureCode?: string;
}

export interface RefundRequest {
  paymentId: string;
  amount?: number;
  reason?: string;
}

export interface RefundRecord {
  refundId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: 'REFUND_REQUESTED' | 'REFUND_PROCESSING' | 'REFUNDED' | 'FAILED';
  reason: string;
  createdAt: string;
  processedAt?: string;
}

export interface InfrastructureSandboxState {
  providerMode: 'simulation' | 'razorpay';
  banks: BankEntity[];
  providers: PaymentProviderEntity[];
  routes: SimulatedRoute[];
  routingWeights: RoutingWeights;
  activeScenarios: InfrastructureScenario[];
  recentEvents: NormalizedPaymentEvent[];
  webhookQueue: WebhookDeliveryRecord[];
  totalProcessedCount: number;
  avgLatencyMs: number;
  currentSuccessRate: number;
}


