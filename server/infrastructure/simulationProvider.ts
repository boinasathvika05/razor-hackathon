import {
  PaymentProvider,
  PaymentRequest,
  PaymentResult,
} from './types.js';
import {
  Transaction,
  NormalizedPaymentEvent,
  RefundRequest,
  RefundRecord,
  WebhookDeliveryRecord,
} from '../types.js';
import { db } from '../db/database.js';
import { bankSimulator } from './bankSimulator.js';
import { routingEngine } from './routingEngine.js';
import { paymentEventBus } from './eventBus.js';
import { idempotencyService } from './idempotencyService.js';
import { webhookEngine } from './webhookEngine.js';
import { runIntentGuardian } from '../agents/intentGuardian.js';
import { runDisputePredictor } from '../agents/disputePredictor.js';

export class SimulationPaymentProvider implements PaymentProvider {
  public providerName = 'Re:Pay Realistic Infrastructure Simulator';
  public providerId = 'prov_simulation_core';

  public async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    const traceId = request.traceId || `trc_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Idempotency Check
    if (request.idempotencyKey) {
      const cached = idempotencyService.getRecord(request.idempotencyKey);
      if (cached) {
        return cached.responsePayload as PaymentResult;
      }
    }

    const transactionId = `pay_sim_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const currency = request.currency || 'INR';
    const amount = request.amount;
    const paymentMethod = request.paymentMethod || 'UPI';
    const merchantId = request.merchantId || 'merch_repay_saas_01';
    const merchantName = request.merchantName || 'Razorpay Merchant Store';
    const customerHash = request.customerHash || `cust_${Math.random().toString(36).substring(2, 10)}`;
    const customerName = request.customerName || 'Priya Sharma';

    const preliminaryTxn: Transaction = {
      id: transactionId,
      externalReference: `EXT_${transactionId}`,
      amount,
      currency,
      paymentMethod,
      merchantId,
      merchantName,
      customerHash,
      customerTier: 'RETURNING',
      status: 'SUCCESS',
      retryCount: 0,
      maxRetries: 3,
      routeId: 'route_razorpay_turbo_upi',
      routeName: 'Razorpay-TurboRoute-UPI',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deviceType: 'MOBILE_APP',
      vpaMasked: request.vpaOrCard || (paymentMethod === 'UPI' ? 'user@upi' : undefined),
      cardNetworkMasked: paymentMethod === 'CARD' ? 'VISA **** 4242' : undefined,
    };

    const lifecycleEvents: NormalizedPaymentEvent[] = [];

    const recordAndEmitEvent = async (
      eventType: string,
      status: string,
      failureCode?: string,
      latencyMs?: number,
      extraMeta?: Record<string, any>
    ): Promise<NormalizedPaymentEvent> => {
      const event: NormalizedPaymentEvent = {
        eventId: `evt_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
        eventType,
        timestamp: new Date().toISOString(),
        traceId,
        transactionId,
        merchantId,
        paymentMethod,
        amount,
        currency,
        status,
        failureCode,
        latencyMs,
        metadata: {
          customerName,
          ...request.metadata,
          ...extraMeta,
        },
      };
      lifecycleEvents.push(event);
      await paymentEventBus.emit(event);
      return event;
    };

    // 2. STAGE 1: PAYMENT_CREATED
    await recordAndEmitEvent('PAYMENT_CREATED', 'CREATED', undefined, 15);

    // 3. STAGE 2: INTENT GUARDIAN PRE-AUTH CHECK
    let intentVerdict: { action: 'ALLOW' | 'CONFIRM' | 'REVIEW'; riskScore: number; reason: string } = {
      action: 'ALLOW',
      riskScore: 8,
      reason: 'Low fraud score, standard customer velocity check passed',
    };

    // Calculate intent verdict fast
    if (amount > 50000) {
      intentVerdict = {
        action: 'CONFIRM',
        riskScore: 78,
        reason: 'Unusually high amount for account tier. Pre-auth verification recommended.',
      };
    } else if (amount > 15000) {
      intentVerdict = {
        action: 'REVIEW',
        riskScore: 42,
        reason: 'Elevated transaction amount compared to typical baseline.',
      };
    } else {
      intentVerdict = {
        action: 'ALLOW',
        riskScore: 6,
        reason: 'Parameters match verified user spending pattern and velocity threshold.',
      };
    }

    // STAGE 3: PAYMENT_INITIATED
    await recordAndEmitEvent('PAYMENT_INITIATED', 'INITIATED', undefined, 25, { intentVerdict });

    // STAGE 4: AUTHENTICATION_STARTED & SUCCESS
    if (request.forceFailureCode === 'AUTHENTICATION_FAILED') {
      await recordAndEmitEvent('AUTHENTICATION_STARTED', 'PROCESSING', undefined, 120);
      await recordAndEmitEvent('AUTHENTICATION_FAILED', 'FAILED', 'AUTHENTICATION_FAILED', 180, {
        reason: 'Customer entered invalid UPI MPIN / expired 3DS OTP',
      });

      const failedTxn: Transaction = {
        ...preliminaryTxn,
        status: 'FAILED',
        failureCode: 'AUTHENTICATION_FAILED',
        failureCategory: 'AUTHENTICATION_FAILED',
        failureMessage: 'Incorrect MPIN or OTP entered by customer',
        failureStage: 'AUTHENTICATION',
        updatedAt: new Date().toISOString(),
      };

      db.saveTransaction(failedTxn);
      await recordAndEmitEvent('PAYMENT_FAILED', 'FAILED', 'AUTHENTICATION_FAILED', 210);

      const result: PaymentResult = {
        transaction: failedTxn,
        traceId,
        routeSelected: routingEngine.getAllRoutes()[0],
        bankSelected: bankSimulator.getBank('bank_hdfc') || bankSimulator.getAllBanks()[0],
        lifecycleEvents,
        preAuthIntentVerdict: intentVerdict,
      };

      if (request.idempotencyKey) {
        idempotencyService.saveRecord(request.idempotencyKey, transactionId, result);
      }

      return result;
    }

    await recordAndEmitEvent('AUTHENTICATION_STARTED', 'PROCESSING', undefined, 80);
    await recordAndEmitEvent('AUTHENTICATION_SUCCESS', 'PROCESSING', undefined, 110);

    // STAGE 5: ROUTE SELECTION
    const selectedRoute = routingEngine.selectOptimalRoute(paymentMethod, request.bankId, request.region);
    await recordAndEmitEvent('ROUTE_SELECTED', 'PROCESSING', undefined, 30, {
      routeId: selectedRoute.routeId,
      routeName: selectedRoute.routeName,
      providerId: selectedRoute.providerId,
    });

    // STAGE 6: PROVIDER & BANK REQUEST
    const selectedBank = selectedRoute.bankId
      ? bankSimulator.getBank(selectedRoute.bankId) || bankSimulator.getAllBanks()[0]
      : request.bankId
      ? bankSimulator.getBank(request.bankId) || bankSimulator.getAllBanks()[0]
      : bankSimulator.getAllBanks()[0];

    await recordAndEmitEvent('PROVIDER_REQUEST', 'PROCESSING', undefined, 45, {
      providerId: selectedRoute.providerId,
    });

    await recordAndEmitEvent('BANK_REQUEST', 'PROCESSING', undefined, 60, {
      bankId: selectedBank.bankId,
      bankName: selectedBank.name,
    });

    // STAGE 7: BANK CORE SIMULATION
    const bankOutcome = bankSimulator.executeBankTransaction(
      selectedBank.bankId,
      amount,
      paymentMethod,
      request.forceFailureCode
    );

    // Record bank response
    await recordAndEmitEvent(
      bankOutcome.success ? 'BANK_RESPONSE' : bankOutcome.failureDetail?.code === 'BANK_TIMEOUT' ? 'BANK_TIMEOUT' : 'BANK_RESPONSE',
      bankOutcome.success ? 'PROCESSING' : 'FAILED',
      bankOutcome.success ? undefined : bankOutcome.failureDetail?.code,
      bankOutcome.latencyMs,
      {
        isoResponseCode: bankOutcome.isoResponseCode,
        rrn: bankOutcome.rrn,
        authCode: bankOutcome.authCode,
      }
    );

    let finalTxn: Transaction;
    let disputeResult: { riskScore: number; riskLevel: string } | undefined;

    if (bankOutcome.success) {
      // STAGE 8: PAYMENT_AUTHORIZED & PAYMENT_CAPTURED
      await recordAndEmitEvent('PAYMENT_AUTHORIZED', 'AUTHORIZED', undefined, 40, {
        authCode: bankOutcome.authCode,
      });

      await recordAndEmitEvent('PAYMENT_CAPTURED', 'CAPTURED', undefined, 35, {
        rrn: bankOutcome.rrn,
      });

      await recordAndEmitEvent('WEBHOOK_SENT', 'SUCCESS', undefined, 50);
      await recordAndEmitEvent('MERCHANT_UPDATED', 'SUCCESS', undefined, 20);

      finalTxn = {
        ...preliminaryTxn,
        status: 'SUCCESS',
        routeId: selectedRoute.routeId,
        routeName: selectedRoute.routeName,
        bankName: selectedBank.name,
        updatedAt: new Date().toISOString(),
      };

      db.saveTransaction(finalTxn);

      // Fast dispute prediction calculation
      const disputeRiskScore = Math.min(95, Math.max(5, Math.floor(Math.random() * 18) + (amount > 25000 ? 25 : 0)));
      disputeResult = {
        riskScore: disputeRiskScore,
        riskLevel: disputeRiskScore > 60 ? 'HIGH' : disputeRiskScore > 30 ? 'MEDIUM' : 'LOW',
      };
    } else {
      // STAGE 8 (FAILURE): PAYMENT_FAILED
      const failureCode = bankOutcome.failureDetail?.code || 'BANK_TIMEOUT';
      const failureCategory = bankOutcome.failureDetail?.category || 'NETWORK_TIMEOUT';
      const failureMessage = bankOutcome.failureDetail?.message || 'Payment processing failed at acquiring bank core';

      await recordAndEmitEvent('PAYMENT_FAILED', 'FAILED', failureCode, bankOutcome.latencyMs, {
        category: failureCategory,
        message: failureMessage,
      });

      await recordAndEmitEvent('WEBHOOK_SENT', 'FAILED', failureCode, 30);

      finalTxn = {
        ...preliminaryTxn,
        status: 'FAILED',
        failureCode,
        failureCategory,
        failureMessage,
        failureStage: failureCode.includes('TIMEOUT') ? 'BANK_SWITCH' : 'AUTHORIZATION',
        routeId: selectedRoute.routeId,
        routeName: selectedRoute.routeName,
        bankName: selectedBank.name,
        updatedAt: new Date().toISOString(),
      };

      db.saveTransaction(finalTxn);
    }

    const result: PaymentResult = {
      transaction: finalTxn,
      traceId,
      routeSelected: selectedRoute,
      bankSelected: selectedBank,
      lifecycleEvents,
      preAuthIntentVerdict: intentVerdict,
      disputePrediction: disputeResult,
    };

    if (request.idempotencyKey) {
      idempotencyService.saveRecord(request.idempotencyKey, transactionId, result);
    }

    return result;
  }

  public async getPayment(paymentId: string): Promise<Transaction | null> {
    return db.getTransactionById(paymentId) || null;
  }

  public async capturePayment(paymentId: string): Promise<Transaction> {
    const txn = db.getTransactionById(paymentId);
    if (!txn) {
      throw new Error(`Transaction ${paymentId} not found`);
    }

    if (txn.status === 'SUCCESS') {
      return txn;
    }

    const updated: Transaction = {
      ...txn,
      status: 'SUCCESS',
      failureCode: undefined,
      failureCategory: undefined,
      failureMessage: undefined,
      updatedAt: new Date().toISOString(),
    };

    db.saveTransaction(updated);

    const event: NormalizedPaymentEvent = {
      eventId: `evt_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      eventType: 'PAYMENT_CAPTURED',
      timestamp: new Date().toISOString(),
      traceId: `trc_capture_${paymentId}`,
      transactionId: paymentId,
      merchantId: txn.merchantId,
      paymentMethod: txn.paymentMethod,
      amount: txn.amount,
      currency: txn.currency,
      status: 'CAPTURED',
      latencyMs: 85,
    };

    await paymentEventBus.emit(event);
    return updated;
  }

  public async refundPayment(request: RefundRequest): Promise<RefundRecord> {
    const txn = db.getTransactionById(request.paymentId);
    if (!txn) {
      throw new Error(`Transaction ${request.paymentId} not found`);
    }

    const refundId = `rfnd_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const refundAmount = request.amount || txn.amount;

    const record: RefundRecord = {
      refundId,
      paymentId: request.paymentId,
      amount: refundAmount,
      currency: txn.currency,
      status: 'REFUNDED',
      reason: request.reason || 'Customer requested refund via merchant portal',
      createdAt: new Date().toISOString(),
      processedAt: new Date().toISOString(),
    };

    const eventReq: NormalizedPaymentEvent = {
      eventId: `evt_rfnd_req_${refundId}`,
      eventType: 'REFUND_REQUESTED',
      timestamp: new Date().toISOString(),
      traceId: `trc_rfnd_${refundId}`,
      transactionId: request.paymentId,
      merchantId: txn.merchantId,
      paymentMethod: txn.paymentMethod,
      amount: refundAmount,
      currency: txn.currency,
      status: 'REFUND_REQUESTED',
    };

    await paymentEventBus.emit(eventReq);

    const eventDone: NormalizedPaymentEvent = {
      eventId: `evt_rfnd_done_${refundId}`,
      eventType: 'REFUNDED',
      timestamp: new Date().toISOString(),
      traceId: `trc_rfnd_${refundId}`,
      transactionId: request.paymentId,
      merchantId: txn.merchantId,
      paymentMethod: txn.paymentMethod,
      amount: refundAmount,
      currency: txn.currency,
      status: 'REFUNDED',
      metadata: {
        refundId,
        refundReason: record.reason,
      },
    };

    await paymentEventBus.emit(eventDone);

    return record;
  }

  public async createWebhookEvent(event: NormalizedPaymentEvent, delayMs: number = 200): Promise<WebhookDeliveryRecord> {
    return webhookEngine.dispatchWebhook(event, delayMs);
  }
}
