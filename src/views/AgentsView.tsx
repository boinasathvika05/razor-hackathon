import React, { useState, useEffect } from 'react';
import { fetchAgentsStatus } from '../lib/api.js';
import { AgentStatusInfo } from '../types/index.js';
import {
  Cpu,
  Activity,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Sparkles,
  Layers,
  RefreshCw,
  Radio,
  AlertOctagon,
  Server,
} from 'lucide-react';

export const AgentsView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>('ALL');

  const loadStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetchAgentsStatus();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const agents: AgentStatusInfo[] = data?.agents || [];
  const filteredAgents =
    activeCategory === 'ALL'
      ? agents
      : agents.filter((a) => a.category === activeCategory);

  const getAgentIcon = (name: string) => {
    switch (name) {
      case 'IntentGuardian':
        return ShieldCheck;
      case 'DisputePredictor':
        return AlertOctagon;
      case 'FailureDetective':
        return Activity;
      case 'RecoveryStrategist':
        return Sparkles;
      case 'RouteOptimizer':
        return Zap;
      case 'SafetyAgent':
        return ShieldAlert;
      case 'JourneyDebugger':
        return Radio;
      case 'InfrastructureDoctor':
        return Server;
      case 'IncidentCommander':
        return Cpu;
      default:
        return Cpu;
    }
  };

  return (
    <div id="agents-observability-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-xl font-black text-white tracking-tight">
              Unified AI Operations Center
            </h2>
            <span className="text-[10px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded uppercase">
              {agents.length || 9} Intelligent Agents Online
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Autonomous multi-agent payment intelligence: Prevention, Recovery, Lifecycle Tracing, and System-Level Response
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Category Filter Tabs */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            {['ALL', 'PREVENTION', 'RECOVERY', 'INTELLIGENCE'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded font-mono font-bold transition text-[11px] ${
                  activeCategory === cat
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            onClick={loadStatus}
            disabled={isLoading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Agents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAgents.map((agent) => {
          const Icon = getAgentIcon(agent.name);
          const isPrevention = agent.category === 'PREVENTION';
          const isRecovery = agent.category === 'RECOVERY';
          const isIntelligence = agent.category === 'INTELLIGENCE';

          let categoryBadgeColor = 'bg-blue-950 text-blue-300 border-blue-800/60';
          if (isPrevention) categoryBadgeColor = 'bg-purple-950 text-purple-300 border-purple-800/60';
          else if (isRecovery) categoryBadgeColor = 'bg-blue-950 text-blue-300 border-blue-800/60';
          else if (isIntelligence) categoryBadgeColor = 'bg-amber-950 text-amber-300 border-amber-800/60';

          return (
            <div
              key={agent.name}
              id={`agent-card-${agent.name}`}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg hover:border-slate-700 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-blue-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white">{agent.title}</h3>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border ${categoryBadgeColor}`}>
                          {agent.category}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{agent.name}</span>
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800/60">
                    ACTIVE
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mb-3">{agent.purpose}</p>

                {agent.recentRecommendation && (
                  <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-300 mb-3">
                    <strong className="text-blue-400 block text-[9px] uppercase tracking-wider mb-0.5">
                      Recent Activity:
                    </strong>
                    {agent.recentRecommendation}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-3 border-t border-slate-800 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Decision Latency:</span>
                  <span className="font-bold text-white">{agent.avgLatencyMs} ms</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Confidence Level:</span>
                  <span className="font-bold text-emerald-400">
                    {Math.round(agent.avgConfidence * 100)}%
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Decisions Streamed:</span>
                  <span className="font-bold text-white">{agent.decisionsCount}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Model Engine:</span>
                  <span className="text-[10px] text-indigo-400 bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">
                    {agent.activeModel}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Decisions Audit Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Live Decision Log Stream</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {data?.totalDecisions || 1840} unified events logged
          </span>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto pr-1 text-xs">
          {data?.recentDecisions.map((dec: any) => (
            <div
              key={dec.id}
              className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-center space-x-3">
                <span className="font-mono text-[11px] font-bold text-indigo-400 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800">
                  {dec.agentName}
                </span>
                <span className="font-mono text-slate-400">{dec.transactionId}</span>
                <span className="text-slate-300 font-medium truncate max-w-xl">{dec.reason}</span>
              </div>

              <div className="flex items-center space-x-3 font-mono text-[11px] text-slate-400 shrink-0">
                <span>{Math.round(dec.confidence * 100)}% Conf</span>
                <span>•</span>
                <span>{dec.executionLatencyMs}ms</span>
                <span>•</span>
                <span>{new Date(dec.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
