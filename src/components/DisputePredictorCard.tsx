import React, { useState } from 'react';
import { DisputeAnalysis, DisputePreventionAction } from '../types/index.js';
import { dispatchDisputeAction } from '../lib/api.js';
import {
  AlertOctagon,
  ShieldCheck,
  Send,
  FileText,
  Truck,
  MessageSquare,
  Sparkles,
  Check,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface DisputePredictorCardProps {
  dispute: DisputeAnalysis;
  transactionId: string;
  isLoading?: boolean;
}

export const DisputePredictorCard: React.FC<DisputePredictorCardProps> = ({
  dispute,
  transactionId,
  isLoading,
}) => {
  const [dispatchedActions, setDispatchedActions] = useState<Record<string, boolean>>({});
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 animate-pulse space-y-4">
        <div className="h-6 bg-slate-800 rounded w-1/3"></div>
        <div className="h-20 bg-slate-800 rounded"></div>
      </div>
    );
  }

  const {
    disputeRiskScore,
    riskLevel,
    signals,
    preventionPack,
    explanation,
    merchantDisputeRate,
    customerRefundCount,
    orderFulfillmentState,
  } = dispute;

  const isHighRisk = riskLevel === 'HIGH';
  const isMedRisk = riskLevel === 'MEDIUM';

  const handleDispatchAction = async (action: DisputePreventionAction) => {
    setDispatchingId(action.id);
    try {
      await dispatchDisputeAction(transactionId, action.id, action.action);
      setDispatchedActions((prev) => ({ ...prev, [action.id]: true }));
    } catch (err) {
      console.error('Failed to dispatch prevention action', err);
    } finally {
      setDispatchingId(null);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div
            className={`p-2 rounded-lg border ${
              isHighRisk
                ? 'bg-rose-950/80 border-rose-800/60 text-rose-400'
                : isMedRisk
                ? 'bg-amber-950/80 border-amber-800/60 text-amber-400'
                : 'bg-emerald-950/80 border-emerald-800/60 text-emerald-400'
            }`}
          >
            <AlertOctagon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Dispute & Chargeback Predictor
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800/50">
                Post-Payment Risk Mitigation
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Predicts potential chargeback propensity on successful payments & deploys proactive resolution packs
            </p>
          </div>
        </div>

        {/* Dispute Score Pill */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400">Dispute Probability:</span>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-bold font-mono uppercase border ${
              isHighRisk
                ? 'bg-rose-950 text-rose-300 border-rose-700'
                : isMedRisk
                ? 'bg-amber-950 text-amber-300 border-amber-700'
                : 'bg-emerald-950 text-emerald-300 border-emerald-700'
            }`}
          >
            {disputeRiskScore}% ({riskLevel} RISK)
          </span>
        </div>
      </div>

      {/* Signals and Context Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Fulfillment State */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Fulfillment State</div>
          <div className="text-sm font-bold text-slate-200 font-mono">{orderFulfillmentState}</div>
          <div className="text-[11px] text-slate-500">
            {orderFulfillmentState === 'UNAVAILABLE' ? 'Consignment tracking pending' : 'Tracking verified'}
          </div>
        </div>

        {/* Prior Refund Frequency */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Customer Refund History</div>
          <div className="text-sm font-bold text-slate-200 font-mono">{customerRefundCount} Requests (90d)</div>
          <div className="text-[11px] text-slate-500">
            {customerRefundCount > 1 ? 'Elevated prior chargeback affinity' : 'Normal buyer profile'}
          </div>
        </div>

        {/* Merchant Dispute Baseline */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
          <div className="text-[11px] text-slate-400 uppercase font-semibold">Merchant Dispute Rate</div>
          <div className="text-sm font-bold text-slate-200 font-mono">{merchantDisputeRate}%</div>
          <div className="text-[11px] text-slate-500">Industry benchmark: &lt;0.50%</div>
        </div>
      </div>

      {/* Signal Triggers */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Dispute Propensity Signals
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {signals.map((sig, i) => (
            <div
              key={i}
              className={`p-3 rounded-lg border text-xs flex items-start space-x-2.5 ${
                sig.detected
                  ? 'bg-rose-950/20 border-rose-900/50 text-rose-200'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                  sig.detected ? 'bg-rose-500 ring-2 ring-rose-500/30' : 'bg-slate-600'
                }`}
              />
              <div>
                <span className="font-bold text-slate-200">{sig.name}</span>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{sig.details}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actionable Prevention Pack */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            AI Dispute Prevention Pack (Actionable Mitigations)
          </h4>
          <span className="text-[11px] font-mono text-slate-400">
            Click to dispatch proactive guardrails
          </span>
        </div>

        <div className="space-y-2">
          {preventionPack.map((action) => {
            const isDone = dispatchedActions[action.id];
            const isBusy = dispatchingId === action.id;

            return (
              <div
                key={action.id}
                className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-purple-900/60 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-xs text-slate-100">{action.action}</span>
                    {action.recommended && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-purple-950 text-purple-300 border border-purple-800/60">
                        RECOMMENDED
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    <strong className="text-slate-300">Impact:</strong> {action.impact} •{' '}
                    <strong className="text-slate-300">Reason:</strong> {action.reason}
                  </p>
                </div>

                <button
                  onClick={() => handleDispatchAction(action)}
                  disabled={isDone || isBusy}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center justify-center space-x-1.5 transition ${
                    isDone
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/80 cursor-default'
                      : 'bg-purple-600 hover:bg-purple-500 text-white shadow-sm shadow-purple-600/30'
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isDone ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Dispatched</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Dispatch Action</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Summary Footnote */}
      <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans">
        <span className="font-bold text-purple-400 uppercase tracking-wider text-[10px] mr-2">
          Predictor Rationale:
        </span>
        {explanation}
      </div>
    </div>
  );
};
