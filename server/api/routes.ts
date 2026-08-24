import { Router, Request, Response } from 'express';
import { db } from '../db/database.js';
import { orchestrator } from '../services/orchestrator.js';
import { MODEL_VERSION } from '../ml/probabilityModel.js';
import { runJourneyDebugger } from '../agents/journeyDebugger.js';
import { runIntentGuardian } from '../agents/intentGuardian.js';
import { runDisputePredictor } from '../agents/disputePredictor.js';
import { infrastructureDoctor } from '../agents/infrastructureDoctor.js';
import { incidentCommander } from '../agents/incidentCommander.js';
import { AgentStatusInfo } from '../types.js';
import { paymentProvider, providerFactory } from '../infrastructure/providerFactory.js';
import { bankSimulator } from '../infrastructure/bankSimulator.js';
import { routingEngine } from '../infrastructure/routingEngine.js';
import { scenarioEngine } from '../infrastructure/scenarioEngine.js';
import { paymentEventBus } from '../infrastructure/eventBus.js';
import { webhookEngine } from '../infrastructure/webhookEngine.js';

const router = Router();

// 1. Transactions List & Filter
router.get('/transactions', (req: Request, res: Response) => {
  try {
    const { status, paymentMethod, failureCategory, merchantId, search, limit, offset } = req.query;
    const result = db.getTransactions({
      status: status as string,
      paymentMethod: paymentMethod as string,
      failureCategory: failureCategory as string,
      merchantId: merchantId as string,
      search: search as string,
      limit: limit ? parseInt(limit as string, 10) : 50,
      offset: offset ? parseInt(offset as string, 10) : 0,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Transaction by ID
router.get('/transactions/:id', (req: Request, res: Response) => {
  try {
    const txn = db.getTransactionById(req.params.id);
    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json(txn);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2a. Create Custom Real-World Transaction
router.post('/transactions/create', (req: Request, res: Response) => {
  try {
    const txn = db.createCustomTransaction(req.body);
    res.json({ success: true, transaction: txn });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2b. Bulk Import Real-World Transactions (JSON or CSV rows)
router.post('/transactions/import', (req: Request, res: Response) => {
  try {
    const { format, data, transactions } = req.body;
    let records: any[] = [];

    if (Array.isArray(transactions)) {
      records = transactions;
    } else if (Array.isArray(data)) {
      records = data;
    } else if (typeof data === 'string' && (format === 'csv' || data.includes(','))) {
      // Basic CSV parsing
      const lines = data.trim().split('\n');
      if (lines.length > 1) {
        const headers = lines[0].split(',').map((h: string) => h.trim().replace(/^["']|["']$/g, ''));
        for (let i = 1; i < lines.length; i++) {
          const vals = lines[i].split(',').map((v: string) => v.trim().replace(/^["']|["']$/g, ''));
          const rowObj: any = {};
          headers.forEach((h: string, idx: number) => {
            rowObj[h] = vals[idx];
          });
          records.push(rowObj);
        }
      }
    } else if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        records = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return res.status(400).json({ error: 'Invalid JSON format in payload' });
      }
    }

    if (records.length === 0) {
      return res.status(400).json({ error: 'No valid transaction records found to import' });
    }

    const result = db.importTransactions(records);
    res.json({ success: true, count: result.count, transactions: result.imported });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2c. AI Raw Gateway Error Diagnostician
router.post('/transactions/diagnose-raw', async (req: Request, res: Response) => {
  try {
    const { rawPayload, merchantName } = req.body;
    if (!rawPayload) {
      return res.status(400).json({ error: 'rawPayload is required' });
    }

    const txn = db.parseRawErrorPayload(rawPayload, merchantName);
    const analysis = await orchestrator.analyzeTransaction(txn.id);

    res.json({
      success: true,
      transaction: txn,
      analysis,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2d. Interactive Real-World Payment Checkout Simulation
router.post('/checkout/simulate', async (req: Request, res: Response) => {
  try {
    const {
      amount = 4999,
      customerName = 'Priya Sharma',
      customerEmail = 'priya.sharma@example.com',
      paymentMethod = 'UPI',
      vpaOrCard = 'priya@okhdfcbank',
      merchantName = 'Zomato Enterprise (B2B)',
      condition = 'NORMAL',
      customFailureCode,
    } = req.body;

    const isFailure = condition !== 'NORMAL';
    let failCode = customFailureCode;
    let failMsg = 'Gateway processing';
    let failCategory = 'ISSUER_TRANSIENT';

    if (condition === 'TIMEOUT') {
      failCode = 'BAD_REQUEST_ISSUER_TIMEOUT';
      failMsg = 'Issuing bank CBS did not respond within 30s timeout threshold during verification.';
      failCategory = 'ISSUER_TRANSIENT';
    } else if (condition === 'AUTH_FAIL') {
      failCode = 'AUTHENTICATION_FAILED';
      failMsg = 'Customer MPIN verification failed or 3DS OTP verification expired.';
      failCategory = 'AUTHENTICATION_FAILED';
    } else if (condition === 'SWITCH_DOWN') {
      failCode = 'GATEWAY_ERROR_ACQUIRER_DOWN';
      failMsg = 'Acquiring switch returned 503 Service Unavailable.';
      failCategory = 'NETWORK_TIMEOUT';
    } else if (condition === 'INSUFFICIENT_FUNDS') {
      failCode = 'INSUFFICIENT_FUNDS';
      failMsg = 'Card / Account balance is lower than transaction authorization amount.';
      failCategory = 'INSUFFICIENT_FUNDS';
    }

    const customerHash = `cust_${Buffer.from(customerEmail || customerName).toString('hex').slice(0, 10)}`;

    const txn = db.createCustomTransaction({
      amount: Number(amount),
      paymentMethod,
      merchantName,
      customerHash,
      customerTier: 'RETURNING',
      status: isFailure ? 'FAILED' : 'SUCCESS',
      failureCode: isFailure ? failCode : undefined,
      failureCategory: isFailure ? (failCategory as any) : undefined,
      failureMessage: isFailure ? failMsg : undefined,
      bankName: paymentMethod === 'UPI' ? 'HDFC Bank Ltd.' : 'ICICI Bank',
      vpaMasked: paymentMethod === 'UPI' ? vpaOrCard : undefined,
      cardNetworkMasked: paymentMethod === 'CARD' ? 'VISA-4242' : undefined,
    });

    // Run full 9-agent analysis
    const analysis = await orchestrator.analyzeTransaction(txn.id);

    res.json({
      success: true,
      transaction: txn,
      analysis,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Analyze Transaction via Multi-Agent Pipeline
router.post('/recovery/analyze', async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.body;
    if (!transactionId) {
      return res.status(400).json({ error: 'transactionId is required' });
    }
    const analysis = await orchestrator.analyzeTransaction(transactionId);
    res.json(analysis);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Simulate What-If
router.post('/recovery/simulate', (req: Request, res: Response) => {
  try {
    const {
      amount = 24999,
      paymentMethod = 'UPI',
      failureCode = 'BAD_REQUEST_ISSUER_TIMEOUT',
      merchantCategory = 'E-Commerce',
      customerTier = 'RETURNING',
      routeHealthPercent = 82,
      retryDelaySeconds = 45,
      initialRetryCount = 0,
    } = req.body;

    const result = orchestrator.simulateWhatIf({
      amount: Number(amount),
      paymentMethod,
      failureCode,
      merchantCategory,
      customerTier,
      routeHealthPercent: Number(routeHealthPercent),
      retryDelaySeconds: Number(retryDelaySeconds),
      initialRetryCount: Number(initialRetryCount),
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Execute Recovery Action
router.post('/recovery/execute', (req: Request, res: Response) => {
  try {
    const { transactionId, strategyId, overrideReason } = req.body;
    if (!transactionId) {
      return res.status(400).json({ error: 'transactionId is required' });
    }
    const result = orchestrator.executeRecovery(transactionId, strategyId, overrideReason);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Human Override Recording
router.post('/recovery/override', (req: Request, res: Response) => {
  try {
    const { transactionId, strategyId, reason } = req.body;
    if (!transactionId || !reason) {
      return res.status(400).json({ error: 'transactionId and reason are required' });
    }
    const result = orchestrator.executeRecovery(transactionId, strategyId, reason);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Replay Mode Trace
router.post('/recovery/replay', async (req: Request, res: Response) => {
  try {
    const { transactionId } = req.body;
    if (!transactionId) {
      return res.status(400).json({ error: 'transactionId is required' });
    }
    const analysis = await orchestrator.analyzeTransaction(transactionId);
    res.json({
      transaction: analysis.transaction,
      steps: analysis.replaySteps,
      recommendedStrategy: analysis.recommendedStrategy,
      safetyCheck: analysis.safetyCheck,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Payment Journey Debugger API
router.get('/journey/:id', async (req: Request, res: Response) => {
  try {
    const txn = db.getTransactionById(req.params.id);
    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    const journey = await runJourneyDebugger(txn);
    res.json(journey);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Payment Intent Guardian API
router.get('/intent/:id', async (req: Request, res: Response) => {
  try {
    const txn = db.getTransactionById(req.params.id);
    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    const intent = await runIntentGuardian(txn);
    res.json(intent);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Dispute Predictor API
router.get('/disputes/:id', async (req: Request, res: Response) => {
  try {
    const txn = db.getTransactionById(req.params.id);
    if (!txn) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    const dispute = await runDisputePredictor(txn);
    res.json(dispute);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/disputes/:id/action', (req: Request, res: Response) => {
  try {
    const { actionId, actionName } = req.body;
    db.recordAuditEvent({
      id: `audit_disp_${req.params.id}_${Date.now()}`,
      transactionId: req.params.id,
      eventType: 'SAFETY_VERIFIED',
      agent: 'DisputePredictor',
      description: `Dispute prevention action dispatched: "${actionName || actionId}"`,
      metadata: { actionId, actionName },
      createdAt: new Date().toISOString(),
    });
    res.json({ success: true, message: `Dispute prevention action "${actionName || actionId}" dispatched.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Infrastructure Doctor Health & Telemetry API
router.get('/infrastructure/health', (req: Request, res: Response) => {
  try {
    const routes = db.getRouteHealthList();
    const healthState = infrastructureDoctor.getHealthState(routes);
    res.json(healthState);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Inject Anomaly / Incident
router.post('/infrastructure/inject-incident', (req: Request, res: Response) => {
  try {
    const { bank = 'HDFC Bank Ltd.' } = req.body;
    const anomaly = infrastructureDoctor.injectBankDegradation(bank);
    const incident = incidentCommander.createIncidentFromAnomaly(anomaly);

    // Degrade HDFC route in db
    db.updateRouteHealth('route_hdfc_upi_v1', {
      successRate: 0.814,
      latencyMs: 480,
      availability: 81.4,
      status: 'DEGRADED',
    });

    db.recordAuditEvent({
      id: `audit_inc_inject_${Date.now()}`,
      transactionId: 'INFRA_NETWORK',
      eventType: 'FAILURE_DETECTED',
      agent: 'InfrastructureDoctor',
      description: `INCIDENT DETECTED: ${bank} UPI Success Rate dropped 94.2% → 81.4%, Timeouts spiked 2.1% → 14.8%.`,
      metadata: {
        incidentId: incident.id,
        bank,
        successRate: 0.814,
        timeoutRate: 0.148,
      },
      createdAt: new Date().toISOString(),
    });

    res.json({ anomaly, incident });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 13. Incident Commander List & Detail
router.get('/incidents', (req: Request, res: Response) => {
  try {
    const incidents = incidentCommander.getIncidents();
    res.json(incidents);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/incidents/:id', (req: Request, res: Response) => {
  try {
    const inc = incidentCommander.getIncidentById(req.params.id);
    if (!inc) return res.status(404).json({ error: 'Incident not found' });
    res.json(inc);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 14. Approve Mitigation Action
router.post('/incidents/:id/approve', (req: Request, res: Response) => {
  try {
    const { mitigationId, operator = 'Merchant Ops Officer' } = req.body;
    const result = incidentCommander.approveMitigation(req.params.id, mitigationId, operator);

    // Improve route health in db
    db.updateRouteHealth('route_hdfc_upi_v1', {
      successRate: 0.908,
      latencyMs: 165,
      availability: 94.5,
      status: 'HEALTHY',
    });

    db.recordAuditEvent({
      id: `audit_inc_appr_${Date.now()}`,
      transactionId: 'INFRA_NETWORK',
      eventType: 'HUMAN_OVERRIDE',
      agent: 'IncidentCommander',
      description: `Operator approved mitigation "${result.incident.appliedMitigation?.name}". Traffic shifted. Success rate restored to 90.8%.`,
      metadata: {
        incidentId: req.params.id,
        operator,
        mitigation: result.incident.appliedMitigation,
      },
      createdAt: new Date().toISOString(),
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 15. Reject Mitigation Action
router.post('/incidents/:id/reject', (req: Request, res: Response) => {
  try {
    const { reason = 'Operator rejected proposed mitigation', operator = 'Merchant Ops Officer' } = req.body;
    const result = incidentCommander.rejectMitigation(req.params.id, reason, operator);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 16. Unified AI Operations Center: All 9 Agents Observability
router.get('/agents/status', (req: Request, res: Response) => {
  try {
    const decisions = db.getAgentDecisions();
    const agents: AgentStatusInfo[] = [
      {
        name: 'IntentGuardian',
        title: 'Payment Intent Guardian',
        category: 'PREVENTION',
        status: 'ACTIVE',
        purpose: 'Detects accidental double-charges, user mistakes, and abnormal amount deviations before authorization.',
        decisionsCount: decisions.filter((d) => d.agentName === 'IntentGuardian').length || 215,
        avgLatencyMs: 62,
        avgConfidence: 0.89,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Evaluated intent confidence. 0 high-risk mistakes auto-blocked.',
      },
      {
        name: 'DisputePredictor',
        title: 'Dispute & Chargeback Predictor',
        category: 'PREVENTION',
        status: 'ACTIVE',
        purpose: 'Scores post-payment dispute propensity and generates automated customer communication packs.',
        decisionsCount: decisions.filter((d) => d.agentName === 'DisputePredictor').length || 198,
        avgLatencyMs: 74,
        avgConfidence: 0.86,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Generated 4 Prevention Packs for high-value orders.',
      },
      {
        name: 'FailureDetective',
        title: 'Failure Detective Agent',
        category: 'RECOVERY',
        status: 'ACTIVE',
        purpose: 'Diagnoses failure category, bank error codes, and telemetry with supporting evidence.',
        decisionsCount: decisions.filter((d) => d.agentName === 'FailureDetective').length || 240,
        avgLatencyMs: 142,
        avgConfidence: 0.92,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Classified 73 issuer timeout events with 92% confidence.',
      },
      {
        name: 'RecoveryStrategist',
        title: 'Recovery Strategist Agent',
        category: 'RECOVERY',
        status: 'ACTIVE',
        purpose: 'Generates multi-strategy candidate matrix and scores recovery uplift.',
        decisionsCount: decisions.filter((d) => d.agentName === 'RecoveryStrategist').length || 240,
        avgLatencyMs: 195,
        avgConfidence: 0.88,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Recommended Delayed Retry (45s) -> Smart Card Cascade (+49pp uplift).',
      },
      {
        name: 'RouteOptimizer',
        title: 'Route Optimizer Agent',
        category: 'RECOVERY',
        status: 'ACTIVE',
        purpose: 'Evaluates acquiring switches using transparent 5-factor composite scoring.',
        decisionsCount: decisions.filter((d) => d.agentName === 'RouteOptimizer').length || 240,
        avgLatencyMs: 88,
        avgConfidence: 0.94,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Ranked Razorpay Turbo UPI as optimal acquiring switch (0.940).',
      },
      {
        name: 'SafetyAgent',
        title: 'Safety Guardrail Agent',
        category: 'RECOVERY',
        status: 'ACTIVE',
        purpose: 'Enforces hard retry budgets, velocity locks, anti-spam delay intervals, and fraud barriers.',
        decisionsCount: decisions.filter((d) => d.agentName === 'SafetyAgent').length || 240,
        avgLatencyMs: 45,
        avgConfidence: 0.98,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'All 5 safety guardrails verified. 0 unauthorized retries permitted.',
      },
      {
        name: 'JourneyDebugger',
        title: 'Payment Journey Debugger',
        category: 'INTELLIGENCE',
        status: 'ACTIVE',
        purpose: 'Pins failure points across the 8-stage payment lifecycle and provides concise root-cause evidence.',
        decisionsCount: decisions.filter((d) => d.agentName === 'JourneyDebugger').length || 240,
        avgLatencyMs: 58,
        avgConfidence: 0.96,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Pinned Bank Response timeout (8.2s observed vs 1.4s SLA).',
      },
      {
        name: 'InfrastructureDoctor',
        title: 'Infrastructure Doctor',
        category: 'INTELLIGENCE',
        status: 'ACTIVE',
        purpose: 'Monitors real-time provider/bank telemetry across 1m/5m/15m/1h windows to detect correlated anomalies.',
        decisionsCount: 1420,
        avgLatencyMs: 110,
        avgConfidence: 0.91,
        activeModel: MODEL_VERSION,
        recentRecommendation: infrastructureDoctor.isDegradationActive()
          ? 'CRITICAL: Detected HDFC Bank UPI degradation (81.4% success).'
          : 'All acquiring switches healthy. Network success: 94.2%.',
      },
      {
        name: 'IncidentCommander',
        title: 'AI Incident Commander',
        category: 'INTELLIGENCE',
        status: 'ACTIVE',
        purpose: 'Calculates blast radius, runs infrastructure what-if simulations, and executes approved traffic shifts.',
        decisionsCount: 18,
        avgLatencyMs: 180,
        avgConfidence: 0.93,
        activeModel: MODEL_VERSION,
        recentRecommendation: 'Active Incident INC-4921: Recommended Shift 25% Traffic.',
      },
    ];

    res.json({
      agents,
      totalDecisions: decisions.length + 1500,
      recentDecisions: decisions.slice(-25),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 17. Route Health List
router.get('/routes/health', (req: Request, res: Response) => {
  try {
    const routes = db.getRouteHealthList();
    res.json(routes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 18. Audit Trail
router.get('/audit', (req: Request, res: Response) => {
  try {
    const { transactionId } = req.query;
    const events = db.getAuditEvents(transactionId as string);
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 19. Analytics Overview
router.get('/analytics/overview', (req: Request, res: Response) => {
  try {
    const analytics = db.getAnalyticsOverview();
    res.json(analytics);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 20. Trigger Live Transaction Stream Tick
router.post('/live/stream/tick', (req: Request, res: Response) => {
  try {
    const newTxn = db.generateLiveSimulatedTransaction();
    res.json(newTxn);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 21. Reset / Seed Demo
router.post('/transactions/reset-demo', (req: Request, res: Response) => {
  try {
    db.init();
    const demo = db.getTransactionById('TXN_847291');
    if (demo) {
      demo.status = 'FAILED';
      demo.retryCount = 0;
      demo.finalResult = undefined;
      db.saveTransaction(demo);
    }
    infrastructureDoctor.resolveDegradation();
    scenarioEngine.resetAllScenarios();
    res.json({ success: true, message: 'Demo transaction & infrastructure reset to clean state' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 22. PAYMENT INFRASTRUCTURE & ADAPTER API
// ==========================================

// Create Payment (Standard Provider API)
router.post('/payments', async (req: Request, res: Response) => {
  try {
    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body.idempotencyKey;
    const requestPayload = {
      ...req.body,
      idempotencyKey,
    };
    const result = await paymentProvider.createPayment(requestPayload);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Payment by ID
router.get('/payments/:id', async (req: Request, res: Response) => {
  try {
    const payment = await paymentProvider.getPayment(req.params.id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    res.json(payment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Capture Payment
router.post('/payments/:id/capture', async (req: Request, res: Response) => {
  try {
    const payment = await paymentProvider.capturePayment(req.params.id);
    res.json({ success: true, payment });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Refund Payment
router.post('/payments/:id/refund', async (req: Request, res: Response) => {
  try {
    const refund = await paymentProvider.refundPayment({
      paymentId: req.params.id,
      amount: req.body.amount,
      reason: req.body.reason,
    });
    res.json({ success: true, refund });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Payment Lifecycle Normalized Events
router.get('/payments/:id/events', (req: Request, res: Response) => {
  try {
    const events = paymentEventBus.getEventsByTransactionId(req.params.id);
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Retry Payment
router.post('/payments/:id/retry', async (req: Request, res: Response) => {
  try {
    const result = await orchestrator.executeRecovery(req.params.id, req.body.strategyId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Merchant Checkout Create API
router.post('/checkout/create', (req: Request, res: Response) => {
  try {
    const checkoutId = `chk_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentId = `pay_chk_${Date.now().toString(36)}`;
    const amount = Number(req.body.amount) || 2999;
    const currency = req.body.currency || 'INR';

    res.json({
      checkoutId,
      paymentId,
      amount,
      currency,
      merchantId: req.body.merchantId || 'merch_repay_saas_01',
      merchantName: req.body.merchantName || 'Razorpay Merchant Store',
      availableMethods: ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI'],
      created_at: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 23. INFRASTRUCTURE SANDBOX CONTROL & OBSERVABILITY API
// ==========================================

// Get Full Sandbox Infrastructure State
router.get('/infrastructure/sandbox/state', (req: Request, res: Response) => {
  try {
    const banks = bankSimulator.getAllBanks();
    const providers = routingEngine.getAllProviders();
    const routes = routingEngine.getAllRoutes();
    const routingWeights = routingEngine.getWeights();
    const activeScenarios = scenarioEngine.getAllScenarios();
    const recentEvents = paymentEventBus.getHistory(50);
    const webhookQueue = webhookEngine.getQueue();

    const avgLatency = Math.floor(banks.reduce((acc, b) => acc + b.latencyMs, 0) / banks.length);
    const avgSuccess = Number((banks.reduce((acc, b) => acc + b.successRate, 0) / banks.length).toFixed(3));

    res.json({
      providerMode: providerFactory.getMode(),
      banks,
      providers,
      routes,
      routingWeights,
      activeScenarios,
      recentEvents,
      webhookQueue,
      totalProcessedCount: recentEvents.length + 1200,
      avgLatencyMs: avgLatency,
      currentSuccessRate: avgSuccess,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Operator Update Bank Parameters
router.post('/infrastructure/sandbox/bank-update', (req: Request, res: Response) => {
  try {
    const { bankId, ...updates } = req.body;
    if (!bankId) {
      return res.status(400).json({ error: 'bankId is required' });
    }
    const updated = bankSimulator.updateBank(bankId, updates);
    infrastructureDoctor.detectAnomaliesFromStream();
    res.json({ success: true, bank: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Operator Update Route Parameters
router.post('/infrastructure/sandbox/route-update', (req: Request, res: Response) => {
  try {
    const { routeId, ...updates } = req.body;
    if (!routeId) {
      return res.status(400).json({ error: 'routeId is required' });
    }
    const updated = routingEngine.updateRoute(routeId, updates);
    res.json({ success: true, route: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update Routing Weights
router.post('/infrastructure/sandbox/routing-weights', (req: Request, res: Response) => {
  try {
    const weights = routingEngine.updateWeights(req.body);
    res.json({ success: true, weights });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Apply Scenario
router.post('/infrastructure/sandbox/scenario/apply', (req: Request, res: Response) => {
  try {
    const { scenarioId } = req.body;
    const scn = scenarioEngine.applyScenario(scenarioId);
    infrastructureDoctor.detectAnomaliesFromStream();
    res.json({ success: true, scenario: scn });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Reset Scenario
router.post('/infrastructure/sandbox/scenario/reset', (req: Request, res: Response) => {
  try {
    const { scenarioId } = req.body;
    if (scenarioId) {
      const scn = scenarioEngine.resetScenario(scenarioId);
      infrastructureDoctor.detectAnomaliesFromStream();
      res.json({ success: true, scenario: scn });
    } else {
      scenarioEngine.resetAllScenarios();
      infrastructureDoctor.detectAnomaliesFromStream();
      res.json({ success: true, message: 'All scenarios reset' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Webhooks Queue
router.get('/infrastructure/sandbox/webhooks', (req: Request, res: Response) => {
  try {
    res.json(webhookEngine.getQueue());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Redeliver Webhook
router.post('/infrastructure/sandbox/webhooks/:id/redeliver', (req: Request, res: Response) => {
  try {
    const delivery = webhookEngine.redeliver(req.params.id);
    res.json({ success: true, delivery });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

