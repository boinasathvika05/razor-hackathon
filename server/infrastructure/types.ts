import {
  PaymentMethod,
  Transaction,
  BankEntity,
  PaymentProviderEntity,
  SimulatedRoute,
  RoutingWeights,
  NormalizedPaymentEvent,
  WebhookDeliveryRecord,
  InfrastructureScenario,
  SandboxPaymentRequest,
  RefundRequest,
  RefundRecord,
  PaymentLifecycleState,
} from '../types.js';

export interface PaymentRequest {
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
  traceId?: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  transaction: Transaction;
  traceId: string;
  routeSelected: SimulatedRoute;
  bankSelected: BankEntity;
  lifecycleEvents: NormalizedPaymentEvent[];
  webhookDelivery?: WebhookDeliveryRecord;
  preAuthIntentVerdict?: {
    action: 'ALLOW' | 'CONFIRM' | 'REVIEW';
    riskScore: number;
    reason: string;
  };
  disputePrediction?: {
    riskScore: number;
    riskLevel: string;
  };
}

export interface PaymentProvider {
  providerName: string;
  providerId: string;
  createPayment(request: PaymentRequest): Promise<PaymentResult>;
  getPayment(paymentId: string): Promise<Transaction | null>;
  capturePayment(paymentId: string): Promise<Transaction>;
  refundPayment(request: RefundRequest): Promise<RefundRecord>;
  createWebhookEvent(event: NormalizedPaymentEvent, delayMs?: number): Promise<WebhookDeliveryRecord>;
}
