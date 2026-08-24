import {
  Transaction,
  AnalyticsOverview,
  RouteHealth,
  AuditEvent,
  SimulationRequest,
  SimulationResult,
  PaymentJourney,
  IntentAnalysis,
  DisputeAnalysis,
  InfrastructureHealthState,
  IncidentRecord,
} from '../types/index.js';

export interface FullAnalysisResponse {
  transaction: Transaction;
  failureAnalysis: any;
  strategies: any[];
  recommendedStrategy: any;
  routeScores: any[];
  optimalRoute: any;
  safetyCheck: any;
  decisionEngine: any;
  merchantExplanation: any;
  replaySteps: any[];
  revenueAtRisk: number;
  expectedRecoveredRevenue: number;
  expectedUpliftPercent: number;
  journey?: PaymentJourney;
  intentAnalysis?: IntentAnalysis;
  disputeAnalysis?: DisputeAnalysis;
  infrastructureDegraded?: boolean;
}

export async function fetchTransactions(filters?: {
  status?: string;
  paymentMethod?: string;
  failureCategory?: string;
  merchantId?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ transactions: Transaction[]; total: number }> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.paymentMethod) params.set('paymentMethod', filters.paymentMethod);
  if (filters?.failureCategory) params.set('failureCategory', filters.failureCategory);
  if (filters?.merchantId) params.set('merchantId', filters.merchantId);
  if (filters?.search) params.set('search', filters.search);
  if (filters?.limit) params.set('limit', String(filters.limit));
  if (filters?.offset) params.set('offset', String(filters.offset));

  const res = await fetch(`/api/transactions?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch transactions');
  return res.json();
}

export async function fetchTransactionById(id: string): Promise<Transaction> {
  const res = await fetch(`/api/transactions/${id}`);
  if (!res.ok) throw new Error(`Transaction ${id} not found`);
  return res.json();
}

export async function createCustomTransaction(
  payload: Partial<Transaction>
): Promise<{ success: boolean; transaction: Transaction }> {
  const res = await fetch('/api/transactions/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to create custom transaction');
  return res.json();
}

export async function importTransactionsData(
  payload: { format?: 'json' | 'csv'; data?: string | any[]; transactions?: any[] }
): Promise<{ success: boolean; count: number; transactions: Transaction[] }> {
  const res = await fetch('/api/transactions/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({ error: 'Import failed' }));
    throw new Error(errData.error || 'Failed to import transactions');
  }
  return res.json();
}

export async function diagnoseRawGatewayPayload(
  rawPayload: string | object,
  merchantName?: string
): Promise<{ success: boolean; transaction: Transaction; analysis: FullAnalysisResponse }> {
  const res = await fetch('/api/transactions/diagnose-raw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawPayload, merchantName }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({ error: 'Diagnosis failed' }));
    throw new Error(errData.error || 'Failed to diagnose raw payload');
  }
  return res.json();
}

export async function simulateInteractiveCheckout(
  checkoutData: {
    amount: number;
    customerName: string;
    customerEmail: string;
    paymentMethod: string;
    vpaOrCard: string;
    merchantName?: string;
    condition?: 'NORMAL' | 'TIMEOUT' | 'AUTH_FAIL' | 'SWITCH_DOWN' | 'INSUFFICIENT_FUNDS';
    customFailureCode?: string;
  }
): Promise<{ success: boolean; transaction: Transaction; analysis: FullAnalysisResponse }> {
  const res = await fetch('/api/checkout/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(checkoutData),
  });
  if (!res.ok) throw new Error('Failed to run checkout simulation');
  return res.json();
}

export async function analyzeTransaction(transactionId: string): Promise<FullAnalysisResponse> {
  const res = await fetch('/api/recovery/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactionId }),
  });
  if (!res.ok) throw new Error('Failed to analyze transaction');
  return res.json();
}

export async function simulateRecovery(req: SimulationRequest): Promise<SimulationResult> {
  const res = await fetch('/api/recovery/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error('Failed to simulate recovery');
  return res.json();
}

export async function executeRecovery(
  transactionId: string,
  strategyId?: string,
  overrideReason?: string
): Promise<{ success: boolean; transaction: Transaction; message: string }> {
  const res = await fetch('/api/recovery/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactionId, strategyId, overrideReason }),
  });
  if (!res.ok) throw new Error('Failed to execute recovery');
  return res.json();
}

export async function fetchAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await fetch('/api/analytics/overview');
  if (!res.ok) throw new Error('Failed to fetch analytics');
  return res.json();
}

export async function fetchAgentsStatus(): Promise<any> {
  const res = await fetch('/api/agents/status');
  if (!res.ok) throw new Error('Failed to fetch agent status');
  return res.json();
}

export async function fetchRouteHealth(): Promise<RouteHealth[]> {
  const res = await fetch('/api/routes/health');
  if (!res.ok) throw new Error('Failed to fetch route health');
  return res.json();
}

export async function fetchAuditEvents(transactionId?: string): Promise<AuditEvent[]> {
  const params = transactionId ? `?transactionId=${transactionId}` : '';
  const res = await fetch(`/api/audit${params}`);
  if (!res.ok) throw new Error('Failed to fetch audit events');
  return res.json();
}

export async function tickLiveStream(): Promise<Transaction> {
  const res = await fetch('/api/live/stream/tick', {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to trigger stream tick');
  return res.json();
}

export async function resetDemoTransaction(): Promise<any> {
  const res = await fetch('/api/transactions/reset-demo', {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to reset demo transaction');
  return res.json();
}

// 1. Journey Debugger API
export async function fetchPaymentJourney(id: string): Promise<PaymentJourney> {
  const res = await fetch(`/api/journey/${id}`);
  if (!res.ok) throw new Error('Failed to fetch payment journey');
  return res.json();
}

// 2. Intent Guardian API
export async function fetchIntentAnalysis(id: string): Promise<IntentAnalysis> {
  const res = await fetch(`/api/intent/${id}`);
  if (!res.ok) throw new Error('Failed to fetch intent analysis');
  return res.json();
}

// 3. Dispute Predictor API
export async function fetchDisputeAnalysis(id: string): Promise<DisputeAnalysis> {
  const res = await fetch(`/api/disputes/${id}`);
  if (!res.ok) throw new Error('Failed to fetch dispute analysis');
  return res.json();
}

export async function dispatchDisputeAction(id: string, actionId: string, actionName: string): Promise<any> {
  const res = await fetch(`/api/disputes/${id}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actionId, actionName }),
  });
  if (!res.ok) throw new Error('Failed to dispatch dispute action');
  return res.json();
}

// 4. Infrastructure Doctor API
export async function fetchInfrastructureHealth(): Promise<InfrastructureHealthState> {
  const res = await fetch('/api/infrastructure/health');
  if (!res.ok) throw new Error('Failed to fetch infrastructure health');
  return res.json();
}

export async function injectInfrastructureIncident(bank: string = 'HDFC Bank Ltd.'): Promise<any> {
  const res = await fetch('/api/infrastructure/inject-incident', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bank }),
  });
  if (!res.ok) throw new Error('Failed to inject incident');
  return res.json();
}

// 5. Incident Commander API
export async function fetchIncidents(): Promise<IncidentRecord[]> {
  const res = await fetch('/api/incidents');
  if (!res.ok) throw new Error('Failed to fetch incidents');
  return res.json();
}

export async function fetchIncidentById(id: string): Promise<IncidentRecord> {
  const res = await fetch(`/api/incidents/${id}`);
  if (!res.ok) throw new Error('Failed to fetch incident');
  return res.json();
}

export async function approveIncidentMitigation(id: string, mitigationId: string, operator?: string): Promise<any> {
  const res = await fetch(`/api/incidents/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mitigationId, operator }),
  });
  if (!res.ok) throw new Error('Failed to approve mitigation');
  return res.json();
}

export async function rejectIncidentMitigation(id: string, reason?: string, operator?: string): Promise<any> {
  const res = await fetch(`/api/incidents/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason, operator }),
  });
  if (!res.ok) throw new Error('Failed to reject mitigation');
  return res.json();
}

// 6. Payment Infrastructure & Sandbox Adapter APIs
export async function createPayment(request: {
  amount: number;
  currency?: string;
  paymentMethod: string;
  merchantId?: string;
  merchantName?: string;
  customerName?: string;
  customerEmail?: string;
  vpaOrCard?: string;
  bankId?: string;
  region?: string;
  forceFailureCode?: string;
  idempotencyKey?: string;
  metadata?: Record<string, any>;
}): Promise<any> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (request.idempotencyKey) {
    headers['idempotency-key'] = request.idempotencyKey;
  }
  const res = await fetch('/api/payments', {
    method: 'POST',
    headers,
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({ error: 'Payment request failed' }));
    throw new Error(errData.error || 'Payment request failed');
  }
  return res.json();
}

export async function fetchPaymentEvents(transactionId: string): Promise<any[]> {
  const res = await fetch(`/api/payments/${transactionId}/events`);
  if (!res.ok) throw new Error('Failed to fetch payment events');
  return res.json();
}

export async function capturePayment(paymentId: string): Promise<any> {
  const res = await fetch(`/api/payments/${paymentId}/capture`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to capture payment');
  return res.json();
}

export async function refundPayment(paymentId: string, amount?: number, reason?: string): Promise<any> {
  const res = await fetch(`/api/payments/${paymentId}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount, reason }),
  });
  if (!res.ok) throw new Error('Failed to refund payment');
  return res.json();
}

export async function fetchInfrastructureSandboxState(): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/state');
  if (!res.ok) throw new Error('Failed to fetch sandbox state');
  return res.json();
}

export async function updateSandboxBank(bankId: string, updates: any): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/bank-update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bankId, ...updates }),
  });
  if (!res.ok) throw new Error('Failed to update bank');
  return res.json();
}

export async function updateSandboxRoute(routeId: string, updates: any): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/route-update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ routeId, ...updates }),
  });
  if (!res.ok) throw new Error('Failed to update route');
  return res.json();
}

export async function updateSandboxRoutingWeights(weights: any): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/routing-weights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(weights),
  });
  if (!res.ok) throw new Error('Failed to update routing weights');
  return res.json();
}

export async function applySandboxScenario(scenarioId: string): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/scenario/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId }),
  });
  if (!res.ok) throw new Error('Failed to apply scenario');
  return res.json();
}

export async function resetSandboxScenario(scenarioId?: string): Promise<any> {
  const res = await fetch('/api/infrastructure/sandbox/scenario/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId }),
  });
  if (!res.ok) throw new Error('Failed to reset scenario');
  return res.json();
}

export async function fetchSandboxWebhooks(): Promise<any[]> {
  const res = await fetch('/api/infrastructure/sandbox/webhooks');
  if (!res.ok) throw new Error('Failed to fetch webhooks');
  return res.json();
}

export async function redeliverSandboxWebhook(id: string): Promise<any> {
  const res = await fetch(`/api/infrastructure/sandbox/webhooks/${id}/redeliver`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to redeliver webhook');
  return res.json();
}


