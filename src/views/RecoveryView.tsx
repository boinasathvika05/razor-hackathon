import React, { useState, useEffect } from 'react';
import { Transaction, StrategyType } from '../types/index.js';
import {
  analyzeTransaction,
  executeRecovery,
  FullAnalysisResponse,
  fetchTransactions,
} from '../lib/api.js';
import {
  RotateCw,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Clock,
  Layers,
  ShieldCheck,
  TrendingUp,
  Cpu,
  RefreshCw,
  Sliders,
  Check,
  Building2,
} from 'lucide-react';

interface RecoveryViewProps {
  initialTransactionId?: string;
  onSelectTransaction?: (id: string) => void;
  onNavigateToJourney?: (id: string) => void;
}

export const RecoveryView: React.FC<RecoveryViewProps> = ({
  initialTransactionId = 'TXN_847291',
  onSelectTransaction,
  onNavigateToJourney,
}) => {
  const [selectedTxnId, setSelectedTxnId] = useState<string>(initialTransactionId);
  const [analysis, setAnalysis] = useState<FullAnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [executionMessage, setExecutionMessage] = useState<string | null>(null);
  const [recentFailedTxns, setRecentFailedTxns] = useState<Transaction[]>([]);

  // Human Override State
  const [showOverride, setShowOverride] = useState<boolean>(false);
  const [overrideStrategyId, setOverrideStrategyId] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');

  useEffect(() => {
    loadFailedList();
  }, []);

  useEffect(() => {
    if (selectedTxnId) {
      loadAnalysis(selectedTxnId);
    }
  }, [selectedTxnId]);

  const loadFailedList = async () => {
    try {
      const res = await fetchTransactions({ status: 'FAILED', limit: 10 });
      setRecentFailedTxns(res.transactions);
    } catch (err) {
      console.error(err);
    }
  };

  const loadAnalysis = async (id: string) => {
    setIsLoading(true);
    setExecutionMessage(null);
    try {
      const data = await analyzeTransaction(id);
      setAnalysis(data);
      if (data.strategies.length > 0) {
        setOverrideStrategyId(data.strategies[0].id);
      }
    } catch (err) {
      console.error('Failed to analyze transaction', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecute = async (strategyId?: string, reason?: string) => {
    setIsExecuting(true);
    try {
      const targetStrat = strategyId || analysis?.recommendedStrategy?.id;
      const res = await executeRecovery(selectedTxnId, targetStrat, reason);
      setExecutionMessage(res.message);
      // Reload analysis
      await loadAnalysis(selectedTxnId);
      await loadFailedList();
    } catch (err: any) {
      setExecutionMessage(`Execution error: ${err.message}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const txn = analysis?.transaction;
  const strat = analysis?.recommendedStrategy;
  const failure = analysis?.failureAnalysis;
  const strategies = analysis?.strategies || [];

  return (
    <div id="recovery-decision-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header with Transaction Selector */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <RotateCw className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wide">
              RECOVERY DECISION ENGINE
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Autonomous Strategy Synthesis & Decision Matrix
          </h2>
          <p className="text-xs text-slate-400">
            Re:Pay evaluates transient issuer down-states, customer intent, and route reliability to synthesize the optimal recovery action.
          </p>
        </div>

        {/* Failed Transaction Picker */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-mono">Select Target:</span>
          <select
            value={selectedTxnId}
            onChange={(e) => setSelectedTxnId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500 shadow-inner"
          >
            <option value="TXN_847291">TXN_847291 (Demo HDFC Failure - ₹2,499)</option>
            {recentFailedTxns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} - ₹{t.amount} ({t.failureCategory || 'FAILED'})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading || !analysis || !txn ? (
        <div className="p-12 rounded-2xl bg-slate-900/90 border border-slate-800 text-center text-slate-400 max-w-xl mx-auto space-y-4 shadow-xl animate-in fade-in duration-150">
          <div className="relative w-12 h-12 mx-auto">
            <div className="absolute inset-0 rounded-full bg-indigo-500/20 animate-ping"></div>
            <div className="relative w-12 h-12 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
            </div>
          </div>
          <div>
            <h3 className="text-base font-bold text-white mb-1">Synthesizing Recovery Matrix</h3>
            <p className="text-xs text-slate-400">
              Evaluating multi-rail uplifts, rate-limiting risks, and friction scores for {selectedTxnId}...
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Execution feedback */}
          {executionMessage && (
            <div className="p-4 rounded-xl bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span className="font-mono">{executionMessage}</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">STATE UPDATED</span>
            </div>
          )}

          {/* 2. Transaction Context Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs">
            <div>
              <span className="text-[10px] font-mono text-slate-500 block">AMOUNT & METHOD</span>
              <span className="font-bold text-base text-white font-mono">
                ₹{txn.amount.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-slate-400 font-mono block">
                {txn.paymentMethod} • {txn.bankName || 'UPI'}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-mono text-slate-500 block">MERCHANT</span>
              <span className="font-semibold text-slate-200 block">{txn.merchantName}</span>
              <span className="text-[11px] text-slate-400 font-mono">Tier: {txn.customerTier}</span>
            </div>

            <div>
              <span className="text-[10px] font-mono text-slate-500 block">FAILURE REASON</span>
              <span className="font-mono font-semibold text-rose-400 block">
                {txn.failureCategory || 'UNKNOWN'}
              </span>
              <span className="text-[11px] text-slate-400 truncate block">
                {txn.failureMessage || failure?.probableCause}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-mono text-slate-500 block">CURRENT STATUS</span>
              <span
                className={`inline-block px-2.5 py-0.5 mt-1 rounded text-xs font-mono font-bold ${
                  txn.status === 'SUCCESS' || txn.status === 'RECOVERED'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : txn.status === 'RECOVERING'
                    ? 'bg-blue-950 text-blue-400 border border-blue-800 animate-pulse'
                    : 'bg-rose-950 text-rose-400 border border-rose-800'
                }`}
              >
                {txn.status}
              </span>
            </div>
          </div>

          {/* 3. Centerpiece: WHAT SHOULD HAPPEN NEXT? Recommended Strategy */}
          {strat && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/50 via-slate-900/95 to-slate-900 border border-indigo-700/80 shadow-2xl space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-indigo-900/60">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-900/50">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wide">
                        RECOMMENDED ACTION BY RE:PAY
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                        {strat.expectedBenefit}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight">{strat.name}</h3>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowOverride(!showOverride)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-mono transition"
                  >
                    {showOverride ? 'Hide Override' : 'Human Override'}
                  </button>
                  <button
                    id="btn-execute-recovery-primary"
                    onClick={() => handleExecute()}
                    disabled={isExecuting}
                    className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-900/50 transition disabled:opacity-50"
                  >
                    <Zap className={`w-4 h-4 ${isExecuting ? 'animate-spin' : ''}`} />
                    <span>{isExecuting ? 'Executing...' : 'Execute Recommended Decision'}</span>
                  </button>
                </div>
              </div>

              {/* Action Metric Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 block">ESTIMATED PROBABILITY</span>
                  <span className="text-xl font-bold font-mono text-emerald-400">
                    {(strat.estimatedProbability * 100).toFixed(0)}%
                  </span>
                  <span className="text-[10px] text-slate-400 block">Confidence index</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 block">RECOMMENDED DELAY</span>
                  <span className="text-xl font-bold font-mono text-indigo-300">
                    {strat.delaySeconds}s cooldown
                  </span>
                  <span className="text-[10px] text-slate-400 block">Allows switch recovery</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 block">REVENUE UPLIFT</span>
                  <span className="text-xl font-bold font-mono text-emerald-400">
                    +{strat.expectedRevenueUpliftPercent}%
                  </span>
                  <span className="text-[10px] text-slate-400 block">Net merchant yield</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-[10px] font-mono text-slate-500 block">FRICTION SCORE</span>
                  <span className="text-xl font-bold font-mono text-white">
                    {strat.frictionScore}
                  </span>
                  <span className="text-[10px] text-slate-400 block">Customer impact</span>
                </div>
              </div>

              {/* WHY: Natural Language AI Reasoning */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-indigo-400 uppercase tracking-wide">
                  <Cpu className="w-4 h-4" />
                  <span>Why This Strategy was Synthesized</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{strat.explanation}</p>
                {failure?.evidence && failure.evidence.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-2 text-[11px] font-mono text-slate-400">
                    {failure.evidence.map((ev, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        • {ev}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Human Override Panel */}
              {showOverride && (
                <div className="p-4 rounded-xl bg-slate-950 border border-amber-800/60 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase">
                    <Sliders className="w-4 h-4" />
                    <span>Human Operator Override Mode</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-1">
                        Select Custom Strategy
                      </label>
                      <select
                        value={overrideStrategyId}
                        onChange={(e) => setOverrideStrategyId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                      >
                        {strategies.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({(s.estimatedProbability * 100).toFixed(0)}%)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-1">
                        Audit Reason
                      </label>
                      <input
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="e.g., Merchant special request / bypass"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => handleExecute(overrideStrategyId, overrideReason)}
                    disabled={isExecuting}
                    className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition disabled:opacity-50"
                  >
                    Execute Manual Override
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 4. Strategy Comparison Matrix (Horizontal Cards) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>Strategy Evaluation Matrix</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                {strategies.length} Candidate Models Evaluated
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {strategies.map((s) => {
                const isRec = s.isRecommended;
                return (
                  <div
                    key={s.id}
                    className={`p-4 rounded-xl border transition flex flex-col justify-between space-y-3 ${
                      isRec
                        ? 'bg-indigo-950/30 border-indigo-600/80 shadow-lg shadow-indigo-950/50'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-white">{s.name}</span>
                        {isRec ? (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white shadow-sm">
                            RECOMMENDED
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono text-slate-500">
                            {s.frictionScore} Friction
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-3">
                        {s.explanation}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs font-mono">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Probability:</span>
                        <span className="font-bold text-emerald-400">
                          {(s.estimatedProbability * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Delay:</span>
                        <span className="text-slate-300">{s.delaySeconds}s</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Uplift:</span>
                        <span className="text-indigo-300 font-semibold">
                          +{s.expectedRevenueUpliftPercent}%
                        </span>
                      </div>

                      <button
                        onClick={() => handleExecute(s.id, `Manual trigger of ${s.name}`)}
                        disabled={isExecuting}
                        className={`w-full py-1.5 rounded-lg text-xs font-semibold transition ${
                          isRec
                            ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        Select & Execute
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
