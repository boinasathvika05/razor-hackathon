import React, { useState, useEffect } from 'react';
import {
  InfrastructureHealthState,
  TimeWindow,
  BankDegradationAnomaly,
} from '../types/index.js';
import {
  fetchInfrastructureHealth,
  injectInfrastructureIncident,
} from '../lib/api.js';
import {
  Activity,
  AlertTriangle,
  Server,
  Zap,
  TrendingDown,
  Clock,
  ShieldAlert,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Cpu,
  Layers,
} from 'lucide-react';

interface InfrastructureDoctorViewProps {
  onOpenIncidentCommander?: () => void;
}

export const InfrastructureDoctorView: React.FC<InfrastructureDoctorViewProps> = ({
  onOpenIncidentCommander,
}) => {
  const [health, setHealth] = useState<InfrastructureHealthState | null>(null);
  const [activeWindow, setActiveWindow] = useState<TimeWindow>('5m');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isInjecting, setIsInjecting] = useState<boolean>(false);
  const [notification, setNotification] = useState<string | null>(null);

  const loadHealth = async () => {
    try {
      const data = await fetchInfrastructureHealth();
      setHealth(data);
    } catch (err) {
      console.error('Failed to fetch infrastructure health', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
    const interval = setInterval(loadHealth, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleInjectAnomaly = async () => {
    setIsInjecting(true);
    try {
      await injectInfrastructureIncident('HDFC Bank Ltd.');
      await loadHealth();
      setNotification('Bank degradation anomaly injected! Success rate dropped to 81.4%.');
      setTimeout(() => setNotification(null), 8000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsInjecting(false);
    }
  };

  if (isLoading || !health) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-800 rounded w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-900 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const currentMetric = health.timeWindows[activeWindow];
  const activeAnomalies = health.activeAnomalies || [];
  const hasActiveAnomaly = activeAnomalies.length > 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-blue-400" />
            Infrastructure Doctor
            <span className="text-xs font-mono uppercase px-2.5 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800/60">
              Live Network Telemetry
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time multi-window monitoring across banking gateways, acquiring switches, and UPI CBS protocols
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Time Window Tabs */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            {(['1m', '5m', '15m', '1h'] as TimeWindow[]).map((win) => (
              <button
                key={win}
                onClick={() => setActiveWindow(win)}
                className={`px-2.5 py-1 rounded font-mono font-bold transition ${
                  activeWindow === win
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {win}
              </button>
            ))}
          </div>

          {/* Inject Bank Anomaly Button */}
          <button
            onClick={handleInjectAnomaly}
            disabled={isInjecting || hasActiveAnomaly}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 border ${
              hasActiveAnomaly
                ? 'bg-rose-950 text-rose-300 border-rose-800 cursor-not-allowed'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-800/50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{hasActiveAnomaly ? 'Anomaly Active' : 'Simulate Bank Degradation'}</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-3.5 rounded-lg bg-amber-950/80 border border-amber-700 text-amber-200 text-xs flex items-center justify-between shadow-lg">
          <span>{notification}</span>
          {onOpenIncidentCommander && (
            <button
              onClick={onOpenIncidentCommander}
              className="text-xs font-bold underline hover:text-white"
            >
              Open Incident Commander →
            </button>
          )}
        </div>
      )}

      {/* Active Anomaly Diagnostic Banner if present */}
      {hasActiveAnomaly && (
        <div className="p-5 rounded-xl bg-gradient-to-r from-rose-950/80 via-slate-900 to-slate-900 border border-rose-600 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-rose-900/60 border border-rose-600 text-rose-200 animate-pulse">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">
                  REAL-TIME ANOMALY DETECTED
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {activeAnomalies[0].bank} Degradation & Timeout Spike
                </h3>
              </div>
            </div>

            {onOpenIncidentCommander && (
              <button
                onClick={onOpenIncidentCommander}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 flex items-center space-x-2"
              >
                <span>Launch AI Incident Commander</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-900/60">
              <span className="text-slate-400">Success Rate:</span>
              <div className="text-base font-mono font-bold text-rose-300 mt-1">
                94.2% → {(activeAnomalies[0]?.successRateCurrent != null ? (activeAnomalies[0].successRateCurrent * 100).toFixed(1) : '81.4')}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-900/60">
              <span className="text-slate-400">Timeout Rate:</span>
              <div className="text-base font-mono font-bold text-rose-300 mt-1">
                2.1% → {(activeAnomalies[0]?.timeoutRateCurrent != null ? (activeAnomalies[0].timeoutRateCurrent * 100).toFixed(1) : '18.0')}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-900/60">
              <span className="text-slate-400">Avg CBS Latency:</span>
              <div className="text-base font-mono font-bold text-rose-300 mt-1">
                145ms → {activeAnomalies[0]?.latencyCurrentMs ?? 340}ms
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-900/60">
              <span className="text-slate-400">Confidence:</span>
              <div className="text-base font-mono font-bold text-emerald-300 mt-1">
                {(activeAnomalies[0]?.confidence != null ? (activeAnomalies[0].confidence * 100).toFixed(0) : '92')}% Certainty
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300">
            <strong className="text-rose-300">Candidate Root Cause:</strong>{' '}
            {activeAnomalies[0]?.rootCauseCandidate || 'CBS Core Banking Host Switch Timeout Spike'}
          </p>
        </div>
      )}

      {/* 4 Core Rolling Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Rolling Success Rate ({activeWindow})</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {(currentMetric?.successRate != null ? (currentMetric.successRate * 100).toFixed(1) : '94.2')}%
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full ${
                (currentMetric?.successRate ?? 0.94) > 0.9 ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${(currentMetric?.successRate ?? 0.94) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Timeout Rate ({activeWindow})</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {(currentMetric?.timeoutRate != null ? (currentMetric.timeoutRate * 100).toFixed(1) : '2.1')}%
          </div>
          <p className="text-[11px] text-slate-500">Benchmark tolerance: &lt; 2.5%</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Average Latency ({activeWindow})</span>
            <Zap className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {currentMetric?.avgLatencyMs ?? 155}ms
          </div>
          <p className="text-[11px] text-slate-500">Target p95 SLA: 250ms</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sampled Volume ({activeWindow})</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white">
            {(currentMetric?.volume ?? 1940).toLocaleString('en-IN')} txns
          </div>
          <p className="text-[11px] text-slate-500">Live synthetic event stream</p>
        </div>
      </div>

      {/* Route & Provider Telemetry Breakdown */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-400" />
            Acquiring Switches & Bank Gateway Routes
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Updated live every 6s
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Route / Switch</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Bank</th>
                <th className="px-4 py-3">Success Rate</th>
                <th className="px-4 py-3">Avg Latency</th>
                <th className="px-4 py-3">Composite Score</th>
                <th className="px-4 py-3">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {(health.routePerformance || []).map((route: any) => {
                const isHealthy = route.status === 'HEALTHY';
                const score = route.compositeScore ?? route.reliabilityScore ?? (route.successRate ? route.successRate * 0.98 : 0.94);
                return (
                  <tr key={route.id} className="hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 font-semibold text-slate-100">{route.name || route.routeName || 'Switch Gateway'}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{route.method || route.paymentMethod || 'UPI'}</td>
                    <td className="px-4 py-3 text-slate-400">{route.bank || route.provider || 'Core Switch'}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-200">
                      {(route.successRate != null ? (route.successRate * 100).toFixed(1) : '94.0')}%
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">{route.latencyMs ?? 140}ms</td>
                    <td className="px-4 py-3 font-mono font-bold text-blue-400">
                      {score.toFixed(3)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isHealthy
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800 animate-pulse'
                        }`}
                      >
                        {route.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
