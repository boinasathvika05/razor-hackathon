import React, { useState, useEffect } from 'react';
import {
  fetchInfrastructureSandboxState,
  updateSandboxRoutingWeights,
} from '../lib/api.js';
import {
  SimulatedRoute,
  RoutingWeights,
} from '../types/index.js';
import {
  Network,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Server,
  Zap,
  TrendingUp,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export const PaymentRoutesView: React.FC = () => {
  const [routes, setRoutes] = useState<SimulatedRoute[]>([]);
  const [weights, setWeights] = useState<RoutingWeights>({
    successRateWeight: 0.45,
    availabilityWeight: 0.25,
    latencyWeight: 0.2,
    reliabilityWeight: 0.1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadRoutes = async () => {
    try {
      const data = await fetchInfrastructureSandboxState();
      setRoutes(data.routes || []);
      if (data.routingWeights) setWeights(data.routingWeights);
    } catch (err) {
      console.error('Failed to load routing topology', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const handleSaveWeights = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      await updateSandboxRoutingWeights(weights);
      setSaveMessage('Routing weights dynamically updated across all acquiring switches!');
      await loadRoutes();
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err: any) {
      setSaveMessage(`Error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="payment-routes-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Network className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wide">
              SMART ROUTING & TOPOLOGY
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Dynamic Route Scoring Engine & Acquirer Weight Topology
          </h2>
          <p className="text-xs text-slate-400">
            Tune scoring multipliers to penalize degraded rails and steer transactions to high-performance pipes.
          </p>
        </div>

        <button
          onClick={loadRoutes}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Routes</span>
        </button>
      </div>

      {saveMessage && (
        <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="font-mono">{saveMessage}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400">WEIGHTS PROPAGATED</span>
        </div>
      )}

      {/* 2. Dynamic Weight Tuning Sliders */}
      <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Sliders className="w-4 h-4" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Route Scoring Multipliers
            </h3>
          </div>
          <button
            onClick={handleSaveWeights}
            disabled={isSaving}
            className="flex items-center space-x-2 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin' : ''}`} />
            <span>{isSaving ? 'Saving...' : 'Apply Scoring Weights'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Success Rate Weight */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Success Rate</span>
              <span className="font-mono text-indigo-400 font-bold">
                {(weights.successRateWeight * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={weights.successRateWeight}
              onChange={(e) =>
                setWeights({ ...weights, successRateWeight: parseFloat(e.target.value) })
              }
              className="w-full accent-indigo-500"
            />
            <span className="text-[10px] text-slate-500 block">Historical SR influence</span>
          </div>

          {/* Availability Weight */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Availability</span>
              <span className="font-mono text-emerald-400 font-bold">
                {(weights.availabilityWeight * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={weights.availabilityWeight}
              onChange={(e) =>
                setWeights({ ...weights, availabilityWeight: parseFloat(e.target.value) })
              }
              className="w-full accent-emerald-500"
            />
            <span className="text-[10px] text-slate-500 block">Uptime & health telemetry</span>
          </div>

          {/* Latency Weight */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Latency Penalty</span>
              <span className="font-mono text-amber-400 font-bold">
                {(weights.latencyWeight * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={weights.latencyWeight}
              onChange={(e) =>
                setWeights({ ...weights, latencyWeight: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-500"
            />
            <span className="text-[10px] text-slate-500 block">Penalize slow hops</span>
          </div>

          {/* Reliability Weight */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Reliability SLA</span>
              <span className="font-mono text-blue-400 font-bold">
                {(weights.reliabilityWeight * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={weights.reliabilityWeight}
              onChange={(e) =>
                setWeights({ ...weights, reliabilityWeight: parseFloat(e.target.value) })
              }
              className="w-full accent-blue-500"
            />
            <span className="text-[10px] text-slate-500 block">Contractual SLA priority</span>
          </div>
        </div>
      </div>

      {/* 3. Route Topology Ranking List */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white tracking-wide">
            Acquiring Pipe Directory & Dynamic Routing Scores
          </h3>
          <span className="text-[10px] font-mono text-slate-400">
            {routes.length} Active Rails
          </span>
        </div>

        <div className="space-y-3">
          {routes.map((route) => {
            const isHealthy = route.status === 'HEALTHY';
            return (
              <div
                key={route.id}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center space-x-3">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      isHealthy ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-sm">{route.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-900 text-slate-300 border border-slate-800">
                        {route.method}
                      </span>
                    </div>
                    <span className="text-slate-400 text-[11px] font-mono">
                      Provider: {route.providerId} • ID: {route.id}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-6 font-mono text-right">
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
                    <span className="text-[10px] text-slate-500 block">AVG LATENCY</span>
                    <span className="text-slate-300">{route.avgLatencyMs}ms</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">WEIGHT MULTIPLIER</span>
                    <span className="text-indigo-300 font-bold">{route.weight}x</span>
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
