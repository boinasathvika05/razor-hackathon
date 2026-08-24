import { Transaction } from '../types.js';

interface IdempotencyRecord {
  key: string;
  transactionId: string;
  responsePayload: any;
  createdAt: number;
}

class IdempotencyService {
  private keyStore: Map<string, IdempotencyRecord> = new Map();
  private webhookKeyStore: Set<string> = new Set();
  private readonly TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  public getRecord(key: string): IdempotencyRecord | undefined {
    const record = this.keyStore.get(key);
    if (!record) return undefined;

    // Check expiration
    if (Date.now() - record.createdAt > this.TTL_MS) {
      this.keyStore.delete(key);
      return undefined;
    }
    return record;
  }

  public saveRecord(key: string, transactionId: string, responsePayload: any) {
    this.keyStore.set(key, {
      key,
      transactionId,
      responsePayload,
      createdAt: Date.now(),
    });
  }

  public isWebhookProcessed(webhookId: string): boolean {
    return this.webhookKeyStore.has(webhookId);
  }

  public markWebhookProcessed(webhookId: string) {
    this.webhookKeyStore.add(webhookId);
  }

  public clear() {
    this.keyStore.clear();
    this.webhookKeyStore.clear();
  }
}

export const idempotencyService = new IdempotencyService();
