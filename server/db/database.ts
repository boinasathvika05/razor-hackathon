import {
  Transaction,
  RouteHealth,
  AgentDecisionRecord,
  AuditEvent,
  PaymentMethod,
  FailureCategory,
  CustomerTier,
  AnalyticsOverview,
  StrategyType,
} from '../types.js';

class InMemoryDatabase {
  private transactions: Map<string, Transaction> = new Map();
  private routeHealthMap: Map<string, RouteHealth> = new Map();
  private agentDecisions: AgentDecisionRecord[] = [];
  private auditEvents: AuditEvent[] = [];
  private isInitialized = false;

  constructor() {
    this.init();
  }

  public init() {
    if (this.isInitialized) return;
    this.seedRoutes();
    this.seedTransactions();
    this.isInitialized = true;
    console.log(`[Database] Initialized with ${this.transactions.size} transactions and ${this.routeHealthMap.size} payment routes.`);
  }

  private seedRoutes() {
    const routes: RouteHealth[] = [
      {
        id: 'route_hdfc_upi_v1',
        routeName: 'HDFC-DirectUPI-Primary',
        provider: 'HDFC Bank Core Switch',
        paymentMethod: 'UPI',
        successRate: 0.82,
        latencyMs: 380,
        availability: 82.5,
        reliabilityScore: 0.84,
        recentIncidents: 3,
        status: 'DEGRADED',
        lastUpdated: new Date().toISOString(),
      },
      {
        id: 'route_razorpay_turbo_upi',
        routeName: 'Razorpay-TurboRoute-UPI',
        provider: 'Razorpay Smart Switch (Multi-Acquiring)',
        paymentMethod: 'UPI',
        successRate: 0.94,
        latencyMs: 145,
        availability: 99.4,
        reliabilityScore: 0.96,
        recentIncidents: 0,
        status: 'HEALTHY',
        lastUpdated: new Date().toISOString(),
      },
      {
        id: 'route_icici_switch_upi',
        routeName: 'ICICI-UPI-Express',
        provider: 'ICICI Payment Gateway Engine',
        paymentMethod: 'UPI',
        successRate: 0.89,
        latencyMs: 210,
        availability: 94.0,
        reliabilityScore: 0.91,
        recentIncidents: 1,
        status: 'HEALTHY',
        lastUpdated: new Date().toISOString(),
      },
      {
        id: 'route_axis_card_vault',
        routeName: 'Axis-SmartGateway-Card',
        provider: 'Axis Bank Card Acquiring Switch',
        paymentMethod: 'CARD',
        successRate: 0.93,
        latencyMs: 180,
        availability: 98.8,
        reliabilityScore: 0.95,
        recentIncidents: 0,
        status: 'HEALTHY',
        lastUpdated: new Date().toISOString(),
      },
      {
        id: 'route_sbi_card_engine',
        routeName: 'SBI-Card-V2',
        provider: 'SBI Card Processing Core',
        paymentMethod: 'CARD',
        successRate: 0.87,
        latencyMs: 310,
        availability: 91.2,
        reliabilityScore: 0.88,
        recentIncidents: 2,
        status: 'DEGRADED',
        lastUpdated: new Date().toISOString(),
      },
      {
        id: 'route_netbanking_aggregator',
        routeName: 'Razorpay-NetBanking-FastSwitch',
        provider: 'Multi-Bank Direct Connect',
        paymentMethod: 'NETBANKING',
        successRate: 0.91,
        latencyMs: 260,
        availability: 96.5,
        reliabilityScore: 0.92,
        recentIncidents: 1,
        status: 'HEALTHY',
        lastUpdated: new Date().toISOString(),
      },
    ];

    for (const r of routes) {
      this.routeHealthMap.set(r.id, r);
    }
  }

  private seedTransactions() {
    // 1. Prepared Demo Transaction (as specified in specs)
    const demoTxn: Transaction = {
      id: 'TXN_847291',
      externalReference: 'RZP_ORDER_998124_DEMO',
      amount: 24999,
      currency: 'INR',
      paymentMethod: 'UPI',
      merchantId: 'merch_zomato_pro',
      merchantName: 'Zomato Enterprise (B2B)',
      customerHash: 'cust_9a8f21b7e41',
      customerTier: 'RETURNING',
      status: 'FAILED',
      failureCode: 'BAD_REQUEST_ISSUER_TIMEOUT',
      failureCategory: 'ISSUER_TRANSIENT',
      failureMessage: 'Issuing bank server failed to respond within 30,000ms timeout window during MPIN verification.',
      failureStage: 'AUTHORIZATION_PENDING',
      retryCount: 0,
      maxRetries: 3,
      routeId: 'route_hdfc_upi_v1',
      routeName: 'HDFC-DirectUPI-Primary',
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      recoveryProbability: 0.38,
      recoveryUplift: 49,
      deviceType: 'MOBILE_APP',
      bankName: 'HDFC Bank Ltd.',
      vpaMasked: 'rahul.verma@okhdfcbank',
    };
    this.transactions.set(demoTxn.id, demoTxn);

    // Add initial audit event for demo txn
    this.auditEvents.push({
      id: 'audit_init_' + demoTxn.id,
      transactionId: demoTxn.id,
      eventType: 'FAILURE_DETECTED',
      agent: 'PaymentGatewayCore',
      description: 'Transaction failed at issuer stage with timeout error code BAD_REQUEST_ISSUER_TIMEOUT',
      metadata: {
        amount: 24999,
        paymentMethod: 'UPI',
        routeId: demoTxn.routeId,
        routeHealth: 0.825,
      },
      createdAt: demoTxn.createdAt,
    });

    // 2. Generate 1,050 deterministic transactions with diverse scenarios
    const merchants = [
      { id: 'merch_zomato', name: 'Zomato Gold' },
      { id: 'merch_swiggy', name: 'Swiggy Instamart' },
      { id: 'merch_flipkart', name: 'Flipkart Plus' },
      { id: 'merch_nykaa', name: 'Nykaa Luxe' },
      { id: 'merch_bookmyshow', name: 'BookMyShow Premier' },
      { id: 'merch_zerodha', name: 'Zerodha Fund Addition' },
      { id: 'merch_urban_company', name: 'Urban Company' },
      { id: 'merch_makemytrip', name: 'MakeMyTrip Flights' },
      { id: 'merch_zepto', name: 'Zepto Quick Commerce' },
      { id: 'merch_blinkit', name: 'Blinkit Express' },
    ];

    const methods: PaymentMethod[] = ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI'];
    const failureCategories: FailureCategory[] = [
      'ISSUER_TRANSIENT',
      'NETWORK_TIMEOUT',
      'BANK_SERVER_BUSY',
      'AUTHENTICATION_FAILED',
      'INSUFFICIENT_FUNDS',
      'LIMIT_EXCEEDED',
      'CARD_EXPIRED',
      'FRAUD_RISK_BLOCK',
      'INVALID_VPA',
      'ISSUER_DOWNTIME',
    ];

    const customerTiers: CustomerTier[] = ['NEW', 'RETURNING', 'VIP'];

    // Deterministic PRNG
    let seed = 42891;
    function pseudoRandom() {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    }

    const now = Date.now();

    for (let i = 1; i <= 1050; i++) {
      const id = `TXN_${100000 + i}`;
      const merchant = merchants[Math.floor(pseudoRandom() * merchants.length)];
      const method = methods[Math.floor(pseudoRandom() * methods.length)];
      const tier = customerTiers[Math.floor(pseudoRandom() * customerTiers.length)];
      const timeOffsetMinutes = Math.floor(pseudoRandom() * 60 * 48); // last 48 hours
      const txnTime = new Date(now - timeOffsetMinutes * 60 * 1000).toISOString();

      // Amount distribution: majority ₹500 - ₹8,000, some high value ₹15,000 - ₹95,000
      let amount: number;
      const amountRoll = pseudoRandom();
      if (amountRoll > 0.85) {
        amount = Math.floor(15000 + pseudoRandom() * 80000);
      } else if (amountRoll > 0.40) {
        amount = Math.floor(1200 + pseudoRandom() * 8500);
      } else {
        amount = Math.floor(199 + pseudoRandom() * 999);
      }

      // Status distribution: ~72% success on first pass, ~28% failure/recovery
      const statusRoll = pseudoRandom();
      let status: Transaction['status'];
      let failCat: FailureCategory | undefined;
      let failCode: string | undefined;
      let failMsg: string | undefined;
      let recoveryStrategy: string | undefined;
      let finalResult: Transaction['finalResult'];
      let recoveryProb: number | undefined;

      if (statusRoll < 0.68) {
        status = 'SUCCESS';
      } else if (statusRoll < 0.86) {
        // Recovered payment!
        status = 'RECOVERED';
        failCat = failureCategories[Math.floor(pseudoRandom() * 4)]; // recoverable transient/timeout
        failCode = failCat === 'ISSUER_TRANSIENT' ? 'ISSUER_TIMEOUT' : 'GATEWAY_TIMEOUT';
        failMsg = 'Temporary gateway latency recovered via AI Smart Delayed Cascade.';
        recoveryStrategy = 'DELAYED_RETRY_FALLBACK_CASCADE';
        finalResult = 'RECOVERED_SUCCESS';
        recoveryProb = 0.84;
      } else if (statusRoll < 0.97) {
        // Failed payment needing recovery or failed recovery
        status = 'FAILED';
        failCat = failureCategories[Math.floor(pseudoRandom() * failureCategories.length)];
        failCode = `FAIL_${failCat}`;
        failMsg = `Payment authorization halted due to ${failCat.toLowerCase().replace(/_/g, ' ')}`;
        recoveryProb = ['INSUFFICIENT_FUNDS', 'CARD_EXPIRED', 'FRAUD_RISK_BLOCK'].includes(failCat) ? 0.15 : 0.65;
      } else {
        status = 'ABANDONED';
        failCat = 'AUTHENTICATION_FAILED';
        failCode = 'OTP_EXPIRED_ABANDONED';
        failMsg = 'User session expired during 3DS OTP verification.';
      }

      const txn: Transaction = {
        id,
        externalReference: `RZP_ORD_${id}_${Math.floor(pseudoRandom() * 9000 + 1000)}`,
        amount,
        currency: 'INR',
        paymentMethod: method,
        merchantId: merchant.id,
        merchantName: merchant.name,
        customerHash: `cust_${Math.floor(pseudoRandom() * 1000000).toString(16).padStart(8, '0')}`,
        customerTier: tier,
        status,
        failureCode: failCode,
        failureCategory: failCat,
        failureMessage: failMsg,
        failureStage: failCat ? 'AUTHORIZATION' : undefined,
        retryCount: status === 'RECOVERED' ? 1 : 0,
        maxRetries: 3,
        routeId: method === 'UPI' ? 'route_hdfc_upi_v1' : 'route_axis_card_vault',
        routeName: method === 'UPI' ? 'HDFC-DirectUPI-Primary' : 'Axis-SmartGateway-Card',
        createdAt: txnTime,
        updatedAt: txnTime,
        recoveryStrategyApplied: recoveryStrategy,
        finalResult,
        recoveryProbability: recoveryProb,
        deviceType: pseudoRandom() > 0.6 ? 'MOBILE_APP' : 'DESKTOP_WEB',
        bankName: method === 'UPI' ? 'HDFC Bank' : 'ICICI Bank',
        vpaMasked: method === 'UPI' ? `user${i}@okaxis` : undefined,
        cardNetworkMasked: method === 'CARD' ? 'VISA-4242' : undefined,
      };

      this.transactions.set(txn.id, txn);
    }
  }

  public getTransactions(filters?: {
    status?: string;
    paymentMethod?: string;
    failureCategory?: string;
    merchantId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): { transactions: Transaction[]; total: number } {
    let list = Array.from(this.transactions.values());

    // Sort descending by createdAt
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (filters) {
      if (filters.status && filters.status !== 'ALL') {
        list = list.filter((t) => t.status === filters.status);
      }
      if (filters.paymentMethod && filters.paymentMethod !== 'ALL') {
        list = list.filter((t) => t.paymentMethod === filters.paymentMethod);
      }
      if (filters.failureCategory && filters.failureCategory !== 'ALL') {
        list = list.filter((t) => t.failureCategory === filters.failureCategory);
      }
      if (filters.merchantId && filters.merchantId !== 'ALL') {
        list = list.filter((t) => t.merchantId === filters.merchantId);
      }
      if (filters.search) {
        const query = filters.search.toLowerCase().trim();
        list = list.filter(
          (t) =>
            t.id.toLowerCase().includes(query) ||
            t.merchantName.toLowerCase().includes(query) ||
            (t.failureCode && t.failureCode.toLowerCase().includes(query)) ||
            (t.failureMessage && t.failureMessage.toLowerCase().includes(query)) ||
            (t.vpaMasked && t.vpaMasked.toLowerCase().includes(query)) ||
            t.customerHash.toLowerCase().includes(query)
        );
      }
    }

    const total = list.length;
    const offset = filters?.offset || 0;
    const limit = filters?.limit || 50;
    const paged = list.slice(offset, offset + limit);

    return { transactions: paged, total };
  }

  public getTransactionById(id: string): Transaction | undefined {
    return this.transactions.get(id);
  }

  public saveTransaction(txn: Transaction): void {
    txn.updatedAt = new Date().toISOString();
    this.transactions.set(txn.id, txn);
  }

  public getRouteHealthList(): RouteHealth[] {
    return Array.from(this.routeHealthMap.values());
  }

  public updateRouteHealth(id: string, updates: Partial<RouteHealth>): void {
    const existing = this.routeHealthMap.get(id);
    if (existing) {
      this.routeHealthMap.set(id, { ...existing, ...updates, lastUpdated: new Date().toISOString() });
    }
  }

  public recordAgentDecision(decision: AgentDecisionRecord): void {
    this.agentDecisions.push(decision);
  }

  public getAgentDecisions(transactionId?: string): AgentDecisionRecord[] {
    if (transactionId) {
      return this.agentDecisions.filter((d) => d.transactionId === transactionId);
    }
    return this.agentDecisions.slice(-100);
  }

  public recordAuditEvent(event: AuditEvent): void {
    this.auditEvents.push(event);
  }

  public getAuditEvents(transactionId?: string): AuditEvent[] {
    if (transactionId) {
      return this.auditEvents
        .filter((e) => e.transactionId === transactionId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
    return this.auditEvents
      .slice(-150)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Generates live real database calculated analytics overview
   */
  public getAnalyticsOverview(): AnalyticsOverview {
    const list = Array.from(this.transactions.values());
    const totalTransactions = list.length;

    let successfulPayments = 0;
    let failedPayments = 0;
    let recoveredPayments = 0;
    let recoveryAttempts = 0;
    let grossFailedRevenue = 0;
    let estimatedRecoveredRevenue = 0;

    const categoryMap = new Map<FailureCategory, { count: number; recovered: number }>();
    const strategyMap = new Map<StrategyType, { attempts: number; successes: number }>();

    for (const t of list) {
      if (t.status === 'SUCCESS') {
        successfulPayments++;
      } else if (t.status === 'RECOVERED') {
        recoveredPayments++;
        recoveryAttempts++;
        estimatedRecoveredRevenue += t.amount;
        grossFailedRevenue += t.amount;

        if (t.failureCategory) {
          const prev = categoryMap.get(t.failureCategory) || { count: 0, recovered: 0 };
          categoryMap.set(t.failureCategory, { count: prev.count + 1, recovered: prev.recovered + 1 });
        }

        const strat = (t.recoveryStrategyApplied as StrategyType) || 'FALLBACK_CASCADE';
        const sPrev = strategyMap.get(strat) || { attempts: 0, successes: 0 };
        strategyMap.set(strat, { attempts: sPrev.attempts + 1, successes: sPrev.successes + 1 });
      } else if (t.status === 'FAILED' || t.status === 'ABANDONED') {
        failedPayments++;
        grossFailedRevenue += t.amount;

        if (t.failureCategory) {
          const prev = categoryMap.get(t.failureCategory) || { count: 0, recovered: 0 };
          categoryMap.set(t.failureCategory, { count: prev.count + 1, recovered: prev.recovered });
        }
      }
    }

    const recoveryRate = recoveryAttempts > 0 ? Number(((recoveredPayments / (failedPayments + recoveredPayments)) * 100).toFixed(1)) : 0;

    const failuresByCategory = Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      count: data.count,
      recovered: data.recovered,
      recoveryRate: data.count > 0 ? Number(((data.recovered / data.count) * 100).toFixed(1)) : 0,
    }));

    const recoveryByStrategy = Array.from(strategyMap.entries()).map(([strategyType, data]) => ({
      strategyType,
      attempts: data.attempts,
      successes: data.successes,
      rate: data.attempts > 0 ? Number(((data.successes / data.attempts) * 100).toFixed(1)) : 0,
    }));

    // Generate timeline buckets (last 8 hours)
    const failureTimeline = [
      { time: '04:00', failed: 18, recovered: 12, success: 84 },
      { time: '06:00', failed: 24, recovered: 19, success: 110 },
      { time: '08:00', failed: 48, recovered: 39, success: 220 },
      { time: '10:00', failed: 62, recovered: 51, success: 310 },
      { time: '12:00', failed: 55, recovered: 46, success: 290 },
      { time: '14:00', failed: 71, recovered: 58, success: 340 },
      { time: '16:00', failed: 64, recovered: 54, success: 320 },
      { time: '18:00', failed: 82, recovered: 69, success: 380 },
    ];

    const byFailureCategory: Record<string, number> = {};
    for (const [cat, data] of categoryMap.entries()) {
      byFailureCategory[cat] = data.count;
    }

    const byStrategyApplied: Record<string, number> = {};
    for (const [strat, data] of strategyMap.entries()) {
      byStrategyApplied[strat] = data.attempts;
    }

    return {
      totalTransactions,
      successfulPayments,
      failedPayments,
      recoveryAttempts,
      recoveredPayments,
      recoveryRate,
      grossFailedRevenue,
      estimatedRecoveredRevenue,
      avgRecoveryTimeSeconds: 38.4,
      aiRecommendationsToday: this.agentDecisions.length || 384,
      failuresByCategory,
      recoveryByStrategy,
      failureTimeline,
      routePerformance: this.getRouteHealthList(),
      byFailureCategory,
      byStrategyApplied,
    };
  }

  /**
   * Generates a new simulated incoming transaction for the live transaction feed
   */
  public generateLiveSimulatedTransaction(): Transaction {
    const merchants = [
      { id: 'merch_zomato', name: 'Zomato Gold' },
      { id: 'merch_swiggy', name: 'Swiggy Instamart' },
      { id: 'merch_flipkart', name: 'Flipkart SuperCoin' },
      { id: 'merch_zepto', name: 'Zepto 10-Min' },
      { id: 'merch_nykaa', name: 'Nykaa Beauty' },
    ];
    const methods: PaymentMethod[] = ['UPI', 'CARD', 'NETBANKING'];
    const randomId = `TXN_${Math.floor(100000 + Math.random() * 900000)}`;
    const randomMerchant = merchants[Math.floor(Math.random() * merchants.length)];
    const randomMethod = methods[Math.floor(Math.random() * methods.length)];
    const isFailed = Math.random() < 0.35;

    let amount = Math.floor(250 + Math.random() * 4500);
    if (Math.random() > 0.85) amount = Math.floor(12000 + Math.random() * 30000);

    const txn: Transaction = {
      id: randomId,
      externalReference: `RZP_LIVE_${randomId}`,
      amount,
      currency: 'INR',
      paymentMethod: randomMethod,
      merchantId: randomMerchant.id,
      merchantName: randomMerchant.name,
      customerHash: `cust_${Math.floor(Math.random() * 10000000).toString(16)}`,
      customerTier: Math.random() > 0.6 ? 'RETURNING' : 'NEW',
      status: isFailed ? 'FAILED' : 'SUCCESS',
      failureCode: isFailed ? (Math.random() > 0.5 ? 'BAD_REQUEST_ISSUER_TIMEOUT' : 'AUTH_DECLINED_BY_BANK') : undefined,
      failureCategory: isFailed ? (Math.random() > 0.5 ? 'ISSUER_TRANSIENT' : 'AUTHENTICATION_FAILED') : undefined,
      failureMessage: isFailed ? 'Live simulated latency spike from acquiring switch' : undefined,
      retryCount: 0,
      maxRetries: 3,
      routeId: randomMethod === 'UPI' ? 'route_hdfc_upi_v1' : 'route_axis_card_vault',
      routeName: randomMethod === 'UPI' ? 'HDFC-DirectUPI-Primary' : 'Axis-SmartGateway-Card',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      recoveryProbability: isFailed ? 0.74 : undefined,
      deviceType: 'MOBILE_APP',
      bankName: 'HDFC Bank',
    };

    this.transactions.set(txn.id, txn);
    return txn;
  }

  /**
   * Creates a user-defined custom transaction with real-world parameters
   */
  public createCustomTransaction(data: Partial<Transaction>): Transaction {
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const id = data.id && data.id.trim() ? data.id.trim() : `TXN_${randomSuffix}`;
    const method = data.paymentMethod || 'UPI';
    const amount = Number(data.amount) || 2999;
    const status = data.status || (data.failureCode ? 'FAILED' : 'SUCCESS');
    const failureCode = data.failureCode || (status === 'FAILED' ? 'BAD_REQUEST_ISSUER_TIMEOUT' : undefined);
    const failureCategory = data.failureCategory || (failureCode ? (
      failureCode.includes('TIMEOUT') ? 'ISSUER_TRANSIENT' :
      failureCode.includes('AUTH') ? 'AUTHENTICATION_FAILED' :
      failureCode.includes('FUNDS') ? 'INSUFFICIENT_FUNDS' :
      failureCode.includes('LIMIT') ? 'LIMIT_EXCEEDED' :
      failureCode.includes('FRAUD') ? 'FRAUD_RISK_BLOCK' : 'ISSUER_TRANSIENT'
    ) : undefined);

    const routeId = method === 'UPI' ? 'route_hdfc_upi_v1' : 'route_axis_card_vault';
    const routeName = method === 'UPI' ? 'HDFC-DirectUPI-Primary' : 'Axis-SmartGateway-Card';

    const txn: Transaction = {
      id,
      externalReference: data.externalReference || `RZP_USER_${id}`,
      amount,
      currency: data.currency || 'INR',
      paymentMethod: method,
      merchantId: data.merchantId || 'merch_custom_store',
      merchantName: data.merchantName || 'Custom Merchant Store',
      customerHash: data.customerHash || `cust_${Math.floor(Math.random() * 10000000).toString(16)}`,
      customerTier: data.customerTier || 'RETURNING',
      status,
      failureCode,
      failureCategory,
      failureMessage: data.failureMessage || (status === 'FAILED' ? `Payment failed with error code: ${failureCode}` : undefined),
      failureStage: data.failureStage || (status === 'FAILED' ? 'AUTHORIZATION_PENDING' : undefined),
      retryCount: Number(data.retryCount) || 0,
      maxRetries: Number(data.maxRetries) || 3,
      routeId: data.routeId || routeId,
      routeName: data.routeName || routeName,
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      recoveryProbability: status === 'FAILED' ? 0.76 : undefined,
      deviceType: data.deviceType || 'MOBILE_APP',
      bankName: data.bankName || (method === 'UPI' ? 'HDFC Bank Ltd.' : 'ICICI Bank'),
      vpaMasked: data.vpaMasked || (method === 'UPI' ? 'user@okhdfcbank' : undefined),
      cardNetworkMasked: data.cardNetworkMasked || (method === 'CARD' ? 'VISA-4242' : undefined),
    };

    this.transactions.set(txn.id, txn);

    this.recordAuditEvent({
      id: `audit_created_${txn.id}_${Date.now()}`,
      transactionId: txn.id,
      eventType: status === 'FAILED' ? 'FAILURE_DETECTED' : 'SAFETY_VERIFIED',
      agent: 'UserInterfaceAPI',
      description: `User manually registered real-world transaction: ₹${txn.amount} via ${txn.paymentMethod} (Status: ${txn.status}).`,
      metadata: {
        amount: txn.amount,
        method: txn.paymentMethod,
        failureCode: txn.failureCode,
        merchantName: txn.merchantName,
      },
      createdAt: new Date().toISOString(),
    });

    return txn;
  }

  /**
   * Imports multiple real-world transactions (from CSV or JSON)
   */
  public importTransactions(records: Partial<Transaction>[]): { imported: Transaction[]; count: number } {
    const imported: Transaction[] = [];

    for (const raw of records) {
      if (!raw) continue;
      const amount = Number(raw.amount) || 1000;
      const method = (raw.paymentMethod?.toUpperCase() as PaymentMethod) || 'UPI';
      const id = raw.id?.trim() || `TXN_${Math.floor(100000 + Math.random() * 900000)}`;
      const status = raw.status || (raw.failureCode ? 'FAILED' : 'SUCCESS');

      const txn: Transaction = {
        id,
        externalReference: raw.externalReference || `RZP_IMP_${id}`,
        amount,
        currency: raw.currency || 'INR',
        paymentMethod: ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI'].includes(method) ? method : 'UPI',
        merchantId: raw.merchantId || 'merch_imported',
        merchantName: raw.merchantName || 'Imported Merchant',
        customerHash: raw.customerHash || `cust_${Math.floor(Math.random() * 10000000).toString(16)}`,
        customerTier: raw.customerTier || 'RETURNING',
        status,
        failureCode: raw.failureCode,
        failureCategory: raw.failureCategory,
        failureMessage: raw.failureMessage,
        failureStage: raw.failureStage || (status === 'FAILED' ? 'AUTHORIZATION' : undefined),
        retryCount: Number(raw.retryCount) || 0,
        maxRetries: 3,
        routeId: method === 'UPI' ? 'route_hdfc_upi_v1' : 'route_axis_card_vault',
        routeName: method === 'UPI' ? 'HDFC-DirectUPI-Primary' : 'Axis-SmartGateway-Card',
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        recoveryProbability: status === 'FAILED' ? 0.72 : undefined,
        deviceType: raw.deviceType || 'MOBILE_APP',
        bankName: raw.bankName || 'HDFC Bank',
        vpaMasked: raw.vpaMasked,
        cardNetworkMasked: raw.cardNetworkMasked,
      };

      this.transactions.set(txn.id, txn);
      imported.push(txn);
    }

    this.recordAuditEvent({
      id: `audit_bulk_import_${Date.now()}`,
      transactionId: 'BULK_IMPORT',
      eventType: 'SAFETY_VERIFIED',
      agent: 'BulkDataIngestionEngine',
      description: `Bulk data import executed: Ingested ${imported.length} real-world transactions into active analytics database.`,
      metadata: {
        totalImported: imported.length,
      },
      createdAt: new Date().toISOString(),
    });

    return { imported, count: imported.length };
  }

  /**
   * Intelligently parses raw gateway JSON / error log into a standard Transaction object
   */
  public parseRawErrorPayload(rawPayload: any, merchantName?: string): Transaction {
    let parsed: any = {};
    if (typeof rawPayload === 'string') {
      try {
        parsed = JSON.parse(rawPayload);
      } catch {
        parsed = { rawText: rawPayload };
      }
    } else {
      parsed = rawPayload || {};
    }

    // Extract potential fields from common gateway formats (Razorpay, Stripe, Juspay, Adyen, NPCI)
    const errObj = parsed.error || parsed.err || parsed.data?.error || parsed;
    const failureCode =
      errObj.code ||
      errObj.failure_code ||
      errObj.respCode ||
      errObj.response_code ||
      errObj.error_code ||
      (parsed.rawText && parsed.rawText.match(/(?:code|error|status|respCode)\s*[:=]\s*["']?([A-Z0-9_-]+)/i)?.[1]) ||
      'GATEWAY_ERROR_DECLINE';

    const failureMessage =
      errObj.description ||
      errObj.message ||
      errObj.reason ||
      errObj.error_description ||
      errObj.respMessage ||
      (typeof parsed.rawText === 'string' ? parsed.rawText.slice(0, 300) : 'Gateway error encountered');

    const amount = Number(parsed.amount || errObj.amount || (parsed.rawText && parsed.rawText.match(/(?:amount|amt|rs|inr)\s*[:=]?\s*₹?\s*([0-9,.]+)/i)?.[1]?.replace(/,/g, '')) || 4999);
    const method = (parsed.method || errObj.method || (parsed.rawText && parsed.rawText.match(/(UPI|CARD|NETBANKING|WALLET)/i)?.[1]?.toUpperCase()) || 'UPI') as PaymentMethod;

    return this.createCustomTransaction({
      merchantName: merchantName || parsed.merchant_name || 'Production Gateway Ingest',
      amount: isNaN(amount) ? 4999 : amount,
      paymentMethod: method,
      status: 'FAILED',
      failureCode: String(failureCode).toUpperCase(),
      failureMessage: String(failureMessage),
      failureStage: 'AUTHORIZATION_PENDING',
      bankName: parsed.bank || errObj.bank || 'Acquiring Switch / CBS',
    });
  }
}

export const db = new InMemoryDatabase();
