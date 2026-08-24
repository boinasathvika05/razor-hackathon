import React from 'react';
import { IntentAnalysis } from '../types/index.js';
import {
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Smartphone,
  Copy,
  TrendingUp,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

interface IntentGuardianCardProps {
  intent: IntentAnalysis;
  isLoading?: boolean;
}

export const IntentGuardianCard: React.FC<IntentGuardianCardProps> = ({
  intent,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 animate-pulse space-y-4">
        <div className="h-6 bg-slate-800 rounded w-1/3"></div>
        <div className="h-20 bg-slate-800 rounded"></div>
      </div>
    );
  }

  const {
    intentConfidence,
    riskLevel,
    recommendation,
    isDuplicateRisk,
    normalRange,
    customerAverage,
    merchantUsage,
    signals,
    explanation,
    simulatedDeviceSignals,
  } = intent;

  const isHighRisk = riskLevel === 'HIGH';
  const isMedRisk = riskLevel === 'MEDIUM';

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
            {isHighRisk ? <ShieldAlert className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Payment Intent Guardian
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800/50">
                Pre-Auth Prevention
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Evaluates behavioral intent before authorization to prevent accidental double charges & input mistakes
            </p>
          </div>
        </div>

        {/* Action Recommendation */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400">Action:</span>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-bold font-mono uppercase border flex items-center gap-1.5 ${
              recommendation === 'CONFIRM'
                ? 'bg-rose-950 text-rose-300 border-rose-700 animate-pulse'
                : recommendation === 'REVIEW'
                ? 'bg-amber-950 text-amber-300 border-amber-700'
                : 'bg-emerald-950 text-emerald-300 border-emerald-700'
            }`}
          >
            {recommendation === 'CONFIRM' && <AlertCircle className="w-3.5 h-3.5" />}
            {recommendation === 'ALLOW' && <CheckCircle2 className="w-3.5 h-3.5" />}
            PROMPT {recommendation}
          </span>
        </div>
      </div>

      {/* Duplicate Risk Banner if present */}
      {isDuplicateRisk && (
        <div className="p-3.5 rounded-lg bg-rose-950/40 border border-rose-700/60 flex items-start space-x-3 text-rose-200 text-xs">
          <Copy className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Duplicate Payment Signature Detected:</span> Rapid retry of identical ticket size within trailing 10-minute window. Recovery engine will guard against duplicate capture.
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Intent Confidence Gauge */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="text-xs text-slate-400 font-medium">Intent Confidence</div>
          <div className="flex items-baseline space-x-2 my-2">
            <span
              className={`text-3xl font-extrabold font-mono ${
                intentConfidence < 50
                  ? 'text-rose-400'
                  : intentConfidence < 80
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {intentConfidence}%
            </span>
            <span className="text-xs font-bold text-slate-400 uppercase">
              ({riskLevel} Anomaly)
            </span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                intentConfidence < 50
                  ? 'bg-rose-500'
                  : intentConfidence < 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${intentConfidence}%` }}
            />
          </div>
        </div>

        {/* Normal Spending Range Baseline */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>Historical Baseline Range</span>
            <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="my-2">
            <span className="text-lg font-bold text-slate-200 font-mono">
              ₹{normalRange.min.toLocaleString('en-IN')} – ₹{normalRange.max.toLocaleString('en-IN')}
            </span>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Customer Average: ₹{customerAverage.toLocaleString('en-IN')}
            </div>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 inline-block w-fit">
            Merchant Affinity: {merchantUsage}
          </span>
        </div>

        {/* Device & Session Signals */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 flex flex-col justify-between">
          <div className="text-xs text-slate-400 font-medium flex items-center justify-between">
            <span>Device Trust & Session</span>
            <Smartphone className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="space-y-1.5 my-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Device Trust Score:</span>
              <span className="font-mono font-bold text-slate-200">
                {simulatedDeviceSignals.deviceTrustScore}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">IP Geolocation Mismatch:</span>
              <span
                className={`font-bold ${
                  simulatedDeviceSignals.ipLocationMismatch ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {simulatedDeviceSignals.ipLocationMismatch ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">
            Pacing: {simulatedDeviceSignals.rapidRepetition ? 'Rapid Pacing' : 'Normal Interaction'}
          </span>
        </div>
      </div>

      {/* Signals List */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Intent Diagnostic Signals
        </h4>
        <div className="space-y-1.5">
          {signals.map((sig, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                sig.flag
                  ? 'bg-rose-950/20 border-rose-900/50 text-rose-200'
                  : 'bg-slate-950/50 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    sig.flag ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                />
                <span className="font-semibold">{sig.name}:</span>
                <span className="text-slate-400">{sig.description}</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-slate-400">
                Score: {sig.score}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* AI Summary */}
      <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans">
        <span className="font-bold text-blue-400 uppercase tracking-wider text-[10px] mr-2">
          Guardian Rationale:
        </span>
        {explanation}
      </div>
    </div>
  );
};
