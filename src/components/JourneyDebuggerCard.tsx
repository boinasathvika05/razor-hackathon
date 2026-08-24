import React from 'react';
import {
  PaymentJourney,
  PaymentJourneyEvent,
  PaymentLifecycleStage,
} from '../types/index.js';
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Zap,
  Server,
  CreditCard,
  Building,
  Radio,
  FileCheck,
} from 'lucide-react';

interface JourneyDebuggerCardProps {
  journey: PaymentJourney;
  isLoading?: boolean;
}

const STAGE_ICONS: Record<PaymentLifecycleStage, React.ElementType> = {
  ORDER_CREATED: FileCheck,
  PAYMENT_INITIATED: CreditCard,
  AUTHENTICATION: Zap,
  PROVIDER_REQUEST: Radio,
  BANK_REQUEST: Building,
  BANK_RESPONSE: Server,
  WEBHOOK: Radio,
  ORDER_UPDATE: CheckCircle2,
};

export const JourneyDebuggerCard: React.FC<JourneyDebuggerCardProps> = ({
  journey,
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

  const { stages, failureStage, explanation, overallLatencyMs } = journey;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-blue-950/80 border border-blue-800/60 text-blue-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Payment Journey Debugger
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/50">
                8-Stage Lifecycle Trace
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              End-to-end telemetry across checkout SDK, switch, NPCI, and issuing bank CBS
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 font-mono text-slate-300">
            Total Latency: <span className="text-blue-400 font-bold">{(overallLatencyMs / 1000).toFixed(2)}s</span>
          </div>
          {failureStage ? (
            <div className="px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 text-rose-300 font-bold flex items-center gap-1.5">
              <XCircle className="w-4 h-4 text-rose-400" />
              Failed at {failureStage.replace(/_/g, ' ')}
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Full Lifecycle Completed
            </div>
          )}
        </div>
      </div>

      {/* 8-Stage Horizontal/Grid Interactive Timeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {stages.map((stage, idx) => {
          const Icon = STAGE_ICONS[stage.stage] || Clock;
          const isFailed = stage.status === 'FAILED';
          const isSkipped = stage.status === 'SKIPPED';
          const isPending = stage.status === 'PENDING';
          const isCompleted = stage.status === 'COMPLETED';

          let borderClass = 'border-slate-800 bg-slate-950/60 text-slate-400';
          let badgeClass = 'bg-slate-800 text-slate-400';

          if (isCompleted) {
            borderClass = 'border-emerald-800/60 bg-emerald-950/20 text-emerald-300';
            badgeClass = 'bg-emerald-900/60 text-emerald-300 border border-emerald-700/50';
          } else if (isFailed) {
            borderClass = 'border-rose-600 bg-rose-950/40 text-rose-200 ring-2 ring-rose-500/30';
            badgeClass = 'bg-rose-900/80 text-rose-200 border border-rose-600 animate-pulse';
          } else if (isPending) {
            borderClass = 'border-amber-800/60 bg-amber-950/20 text-amber-300';
            badgeClass = 'bg-amber-900/60 text-amber-300 border border-amber-700/50';
          }

          return (
            <div
              key={stage.stage}
              className={`p-3 rounded-lg border flex flex-col justify-between relative transition hover:border-slate-600 ${borderClass}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono text-slate-400">0{idx + 1}</span>
                <Icon className={`w-4 h-4 ${isFailed ? 'text-rose-400' : isCompleted ? 'text-emerald-400' : 'text-slate-400'}`} />
              </div>

              <div>
                <h4 className="text-xs font-bold leading-tight line-clamp-2 text-slate-100">{stage.name}</h4>
                <p className="text-[10px] text-slate-400 mt-1 truncate">{stage.provider}</p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">{stage.latencyMs}ms</span>
                <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${badgeClass}`}>
                  {stage.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* "Explain This Payment" AI Analysis Box */}
      {explanation && (
        <div className="p-4 rounded-xl bg-gradient-to-br from-slate-950 to-slate-900 border border-indigo-900/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                AI Journey Root-Cause Diagnostic
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
              Failure Point: <strong className="text-indigo-200 capitalize">{explanation.failurePoint}</strong>
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed font-sans">{explanation.summary}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80 text-xs">
            {explanation.evidence.map((ev, i) => (
              <div key={i} className="flex items-center space-x-2 bg-slate-900/80 p-2 rounded border border-slate-800 text-slate-300">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                <span className="truncate">{ev}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
