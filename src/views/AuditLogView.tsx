import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Filter,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertTriangle,
  FileCode2,
} from 'lucide-react';
import { AuditEvent } from '../types/index.js';
import { fetchAuditEvents } from '../lib/api.js';

export const AuditLogView: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [search, setSearch] = useState<string>('');
  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);

  const loadAudit = async () => {
    try {
      const data = await fetchAuditEvents();
      setEvents(data);
    } catch (err) {
      console.error('Failed to load audit events', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, []);

  const filtered = events.filter((evt) => {
    if (agentFilter !== 'ALL' && evt.agent !== agentFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTxn = evt.transactionId?.toLowerCase().includes(q);
      const matchAction = evt.action?.toLowerCase().includes(q);
      const matchDetails = JSON.stringify(evt.details || {}).toLowerCase().includes(q);
      if (!matchTxn && !matchAction && !matchDetails) return false;
    }
    return true;
  });

  return (
    <div id="audit-log-view" className="space-y-6 select-none">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white tracking-tight">Autonomous Multi-Agent Audit Log</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
              Immutable Trace Log
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Chronological audit trail of all AI diagnostic inferences, safety verifications, and autonomous recovery executions
          </p>
        </div>

        <button
          onClick={loadAudit}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Refresh Trace</span>
        </button>
      </div>

      {/* 2. Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 bg-slate-900 border border-slate-800 rounded-2xl">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by transaction ID, agent action, error description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition font-mono"
          >
            <option value="ALL">All Agents</option>
            <option value="FailureDetective">Failure Detective</option>
            <option value="IntentGuardian">Intent Guardian</option>
            <option value="RecoveryStrategist">Recovery Strategist</option>
            <option value="RouteOptimizer">Route Optimizer</option>
            <option value="SafetyEngine">Safety & Decision Engine</option>
            <option value="IncidentCommander">Incident Commander</option>
          </select>
        </div>
      </div>

      {/* 3. Event List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-white text-sm">Recorded Telemetry Events</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {filtered.length} of {events.length} Events
          </span>
        </div>

        <div className="space-y-2.5">
          {filtered.map((evt) => (
            <div
              key={evt.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 hover:border-slate-700 transition"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {evt.agent}
                  </span>
                  <span className="font-mono font-bold text-xs text-white">{evt.action}</span>
                  {evt.transactionId && (
                    <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.2 rounded border border-slate-800">
                      {evt.transactionId}
                    </span>
                  )}
                </div>

                <span className="text-[10px] font-mono text-slate-500">
                  {new Date(evt.timestamp).toLocaleTimeString()}
                </span>
              </div>

              {evt.details && (
                <div className="p-2.5 rounded-lg bg-[#080c14] border border-slate-850 font-mono text-[11px] text-slate-300 overflow-x-auto">
                  {typeof evt.details === 'string' ? evt.details : JSON.stringify(evt.details)}
                </div>
              )}
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">
              No audit records found matching the active filter criteria.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
