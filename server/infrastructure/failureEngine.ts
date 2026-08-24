import { FailureCategory } from '../types.js';

export interface FailureDetail {
  code: string;
  category: FailureCategory;
  message: string;
  retryable: boolean;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendedDelaySeconds: number;
  nature: 'transient' | 'permanent' | 'customer_actionable' | 'issuer_related' | 'network_related' | 'risk_related' | 'limit_related';
}

export const FAILURE_REGISTRY: Record<string, FailureDetail> = {
  BANK_TIMEOUT: {
    code: 'BANK_TIMEOUT',
    category: 'NETWORK_TIMEOUT',
    message: 'Acquiring switch timed out waiting for CBS bank host response (30s SLA exceeded)',
    retryable: true,
    severity: 'HIGH',
    recommendedDelaySeconds: 30,
    nature: 'transient',
  },
  ISSUER_TIMEOUT: {
    code: 'ISSUER_TIMEOUT',
    category: 'ISSUER_TRANSIENT',
    message: 'Customer issuing bank authorization queue saturated (NPCI/Switch socket closed)',
    retryable: true,
    severity: 'HIGH',
    recommendedDelaySeconds: 45,
    nature: 'transient',
  },
  NETWORK_ERROR: {
    code: 'NETWORK_ERROR',
    category: 'NETWORK_TIMEOUT',
    message: 'TCP Handshake connection reset during 3DS challenge handshake',
    retryable: true,
    severity: 'MEDIUM',
    recommendedDelaySeconds: 15,
    nature: 'network_related',
  },
  ROUTE_UNAVAILABLE: {
    code: 'ROUTE_UNAVAILABLE',
    category: 'ISSUER_DOWNTIME',
    message: 'Primary acquiring gateway route health dropped below threshold (Circuit Breaker OPEN)',
    retryable: true,
    severity: 'HIGH',
    recommendedDelaySeconds: 20,
    nature: 'issuer_related',
  },
  INSUFFICIENT_FUNDS: {
    code: 'INSUFFICIENT_FUNDS',
    category: 'INSUFFICIENT_FUNDS',
    message: 'Customer account balance insufficient for debit authorization (Do Not Honor / 51)',
    retryable: false,
    severity: 'LOW',
    recommendedDelaySeconds: 0,
    nature: 'customer_actionable',
  },
  LIMIT_EXCEEDED: {
    code: 'LIMIT_EXCEEDED',
    category: 'LIMIT_EXCEEDED',
    message: 'Per-transaction or daily UPI/Card velocity limits reached on cardholder account',
    retryable: false,
    severity: 'LOW',
    recommendedDelaySeconds: 0,
    nature: 'limit_related',
  },
  AUTHENTICATION_FAILED: {
    code: 'AUTHENTICATION_FAILED',
    category: 'AUTHENTICATION_FAILED',
    message: 'Incorrect UPI MPIN or expired 3D Secure SMS OTP challenge submission',
    retryable: true,
    severity: 'MEDIUM',
    recommendedDelaySeconds: 0,
    nature: 'customer_actionable',
  },
  PAYMENT_DECLINED: {
    code: 'PAYMENT_DECLINED',
    category: 'ISSUER_DOWNTIME',
    message: 'General issuer decline policy (05 / Transaction not permitted to cardholder)',
    retryable: false,
    severity: 'MEDIUM',
    recommendedDelaySeconds: 0,
    nature: 'issuer_related',
  },
  PROVIDER_ERROR: {
    code: 'PROVIDER_ERROR',
    category: 'BANK_SERVER_BUSY',
    message: 'Payment aggregator gateway returned HTTP 503 Service Unavailable',
    retryable: true,
    severity: 'HIGH',
    recommendedDelaySeconds: 25,
    nature: 'transient',
  },
  DUPLICATE_PAYMENT: {
    code: 'DUPLICATE_PAYMENT',
    category: 'FRAUD_RISK_BLOCK',
    message: 'Duplicate payment request detected with identical idempotency signature',
    retryable: false,
    severity: 'LOW',
    recommendedDelaySeconds: 0,
    nature: 'risk_related',
  },
  CARD_EXPIRED: {
    code: 'CARD_EXPIRED',
    category: 'CARD_EXPIRED',
    message: 'Card validity date has expired',
    retryable: false,
    severity: 'LOW',
    recommendedDelaySeconds: 0,
    nature: 'customer_actionable',
  },
  INVALID_VPA: {
    code: 'INVALID_VPA',
    category: 'INVALID_VPA',
    message: 'UPI Virtual Payment Address not found or unregistered on NPCI Directory',
    retryable: false,
    severity: 'LOW',
    recommendedDelaySeconds: 0,
    nature: 'customer_actionable',
  },
};

export function getFailureDetail(code: string): FailureDetail {
  return (
    FAILURE_REGISTRY[code] || {
      code,
      category: 'ISSUER_TRANSIENT',
      message: `Gateway execution exception: ${code}`,
      retryable: true,
      severity: 'MEDIUM',
      recommendedDelaySeconds: 20,
      nature: 'transient',
    }
  );
}
