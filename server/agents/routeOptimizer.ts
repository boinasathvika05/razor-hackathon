import { RouteHealth, RouteScore, PaymentMethod } from '../types.js';
import { scorePaymentRoutes } from '../ml/probabilityModel.js';

export function runRouteOptimizer(
  routes: RouteHealth[],
  targetMethod: PaymentMethod,
  recoveryProbability: number
): {
  rankedRoutes: RouteScore[];
  optimalRoute: RouteScore;
  routingRationale: string;
} {
  // Filter for matching payment method or include high-performance cross-method routes
  const candidateRoutes = routes.filter(
    (r) => r.paymentMethod === targetMethod || (targetMethod === 'UPI' && r.paymentMethod === 'CARD')
  );

  const scored = scorePaymentRoutes(candidateRoutes.length > 0 ? candidateRoutes : routes, recoveryProbability);
  const optimalRoute = scored[0];

  const routingRationale = `Selected ${optimalRoute.routeName} (${optimalRoute.provider}) with composite score ${optimalRoute.finalScore.toFixed(3)}. Route features ${(optimalRoute.historicalSuccessRate * 100).toFixed(1)}% historical success, ${optimalRoute.latencyMs}ms latency, and ${(optimalRoute.recentRouteHealth * 100).toFixed(1)}% availability.`;

  return {
    rankedRoutes: scored,
    optimalRoute,
    routingRationale,
  };
}
