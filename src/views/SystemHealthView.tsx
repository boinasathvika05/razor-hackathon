import React, { useState, useEffect } from 'react';
import {
  fetchInfrastructureHealth,
  fetchRouteHealth,
  injectInfrastructureIncident,
} from '../lib/api.js';
import {
  InfrastructureHealthState,
  RouteHealth,
  TimeWindow,
} from '../types/index.js';
import {
  Server,
  Building2,
  Activity,
  AlertTriangle,
  CheckCircle2,
  Zap,
  TrendingDown,
  TrendingUp,
  Clock,
  RefreshCw,
  Flame,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface SystemHealthViewProps {
  onNavigateToIncidents: () => void;
  onNavigateToRoutes: () => void;
}

export const SystemHealthView: React.FC<SystemHealthViewProps> = ({
  onNavigateToIncidents,
  onNavigateToRoutes,
}) => {
  const [health, setHealth] = useState<InfrastructureHealthState | null>(null);
  const [routes, setRoutes] = useState<RouteHealth[]>([]);
  const [activeWindow, setActiveWindow] = useState<TimeWindow>('5m');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isInjecting, setIsInjecting] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [healthData, routesData] = await Promise.all([
        fetchInfrastructureHealth(),
        fetchRouteHealth(),
      ]);
      setHealth(healthData);
      setRoutes(routesData);
    } catch (err) {
      console.error('Failed to load system health data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleInjectAnomaly = async (bankName: string = 'HDFC Bank Ltd.') => {
    setIsInjecting(true);
    try {
      await injectInfrastructureIncident(bankName);
      await loadData();
      setNotification(`Injected degradation anomaly on ${bankName}! Success rate dropped.`);
      setTimeout(() => setNotification(null), 8000);
    } catch (err: any) {
      setNotification(`Injection error: ${err.message}`);
    } finally {
      setIsInjecting(false);
    }
  };

  const currentMetric = health?.timeWindows ? health.timeWindows[activeWindow] : null;
  const activeAnomalies = health?.activeAnomalies || [];

  return (
    <div id="system-health-observatory" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wide">
              INFRASTRUCTURE OBSERVATORY
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Banking Gateways, Acquiring Switches & CBS Protocol Telemetry
          </h2>
          <p className="text-xs text-slate-400">
            Real-time telemetry across Indian banking rails (HDFC, ICICI, SBI, Axis, Kotak) and multi-acquiring pipes.
          </p>
        </div>

        {/* Time Window Switcher */}
        <div className="flex items-center space-x-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
          {(['1m', '5m', '15m', '1h', '24h'] as TimeWindow[]).map((win) => (
            <button
              key={win}
              onClick={() => setActiveWindow(win)}
              className={`px-2.5 py-1 rounded-lg transition ${
                activeWindow === win
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {win}
            </button>
          ))}
        </div>
      </div>

      {notification && (
        <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="font-mono">{notification}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400">TELEMETRY UPDATED</span>
        </div>
      )}

      {/* 2. Global Metric Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>GLOBAL SUCCESS RATE</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {currentMetric ? `${(currentMetric.globalSuccessRate * 100).toFixed(1)}%` : '94.2%'}
          </div>
          <div className="text-[11px] text-emerald-400 font-mono">Target SLA: 98.5%</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>AVG P95 LATENCY</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {currentMetric ? `${currentMetric.avgLatencyMs}ms` : '185ms'}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">Across all payment methods</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>ACTIVE INCIDENTS</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {activeAnomalies.length}
          </div>
          <div className="text-[11px] text-rose-400 font-mono">
            {activeAnomalies.length > 0 ? 'Mitigations actively rerouting' : 'All rails optimal'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>MONITORED RAILS</span>
            <Server className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {routes.length} Active
          </div>
          <div className="text-[11px] text-indigo-300 font-mono">Zero single point of failure</div>
        </div>
      </div>

      {/* 3. Bank CBS Switch Grid */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Bank Core Switch Health Matrix (CBS Status)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            Window: {activeWindow}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {health?.banks.map((bank) => {
            const isDegraded = bank.status !== 'HEALTHY';
            return (
              <div
                key={bank.code}
                className={`p-4 rounded-xl border transition flex flex-col justify-between space-y-3 ${
                  isDegraded
                    ? 'bg-rose-950/20 border-rose-800/80 shadow-md shadow-rose-950/30'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{bank.name}</span>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isDegraded
                          ? 'bg-rose-950 text-rose-300 border border-rose-800 animate-pulse'
                          : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      }`}
                    >
                      {bank.status}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 block">
                    Code: {bank.code}
                  </span>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Success Rate:</span>
                    <span
                      className={`font-bold ${
                        isDegraded ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {(bank.successRate != null ? (bank.successRate * 100).toFixed(1) : '94.0')}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Latency:</span>
                    <span className="text-slate-300">{bank.latencyMs}ms</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Volume:</span>
                    <span className="text-slate-300">{bank.volumeTps} TPS</span>
                  </div>
                </div>

                {isDegraded && (
                  <button
                    onClick={onNavigateToIncidents}
                    className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition flex items-center justify-center space-x-1"
                  >
                    <span>Investigate Incident</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Acquiring Routes Topology Ribbon */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Acquiring Routes & Gateways Status
            </h3>
          </div>
          <button
            onClick={onNavigateToRoutes}
            className="text-xs font-mono text-indigo-400 hover:text-indigo-300 underline"
          >
            Manage Route Weights →
          </button>
        </div>

        <div className="space-y-2.5">
          {routes.map((route) => {
            const isHealthy = route.status === 'HEALTHY';
            return (
              <div
                key={route.id}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-3">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isHealthy ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <div>
                    <span className="font-bold text-white">{route.routeName}</span>
                    <span className="text-slate-400 block text-[11px] font-mono">
                      {route.provider} • {route.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-6 text-right font-mono">
                  <div>
                    <span className="text-[10px] text-slate-500 block">SUCCESS RATE</span>
                    <span
                      className={`font-bold ${
                        isHealthy ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {(route.successRate != null ? (route.successRate * 100).toFixed(1) : '94.0')}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">LATENCY</span>
                    <span className="text-slate-300">{route.latencyMs}ms</span>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                      isHealthy
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {route.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
