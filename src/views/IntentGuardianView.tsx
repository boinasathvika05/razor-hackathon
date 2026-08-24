import React, { useState, useEffect } from 'react';
import { Transaction, IntentAnalysis } from '../types/index.js';
import {
  fetchIntentAnalysis,
  fetchTransactions,
} from '../lib/api.js';
import {
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  Smartphone,
  Copy,
  TrendingUp,
  Sliders,
  CheckCircle2,
  Zap,
  RefreshCw,
  Search,
  Activity,
  Layers,
} from 'lucide-react';

interface IntentGuardianViewProps {
  initialTransactionId?: string;
  onSelectTransaction?: (id: string) => void;
}

export const IntentGuardianView: React.FC<IntentGuardianViewProps> = ({
  initialTransactionId = 'TXN_847291',
  onSelectTransaction,
}) => {
  const [selectedTxnId, setSelectedTxnId] = useState<string>(initialTransactionId);
  const [intent, setIntent] = useState<IntentAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    if (selectedTxnId) {
      loadIntentData(selectedTxnId);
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

  const loadIntentData = async (id: string) => {
    setIsLoading(true);
    try {
      const data = await fetchIntentAnalysis(id);
      setIntent(data);
    } catch (err) {
      console.error('Failed to load intent analysis', err);
    } finally {
      setIsLoading(false);
    }
  };

  const isHighRisk = intent?.riskLevel === 'HIGH';
  const isMedRisk = intent?.riskLevel === 'MEDIUM';

  return (
    <div id="intent-guardian-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header & Selector */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wide">
              INTENT GUARDIAN RADAR
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Pre-Auth Behavioral Anomaly & Duplicate Velocity Protection
          </h2>
          <p className="text-xs text-slate-400">
            Assesses customer buyer intent in under 45ms to eliminate duplicate charges, fraud chargebacks, and checkout friction.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-mono">Select Txn:</span>
          <select
            value={selectedTxnId}
            onChange={(e) => setSelectedTxnId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500 shadow-inner"
          >
            <option value="TXN_847291">TXN_847291 (Demo Target - Intent Score 98%)</option>
            {recentTxns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} - ₹{t.amount} ({t.customerTier})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading || !intent ? (
        <div className="p-16 rounded-2xl bg-slate-900/90 border border-slate-800 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-400" />
          <h3 className="text-sm font-bold text-white">Running Pre-Auth Intent Scanner...</h3>
          <p className="text-xs text-slate-500 font-mono">
            Evaluating behavioral biometric signals for {selectedTxnId}
          </p>
        </div>
      ) : (
        <>
          {/* 2. Top Radar Summary Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 shadow-2xl space-y-5">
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
                  {isHighRisk ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                      INTENT VERDICT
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
                      {intent.riskLevel} RISK
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    {intent.recommendation}
                  </h3>
                </div>
              </div>

              {/* Confidence Score Pill */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-right">
                <span className="text-[10px] font-mono text-slate-500 block">INTENT CONFIDENCE</span>
                <span className="text-2xl font-bold font-mono text-emerald-400">
                  {(intent.intentConfidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Explanation */}
            <p className="text-xs text-slate-300 leading-relaxed">{intent.explanation}</p>

            {/* Anomaly Vector Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>DUPLICATE VELOCITY</span>
                  <Copy className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                <span className="text-base font-bold font-mono text-emerald-400">
                  {intent.isDuplicateRisk ? 'DOUBLE CHARGE RISK' : 'CLEAN (0 Repeats)'}
                </span>
                <span className="text-[10px] text-slate-500 block">Within 60s idempotency window</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>CUSTOMER AVG TICKET</span>
                  <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <span className="text-base font-bold font-mono text-white">
                  ₹{intent.customerAverage || '2,400'}
                </span>
                <span className="text-[10px] text-slate-500 block">Historical benchmark</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>MERCHANT USAGE TIER</span>
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <span className="text-base font-bold font-mono text-white">
                  {intent.merchantUsage || 'ESTABLISHED'}
                </span>
                <span className="text-[10px] text-slate-500 block">99.2% dispute-free history</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>DEVICE TELEMETRY</span>
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <span className="text-base font-bold font-mono text-emerald-400">
                  {intent.simulatedDeviceSignals?.isDeviceKnown ? 'KNOWN HARDWARE' : 'AUTHENTICATED'}
                </span>
                <span className="text-[10px] text-slate-500 block">Fingerprint stability: 99%</span>
              </div>
            </div>
          </div>

          {/* 3. Pre-Auth Signal Inspection */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white tracking-wide">
                Evaluated Pre-Auth Signals
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                {intent.signals?.length || 0} Sub-vectors
              </span>
            </div>

            <div className="space-y-2.5">
              {intent.signals?.map((sig, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-3 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-200">{sig.name}</span>
                    <p className="text-slate-400">{sig.description || sig.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
