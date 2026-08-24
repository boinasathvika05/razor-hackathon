import React, { useState } from 'react';
import {
  Cpu,
  Sparkles,
  Zap,
  ShieldCheck,
  ShieldAlert,
  Route,
  Activity,
  Play,
  CheckCircle2,
  ArrowRight,
  Sliders,
  Layers,
} from 'lucide-react';

export const AiOperationsView: React.FC = () => {
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSimulatingDAG, setIsSimulatingDAG] = useState<boolean>(false);

  const pipelineSteps = [
    {
      id: 'step_ingress',
      title: 'Event Analyzer',
      role: 'Ingests raw bank switch gateway payload and normalizes telemetry timestamps.',
      status: 'SUCCESS',
      latency: '12ms',
    },
    {
      id: 'step_triage',
      title: 'Intent & Failure Diagnostic Triad',
      role: 'Concurrent execution of Intent Guardian (98% intent), Failure Detective (CBS Timeout), and Dispute Watch (12% risk).',
      status: 'SUCCESS',
      latency: '45ms',
    },
    {
      id: 'step_strategy',
      title: 'Recovery Strategist',
      role: 'Generates 4 candidate strategies, weighs friction vs probability, selects Delayed Fallback Cascade.',
      status: 'SUCCESS',
      latency: '30ms',
    },
    {
      id: 'step_route',
      title: 'Route Optimizer',
      role: 'Calculates dynamic route health weights across Razorpay Turbo UPI and secondary bank switches.',
      status: 'SUCCESS',
      latency: '18ms',
    },
    {
      id: 'step_safety',
      title: 'Safety Decision Engine',
      role: 'Verifies idempotency constraints, velocity limits, and customer notification SLA before approval.',
      status: 'SUCCESS',
      latency: '10ms',
    },
    {
      id: 'step_execution',
      title: 'Autonomous Dispatch',
      role: 'Dispatches delayed retry payload to PayU Direct UPI rail. Emits recovery telemetry event.',
      status: 'SUCCESS',
      latency: '22ms',
    },
  ];

  const handleRunPipelineSimulation = () => {
    setIsSimulatingDAG(true);
    setActiveStepIndex(0);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < pipelineSteps.length) {
        setActiveStepIndex(step);
      } else {
        clearInterval(interval);
        setIsSimulatingDAG(false);
      }
    }, 600);
  };

  const agentsList = [
    { name: 'Failure Detective', status: 'ACTIVE', version: 'v3.2', desc: 'Classifies root cause error taxonomies from switch codes' },
    { name: 'Intent Guardian', status: 'ACTIVE', version: 'v2.8', desc: 'Scores pre-auth buyer authenticity and prevents fraud drops' },
    { name: 'Dispute Predictor', status: 'ACTIVE', version: 'v2.4', desc: 'Forecasts chargeback exposure and auto-compiles evidence' },
    { name: 'Recovery Strategist', status: 'ACTIVE', version: 'v4.0', desc: 'Simulates multi-branch recovery scenarios and uplift rates' },
    { name: 'Route Optimizer', status: 'ACTIVE', version: 'v3.5', desc: 'Calculates real-time acquiring route scoring and traffic weights' },
    { name: 'Safety & Decision Engine', status: 'ACTIVE', version: 'v3.0', desc: 'Enforces idempotency, budget caps, and operator controls' },
    { name: 'Infrastructure Doctor', status: 'ACTIVE', version: 'v2.1', desc: 'Monitors bank switch health and latency distributions' },
    { name: 'AI Incident Commander', status: 'ACTIVE', version: 'v3.1', desc: 'Synthesizes multi-txn degradation events and recommends reroutes' },
  ];

  return (
    <div id="ai-operations-view" className="space-y-6 select-none">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white tracking-tight">AI Multi-Agent Control Room</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
              8 Autonomous Agents
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time multi-agent orchestration DAG, event stepping, and autonomous decision pipeline
          </p>
        </div>

        <button
          onClick={handleRunPipelineSimulation}
          disabled={isSimulatingDAG}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-900/40 transition disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{isSimulatingDAG ? 'Executing DAG...' : 'Step Pipeline Simulation'}</span>
        </button>
      </div>

      {/* 2. Interactive Pipeline DAG Track */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <h3 className="font-bold text-white text-sm">Autonomous Execution Graph (DAG)</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">End-to-End Latency: 137ms</span>
        </div>

        <div className="space-y-3">
          {pipelineSteps.map((step, idx) => {
            const isActive = idx === activeStepIndex && isSimulatingDAG;
            const isCompleted = idx <= activeStepIndex || !isSimulatingDAG;

            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  isActive
                    ? 'bg-indigo-950/60 border-indigo-500 shadow-lg shadow-indigo-950/60 scale-[1.01]'
                    : isCompleted
                    ? 'bg-slate-950 border-slate-800'
                    : 'bg-slate-950/40 border-slate-900 opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${
                      isActive
                        ? 'bg-indigo-600 text-white animate-pulse'
                        : isCompleted
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>{step.title}</span>
                      {isActive && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-900 text-indigo-200 animate-pulse">
                          Processing
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{step.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs font-mono">
                  <span className="text-slate-400">{step.latency}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-bold">
                    {step.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Registered Agents Fleet */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-white text-sm">Active Autonomous Fleet</h3>
          </div>
          <span className="text-xs text-emerald-400 font-mono font-bold">All 8 Agents Healthy</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {agentsList.map((agent) => (
            <div
              key={agent.name}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 hover:border-slate-700 transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-white">{agent.name}</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800">
                  {agent.version}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{agent.desc}</p>
              <div className="flex items-center justify-between pt-1 border-t border-slate-900 text-[10px] font-mono">
                <span className="text-slate-500">Status:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {agent.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
