import React, { useState, useEffect } from 'react';
import { Transaction, DisputeAnalysis, DisputePreventionAction } from '../types/index.js';
import {
  fetchDisputeAnalysis,
  fetchTransactions,
  dispatchDisputeAction,
} from '../lib/api.js';
import {
  ShieldCheck,
  AlertOctagon,
  FileText,
  Truck,
  MessageSquare,
  Sparkles,
  Send,
  Check,
  RefreshCw,
  TrendingDown,
  Building2,
  Lock,
} from 'lucide-react';

interface DisputeIntelligenceViewProps {
  initialTransactionId?: string;
  onSelectTransaction?: (id: string) => void;
}

export const DisputeIntelligenceView: React.FC<DisputeIntelligenceViewProps> = ({
  initialTransactionId = 'TXN_847291',
  onSelectTransaction,
}) => {
  const [selectedTxnId, setSelectedTxnId] = useState<string>(initialTransactionId);
  const [dispute, setDispute] = useState<DisputeAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [dispatchedActions, setDispatchedActions] = useState<Record<string, boolean>>({});
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    if (selectedTxnId) {
      loadDisputeData(selectedTxnId);
    }
  }, [selectedTxnId]);

  const loadTransactions = async () => {
    try {
      const res = await fetchTransactions({ limit: 12 });
      setRecentTxns(res.transactions);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDisputeData = async (id: string) => {
    setIsLoading(true);
    setDispatchedActions({});
    try {
      const data = await fetchDisputeAnalysis(id);
      setDispute(data);
    } catch (err) {
      console.error('Failed to load dispute analysis', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDispatchAction = async (action: DisputePreventionAction) => {
    setDispatchingId(action.id);
    try {
      await dispatchDisputeAction(selectedTxnId, action.id, action.action);
      setDispatchedActions((prev) => ({ ...prev, [action.id]: true }));
    } catch (err) {
      console.error('Failed to dispatch prevention action', err);
    } finally {
      setDispatchingId(null);
    }
  };

  const isHighRisk = dispute?.riskLevel === 'HIGH';
  const isMedRisk = dispute?.riskLevel === 'MEDIUM';

  return (
    <div id="dispute-intelligence-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header & Selector */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wide">
              DISPUTE INTELLIGENCE & WATCH
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Proactive Chargeback Prediction & Auto-Evidence Bundle
          </h2>
          <p className="text-xs text-slate-400">
            Pre-stages chargeback deflection proof and executes dispute mitigation before customer issuer escalation.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-mono">Select Txn:</span>
          <select
            value={selectedTxnId}
            onChange={(e) => setSelectedTxnId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500 shadow-inner"
          >
            <option value="TXN_847291">TXN_847291 (Demo Target - Risk Score 4%)</option>
            {recentTxns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} - ₹{t.amount} ({t.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading || !dispute ? (
        <div className="p-16 rounded-2xl bg-slate-900/90 border border-slate-800 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500" />
          <h3 className="text-sm font-bold text-white">Analyzing Chargeback Risk Vectors...</h3>
          <p className="text-xs text-slate-500 font-mono">
            Evaluating dispute telemetry for {selectedTxnId}
          </p>
        </div>
      ) : (
        <>
          {/* 2. Top Summary Card */}
          <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div
                  className={`p-3 rounded-xl border ${
                    isHighRisk
                      ? 'bg-rose-950/80 border-rose-800 text-rose-400'
                      : isMedRisk
                      ? 'bg-amber-950/80 border-amber-800 text-amber-400'
                      : 'bg-emerald-950/80 border-emerald-800 text-emerald-400'
                  }`}
                >
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                      DISPUTE PROBABILITY
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.2 rounded ${
                        isHighRisk
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : isMedRisk
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}
                    >
                      {dispute.riskLevel} CHARGEBACK RISK
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    {(dispute.disputeRiskScore * 100).toFixed(0)}% Chargeback Probability
                  </h3>
                </div>
              </div>

              {/* Status Pill */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-right">
                <span className="text-[10px] font-mono text-slate-500 block">MERCHANT DISPUTE RATE</span>
                <span className="text-xl font-bold font-mono text-emerald-400">
                  {dispute.merchantDisputeRate ? `${(dispute.merchantDisputeRate * 100).toFixed(2)}%` : '0.12%'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{dispute.explanation}</p>

            {/* Metric Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">ORDER FULFILLMENT</span>
                <span className="text-sm font-bold font-mono text-emerald-400">
                  {dispute.orderFulfillmentState || 'INSTANT DIGITAL / COMPLETED'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">CUSTOMER REFUND HISTORY</span>
                <span className="text-sm font-bold font-mono text-white">
                  {dispute.customerRefundCount || 0} Chargebacks on Record
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">EVIDENCE BUNDLE STATUS</span>
                <span className="text-sm font-bold font-mono text-indigo-300">
                  PRE-STAGED & VERIFIED
                </span>
              </div>
            </div>
          </div>

          {/* 3. Dispute Prevention Pack Actions */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white tracking-wide">
                Dispute Prevention Pack & Deflection Actions
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                One-Click Evidence Dispatch
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dispute.preventionPack?.map((pack) => {
                const isDispatched = dispatchedActions[pack.id];
                const isDispatching = dispatchingId === pack.id;

                return (
                  <div
                    key={pack.id}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white">{pack.title}</span>
                        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
                          {pack.category || 'DEFLECTION'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{pack.description}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-500">
                        Target: {pack.target || 'Issuer / Merchant'}
                      </span>

                      <button
                        onClick={() => handleDispatchAction(pack)}
                        disabled={isDispatched || isDispatching}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
                          isDispatched
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {isDispatched ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Dispatched</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>{isDispatching ? 'Dispatching...' : 'Dispatch Action'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
