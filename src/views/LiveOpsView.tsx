import React, { useState, useEffect } from 'react';
import { Transaction, RouteHealth } from '../types/index.js';
import {
  tickLiveStream,
  injectInfrastructureIncident,
  fetchInfrastructureHealth,
} from '../lib/api.js';
import {
  Radio,
  Activity,
  Server,
  Zap,
  Flame,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Cpu,
  ArrowRight,
  TrendingUp,
  Building2,
  RefreshCw,
} from 'lucide-react';

interface LiveOpsViewProps {
  transactions: Transaction[];
  routes: RouteHealth[];
  onSelectTransaction: (id: string) => void;
  onNavigateToRecovery: (id: string) => void;
}

export const LiveOpsView: React.FC<LiveOpsViewProps> = ({
  transactions,
  routes,
  onSelectTransaction,
  onNavigateToRecovery,
}) => {
  const [liveTxns, setLiveTxns] = useState<Transaction[]>(transactions);
  const [isInjecting, setIsInjecting] = useState<boolean>(false);
  const [selectedBank, setSelectedBank] = useState<string>('HDFC Bank Ltd.');
  const [chaosMessage, setChaosMessage] = useState<string | null>(null);
  const [agentLogs, setAgentLogs] = useState<
    { id: string; agent: string; message: string; timestamp: string; type: 'info' | 'warn' | 'success' }[]
  >([
    {
      id: '1',
      agent: 'Failure Detective',
      message: 'Detected transient network timeout (GATEWAY_TIMEOUT_504) on Axis Gateway route.',
      timestamp: new Date().toLocaleTimeString(),
      type: 'warn',
    },
    {
      id: '2',
      agent: 'Recovery Strategist',
      message: 'Synthesized DELAYED_RETRY policy with 4s cooldown; projected 86% recovery probability.',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
    },
    {
      id: '3',
      agent: 'Route Optimizer',
      message: 'Dynamically penalizing degraded HDFC switch; shifting 40% traffic to ICICI Instant rail.',
      timestamp: new Date().toLocaleTimeString(),
      type: 'success',
    },
  ]);

  const banks = [
    { name: 'HDFC Bank Ltd.', code: 'HDFC', latency: '340ms', sr: '92.4%', status: 'DEGRADED' },
    { name: 'ICICI Bank Ltd.', code: 'ICICI', latency: '120ms', sr: '99.1%', status: 'HEALTHY' },
    { name: 'State Bank of India', code: 'SBI', latency: '180ms', sr: '98.5%', status: 'HEALTHY' },
    { name: 'Axis Bank Ltd.', code: 'AXIS', latency: '410ms', sr: '89.2%', status: 'DEGRADED' },
    { name: 'Kotak Mahindra Bank', code: 'KOTAK', latency: '95ms', sr: '99.6%', status: 'HEALTHY' },
  ];

  const handleInjectChaos = async () => {
    setIsInjecting(true);
    setChaosMessage(null);
    try {
      await injectInfrastructureIncident(selectedBank);
      setChaosMessage(`Simulated incident injected on ${selectedBank}! Recovery agents triggered.`);
      setAgentLogs((prev) => [
        {
          id: Date.now().toString(),
          agent: 'Infrastructure Doctor',
          message: `CRITICAL ALERT: Health degradation injected on ${selectedBank}. Switching to safety fallback cascade.`,
          timestamp: new Date().toLocaleTimeString(),
          type: 'warn',
        },
        ...prev,
      ]);
    } catch (err: any) {
      setChaosMessage(`Failed to inject chaos: ${err.message}`);
    } finally {
      setIsInjecting(false);
    }
  };

  const handleTickStream = async () => {
    try {
      const newTxn = await tickLiveStream();
      setLiveTxns((prev) => [newTxn, ...prev.slice(0, 19)]);
      setAgentLogs((prev) => [
        {
          id: Date.now().toString(),
          agent: 'Event Ingestion',
          message: `Streamed new ${newTxn.paymentMethod} transaction (${newTxn.id}) - Status: ${newTxn.status}`,
          timestamp: new Date().toLocaleTimeString(),
          type: newTxn.status === 'SUCCESS' ? 'success' : 'warn',
        },
        ...prev.slice(0, 10),
      ]);
    } catch (err) {
      console.error('Failed to tick stream', err);
    }
  };

  return (
    <div id="live-ops-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Control Room Header with Live Tick Trigger */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wide">
              LIVE OPERATIONS ACTIVE FEED
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Real-time Telemetry & Infrastructure Network Topology
          </h2>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleTickStream}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-900/40 transition"
          >
            <Radio className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>Emit Live Payment Event</span>
          </button>
        </div>
      </div>

      {/* 2. Dual-Pane Layout: Payment Stream (Left) + Bank Switch Network (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Transactions (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-white tracking-wide">
                Live Transaction Telemetry Stream
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {liveTxns.length} events buffered
            </span>
          </div>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {liveTxns.map((txn) => (
              <div
                key={txn.id}
                onClick={() => onSelectTransaction(txn.id)}
                className="p-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 transition cursor-pointer flex items-center justify-between text-xs group"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      txn.status === 'SUCCESS' || txn.status === 'RECOVERED'
                        ? 'bg-emerald-400'
                        : txn.status === 'RECOVERING'
                        ? 'bg-blue-400 animate-pulse'
                        : 'bg-rose-400'
                    }`}
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-white group-hover:text-indigo-300 transition">
                        {txn.id}
                      </span>
                      <span className="text-slate-400">• {txn.merchantName}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {txn.paymentMethod} • {txn.bankName || 'UPI'} • {txn.routeName}
                    </div>
                  </div>
                </div>

                <div className="text-right space-y-0.5">
                  <div className="font-mono font-bold text-white">
                    ₹{txn.amount.toLocaleString('en-IN')}
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                      txn.status === 'SUCCESS' || txn.status === 'RECOVERED'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : txn.status === 'RECOVERING'
                        ? 'bg-blue-950 text-blue-400 border border-blue-800'
                        : 'bg-rose-950 text-rose-400 border border-rose-800'
                    }`}
                  >
                    {txn.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Bank Network Switch Matrix + Chaos Injection (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Switch Matrix */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Bank Core Switches
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">NPCI / IMPS Grid</span>
            </div>

            <div className="space-y-2.5">
              {banks.map((b) => (
                <div
                  key={b.code}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-200 block">{b.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      SR: {b.sr} • Latency: {b.latency}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                      b.status === 'HEALTHY'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800 animate-pulse'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Chaos Fault Injection Tool */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-950/20 via-slate-900/90 to-slate-900 border border-rose-900/50 shadow-xl space-y-3">
            <div className="flex items-center space-x-2 text-rose-400">
              <Flame className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-wide">
                Chaos Switch Fault Injector
              </h3>
            </div>
            <p className="text-xs text-slate-300">
              Simulate high-latency or downtime incident on banking switches to test auto-rerouting.
            </p>

            <div className="flex items-center space-x-2 pt-1">
              <select
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
              >
                <option value="HDFC Bank Ltd.">HDFC Bank Ltd.</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="ICICI Bank Ltd.">ICICI Bank Ltd.</option>
                <option value="Axis Bank Ltd.">Axis Bank Ltd.</option>
              </select>

              <button
                onClick={handleInjectChaos}
                disabled={isInjecting}
                className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition disabled:opacity-50 flex items-center space-x-1.5"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{isInjecting ? 'Injecting...' : 'Inject Outage'}</span>
              </button>
            </div>

            {chaosMessage && (
              <div className="text-[11px] font-mono text-emerald-400 pt-1">
                ✓ {chaosMessage}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Bottom: Real-Time AI Agent Activity Feed */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Live AI Orchestration Decision Stream
            </h3>
          </div>
          <span className="text-[10px] font-mono text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800/60">
            Multi-Agent Active
          </span>
        </div>

        <div className="space-y-2">
          {agentLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start space-x-3 text-xs"
            >
              <span
                className={`mt-0.5 text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                  log.type === 'success'
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : log.type === 'warn'
                    ? 'bg-amber-950 text-amber-400 border border-amber-800'
                    : 'bg-blue-950 text-blue-400 border border-blue-800'
                }`}
              >
                {log.agent}
              </span>
              <p className="flex-1 text-slate-300">{log.message}</p>
              <span className="text-[10px] font-mono text-slate-500">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
