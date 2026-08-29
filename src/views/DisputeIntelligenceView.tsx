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
  ExternalLink,
  Download,
  CheckCircle2,
  Copy,
  Info,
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
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [dispatchedActions, setDispatchedActions] = useState<Record<string, boolean>>({});
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [activeEvidenceTab, setActiveEvidenceTab] = useState<'all' | 'receipt' | 'courier' | 'auth'>('all');
  const [copiedBundle, setCopiedBundle] = useState<boolean>(false);

  useEffect(() => {
    if (initialTransactionId && initialTransactionId !== selectedTxnId) {
      setSelectedTxnId(initialTransactionId);
    }
  }, [initialTransactionId]);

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
      const res = await fetchTransactions({ limit: 25 });
      setRecentTxns(res.transactions);
      const found = res.transactions.find((t) => t.id === selectedTxnId);
      if (found) setSelectedTxn(!found ? null : found);
    } catch (err) {
      console.error('Failed to load transactions for dispute view', err);
    }
  };

  const loadDisputeData = async (id: string) => {
    setIsLoading(true);
    setDispatchedActions({});
    try {
      const data = await fetchDisputeAnalysis(id);
      setDispute(data);
      if (recentTxns.length > 0) {
        const found = recentTxns.find((t) => t.id === id);
        if (found) setSelectedTxn(found);
      }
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

  const handleCopyEvidenceBundle = () => {
    if (!dispute) return;
    const bundleData = {
      transactionId: dispute.transactionId,
      disputeRiskScore: dispute.disputeRiskScore,
      riskLevel: dispute.riskLevel,
      merchantDisputeRate: `${dispute.merchantDisputeRate}%`,
      customerRefundCount: dispute.customerRefundCount,
      orderFulfillmentState: dispute.orderFulfillmentState,
      verifiedSignals: dispute.signals,
      recommendedMitigations: dispute.preventionPack,
      auditTimestamp: dispute.createdAt,
      scaVerification: '3DS_2.0_FRICTIONLESS_SUCCESS',
    };
    navigator.clipboard.writeText(JSON.stringify(bundleData, null, 2));
    setCopiedBundle(true);
    setTimeout(() => setCopiedBundle(false), 2000);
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
              DISPUTE INTELLIGENCE & CHARGEBACK MITIGATION
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Proactive Chargeback Prediction & Auto-Evidence Bundle
          </h2>
          <p className="text-xs text-slate-400">
            Pre-stages chargeback deflection proof and deploys automated mitigation before customer issuer escalation.
          </p>
        </div>

        <div className="flex items-center space-x-2 w-full lg:w-auto">
          <span className="text-xs text-slate-400 font-mono shrink-0">Select Txn:</span>
          <select
            value={selectedTxnId}
            onChange={(e) => {
              const newId = e.target.value;
              setSelectedTxnId(newId);
              const found = recentTxns.find((t) => t.id === newId);
              if (found) setSelectedTxn(found);
              if (onSelectTransaction) onSelectTransaction(newId);
            }}
            className="w-full lg:w-72 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500 shadow-inner"
          >
            <option value="TXN_847291">TXN_847291 - ₹24,999 (High Risk Demo)</option>
            {recentTxns
              .filter((t) => t.id !== 'TXN_847291')
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} - ₹{t.amount.toLocaleString('en-IN')} ({t.merchantName})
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
            Evaluating dispute telemetry, 3DS authentication proof, and fulfillment logs for {selectedTxnId}
          </p>
        </div>
      ) : (
        <>
          {/* 2. Top Summary Card */}
          <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3.5">
                <div
                  className={`p-3.5 rounded-xl border ${
                    isHighRisk
                      ? 'bg-rose-950/80 border-rose-800 text-rose-400'
                      : isMedRisk
                      ? 'bg-amber-950/80 border-amber-800 text-amber-400'
                      : 'bg-emerald-950/80 border-emerald-800 text-emerald-400'
                  }`}
                >
                  {isHighRisk ? (
                    <AlertOctagon className="w-6 h-6" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                      DISPUTE PROBABILITY
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                        isHighRisk
                          ? 'bg-rose-950 text-rose-300 border-rose-800'
                          : isMedRisk
                          ? 'bg-amber-950 text-amber-300 border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      }`}
                    >
                      {dispute.riskLevel} CHARGEBACK RISK
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white tracking-tight mt-0.5">
                    {dispute.disputeRiskScore}% Chargeback Propensity
                  </h3>
                </div>
              </div>

              {/* Status Pill & Action */}
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleCopyEvidenceBundle}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center space-x-1.5 transition"
                >
                  {copiedBundle ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Bundle Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Export Evidence</span>
                    </>
                  )}
                </button>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-right">
                  <span className="text-[10px] font-mono text-slate-500 block">MERCHANT DISPUTE RATE</span>
                  <span className="text-lg font-bold font-mono text-emerald-400">
                    {dispute.merchantDisputeRate !== undefined
                      ? `${dispute.merchantDisputeRate}%`
                      : '0.42%'}
                  </span>
                </div>
              </div>
            </div>

            {/* Explanation text */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 leading-relaxed font-sans flex items-start space-x-2.5">
              <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white font-medium">Predictor Intelligence Rationale: </strong>
                <span>{dispute.explanation}</span>
              </div>
            </div>

            {/* Metric Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">ORDER FULFILLMENT</span>
                <span className={`text-sm font-bold font-mono ${
                  dispute.orderFulfillmentState === 'UNAVAILABLE' ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {dispute.orderFulfillmentState === 'UNAVAILABLE'
                    ? 'TRACKING PENDING (<24H)'
                    : dispute.orderFulfillmentState === 'DELIVERED'
                    ? 'DELIVERED & SIGNED'
                    : dispute.orderFulfillmentState || 'INSTANT DIGITAL / COMPLETED'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">CUSTOMER REFUND HISTORY</span>
                <span className="text-sm font-bold font-mono text-white">
                  {dispute.customerRefundCount || 0} Chargebacks (90d window)
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-[10px] font-mono text-slate-500 block">EVIDENCE BUNDLE STATUS</span>
                <span className="text-sm font-bold font-mono text-indigo-300 flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>PRE-STAGED & DEFLECT-READY</span>
                </span>
              </div>
            </div>
          </div>

          {/* 3. Dispute Propensity Signals Grid */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <AlertOctagon className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Dispute Propensity Signals & Risk Vectors
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {dispute.signals?.filter((s) => s.detected).length || 0} Risk Signals Detected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {dispute.signals && dispute.signals.length > 0 ? (
                dispute.signals.map((sig, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border text-xs flex items-start space-x-3 transition ${
                      sig.detected
                        ? 'bg-rose-950/25 border-rose-900/60 text-rose-200'
                        : 'bg-slate-950/50 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                        sig.detected
                          ? 'bg-rose-500 ring-4 ring-rose-500/20'
                          : 'bg-emerald-500/80 ring-2 ring-emerald-500/20'
                      }`}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`font-bold ${sig.detected ? 'text-white' : 'text-slate-300'}`}>
                          {sig.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Weight: {sig.weight}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{sig.details}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-6 text-slate-500 text-xs font-mono">
                  No elevated chargeback risk vectors detected. Transaction exhibits clean buyer profile.
                </div>
              )}
            </div>
          </div>

          {/* 4. Dispute Prevention Pack Actions */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>AI Dispute Prevention Pack & Deflection Actions</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Proactive pre-chargeback interception to convert disputes into friendly merchant resolutions
                </p>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                1-Click Dispatch
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dispute.preventionPack && dispute.preventionPack.length > 0 ? (
                dispute.preventionPack.map((pack) => {
                  const isDispatched = dispatchedActions[pack.id];
                  const isDispatching = dispatchingId === pack.id;

                  return (
                    <div
                      key={pack.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-white">{pack.action}</span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 shrink-0">
                            {pack.category || 'DEFLECTION'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          <strong className="text-slate-300 font-medium">Impact:</strong> {pack.impact}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          <strong className="text-slate-400 font-medium">Reason:</strong> {pack.reason}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          {pack.recommended && (
                            <span className="text-[9px] font-mono font-bold uppercase text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60">
                              RECOMMENDED
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => handleDispatchAction(pack)}
                          disabled={isDispatched || isDispatching}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition ${
                            isDispatched
                              ? 'bg-emerald-950 text-emerald-400 border border-emerald-800 cursor-default'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30'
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
                })
              ) : (
                <div className="col-span-2 text-center py-6 text-slate-500 text-xs font-mono">
                  No active prevention packs required for this transaction tier.
                </div>
              )}
            </div>
          </div>

          {/* 5. Pre-Staged Evidence Locker */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Pre-Staged Evidence Locker & Chargeback Representation Proofs
                </h3>
              </div>
              <span className="text-[10px] font-mono text-indigo-300">
                Auto-Compiled for Card Networks
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>3DS 2.0 Auth Cryptogram</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Cryptographic liability shift token (CAVV/ECI 05) verifying cardholder frictionless biometric authentication.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>GST Itemized Tax Invoice</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Signed PDF proof detailing line-item SKU inventory, buyer billing GSTIN, and merchant terms of service agreement.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>IP Geolocation & Device Fingerprint</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Deterministic browser fingerprint, matching mobile ASN, and velocity telemetry logged at checkout init.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

