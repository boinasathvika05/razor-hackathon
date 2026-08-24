import React, { useState, useEffect } from 'react';
import { AuditEvent } from '../types/index.js';
import { fetchAuditEvents } from '../lib/api.js';
import {
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  FileText,
  UserCheck,
  Zap,
  CheckCircle2,
} from 'lucide-react';

export const AuditView: React.FC = () => {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [searchTxn, setSearchTxn] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAuditEvents(searchTxn || undefined);
      setEvents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [searchTxn]);

  return (
    <div id="audit-trail-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Compliance & Governance Audit Trail</h2>
            <span className="text-[10px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded uppercase">
              Immutable Log
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Cryptographically structured event log of every autonomous agent decision, guardrail check, and operator override.
          </p>
        </div>

        <button
          onClick={loadEvents}
          disabled={isLoading}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Audit Trail</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Filter by Transaction ID (e.g. TXN_847291)..."
            value={searchTxn}
            onChange={(e) => setSearchTxn(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="text-xs text-slate-400">
          Showing <span className="font-semibold text-white">{events.length}</span> verified audit records
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-4">Agent / Operator</th>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Description & Metadata</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    <span>Loading audit records...</span>
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No audit records match the query.
                  </td>
                </tr>
              ) : (
                events.map((ev) => {
                  const isOverride = ev.eventType === 'HUMAN_OVERRIDE';
                  const isSuccess = ev.eventType === 'RECOVERY_SUCCESS';

                  return (
                    <tr key={ev.id} className="hover:bg-slate-800/40 transition font-mono">
                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        {new Date(ev.createdAt).toLocaleTimeString()}
                      </td>

                      <td className="py-3 px-4 font-bold text-white">{ev.transactionId}</td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isOverride
                              ? 'bg-purple-950 text-purple-300 border border-purple-800'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {ev.agent}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isSuccess
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : isOverride
                              ? 'bg-purple-950 text-purple-300 border border-purple-800'
                              : 'bg-blue-950 text-blue-300 border border-blue-800'
                          }`}
                        >
                          {ev.eventType}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-sans text-xs">
                        <div className="text-slate-200 font-medium">{ev.description}</div>
                        {ev.metadata && typeof ev.metadata === 'object' && Object.keys(ev.metadata).length > 0 && (
                          <div className="mt-1 font-mono text-[10px] text-slate-400 truncate max-w-lg">
                            {JSON.stringify(ev.metadata)}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
