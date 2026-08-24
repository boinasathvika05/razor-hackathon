import { WebhookDeliveryRecord, NormalizedPaymentEvent } from '../types.js';
import { idempotencyService } from './idempotencyService.js';

class WebhookEngineService {
  private queue: WebhookDeliveryRecord[] = [];
  private maxHistory: number = 100;
  private defaultDelayMs: number = 200;

  public async dispatchWebhook(
    event: NormalizedPaymentEvent,
    delayMs: number = this.defaultDelayMs,
    simulateFailure: boolean = false
  ): Promise<WebhookDeliveryRecord> {
    const webhookId = `whk_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const delivery: WebhookDeliveryRecord = {
      webhookId,
      eventId: event.eventId,
      eventType: event.eventType,
      transactionId: event.transactionId,
      traceId: event.traceId,
      status: delayMs > 1500 ? 'DELAYED' : 'DELIVERED',
      deliveryAttempts: 1,
      scheduledDelayMs: delayMs,
      timestamp: new Date().toISOString(),
      payload: {
        id: webhookId,
        entity: 'event',
        account_id: 'acc_repay_merchant_01',
        event: event.eventType.toLowerCase().replace(/_/g, '.'),
        contains: ['payment'],
        payload: {
          payment: {
            entity: {
              id: event.transactionId,
              amount: event.amount,
              currency: event.currency,
              status: event.status.toLowerCase(),
              method: event.paymentMethod.toLowerCase(),
              error_code: event.failureCode,
              bank: event.bankId,
              route: event.routeId,
              created_at: Math.floor(new Date(event.timestamp).getTime() / 1000),
            },
          },
        },
        created_at: Math.floor(Date.now() / 1000),
      },
      responseCode: simulateFailure ? 500 : 200,
    };

    if (simulateFailure) {
      delivery.status = 'FAILED';
      delivery.lastError = 'Merchant webhook endpoint connection timeout (HTTP 500)';
    }

    idempotencyService.markWebhookProcessed(webhookId);
    this.queue.unshift(delivery);
    if (this.queue.length > this.maxHistory) {
      this.queue.pop();
    }

    return delivery;
  }

  public getQueue(): WebhookDeliveryRecord[] {
    return [...this.queue];
  }

  public getWebhookById(webhookId: string): WebhookDeliveryRecord | undefined {
    return this.queue.find((w) => w.webhookId === webhookId);
  }

  public redeliver(webhookId: string): WebhookDeliveryRecord {
    const existing = this.getWebhookById(webhookId);
    if (!existing) {
      throw new Error(`Webhook ${webhookId} not found`);
    }

    existing.deliveryAttempts += 1;
    existing.status = 'DELIVERED';
    existing.responseCode = 200;
    existing.lastError = undefined;
    existing.timestamp = new Date().toISOString();

    return existing;
  }

  public clear() {
    this.queue = [];
  }
}

export const webhookEngine = new WebhookEngineService();
