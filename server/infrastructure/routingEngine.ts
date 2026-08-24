import {
  SimulatedRoute,
  RoutingWeights,
  PaymentMethod,
  PaymentProviderEntity,
} from '../types.js';
import { bankSimulator } from './bankSimulator.js';

class RoutingEngineService {
  private routes: Map<string, SimulatedRoute> = new Map();
  private providers: Map<string, PaymentProviderEntity> = new Map();
  private weights: RoutingWeights = {
    successRateWeight: 0.45,
    availabilityWeight: 0.25,
    latencyWeight: 0.20,
    reliabilityWeight: 0.10,
  };

  constructor() {
    this.initProviders();
    this.initRoutes();
  }

  private initProviders() {
    const initialProviders: PaymentProviderEntity[] = [
      {
        providerId: 'prov_razorpay_smart',
        name: 'Razorpay Smart Switch (Multi-Acquiring)',
        code: 'RAZORPAY_SMART',
        status: 'HEALTHY',
        availability: 99.8,
        latencyMs: 140,
        errorRate: 0.015,
        supportedMethods: ['UPI', 'CARD', 'NETBANKING', 'WALLET', 'EMI'],
        lastUpdated: new Date().toISOString(),
      },
      {
        providerId: 'prov_hdfc_direct',
        name: 'HDFC Direct Gateway Switch',
        code: 'HDFC_GW',
        status: 'HEALTHY',
        availability: 99.1,
        latencyMs: 155,
        errorRate: 0.02,
        supportedMethods: ['UPI', 'CARD', 'NETBANKING'],
        lastUpdated: new Date().toISOString(),
      },
      {
        providerId: 'prov_icici_gateway',
        name: 'ICICI Express Gateway Engine',
        code: 'ICICI_GW',
        status: 'HEALTHY',
        availability: 99.4,
        latencyMs: 165,
        errorRate: 0.018,
        supportedMethods: ['UPI', 'CARD', 'NETBANKING'],
        lastUpdated: new Date().toISOString(),
      },
      {
        providerId: 'prov_axis_vault',
        name: 'Axis SmartGateway Vault',
        code: 'AXIS_VAULT',
        status: 'HEALTHY',
        availability: 98.9,
        latencyMs: 180,
        errorRate: 0.022,
        supportedMethods: ['CARD', 'UPI'],
        lastUpdated: new Date().toISOString(),
      },
    ];

    for (const prov of initialProviders) {
      this.providers.set(prov.providerId, prov);
    }
  }

  private initRoutes() {
    const initialRoutes: SimulatedRoute[] = [
      {
        routeId: 'route_razorpay_turbo_upi',
        routeName: 'Razorpay-TurboRoute-UPI',
        providerId: 'prov_razorpay_smart',
        providerName: 'Razorpay Smart Switch (Multi-Acquiring)',
        paymentMethod: 'UPI',
        region: 'IN-WEST',
        healthScore: 98,
        successRate: 0.95,
        latencyMs: 140,
        availability: 99.8,
        timeoutRate: 0.012,
        weight: 1.0,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_hdfc_upi_primary',
        routeName: 'HDFC-DirectUPI-Primary',
        providerId: 'prov_hdfc_direct',
        providerName: 'HDFC Direct Gateway Switch',
        paymentMethod: 'UPI',
        bankId: 'bank_hdfc',
        bankName: 'HDFC Bank Ltd.',
        region: 'IN-WEST',
        healthScore: 94,
        successRate: 0.94,
        latencyMs: 160,
        availability: 99.1,
        timeoutRate: 0.018,
        weight: 0.85,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_icici_switch_upi',
        routeName: 'ICICI-UPI-Express',
        providerId: 'prov_icici_gateway',
        providerName: 'ICICI Express Gateway Engine',
        paymentMethod: 'UPI',
        bankId: 'bank_icici',
        bankName: 'ICICI Bank Ltd.',
        region: 'IN-SOUTH',
        healthScore: 93,
        successRate: 0.93,
        latencyMs: 170,
        availability: 99.4,
        timeoutRate: 0.02,
        weight: 0.85,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_axis_card_vault',
        routeName: 'Axis-SmartGateway-Card',
        providerId: 'prov_axis_vault',
        providerName: 'Axis SmartGateway Vault',
        paymentMethod: 'CARD',
        bankId: 'bank_axis',
        bankName: 'Axis Bank Ltd.',
        region: 'IN-NORTH',
        healthScore: 95,
        successRate: 0.94,
        latencyMs: 180,
        availability: 98.9,
        timeoutRate: 0.018,
        weight: 1.0,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_sbi_card_engine',
        routeName: 'SBI-Card-V2',
        providerId: 'prov_razorpay_smart',
        providerName: 'Razorpay Smart Switch (Multi-Acquiring)',
        paymentMethod: 'CARD',
        bankId: 'bank_sbi',
        bankName: 'State Bank of India',
        region: 'IN-EAST',
        healthScore: 89,
        successRate: 0.89,
        latencyMs: 310,
        availability: 96.5,
        timeoutRate: 0.045,
        weight: 0.75,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_netbanking_aggregator',
        routeName: 'NPCI-NetBanking-Aggregator',
        providerId: 'prov_razorpay_smart',
        providerName: 'Razorpay Smart Switch (Multi-Acquiring)',
        paymentMethod: 'NETBANKING',
        region: 'IN-NATIONAL',
        healthScore: 91,
        successRate: 0.91,
        latencyMs: 240,
        availability: 97.5,
        timeoutRate: 0.03,
        weight: 1.0,
        status: 'HEALTHY',
      },
      {
        routeId: 'route_kotak_upi_direct',
        routeName: 'Kotak-UPI-Direct',
        providerId: 'prov_razorpay_smart',
        providerName: 'Razorpay Smart Switch (Multi-Acquiring)',
        paymentMethod: 'UPI',
        bankId: 'bank_kotak',
        bankName: 'Kotak Mahindra Bank',
        region: 'IN-WEST',
        healthScore: 92,
        successRate: 0.92,
        latencyMs: 195,
        availability: 98.2,
        timeoutRate: 0.025,
        weight: 0.80,
        status: 'HEALTHY',
      },
    ];

    for (const route of initialRoutes) {
      this.routes.set(route.routeId, route);
    }
  }

  public getAllRoutes(): SimulatedRoute[] {
    return Array.from(this.routes.values());
  }

  public getRoute(routeId: string): SimulatedRoute | undefined {
    return this.routes.get(routeId);
  }

  public getAllProviders(): PaymentProviderEntity[] {
    return Array.from(this.providers.values());
  }

  public getWeights(): RoutingWeights {
    return { ...this.weights };
  }

  public updateWeights(newWeights: Partial<RoutingWeights>): RoutingWeights {
    this.weights = { ...this.weights, ...newWeights };
    return this.getWeights();
  }

  public updateRoute(routeId: string, updates: Partial<SimulatedRoute>): SimulatedRoute {
    const existing = this.routes.get(routeId);
    if (!existing) {
      throw new Error(`Route ${routeId} not found`);
    }
    const updated: SimulatedRoute = { ...existing, ...updates };
    this.routes.set(routeId, updated);
    return updated;
  }

  public updateProvider(providerId: string, updates: Partial<PaymentProviderEntity>): PaymentProviderEntity {
    const existing = this.providers.get(providerId);
    if (!existing) {
      throw new Error(`Provider ${providerId} not found`);
    }
    const updated: PaymentProviderEntity = { ...existing, ...updates, lastUpdated: new Date().toISOString() };
    this.providers.set(providerId, updated);
    return updated;
  }

  /**
   * Apply an operational traffic mitigation (e.g. from Incident Commander).
   * This actually modifies route weights so subsequent payments shift to healthy routes!
   */
  public applyRouteMitigation(targetRouteId: string, fallbackRouteId: string, shiftPercentage: number, reason: string) {
    const targetRoute = this.routes.get(targetRouteId);
    const fallbackRoute = this.routes.get(fallbackRouteId);

    if (targetRoute) {
      const penalty = (shiftPercentage / 100) * targetRoute.weight;
      targetRoute.weight = Math.max(0.1, targetRoute.weight - penalty);
      targetRoute.activeMitigation = `Shifted ${shiftPercentage}% to ${fallbackRouteId} (${reason})`;
      targetRoute.status = 'DEGRADED';
    }

    if (fallbackRoute) {
      fallbackRoute.weight += (shiftPercentage / 100) * 0.5;
      fallbackRoute.activeMitigation = `Receiving rerouted traffic from ${targetRouteId}`;
    }
  }

  public resetMitigations() {
    this.initRoutes();
  }

  /**
   * Score a route using the configured mathematical weighting:
   * score = 0.45 * successRate + 0.25 * (availability / 100) + 0.20 * latencyScore + 0.10 * reliability
   */
  public calculateRouteScore(route: SimulatedRoute): number {
    // Check if the underlying bank is degraded
    let effectiveSuccessRate = route.successRate;
    let effectiveLatency = route.latencyMs;
    let effectiveAvailability = route.availability;

    if (route.bankId) {
      const bank = bankSimulator.getBank(route.bankId);
      if (bank) {
        effectiveSuccessRate = Math.min(route.successRate, bank.successRate);
        effectiveLatency = Math.max(route.latencyMs, bank.latencyMs);
        effectiveAvailability = Math.min(route.availability, bank.availability);
      }
    }

    // Latency Score: 100ms -> 1.0, 500ms -> 0.6, 2000ms -> 0.1
    const latencyScore = Math.max(0, Math.min(1, 1 - (effectiveLatency - 100) / 1900));
    const availNormalized = effectiveAvailability / 100;
    const reliabilityScore = route.status === 'HEALTHY' ? 1.0 : route.status === 'DEGRADED' ? 0.65 : 0.2;

    const baseScore =
      this.weights.successRateWeight * effectiveSuccessRate +
      this.weights.availabilityWeight * availNormalized +
      this.weights.latencyWeight * latencyScore +
      this.weights.reliabilityWeight * reliabilityScore;

    // Multiply by operational weight modifier
    return Number((baseScore * route.weight).toFixed(4));
  }

  /**
   * Deterministic route selector based on payment method, bank, region, and dynamic health scores.
   */
  public selectOptimalRoute(paymentMethod: PaymentMethod, preferredBankId?: string, region?: string): SimulatedRoute {
    const matchingRoutes = this.getAllRoutes().filter((r) => {
      if (r.paymentMethod !== paymentMethod) return false;
      if (r.status === 'OUTAGE') return false;
      return true;
    });

    if (matchingRoutes.length === 0) {
      // Fallback to any active route for that method or first route
      const anyMethodRoute = this.getAllRoutes().find((r) => r.paymentMethod === paymentMethod);
      return anyMethodRoute || this.getAllRoutes()[0];
    }

    // Score matching routes
    let bestRoute = matchingRoutes[0];
    let highestScore = -1;

    for (const route of matchingRoutes) {
      let score = this.calculateRouteScore(route);

      // Boost if preferred bank matches (unless degraded)
      if (preferredBankId && route.bankId === preferredBankId) {
        score += 0.08;
      }

      if (score > highestScore) {
        highestScore = score;
        bestRoute = route;
      }
    }

    return bestRoute;
  }
}

export const routingEngine = new RoutingEngineService();
