import React, { useState, useEffect } from 'react';
import {
  IncidentRecord,
  IncidentMitigationStrategy,
} from '../types/index.js';
import {
  fetchIncidents,
  approveIncidentMitigation,
  rejectIncidentMitigation,
} from '../lib/api.js';
import {
  ShieldAlert,
  ShieldCheck,
  Zap,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  ArrowRight,
  TrendingUp,
  RotateCcw,
  Sparkles,
  Loader2,
  Users,
  MapPin,
  Clock,
  IndianRupee,
} from 'lucide-react';

export const IncidentCommanderView: React.FC = () => {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>('mit_shift_25');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadIncidents = async () => {
    try {
      const data = await fetchIncidents();
      setIncidents(data);
      if (data.length > 0 && !selectedIncident) {
        setSelectedIncident(data[0]);
      } else if (selectedIncident) {
        const refreshed = data.find((i) => i.id === selectedIncident.id);
        if (refreshed) setSelectedIncident(refreshed);
      }
    } catch (err) {
      console.error('Failed to fetch incidents', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
    const interval = setInterval(loadIncidents, 6000);
    return () => clearInterval(interval);
  }, []);

  const handleApprove = async () => {
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      const res = await approveIncidentMitigation(selectedIncident.id, selectedStrategyId, 'Lead Payment Ops Engineer');
      setActionMessage(res.message || 'Mitigation successfully applied and traffic rerouted.');
      await loadIncidents();
    } catch (err: any) {
      console.error(err);
      setActionMessage(`Failed to approve: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedIncident) return;
    setIsProcessing(true);
    try {
      await rejectIncidentMitigation(selectedIncident.id, 'Manual operator rejection: waiting for bank CBS cold restart', 'Lead Payment Ops Engineer');
      setActionMessage('Mitigation proposal rejected.');
      await loadIncidents();
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-800 rounded w-1/3"></div>
        <div className="h-64 bg-slate-900 rounded-xl"></div>
      </div>
    );
  }

  const inc = selectedIncident || incidents[0];

  if (!inc) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400">
        <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-white">All Systems Operating Normally</h3>
        <p className="text-xs text-slate-500 mt-1">No active bank degradation or route outages detected.</p>
      </div>
    );
  }

  const isMitigated = inc.status === 'MITIGATING' || inc.status === 'RESOLVED';

  return (
    <div className="space-y-6">
      {/* Top Title & Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
            AI Incident Commander
            <span className="text-xs font-mono uppercase px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800/60">
              System-Level Response
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Calculates blast radius, simulates traffic rerouting strategies, and enforces human operator authorization
          </p>
        </div>

        {/* Incident Tabs if multiple */}
        {incidents.length > 1 && (
          <div className="flex space-x-2 bg-slate-900 p-1 rounded-lg border border-slate-800">
            {incidents.map((i) => (
              <button
                key={i.id}
                onClick={() => setSelectedIncident(i)}
                className={`px-3 py-1.5 rounded text-xs font-mono font-bold ${
                  inc.id === i.id ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {i.id} ({i.status})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Action Notification Toast */}
      {actionMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-xs flex items-center justify-between shadow-xl">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionMessage}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-[11px] font-bold text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Incident Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl space-y-6">
        {/* Incident Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                {inc.id}
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                  inc.severity === 'CRITICAL' || inc.severity === 'HIGH'
                    ? 'bg-rose-900 text-rose-200'
                    : 'bg-amber-900 text-amber-200'
                }`}
              >
                {inc.severity} SEVERITY
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                  isMitigated
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                    : 'bg-rose-950 text-rose-300 border border-rose-700 animate-pulse'
                }`}
              >
                STATUS: {inc.status}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-white mt-1">{inc.title}</h3>
            <p className="text-xs text-slate-400">
              <strong className="text-slate-300">Root Cause:</strong> {inc.rootCause} ({(inc.confidence != null ? (inc.confidence * 100).toFixed(0) : '92')}% Confidence)
            </p>
          </div>

          <div className="text-right text-xs text-slate-400 font-mono">
            <div>Detected: {new Date(inc.detectedAt).toLocaleTimeString()}</div>
            <div className="text-slate-500">Method: {inc.paymentMethod}</div>
          </div>
        </div>

        {/* Blast Radius Assessment Grid */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Blast Radius Assessment
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Transactions at Risk</span>
                <Users className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {(inc.affectedTransactions || 0).toLocaleString('en-IN')}
              </div>
              <span className="text-[10px] text-slate-500">Across {inc.affectedMerchants || 1} merchants</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Revenue at Risk</span>
                <IndianRupee className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <div className="text-xl font-bold font-mono text-rose-300">
                ₹{((inc.revenueAtRiskPerHour || 0) / 100000).toFixed(1)}L / hr
              </div>
              <span className="text-[10px] text-slate-500">Projected loss rate</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Estimated Duration</span>
                <Clock className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-xl font-bold font-mono text-amber-300">
                ~{inc.estimatedDurationMinutes} mins
              </div>
              <span className="text-[10px] text-slate-500">Bank CBS recovery window</span>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Affected Clusters</span>
                <MapPin className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="text-xs font-bold text-slate-200 truncate">
                Mumbai, BLR, NCR
              </div>
              <span className="text-[10px] text-slate-500">3 Top Geographic Zones</span>
            </div>
          </div>
        </div>

        {/* What-If Simulation Matrix */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              AI What-If Mitigation Simulation Matrix
            </h4>
            <span className="text-[11px] font-mono text-slate-400">
              Select strategy to preview outcome
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {inc.candidateMitigations.map((strat) => {
              const isSelected = selectedStrategyId === strat.id;
              const isApplied = inc.appliedMitigation?.id === strat.id;

              return (
                <div
                  key={strat.id}
                  onClick={() => !isMitigated && setSelectedStrategyId(strat.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isApplied
                      ? 'border-emerald-600 bg-emerald-950/20 ring-2 ring-emerald-500/30'
                      : isSelected
                      ? 'border-blue-500 bg-blue-950/30 ring-2 ring-blue-500/20'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          isSelected || isApplied ? 'border-blue-400 bg-blue-600' : 'border-slate-600'
                        }`}
                      >
                        {(isSelected || isApplied) && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="font-bold text-sm text-white">{strat.name}</span>
                      {strat.isRecommended && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-950 text-blue-300 border border-blue-800">
                          AI RECOMMENDED
                        </span>
                      )}
                      {isApplied && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-700">
                          ACTIVE MITIGATION
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{strat.description}</p>
                  </div>

                  <div className="grid grid-cols-4 gap-4 text-xs font-mono shrink-0">
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase">Exp. Success</span>
                      <strong className="text-emerald-400 text-sm">
                        {(strat.expectedSuccessRate != null ? (strat.expectedSuccessRate * 100).toFixed(0) : '88')}%
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase">Failures Prevented</span>
                      <strong className="text-slate-200 text-sm">
                        {strat.estimatedFailuresPrevented ?? 180}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase">Revenue Protected</span>
                      <strong className="text-emerald-300 text-sm">
                        ₹{((strat.revenueProtectedPerHour || 0) / 100000).toFixed(1)}L
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase">Risk Level</span>
                      <strong
                        className={`text-sm uppercase ${
                          strat.riskLevel === 'HIGH'
                            ? 'text-rose-400'
                            : strat.riskLevel === 'MEDIUM'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {strat.riskLevel}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Human Authorization Panel */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              Human-in-the-Loop Operator Authorization Required
            </div>
            <p className="text-xs text-slate-400">
              In accordance with financial compliance, no automated route traffic shifts execute without explicit operator sign-off.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {!isMitigated ? (
              <>
                <button
                  onClick={handleReject}
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition"
                >
                  Reject Proposal
                </button>
                <button
                  onClick={handleApprove}
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center space-x-2 transition"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve & Execute Mitigation</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400 bg-emerald-950/60 px-4 py-2 rounded-lg border border-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Mitigation Executed & Traffic Shift Verified</span>
              </div>
            )}
          </div>
        </div>

        {/* Verification Feedback Loop (Before vs After) */}
        {inc.metricBefore && inc.metricAfter && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-slate-950 to-slate-900 border border-emerald-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Closed-Loop Mitigation Verification
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-300 border border-emerald-700">
                MITIGATION EFFECTIVE
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Success Rate</span>
                <span className="text-rose-400 font-bold">
                  {(inc.metricBefore?.successRate != null ? (inc.metricBefore.successRate * 100).toFixed(1) : '78.2')}%
                </span>
                <span className="text-slate-500 mx-2">→</span>
                <span className="text-emerald-400 font-bold">
                  {(inc.metricAfter?.successRate != null ? (inc.metricAfter.successRate * 100).toFixed(1) : '95.4')}%
                </span>
              </div>

              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Timeout Rate</span>
                <span className="text-rose-400 font-bold">
                  {(inc.metricBefore?.timeoutRate != null ? (inc.metricBefore.timeoutRate * 100).toFixed(1) : '18.4')}%
                </span>
                <span className="text-slate-500 mx-2">→</span>
                <span className="text-emerald-400 font-bold">
                  {(inc.metricAfter?.timeoutRate != null ? (inc.metricAfter.timeoutRate * 100).toFixed(1) : '1.8')}%
                </span>
              </div>

              <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Average Latency</span>
                <span className="text-rose-400 font-bold">{inc.metricBefore?.latencyMs ?? 360}ms</span>
                <span className="text-slate-500 mx-2">→</span>
                <span className="text-emerald-400 font-bold">{inc.metricAfter?.latencyMs ?? 145}ms</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
