import { NormalizedPaymentEvent } from '../types.js';
import { webhookEngine } from './webhookEngine.js';
import { db } from '../db/database.js';

type EventHandler = (event: NormalizedPaymentEvent) => void | Promise<void>;

class PaymentEventBusService {
  private handlers: Map<string, EventHandler[]> = new Map();
  private eventHistory: NormalizedPaymentEvent[] = [];
  private maxHistory: number = 250;

  constructor() {
    this.initDefaultSubscribers();
  }

  private initDefaultSubscribers() {
    // Webhook emitter subscriber
    this.subscribe('*', async (event) => {
      // Send webhook for key transitions
      const webhookEligibleTypes = [
        'PAYMENT_AUTHORIZED',
        'PAYMENT_CAPTURED',
        'PAYMENT_FAILED',
        'BANK_TIMEOUT',
        'REFUND_REQUESTED',
        'REFUNDED',
      ];

      if (webhookEligibleTypes.includes(event.eventType)) {
        const delay = event.metadata?.simulateWebhookDelay ? 3000 : 150;
        await webhookEngine.dispatchWebhook(event, delay, event.metadata?.simulateWebhookFailure);
      }
    });
  }

  public subscribe(eventType: string, handler: EventHandler) {
    const list = this.handlers.get(eventType) || [];
    list.push(handler);
    this.handlers.set(eventType, list);
  }

  public async emit(event: NormalizedPaymentEvent) {
    // 1. Store in event history
    this.eventHistory.unshift(event);
    if (this.eventHistory.length > this.maxHistory) {
      this.eventHistory.pop();
    }

    // 2. Dispatch to specific handlers
    const specificHandlers = this.handlers.get(event.eventType) || [];
    const wildcardHandlers = this.handlers.get('*') || [];

    for (const handler of [...specificHandlers, ...wildcardHandlers]) {
      try {
        await handler(event);
      } catch (err) {
        console.error(`[EventBus] Handler error on event ${event.eventType}:`, err);
      }
    }
  }

  public getHistory(limit: number = 100): NormalizedPaymentEvent[] {
    return this.eventHistory.slice(0, limit);
  }

  public getEventsByTransactionId(transactionId: string): NormalizedPaymentEvent[] {
    return this.eventHistory.filter((e) => e.transactionId === transactionId).reverse();
  }

  public getEventsByTraceId(traceId: string): NormalizedPaymentEvent[] {
    return this.eventHistory.filter((e) => e.traceId === traceId).reverse();
  }

  public clear() {
    this.eventHistory = [];
  }
}

export const paymentEventBus = new PaymentEventBusService();
