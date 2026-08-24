import React from 'react';
import { ArrowRight, PlayCircle, Sparkles, Zap, ShieldCheck, Cpu } from 'lucide-react';

interface DemoHeroBannerProps {
  onOpenDemoTxn: () => void;
  onOpenReplay: () => void;
  onOpenSimulator: () => void;
}

export const DemoHeroBanner: React.FC<DemoHeroBannerProps> = ({
  onOpenDemoTxn,
  onOpenReplay,
  onOpenSimulator,
}) => {
  return (
    <div
      id="demo-hero-banner"
      className="bg-gradient-to-br from-[#0c1222] via-[#0f172a] to-[#0a0f1d] border border-indigo-900/40 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-blue-500/5 blur-2xl pointer-events-none" />

      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-indigo-950/90 text-indigo-300 border border-indigo-700/60 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide flex items-center space-x-1.5 shadow-sm">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              <span>JUDGING SHOWCASE</span>
            </span>
            <span className="text-slate-400 text-xs font-mono bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800">
              3-Minute Autonomous Flow
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            Payment Failed? <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Re:Pay doesn't stop there.</span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Standard gateways stop at <span className="italic text-rose-300/90 font-medium">«Payment failed. Please try again.»</span> Re:Pay activates an autonomous multi-agent pipeline: parses raw CBS error codes, estimates Bayesian recovery likelihood, reroutes across healthy bank switches, and executes zero-cart-loss recovery.
          </p>

          {/* 6-Stage Autonomous Pipeline Sequence */}
          <div className="pt-1">
            <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-semibold mb-1.5 flex items-center gap-1.5">
              <Cpu className="w-3 h-3 text-indigo-400" />
              <span>Multi-Agent Recovery Pipeline</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 p-1.5 bg-slate-950/80 border border-slate-800/80 rounded-xl text-center text-[11px] font-semibold">
              <div className="text-rose-300 bg-rose-950/40 border border-rose-900/40 py-1 px-1 rounded-lg">1. FAILED</div>
              <div className="text-indigo-300 bg-indigo-950/40 border border-indigo-900/40 py-1 px-1 rounded-lg">2. DIAGNOSE</div>
              <div className="text-cyan-300 bg-cyan-950/40 border border-cyan-900/40 py-1 px-1 rounded-lg">3. PREDICT</div>
              <div className="text-blue-300 bg-blue-950/40 border border-blue-900/40 py-1 px-1 rounded-lg">4. OPTIMIZE</div>
              <div className="text-amber-300 bg-amber-950/40 border border-amber-900/40 py-1 px-1 rounded-lg">5. SAFETY</div>
              <div className="text-emerald-300 bg-emerald-950/40 border border-emerald-900/40 py-1 px-1 rounded-lg">6. RECOVER</div>
            </div>
          </div>
        </div>

        {/* Demo Action Launcher Card */}
        <div className="bg-[#0b101d] border border-indigo-700/50 rounded-2xl p-4 sm:p-5 w-full lg:w-80 shadow-xl shrink-0 space-y-3.5">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Prepared Demo Benchmark</div>
              <div className="text-sm font-bold text-white tracking-tight">₹24,999 • UPI Bank Timeout</div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800">
              TXN_847291
            </span>
          </div>

          <div className="space-y-2 text-xs text-slate-300 font-sans">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Naive Retry Chance:</span>
              <span className="font-mono font-semibold text-rose-400">38%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Re:Pay Optimization:</span>
              <span className="font-mono font-semibold text-emerald-400">87% (Delayed Cascade)</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-800/60">
              <span className="text-slate-300 font-medium">Net Recovery Uplift:</span>
              <span className="font-mono font-bold text-emerald-300">+49 percentage pts</span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              id="btn-inspect-demo-txn"
              onClick={onOpenDemoTxn}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 transition shadow-lg shadow-indigo-900/30 active:scale-[0.98]"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Inspect Demo Deep Dive</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              id="btn-replay-demo-txn"
              onClick={onOpenReplay}
              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-xl font-semibold text-xs flex items-center justify-center space-x-2 transition border border-slate-700/80 active:scale-[0.98]"
            >
              <PlayCircle className="w-3.5 h-3.5 text-indigo-400" />
              <span>Launch Replay Studio Trace</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
