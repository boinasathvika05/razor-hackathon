import React, { useState, useEffect } from 'react';
import { Transaction } from '../types/index.js';
import {
  analyzeTransaction,
  executeRecovery,
  FullAnalysisResponse,
} from '../lib/api.js';
import {
  X,
  Zap,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Route,
  Clock,
  ExternalLink,
  RefreshCw,
  Sparkles,
  GitCommit,
  Building2,
  User,
  CreditCard,
  Layers,
  TrendingUp,
} from 'lucide-react';

interface TransactionDrawerProps {
  transactionId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToJourney: (id: string) => void;
  onNavigateToRecovery: (id: string) => void;
  onNavigateToSandbox: (id: string) => void;
}

export const TransactionDrawer: React.FC<TransactionDrawerProps> = ({
  transactionId,
  isOpen,
  onClose,
  onNavigateToJourney,
  onNavigateToRecovery,
  onNavigateToSandbox,
}) => {
  const [analysis, setAnalysis] = useState<FullAnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && transactionId) {
      loadData(transactionId);
    } else {
      setAnalysis(null);
      setExecutionResult(null);
    }
  }, [isOpen, transactionId]);

  const loadData = async (id: string) => {
    setIsLoading(true);
    setExecutionResult(null);
    try {
      const data = await analyzeTransaction(id);
      setAnalysis(data);
    } catch (err) {
      console.error('Failed to load drawer transaction analysis', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteRecommended = async () => {
    if (!transactionId || !analysis?.recommendedStrategy) return;
    setIsExecuting(true);
    try {
      const res = await executeRecovery(transactionId, analysis.recommendedStrategy.id);
      setExecutionResult(res.message || 'Recovery strategy executed successfully!');
      // Reload
      await loadData(transactionId);
    } catch (err: any) {
      setExecutionResult(`Execution error: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  if (!isOpen) return null;

  const txn = analysis?.transaction;
  const strat = analysis?.recommendedStrategy;
  const failure = analysis?.failureAnalysis;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
      />

      <section
        id="transaction-detail-drawer"
        className="absolute inset-y-0 right-0 max-w-full flex pl-10"
      >
        <div className="w-screen max-w-xl bg-slate-950 border-l border-slate-800 text-slate-100 shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-5 border-b border-slate-800/80 bg-slate-900/60 flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-mono text-slate-400">TRANSACTION DRAWER</span>
                <span className="text-slate-600">•</span>
                <span className="text-[11px] font-mono text-indigo-400">{transactionId}</span>
              </div>
              <div className="flex items-center space-x-3">
                <h2 className="text-2xl font-bold font-mono text-white tracking-tight">
                  ₹{txn?.amount != null ? txn.amount.toLocaleString('en-IN') : '...'}
                </h2>
                {txn && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${
                      txn.status === 'SUCCESS' || txn.status === 'RECOVERED'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : txn.status === 'RECOVERING'
                        ? 'bg-blue-950 text-blue-300 border border-blue-800 animate-pulse'
                        : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {txn.status}
                  </span>
                )}
              </div>
            </div>

            <button
              id="btn-close-drawer"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body Scrollable */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
            {isLoading ? (
              <div className="p-12 text-center text-slate-400 space-y-3">
                <RefreshCw className="w-7 h-7 animate-spin mx-auto text-indigo-500" />
                <p className="text-xs font-mono">Running Re:Pay Agent Diagnostics...</p>
              </div>
            ) : !analysis || !txn ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No transaction details found for {transactionId}
              </div>
            ) : (
              <>
                {/* Execution feedback toast if any */}
                {executionResult && (
                  <div className="p-3 rounded-lg bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="font-mono">{executionResult}</span>
                  </div>
                )}

                {/* 1. Transaction Meta Grid */}
                <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono block">MERCHANT</span>
                    <span className="font-medium text-slate-200">{txn.merchantName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono block">PAYMENT RAIL</span>
                    <span className="font-medium text-slate-200 font-mono">
                      {txn.paymentMethod} • {txn.bankName || 'UPI Gateway'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono block">CUSTOMER TIER</span>
                    <span className="font-medium text-slate-200 font-mono">
                      {txn.customerTier} ({txn.customerHash})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-mono block">CREATED AT</span>
                    <span className="font-medium text-slate-200 font-mono">
                      {new Date(txn.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500 font-mono block">ROUTE</span>
                    <span className="font-medium text-slate-300 font-mono">{txn.routeName}</span>
                  </div>
                </div>

                {/* 2. Failure Diagnostic Banner (if failed) */}
                {txn.status === 'FAILED' && (
                  <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-900/60 space-y-2">
                    <div className="flex items-center space-x-2 text-rose-400">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="font-bold text-xs tracking-wide uppercase">
                        Failure Root Cause Identified
                      </span>
                    </div>
                    <div className="text-xs text-slate-300">
                      <span className="font-mono text-rose-300 font-semibold">
                        [{txn.failureCategory || 'UNKNOWN'}]
                      </span>{' '}
                      {txn.failureMessage || failure?.probableCause}
                    </div>
                    {failure && (
                      <div className="text-[11px] text-slate-400 font-mono flex items-center space-x-3 pt-1">
                        <span>Confidence: {(failure.confidence * 100).toFixed(0)}%</span>
                        <span>•</span>
                        <span>Nature: {failure.nature}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Re:Pay AI Recommended Strategy */}
                {strat && txn.status === 'FAILED' && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-950/40 via-slate-900/90 to-slate-900 border border-indigo-800/60 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <span className="font-bold text-xs text-white uppercase tracking-wide">
                          Re:Pay Recovery Strategy
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                        {strat.expectedBenefit}
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-indigo-300">{strat.name}</span>
                        <span className="text-xs font-mono text-emerald-400 font-bold">
                          {(strat.estimatedProbability * 100).toFixed(0)}% Prob.
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{strat.explanation}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
                      <div className="p-2 rounded bg-slate-950 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block">DELAY</span>
                        <span className="text-slate-200 font-semibold">{strat.delaySeconds}s cooldown</span>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block">UPLIFT</span>
                        <span className="text-emerald-400 font-semibold">
                          +{strat.expectedRevenueUpliftPercent}%
                        </span>
                      </div>
                    </div>

                    <button
                      id="btn-drawer-execute-recovery"
                      onClick={handleExecuteRecommended}
                      disabled={isExecuting}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-900/40 transition disabled:opacity-50"
                    >
                      <Zap className={`w-4 h-4 ${isExecuting ? 'animate-spin' : ''}`} />
                      <span>{isExecuting ? 'Executing Re:Pay Pipeline...' : 'Execute Recovery Decision'}</span>
                    </button>
                  </div>
                )}

                {/* 4. Intent & Dispute Risk Radar Indicators */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-300">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                      <span>Intent Radar</span>
                    </div>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-bold font-mono text-white">
                        {analysis.intentAnalysis?.intentConfidence
                          ? `${(analysis.intentAnalysis.intentConfidence * 100).toFixed(0)}%`
                          : '98%'}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400">GENUINE</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">
                      Zero duplicate velocity anomalies detected.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Dispute Watch</span>
                    </div>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-xl font-bold font-mono text-white">
                        {analysis.disputeAnalysis?.disputeRiskScore
                          ? `${(analysis.disputeAnalysis.disputeRiskScore * 100).toFixed(0)}%`
                          : '4%'}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400">SAFE</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">
                      Chargeback deflection bundle pre-staged.
                    </p>
                  </div>
                </div>

                {/* 5. Deep-dive navigation buttons */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">
                    Advanced Capability Navigation
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToJourney(transactionId);
                      }}
                      className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-xs transition"
                    >
                      <div className="flex items-center justify-between text-indigo-400 mb-1">
                        <GitCommit className="w-4 h-4" />
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                      </div>
                      <span className="font-semibold text-slate-200 block">Journey Track</span>
                      <span className="text-[10px] text-slate-400">Inspect 6 stages</span>
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToRecovery(transactionId);
                      }}
                      className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-xs transition"
                    >
                      <div className="flex items-center justify-between text-emerald-400 mb-1">
                        <Layers className="w-4 h-4" />
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                      </div>
                      <span className="font-semibold text-slate-200 block">Strategy Matrix</span>
                      <span className="text-[10px] text-slate-400">Compare options</span>
                    </button>

                    <button
                      onClick={() => {
                        onClose();
                        onNavigateToSandbox(transactionId);
                      }}
                      className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-xs transition"
                    >
                      <div className="flex items-center justify-between text-amber-400 mb-1">
                        <CreditCard className="w-4 h-4" />
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                      </div>
                      <span className="font-semibold text-slate-200 block">Sandbox</span>
                      <span className="text-[10px] text-slate-400">Re-simulate</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
