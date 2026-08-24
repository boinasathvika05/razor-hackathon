import { InfrastructureScenario } from '../types.js';
import { bankSimulator } from './bankSimulator.js';
import { routingEngine } from './routingEngine.js';

class ScenarioEngineService {
  private scenarios: Map<string, InfrastructureScenario> = new Map();

  constructor() {
    this.initScenarios();
  }

  private initScenarios() {
    const initialScenarios: InfrastructureScenario[] = [
      {
        scenarioId: 'scn_bank_icici_degraded',
        title: 'Bank B (ICICI Bank) CBS Latency & Timeout Spike',
        description: 'Simulates Core Banking System (CBS) saturation on ICICI Bank with 5.2s response time and 22% timeout rate.',
        type: 'BANK_DEGRADATION',
        targetEntityId: 'bank_icici',
        targetEntityType: 'BANK',
        isActive: false,
        severity: 'HIGH',
        impactSummary: 'ICICI UPI/NetBanking success drops to 71%, timeout rate spikes to 22%, latency 5200ms.',
        degradationParams: {
          successRateDelta: -0.23,
          latencyMsMultiplier: 31.5,
          timeoutRateDelta: 0.20,
          availabilityDelta: -15.0,
        },
      },
      {
        scenarioId: 'scn_bank_hdfc_degraded',
        title: 'Bank A (HDFC Bank) MPIN Queue Saturation',
        description: 'Simulates HDFC Core Gateway Switch thread pool starvation during peak flash sale traffic.',
        type: 'BANK_DEGRADATION',
        targetEntityId: 'bank_hdfc',
        targetEntityType: 'BANK',
        isActive: false,
        severity: 'HIGH',
        impactSummary: 'HDFC Direct UPI success drops to 74%, timeouts rise to 18%, latency 4800ms.',
        degradationParams: {
          successRateDelta: -0.21,
          latencyMsMultiplier: 34.0,
          timeoutRateDelta: 0.17,
          availabilityDelta: -12.0,
        },
      },
      {
        scenarioId: 'scn_regional_south_outage',
        title: 'South Region (Hyderabad/Bangalore) Network Flap',
        description: 'Simulates fiber cut affecting South acquiring endpoints, degrading IN-SOUTH routes.',
        type: 'REGIONAL_OUTAGE',
        targetEntityId: 'IN-SOUTH',
        targetEntityType: 'REGION',
        isActive: false,
        severity: 'CRITICAL',
        impactSummary: 'IN-SOUTH routes experience 45% packet drop and 2500ms jitter.',
        degradationParams: {
          successRateDelta: -0.35,
          latencyMsMultiplier: 15.0,
          timeoutRateDelta: 0.30,
          availabilityDelta: -45.0,
        },
      },
      {
        scenarioId: 'scn_upi_rail_congestion',
        title: 'NPCI UPI Unified Switch Congestion',
        description: 'Simulates nationwide UPI switch queue buildup with 3.5x latency multiplier across all UPI routes.',
        type: 'UPI_DEGRADATION',
        targetEntityId: 'UPI',
        targetEntityType: 'METHOD',
        isActive: false,
        severity: 'MEDIUM',
        impactSummary: 'All UPI rails experience 2400ms average latency and 12% timeout rate.',
        degradationParams: {
          successRateDelta: -0.15,
          latencyMsMultiplier: 12.0,
          timeoutRateDelta: 0.12,
        },
      },
      {
        scenarioId: 'scn_webhook_delay_spike',
        title: 'Merchant Webhook Delivery Backpressure',
        description: 'Simulates downstream merchant webhook consumer delay (3500ms lag between capture and delivery).',
        type: 'WEBHOOK_DELAY',
        targetEntityId: 'webhook_queue',
        targetEntityType: 'PROVIDER',
        isActive: false,
        severity: 'LOW',
        impactSummary: 'Webhooks remain in DELAYED state for 3500ms before acknowledgment.',
        degradationParams: {
          webhookDelayMs: 3500,
        },
      },
    ];

    for (const scn of initialScenarios) {
      this.scenarios.set(scn.scenarioId, scn);
    }
  }

  public getAllScenarios(): InfrastructureScenario[] {
    return Array.from(this.scenarios.values());
  }

  public getScenario(scenarioId: string): InfrastructureScenario | undefined {
    return this.scenarios.get(scenarioId);
  }

  /**
   * Apply an incident scenario directly modifying underlying simulation state!
   */
  public applyScenario(scenarioId: string): InfrastructureScenario {
    const scn = this.scenarios.get(scenarioId);
    if (!scn) {
      throw new Error(`Scenario ${scenarioId} not found`);
    }

    // Apply actual degradation parameters to bank/route entities
    if (scn.targetEntityType === 'BANK') {
      const bank = bankSimulator.getBank(scn.targetEntityId);
      if (bank) {
        bankSimulator.updateBank(scn.targetEntityId, {
          status: 'DEGRADED',
          successRate: Math.max(0.4, Number((bank.successRate + (scn.degradationParams.successRateDelta || -0.2)).toFixed(3))),
          latencyMs: Math.min(6000, Math.floor(bank.latencyMs * (scn.degradationParams.latencyMsMultiplier || 15))),
          timeoutRate: Math.min(0.5, Number((bank.timeoutRate + (scn.degradationParams.timeoutRateDelta || 0.18)).toFixed(3))),
          availability: Math.max(50, Number((bank.availability + (scn.degradationParams.availabilityDelta || -15)).toFixed(1))),
        });
      }
    } else if (scn.targetEntityType === 'REGION') {
      // Degrade routes in this region
      const routes = routingEngine.getAllRoutes().filter((r) => r.region === scn.targetEntityId);
      for (const route of routes) {
        routingEngine.updateRoute(route.routeId, {
          status: 'DEGRADED',
          successRate: Math.max(0.4, Number((route.successRate + (scn.degradationParams.successRateDelta || -0.3)).toFixed(3))),
          latencyMs: Math.min(6000, Math.floor(route.latencyMs * (scn.degradationParams.latencyMsMultiplier || 10))),
          timeoutRate: Math.min(0.5, Number((route.timeoutRate + (scn.degradationParams.timeoutRateDelta || 0.25)).toFixed(3))),
        });
      }
    } else if (scn.targetEntityType === 'METHOD') {
      // Degrade routes for this method
      const routes = routingEngine.getAllRoutes().filter((r) => r.paymentMethod === scn.targetEntityId);
      for (const route of routes) {
        routingEngine.updateRoute(route.routeId, {
          status: 'DEGRADED',
          successRate: Math.max(0.5, Number((route.successRate + (scn.degradationParams.successRateDelta || -0.15)).toFixed(3))),
          latencyMs: Math.min(5000, Math.floor(route.latencyMs * (scn.degradationParams.latencyMsMultiplier || 8))),
          timeoutRate: Math.min(0.4, Number((route.timeoutRate + (scn.degradationParams.timeoutRateDelta || 0.12)).toFixed(3))),
        });
      }
    }

    scn.isActive = true;
    return scn;
  }

  public resetScenario(scenarioId: string): InfrastructureScenario {
    const scn = this.scenarios.get(scenarioId);
    if (!scn) {
      throw new Error(`Scenario ${scenarioId} not found`);
    }

    scn.isActive = false;

    // If no other bank scenarios active, reset bank simulator
    const activeBankScenarios = Array.from(this.scenarios.values()).filter((s) => s.isActive && s.targetEntityType === 'BANK');
    if (activeBankScenarios.length === 0) {
      bankSimulator.resetAllBanks();
      routingEngine.resetMitigations();
    }

    return scn;
  }

  public resetAllScenarios() {
    for (const scn of this.scenarios.values()) {
      scn.isActive = false;
    }
    bankSimulator.resetAllBanks();
    routingEngine.resetMitigations();
  }
}

export const scenarioEngine = new ScenarioEngineService();
