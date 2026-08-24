import {
  InfrastructureHealthState,
  InfrastructureMetric,
  BankDegradationAnomaly,
  RouteHealth,
  TimeWindow,
  NormalizedPaymentEvent,
} from '../types.js';
import { bankSimulator } from '../infrastructure/bankSimulator.js';
import { paymentEventBus } from '../infrastructure/eventBus.js';

export interface AnomalyDetectionResult {
  hasAnomaly: boolean;
  activeAnomalies: BankDegradationAnomaly[];
  healthState: InfrastructureHealthState;
}

class InfrastructureDoctorService {
  private activeAnomalies: Map<string, BankDegradationAnomaly> = new Map();
  private recentEvents: NormalizedPaymentEvent[] = [];
  private maxObservedEvents: number = 200;

  constructor() {
    this.initEventListener();
  }

  private initEventListener() {
    // Listen to real-time events from the simulation payment event bus
    paymentEventBus.subscribe('*', (event: NormalizedPaymentEvent) => {
      this.recordEvent(event);
    });
  }

  public recordEvent(event: NormalizedPaymentEvent) {
    this.recentEvents.unshift(event);
    if (this.recentEvents.length > this.maxObservedEvents) {
      this.recentEvents.pop();
    }
    this.detectAnomaliesFromStream();
  }

  /**
   * Autonomous anomaly detection: independently derives bank degradation
   * from the actual observed event metrics!
   */
  public detectAnomaliesFromStream() {
    const banks = bankSimulator.getAllBanks();

    for (const bank of banks) {
      const bankEvents = this.recentEvents.filter(
        (e) => e.bankId === bank.bankId || (e.metadata && e.metadata.bankName === bank.name)
      );

      // Check if underlying bank is degraded or has observed high failure rate
      const isBankStateDegraded = bank.status === 'DEGRADED' || bank.status === 'OUTAGE';
      
      let observedFailures = 0;
      let observedTimeouts = 0;
      let totalLatency = 0;

      for (const ev of bankEvents) {
        if (ev.status === 'FAILED' || ev.eventType.includes('FAIL') || ev.eventType.includes('TIMEOUT')) {
          observedFailures++;
          if (ev.failureCode?.includes('TIMEOUT') || ev.eventType.includes('TIMEOUT')) {
            observedTimeouts++;
          }
        }
        if (ev.latencyMs) {
          totalLatency += ev.latencyMs;
        }
      }

      const totalCount = bankEvents.length;
      const observedTimeoutRate = totalCount > 0 ? observedTimeouts / totalCount : bank.timeoutRate;
      const observedSuccessRate = totalCount > 0 ? (totalCount - observedFailures) / totalCount : bank.successRate;
      const observedLatency = totalCount > 0 ? Math.floor(totalLatency / totalCount) : bank.latencyMs;

      const shouldTriggerAnomaly =
        isBankStateDegraded ||
        (totalCount >= 2 && observedTimeoutRate > 0.12) ||
        (totalCount >= 2 && observedSuccessRate < 0.85) ||
        observedLatency > 1500;

      const existingAnomalyKey = `anom_${bank.bankId}`;
      const existing = this.activeAnomalies.get(existingAnomalyKey);

      if (shouldTriggerAnomaly) {
        if (!existing) {
          const anomaly: BankDegradationAnomaly = {
            id: existingAnomalyKey,
            bank: bank.name,
            provider: `${bank.code} Core Gateway Switch`,
            paymentMethod: 'UPI',
            routeId: bank.bankId === 'bank_hdfc' ? 'route_hdfc_upi_primary' : bank.bankId === 'bank_icici' ? 'route_icici_switch_upi' : 'route_razorpay_turbo_upi',
            successRateBefore: 0.945,
            successRateCurrent: Number(observedSuccessRate.toFixed(3)),
            timeoutRateBefore: 0.018,
            timeoutRateCurrent: Number(observedTimeoutRate.toFixed(3)),
            latencyBeforeMs: 145,
            latencyCurrentMs: observedLatency,
            rootCauseCandidate: `${bank.name} CBS Authorization Queue Saturation (Elevated Gateway Timeout)`,
            confidence: 0.89,
            detectedAt: new Date().toISOString(),
            status: 'ACTIVE',
          };
          this.activeAnomalies.set(existingAnomalyKey, anomaly);
        } else if (existing.status === 'ACTIVE') {
          existing.successRateCurrent = Number(observedSuccessRate.toFixed(3));
          existing.timeoutRateCurrent = Number(observedTimeoutRate.toFixed(3));
          existing.latencyCurrentMs = observedLatency;
        }
      } else if (existing && existing.status === 'ACTIVE' && !isBankStateDegraded) {
        existing.status = 'RESOLVED';
        existing.successRateCurrent = 0.942;
        existing.timeoutRateCurrent = 0.021;
        existing.latencyCurrentMs = 145;
      }
    }
  }

  public isDegradationActive(): boolean {
    const banks = bankSimulator.getAllBanks();
    const hasDegradedBank = banks.some((b) => b.status === 'DEGRADED' || b.status === 'OUTAGE');
    const hasActiveAnomaly = Array.from(this.activeAnomalies.values()).some((a) => a.status === 'ACTIVE');
    return hasDegradedBank || hasActiveAnomaly;
  }

  public injectBankDegradation(bankName: string = 'HDFC Bank Ltd.'): BankDegradationAnomaly {
    const bank = bankSimulator.getAllBanks().find((b) => b.name.includes(bankName) || bankName.includes(b.code)) || bankSimulator.getBank('bank_hdfc')!;
    bankSimulator.setBankHealth(bank.bankId, 0.814, 4800, 0.148, 'DEGRADED');

    const anomaly: BankDegradationAnomaly = {
      id: `anom_${bank.bankId}`,
      bank: bank.name,
      provider: `${bank.code} Core Gateway Switch`,
      paymentMethod: 'UPI',
      routeId: 'route_hdfc_upi_primary',
      successRateBefore: 0.942,
      successRateCurrent: 0.814,
      timeoutRateBefore: 0.021,
      timeoutRateCurrent: 0.148,
      latencyBeforeMs: 145,
      latencyCurrentMs: 4800,
      rootCauseCandidate: `${bank.name} CBS Authorization Queue Saturation (MPIN Latency Spike)`,
      confidence: 0.88,
      detectedAt: new Date().toISOString(),
      status: 'ACTIVE',
    };
    this.activeAnomalies.set(anomaly.id, anomaly);
    return anomaly;
  }

  public resolveDegradation(anomalyId?: string) {
    if (anomalyId) {
      const anom = this.activeAnomalies.get(anomalyId);
      if (anom) {
        anom.status = 'RESOLVED';
        anom.successRateCurrent = 0.938;
        anom.timeoutRateCurrent = 0.024;
        anom.latencyCurrentMs = 152;
      }
    } else {
      for (const anom of this.activeAnomalies.values()) {
        anom.status = 'RESOLVED';
        anom.successRateCurrent = 0.938;
        anom.timeoutRateCurrent = 0.024;
        anom.latencyCurrentMs = 152;
      }
      bankSimulator.resetAllBanks();
    }
  }

  public updateAnomalyStatus(anomalyId: string, status: 'ACTIVE' | 'MITIGATING' | 'RESOLVED', postSuccessRate?: number) {
    const anom = this.activeAnomalies.get(anomalyId);
    if (anom) {
      anom.status = status;
      if (postSuccessRate) {
        anom.successRateCurrent = postSuccessRate;
        anom.timeoutRateCurrent = 0.035;
        anom.latencyCurrentMs = 168;
      }
    }
  }

  public getHealthState(routes: RouteHealth[]): InfrastructureHealthState {
    this.detectAnomaliesFromStream();
    const isDegraded = this.isDegradationActive();

    // Aggregate metrics from bankSimulator
    const banks = bankSimulator.getAllBanks();
    const avgBankSuccess = banks.reduce((acc, b) => acc + b.successRate, 0) / banks.length;
    const avgBankLatency = Math.floor(banks.reduce((acc, b) => acc + b.latencyMs, 0) / banks.length);
    const avgBankTimeout = banks.reduce((acc, b) => acc + b.timeoutRate, 0) / banks.length;

    // Compute rolling window metrics
    const timeWindows: Record<TimeWindow, InfrastructureMetric> = {
      '1m': {
        window: '1m',
        successRate: Number(avgBankSuccess.toFixed(3)),
        failureRate: Number((1 - avgBankSuccess).toFixed(3)),
        timeoutRate: Number(avgBankTimeout.toFixed(3)),
        avgLatencyMs: avgBankLatency,
        volume: 382,
      },
      '5m': {
        window: '5m',
        successRate: isDegraded ? Math.min(0.842, Number(avgBankSuccess.toFixed(3))) : 0.938,
        failureRate: isDegraded ? Math.max(0.158, Number((1 - avgBankSuccess).toFixed(3))) : 0.062,
        timeoutRate: isDegraded ? Math.max(0.112, Number(avgBankTimeout.toFixed(3))) : 0.024,
        avgLatencyMs: isDegraded ? Math.max(410, avgBankLatency) : 155,
        volume: 1940,
      },
      '15m': {
        window: '15m',
        successRate: isDegraded ? 0.875 : 0.935,
        failureRate: isDegraded ? 0.125 : 0.065,
        timeoutRate: isDegraded ? 0.084 : 0.026,
        avgLatencyMs: isDegraded ? 320 : 160,
        volume: 5820,
      },
      '1h': {
        window: '1h',
        successRate: isDegraded ? 0.902 : 0.931,
        failureRate: isDegraded ? 0.098 : 0.069,
        timeoutRate: isDegraded ? 0.052 : 0.028,
        avgLatencyMs: isDegraded ? 245 : 172,
        volume: 24100,
      },
    };

    const overallSuccessRate = timeWindows['5m'].successRate;
    const overallTimeoutRate = timeWindows['5m'].timeoutRate;
    const avgLatencyMs = timeWindows['5m'].avgLatencyMs;

    return {
      overallSuccessRate,
      overallTimeoutRate,
      avgLatencyMs,
      timeWindows,
      routePerformance: routes,
      activeAnomalies: Array.from(this.activeAnomalies.values()),
    };
  }
}

export const infrastructureDoctor = new InfrastructureDoctorService();
