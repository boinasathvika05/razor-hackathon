import React, { useState, useEffect } from 'react';
import { RecoveryReplayStep } from '../types/index.js';
import { analyzeTransaction } from '../lib/api.js';
import {
  PlayCircle,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Cpu,
  Sparkles,
  ShieldCheck,
  Route,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface ReplayViewProps {
  initialTransactionId?: string;
  onSelectTransaction?: (id: string) => void;
}

export const ReplayView: React.FC<ReplayViewProps> = ({
  initialTransactionId = 'TXN_847291',
}) => {
  const [transactionId, setTransactionId] = useState<string>(initialTransactionId);
  const [steps, setSteps] = useState<RecoveryReplayStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [transactionData, setTransactionData] = useState<any>(null);

  useEffect(() => {
    const loadTrace = async () => {
      setIsLoading(true);
      try {
        const data = await analyzeTransaction(transactionId);
        setSteps(data.replaySteps);
        setTransactionData(data.transaction);
        setCurrentStepIndex(0);
        setIsPlaying(true);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    loadTrace();
  }, [transactionId]);

  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;

    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        } else {
          setIsPlaying(false);
          return prev;
        }
      });
    }, 1800 / playbackSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, steps, playbackSpeed]);

  const activeStep = steps[currentStepIndex];

  return (
    <div id="replay-studio-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Payment Recovery Replay Studio</h2>
            <span className="text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-700/60 px-2 py-0.5 rounded uppercase">
              Event Sourcing Trace
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Step-by-step millisecond-accurate timeline of autonomous agent diagnostics and recovery resolution.
          </p>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl shadow-sm">
          <button
            onClick={() => {
              setCurrentStepIndex(0);
              setIsPlaying(true);
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Reset from Start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            id="btn-play-pause-replay"
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center space-x-1.5 transition"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            onClick={() => setCurrentStepIndex((p) => Math.min(steps.length - 1, p + 1))}
            disabled={currentStepIndex >= steps.length - 1}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
            title="Next Step"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1" />

          {/* Speed Selector */}
          <div className="flex space-x-1 text-[11px] font-mono">
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                onClick={() => setPlaybackSpeed(s)}
                className={`px-1.5 py-0.5 rounded ${
                  playbackSpeed === s ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Progress Stepper Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
          <span>
            Playback Progress: Step <strong className="text-white">{currentStepIndex + 1}</strong> of {steps.length}
          </span>
          <span className="font-mono text-slate-300">
            {activeStep ? `+${activeStep.timeOffsetMs}ms from failure event` : ''}
          </span>
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {steps.map((step, idx) => {
            const isCompleted = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div
                key={step.stepIndex}
                onClick={() => {
                  setCurrentStepIndex(idx);
                  setIsPlaying(false);
                }}
                className={`h-2 rounded-full cursor-pointer transition-all ${
                  isCurrent
                    ? 'bg-blue-400 shadow-sm shadow-blue-400 ring-2 ring-blue-500/50'
                    : isCompleted
                    ? 'bg-emerald-500'
                    : 'bg-slate-800'
                }`}
                title={`Step ${idx + 1}: ${step.title}`}
              />
            );
          })}
        </div>
      </div>

      {/* Active Step Spotlight Card */}
      {activeStep && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-700/50 rounded-xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-extrabold text-sm">
                0{activeStep.stepIndex}
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                  Agent: {activeStep.agentName}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">{activeStep.title}</h3>
              </div>
            </div>

            <div className="text-right font-mono text-xs text-slate-400">
              <div>{activeStep.timestamp}</div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 text-emerald-400 border border-emerald-800">
                {activeStep.status}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{activeStep.description}</p>

          {/* Active Payload Data Inspector */}
          {activeStep.payload && (
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 max-h-48 overflow-y-auto">
              <div className="text-[10px] text-slate-500 uppercase mb-1">Live Agent Output Payload</div>
              <pre className="text-[11px] text-emerald-400 whitespace-pre-wrap">
                {JSON.stringify(activeStep.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Full Trace Step List */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider pb-2 border-b border-slate-800">
          Chronological Event Sequence
        </h3>

        <div className="space-y-2">
          {steps.map((step, idx) => {
            const isCompleted = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div
                key={step.stepIndex}
                onClick={() => {
                  setCurrentStepIndex(idx);
                  setIsPlaying(false);
                }}
                className={`p-3 rounded-lg border transition cursor-pointer flex items-center justify-between text-xs ${
                  isCurrent
                    ? 'bg-blue-950/40 border-blue-600 text-white'
                    : isCompleted
                    ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                    : 'bg-slate-950/20 border-slate-900 text-slate-600'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className="font-mono text-xs font-bold text-slate-500">0{step.stepIndex}</span>
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <div>
                    <span className="font-bold text-white">{step.title}</span>
                    <div className="text-[11px] text-slate-400">{step.agentName}</div>
                  </div>
                </div>

                <div className="font-mono text-[11px] text-slate-400">+{step.timeOffsetMs}ms</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
