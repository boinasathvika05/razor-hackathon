import React, { useState, useEffect } from 'react';
import { Transaction } from '../types/index.js';
import { analyzeTransaction, executeRecovery, FullAnalysisResponse } from '../lib/api.js';
import { JourneyDebuggerCard } from '../components/JourneyDebuggerCard.js';
import { IntentGuardianCard } from '../components/IntentGuardianCard.js';
import { DisputePredictorCard } from '../components/DisputePredictorCard.js';
import {
  ArrowLeft,
  Zap,
  PlayCircle,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Route,
  Clock,
  Sparkles,
  Layers,
  TrendingUp,
  UserCheck,
  FileText,
  AlertOctagon,
  RefreshCw,
} from 'lucide-react';

interface TransactionDetailViewProps {
  transactionId: string;
  onBack: () => void;
  onOpenReplay: (id: string) => void;
}

export const TransactionDetailView: React.FC<TransactionDetailViewProps> = ({
  transactionId,
  onBack,
  onOpenReplay,
}) => {
  const [analysisData, setAnalysisData] = useState<FullAnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionMessage, setExecutionMessage] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'ALL' | 'JOURNEY' | 'INTENT' | 'RECOVERY' | 'DISPUTE'>('ALL');

  // Human Override State
  const [showOverride, setShowOverride] = useState<boolean>(false);
  const [selectedCustomStrategy, setSelectedCustomStrategy] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');

  const loadAnalysis = async () => {
    setIsLoading(true);
    try {
      const data = await analyzeTransaction(transactionId);
      setAnalysisData(data);
      if (data.strategies.length > 0) {
        setSelectedCustomStrategy(data.strategies[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, [transactionId]);

  const handleExecute = async (strategyId?: string, reason?: string) => {
    setIsExecuting(true);
    try {
      const res = await executeRecovery(transactionId, strategyId, reason);
      setExecutionMessage(res.message);
      // Reload analysis
      await loadAnalysis();
    } catch (err: any) {
      setExecutionMessage(`Execution error: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  if (isLoading || !analysisData) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 max-w-2xl mx-auto shadow-2xl animate-in fade-in duration-150">
        <div className="relative w-12 h-12 mx-auto mb-4">
          <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping"></div>
          <div className="relative w-12 h-12 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
          </div>
        </div>
        <h3 className="text-base font-bold text-white mb-1">
          Synthesizing Multi-Agent Pipeline
        </h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto mb-5">
          Evaluating root-cause diagnostics, Bayesian recovery curves, and zero-cart-loss routes...
        </p>

        {/* Real-time Agent Pulse Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="truncate">Journey Debugger</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
            <span className="truncate">Intent Guardian</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
            <span className="truncate">Failure Detective</span>
          </div>
          <div className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
            <span className="truncate">Route Optimizer</span>
          </div>
        </div>
      </div>
    );
  }

  const {
    transaction: txn,
    failureAnalysis,
    strategies,
    recommendedStrategy,
    routeScores,
    optimalRoute,
    safetyCheck,
    decisionEngine,
    merchantExplanation,
    expectedUpliftPercent,
    journey,
    intentAnalysis,
    disputeAnalysis,
  } = analysisData;

  const isRecovered = txn.status === 'RECOVERED';
  const isFailed = txn.status === 'FAILED';

  return (
    <div id="transaction-detail-view" className="space-y-6">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <button
          id="btn-back-transactions"
          onClick={onBack}
          className="flex items-center space-x-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Transactions</span>
        </button>

        <div className="flex items-center space-x-2">
          {/* Section Filter Pills */}
          <div className="hidden md:flex bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            {(['ALL', 'JOURNEY', 'INTENT', 'RECOVERY', 'DISPUTE'] as const).map((sec) => (
              <button
                key={sec}
                onClick={() => setActiveSection(sec)}
                className={`px-2.5 py-1 rounded font-mono font-bold transition text-[11px] ${
                  activeSection === sec
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <button
            id="btn-launch-replay"
            onClick={() => onOpenReplay(txn.id)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-950 hover:bg-indigo-900 text-indigo-300 border border-indigo-700/60 transition shadow-sm"
          >
            <PlayCircle className="w-4 h-4 text-indigo-400" />
            <span>Open in Replay Studio</span>
          </button>

          {isFailed && (
            <button
              id="btn-execute-recovery"
              onClick={() => handleExecute(recommendedStrategy.id)}
              disabled={isExecuting || !safetyCheck.approved}
              className="flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition shadow-md shadow-blue-600/30 disabled:opacity-50"
            >
              <Zap className="w-4 h-4" />
              <span>{isExecuting ? 'Recovering...' : 'Approve & Execute Recovery'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Execution Feedback Banner */}
      {executionMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{executionMessage}</span>
          </div>
          <button onClick={() => setExecutionMessage(null)} className="text-slate-400 hover:text-white text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. Transaction Context Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <span className="font-mono text-xl font-extrabold text-white">{txn.id}</span>
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase ${
                  isRecovered
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : isFailed
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'bg-blue-950 text-blue-300 border border-blue-800'
                }`}
              >
                {txn.status}
              </span>
              <span className="bg-slate-800 text-slate-300 text-xs font-mono px-2 py-0.5 rounded border border-slate-700">
                {txn.externalReference}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Merchant: <span className="text-slate-200 font-semibold">{txn.merchantName}</span> • Customer Hash:{' '}
              <span className="text-slate-200 font-mono">{txn.customerHash}</span> ({txn.customerTier} Tier)
            </p>
          </div>

          <div className="text-right">
            <div className="text-2xl font-extrabold text-white font-mono">₹{txn.amount.toLocaleString('en-IN')}</div>
            <div className="text-xs text-slate-400">
              {txn.paymentMethod} {txn.bankName ? `via ${txn.bankName}` : ''}{' '}
              {txn.vpaMasked ? `(${txn.vpaMasked})` : ''}
            </div>
          </div>
        </div>

        {/* Failure Snapshot */}
        {txn.failureCode && (
          <div className="mt-4 p-3 bg-rose-950/30 border border-rose-900/50 rounded-lg flex items-start space-x-3 text-xs">
            <AlertOctagon className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
            <div>
              <div className="font-bold text-rose-300">
                Gateway Failure Code: <span className="font-mono">{txn.failureCode}</span>
              </div>
              <div className="text-rose-200/80 mt-0.5">{txn.failureMessage}</div>
            </div>
          </div>
        )}
      </div>

      {/* Module B: Payment Journey Debugger Card */}
      {(activeSection === 'ALL' || activeSection === 'JOURNEY') && journey && (
        <JourneyDebuggerCard journey={journey} />
      )}

      {/* Module A: Payment Intent Guardian Card */}
      {(activeSection === 'ALL' || activeSection === 'INTENT') && intentAnalysis && (
        <IntentGuardianCard intent={intentAnalysis} />
      )}

      {/* 2. Failure Detective Agent Diagnosis */}
      {(activeSection === 'ALL' || activeSection === 'RECOVERY') && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-950 flex items-center justify-center border border-indigo-800/60 text-indigo-400">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Failure Detective Diagnosis</h3>
                <p className="text-[11px] text-slate-400">Root cause classification & evidence citations</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-1 rounded border border-indigo-800">
                {Math.round(failureAnalysis.confidence * 100)}% Confidence
              </span>
              <span className="text-xs font-bold text-slate-300 bg-slate-800 px-2 py-1 rounded border border-slate-700 uppercase">
                {failureAnalysis.nature}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg">
              <div className="text-slate-400 font-semibold mb-1 uppercase tracking-wider text-[10px]">
                Probable Root Cause
              </div>
              <p className="text-slate-200 font-medium leading-relaxed">{failureAnalysis.probableCause}</p>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg">
              <div className="text-slate-400 font-semibold mb-1 uppercase tracking-wider text-[10px]">
                Supporting Evidence Citations
              </div>
              <ul className="space-y-1 text-slate-300">
                {failureAnalysis.evidence.map((ev: string, idx: number) => (
                  <li key={idx} className="flex items-start space-x-1.5">
                    <span className="text-indigo-400 font-bold">•</span>
                    <span>{ev}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 3. Recommended Recovery Strategy & "Why Not?" Alternatives */}
      {(activeSection === 'ALL' || activeSection === 'RECOVERY') && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-950 flex items-center justify-center border border-emerald-800/60 text-emerald-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Recovery Strategist Evaluation</h3>
                <p className="text-[11px] text-slate-400">
                  Optimal resolution strategy vs alternatives
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded border border-emerald-800">
                +{expectedUpliftPercent} pp Recovery Uplift
              </span>
            </div>
          </div>

          {/* Selected Best Strategy (Hero Card) */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-700/60 mb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500 text-slate-950 uppercase tracking-wide">
                  RECOMMENDED BEST ACTION
                </span>
                <h4 className="text-base font-extrabold text-white">{recommendedStrategy.name}</h4>
              </div>

              <div className="flex items-center space-x-3 font-mono">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400">Recovery Prob</div>
                  <div className="text-lg font-extrabold text-emerald-400">
                    {Math.round(recommendedStrategy.estimatedProbability * 100)}%
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-3">{recommendedStrategy.explanation}</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-3 border-t border-slate-800/80">
              <div>
                <span className="text-slate-400">Backoff Delay:</span>{' '}
                <span className="font-semibold text-white">{recommendedStrategy.delaySeconds} seconds</span>
              </div>
              <div>
                <span className="text-slate-400">Target Route:</span>{' '}
                <span className="font-semibold text-white">{optimalRoute.routeName}</span>
              </div>
              <div>
                <span className="text-slate-400">User Friction:</span>{' '}
                <span className="font-semibold text-emerald-400">{recommendedStrategy.frictionScore} (Background)</span>
              </div>
            </div>
          </div>

          {/* "Why Not?" Alternatives Comparison Table */}
          <div className="mt-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
              <span>Decision Intelligence: "Why Not Alternative Strategies?"</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {strategies
                .filter((s: any) => s.id !== recommendedStrategy.id)
                .map((strat: any) => (
                  <div
                    key={strat.id}
                    className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-200">{strat.name}</span>
                        <span className="font-mono text-amber-400 font-bold">
                          {Math.round(strat.estimatedProbability * 100)}%
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-400 mb-2">{strat.expectedBenefit}</div>

                      <div className="p-2 bg-slate-900/80 border border-slate-800 rounded text-[11px] text-slate-300">
                        <span className="text-rose-400 font-bold">Why Rejected: </span>
                        <span>{strat.rejectionReason || 'Sub-optimal recovery probability.'}</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Module E: Dispute Predictor Card */}
      {(activeSection === 'ALL' || activeSection === 'DISPUTE') && disputeAnalysis && (
        <DisputePredictorCard dispute={disputeAnalysis} transactionId={txn.id} />
      )}

      {/* 4. Route Optimizer & Safety Agent Two-Col Matrix */}
      {(activeSection === 'ALL' || activeSection === 'RECOVERY') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Route Optimizer Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center space-x-2">
                <Route className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">Route Optimizer Rankings</h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                Formula: 0.40*Hist + 0.25*Health + 0.20*Prob...
              </span>
            </div>

            <div className="space-y-2">
              {routeScores.map((route: any, idx: number) => {
                const isTop = idx === 0;
                return (
                  <div
                    key={route.routeId}
                    className={`p-2.5 rounded-lg border text-xs ${
                      isTop
                        ? 'bg-blue-950/30 border-blue-700/60 text-white'
                        : 'bg-slate-950/40 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1.5 font-bold">
                        {isTop && <span className="text-blue-400">★</span>}
                        <span>{route.routeName}</span>
                      </div>
                      <div className="font-mono font-extrabold text-blue-300">
                        Score: {(route.finalScore != null ? route.finalScore : 0.95).toFixed(3)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                      <span>{route.provider?.split('(')[0] || 'Switch'}</span>
                      <span className="font-mono">
                        SR: {(route.historicalSuccessRate != null ? (route.historicalSuccessRate * 100).toFixed(0) : '94')}% • Latency: {route.latencyMs ?? 140}ms
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Safety Agent Verification */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Safety Agent Guardrails</h3>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    safetyCheck.approved
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-rose-950 text-rose-300 border border-rose-800'
                  }`}
                >
                  {safetyCheck.approved ? 'APPROVED (LOW RISK)' : 'BLOCKED'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {safetyCheck.checks.map((chk: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-slate-200 font-medium">{chk.name}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{chk.details}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 mt-3 text-[11px] text-slate-400">
              {safetyCheck.reason}
            </div>
          </div>
        </div>
      )}

      {/* 5. Merchant Plain-Language Explanation */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Merchant Operations Summary</h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
            Business Language Translation
          </span>
        </div>

        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="font-bold text-sm text-white">{merchantExplanation.headline}</div>
          <p>{merchantExplanation.merchantSummary}</p>
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-emerald-300 font-medium">
            <span className="text-white font-bold">Action Taken: </span>
            {merchantExplanation.recommendedAction}
          </div>
        </div>
      </div>

      {/* 6. Human Operator Override Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white">Human-in-the-Loop Operator Override</h3>
          </div>
          <button
            onClick={() => setShowOverride(!showOverride)}
            className="text-xs font-semibold text-purple-400 hover:text-purple-300"
          >
            {showOverride ? 'Hide Override Controls' : 'Enable Manual Override'}
          </button>
        </div>

        {showOverride ? (
          <div className="space-y-3 text-xs pt-2">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Select Custom Strategy to Enforce:</label>
              <select
                value={selectedCustomStrategy}
                onChange={(e) => setSelectedCustomStrategy(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none focus:border-purple-500"
              >
                {strategies.map((strat: any) => (
                  <option key={strat.id} value={strat.id}>
                    {strat.name} ({Math.round(strat.estimatedProbability * 100)}% Prob)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Mandatory Operator Reason (Recorded in Compliance Audit Trail):
              </label>
              <input
                type="text"
                placeholder="e.g. VIP merchant request, manual card gateway override, SLA exception..."
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                id="btn-confirm-override"
                onClick={() => handleExecute(selectedCustomStrategy, overrideReason || 'Manual merchant operator selection')}
                disabled={isExecuting || !overrideReason}
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs disabled:opacity-40 transition shadow-md"
              >
                {isExecuting ? 'Executing Override...' : 'Confirm & Execute Override'}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            AI recommendations execute automatically within safety guardrails. Operators can manually override strategies with mandatory audit trail reason logging.
          </p>
        )}
      </div>
    </div>
  );
};
