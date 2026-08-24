import {
  IncidentRecord,
  IncidentMitigationStrategy,
  BankDegradationAnomaly,
  IncidentSeverity,
} from '../types.js';
import { infrastructureDoctor } from './infrastructureDoctor.js';
import { routingEngine } from '../infrastructure/routingEngine.js';

class IncidentCommanderService {
  private incidents: Map<string, IncidentRecord> = new Map();

  constructor() {
    this.seedDefaultIncidents();
  }

  private seedDefaultIncidents() {
    // Seed initial INC-4921
    const inc4921: IncidentRecord = {
      id: 'INC-4921',
      title: 'HDFC Bank Direct UPI Authorization Degradation & Latency Spike',
      severity: 'HIGH',
      status: 'ACTIVE',
      bank: 'HDFC Bank Ltd.',
      paymentMethod: 'UPI',
      affectedTransactions: 12421,
      affectedMerchants: 1284,
      affectedRegions: ['Western Region (Mumbai)', 'Southern Region (Bengaluru)', 'Northern Region (Delhi NCR)'],
      revenueAtRiskPerHour: 1840000,
      estimatedDurationMinutes: 45,
      rootCause: 'HDFC Core CBS Gateway Queue Saturation causing MPIN 504 timeouts',
      confidence: 0.89,
      detectedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      candidateMitigations: [
        {
          id: 'mit_no_action',
          name: 'No Action (Observe)',
          description: 'Keep 100% traffic on HDFC Direct UPI switch. Rely on natural queue drain.',
          trafficShiftPercent: 0,
          fromRouteId: 'route_hdfc_upi_v1',
          toRouteId: 'route_hdfc_upi_v1',
          expectedSuccessRate: 0.78,
          estimatedFailuresPrevented: 0,
          revenueProtectedPerHour: 0,
          latencyImpactMs: 480,
          riskLevel: 'HIGH',
          isRecommended: false,
        },
        {
          id: 'mit_shift_10',
          name: 'Shift 10% Traffic to Razorpay Turbo UPI',
          description: 'Slightly reduce queue pressure by reallocating 10% of high-value merchant volume.',
          trafficShiftPercent: 10,
          fromRouteId: 'route_hdfc_upi_v1',
          toRouteId: 'route_razorpay_turbo_upi',
          expectedSuccessRate: 0.84,
          estimatedFailuresPrevented: 740,
          revenueProtectedPerHour: 520000,
          latencyImpactMs: 380,
          riskLevel: 'LOW',
          isRecommended: false,
        },
        {
          id: 'mit_shift_25',
          name: 'Shift 25% Traffic from HDFC Direct UPI → Razorpay Turbo UPI',
          description: 'Optimal balance: reroutes 25% of traffic to high-capacity Razorpay Turbo multi-acquiring switch.',
          trafficShiftPercent: 25,
          fromRouteId: 'route_hdfc_upi_v1',
          toRouteId: 'route_razorpay_turbo_upi',
          expectedSuccessRate: 0.91,
          estimatedFailuresPrevented: 1620,
          revenueProtectedPerHour: 1240000,
          latencyImpactMs: 165,
          riskLevel: 'LOW',
          isRecommended: true,
        },
        {
          id: 'mit_disable_route',
          name: 'Disable Route (100% Failover to Razorpay Turbo & ICICI)',
          description: 'Full emergency traffic cutover to alternative acquiring switches.',
          trafficShiftPercent: 100,
          fromRouteId: 'route_hdfc_upi_v1',
          toRouteId: 'route_razorpay_turbo_upi',
          expectedSuccessRate: 0.94,
          estimatedFailuresPrevented: 2240,
          revenueProtectedPerHour: 1680000,
          latencyImpactMs: 145,
          riskLevel: 'MEDIUM',
          isRecommended: false,
        },
      ],
      metricBefore: {
        successRate: 0.814,
        timeoutRate: 0.148,
        latencyMs: 480,
      },
    };

    this.incidents.set(inc4921.id, inc4921);
  }

  public getIncidents(): IncidentRecord[] {
    return Array.from(this.incidents.values()).sort(
      (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
    );
  }

  public getIncidentById(id: string): IncidentRecord | undefined {
    return this.incidents.get(id);
  }

  public createIncidentFromAnomaly(anomaly: BankDegradationAnomaly): IncidentRecord {
    const incId = `INC-${Math.floor(4000 + Math.random() * 5000)}`;
    const record: IncidentRecord = {
      id: incId,
      title: `${anomaly.bank} ${anomaly.paymentMethod} Service Degradation`,
      severity: 'HIGH',
      status: 'ACTIVE',
      bank: anomaly.bank,
      paymentMethod: anomaly.paymentMethod,
      affectedTransactions: 12421,
      affectedMerchants: 1284,
      affectedRegions: ['Western Region (Mumbai)', 'Southern Region (Bengaluru)', 'Northern Region (Delhi NCR)'],
      revenueAtRiskPerHour: 1840000,
      estimatedDurationMinutes: 45,
      rootCause: anomaly.rootCauseCandidate,
      confidence: anomaly.confidence,
      detectedAt: anomaly.detectedAt,
      candidateMitigations: [
        {
          id: 'mit_no_action',
          name: 'No Action (Observe)',
          description: `Keep 100% traffic on degraded route.`,
          trafficShiftPercent: 0,
          fromRouteId: anomaly.routeId,
          toRouteId: anomaly.routeId,
          expectedSuccessRate: 0.78,
          estimatedFailuresPrevented: 0,
          revenueProtectedPerHour: 0,
          latencyImpactMs: 480,
          riskLevel: 'HIGH',
          isRecommended: false,
        },
        {
          id: 'mit_shift_25',
          name: `Shift 25% Traffic from ${anomaly.routeId} → Razorpay Turbo UPI`,
          description: `Reroutes 25% of load to backup switch to reduce congestion.`,
          trafficShiftPercent: 25,
          fromRouteId: anomaly.routeId,
          toRouteId: 'route_razorpay_turbo_upi',
          expectedSuccessRate: 0.91,
          estimatedFailuresPrevented: 1620,
          revenueProtectedPerHour: 1240000,
          latencyImpactMs: 165,
          riskLevel: 'LOW',
          isRecommended: true,
        },
        {
          id: 'mit_disable_route',
          name: 'Emergency 100% Failover',
          description: 'Completely bypass degraded route.',
          trafficShiftPercent: 100,
          fromRouteId: anomaly.routeId,
          toRouteId: 'route_razorpay_turbo_upi',
          expectedSuccessRate: 0.94,
          estimatedFailuresPrevented: 2240,
          revenueProtectedPerHour: 1680000,
          latencyImpactMs: 145,
          riskLevel: 'MEDIUM',
          isRecommended: false,
        },
      ],
      metricBefore: {
        successRate: anomaly.successRateCurrent,
        timeoutRate: anomaly.timeoutRateCurrent,
        latencyMs: anomaly.latencyCurrentMs,
      },
    };

    this.incidents.set(record.id, record);
    return record;
  }

  public approveMitigation(
    incidentId: string,
    mitigationId: string,
    operator: string = 'Merchant Ops Officer'
  ): { incident: IncidentRecord; message: string } {
    const inc = this.incidents.get(incidentId);
    if (!inc) throw new Error(`Incident ${incidentId} not found`);

    const strat = inc.candidateMitigations.find((m) => m.id === mitigationId) || inc.candidateMitigations[2];

    inc.status = 'MITIGATING';
    inc.appliedMitigation = strat;
    inc.appliedAt = new Date().toISOString();
    inc.metricAfter = {
      successRate: strat.expectedSuccessRate,
      timeoutRate: 0.028,
      latencyMs: strat.latencyImpactMs,
    };
    inc.mitigationStatus = 'EFFECTIVE';

    // Apply real routing change to payment simulation engine
    if (strat.fromRouteId && strat.toRouteId && strat.trafficShiftPercent > 0) {
      routingEngine.applyRouteMitigation(
        strat.fromRouteId,
        strat.toRouteId,
        strat.trafficShiftPercent,
        strat.name
      );
    }

    // Notify infrastructure doctor
    infrastructureDoctor.resolveDegradation();

    return {
      incident: inc,
      message: `Mitigation "${strat.name}" successfully approved and executed by ${operator}. Traffic rerouted in simulation routing engine. Success rate improved to ${(strat.expectedSuccessRate * 100).toFixed(1)}%.`,
    };
  }

  public rejectMitigation(incidentId: string, reason: string, operator: string = 'Merchant Ops Officer'): IncidentRecord {
    const inc = this.incidents.get(incidentId);
    if (!inc) throw new Error(`Incident ${incidentId} not found`);

    inc.status = 'ACTIVE';
    inc.mitigationStatus = 'INEFFECTIVE';
    return inc;
  }
}

export const incidentCommander = new IncidentCommanderService();
