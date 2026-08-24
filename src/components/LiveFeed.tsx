import React, { useState, useEffect } from 'react';
import { Transaction } from '../types/index.js';
import { tickLiveStream } from '../lib/api.js';
import {
  Activity,
  Play,
  Pause,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Zap,
} from 'lucide-react';

interface LiveFeedProps {
  initialTransactions: Transaction[];
  onSelectTransaction: (id: string) => void;
}

export const LiveFeed: React.FC<LiveFeedProps> = ({ initialTransactions, onSelectTransaction }) => {
  const [feed, setFeed] = useState<Transaction[]>(initialTransactions.slice(0, 15));
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [filter, setFilter] = useState<'ALL' | 'FAILED' | 'RECOVERED'>('ALL');

  useEffect(() => {
    if (initialTransactions.length > 0) {
      setFeed(initialTransactions.slice(0, 15));
    }
  }, [initialTransactions]);

  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(async () => {
      try {
        const newTxn = await tickLiveStream();
        setFeed((prev) => [newTxn, ...prev.slice(0, 24)]);
      } catch (err) {
        // silent catch in feed
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const filteredFeed = feed.filter((t) => {
    if (filter === 'ALL') return true;
    return t.status === filter;
  });

  return (
    <div id="live-transaction-feed" className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-3">
        <div className="flex items-center space-x-2">
          <div className="relative flex h-2.5 w-2.5">
            {isPlaying && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isPlaying ? 'bg-emerald-500' : 'bg-slate-500'}`}></span>
          </div>
          <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-1.5">
            <span>Live Transaction Stream</span>
            <span className="text-[10px] font-mono font-normal text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
              Real-Time Sim
            </span>
          </h3>
        </div>

        <div className="flex items-center space-x-2">
          {/* Filter Pills */}
          <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px] font-medium">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-2 py-1 rounded ${filter === 'ALL' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('FAILED')}
              className={`px-2 py-1 rounded ${filter === 'FAILED' ? 'bg-rose-950 text-rose-300 font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Failed
            </button>
            <button
              onClick={() => setFilter('RECOVERED')}
              className={`px-2 py-1 rounded ${filter === 'RECOVERED' ? 'bg-emerald-950 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Recovered
            </button>
          </div>

          <button
            id="btn-toggle-live-feed"
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3 h-3 text-amber-400" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-emerald-400" />
                <span>Resume</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stream Items List */}
      <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
        {filteredFeed.map((txn) => {
          const isFailed = txn.status === 'FAILED';
          const isRecovered = txn.status === 'RECOVERED';
          const isSuccess = txn.status === 'SUCCESS';

          return (
            <div
              key={txn.id}
              id={`live-item-${txn.id}`}
              onClick={() => onSelectTransaction(txn.id)}
              className="group flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800/80 hover:border-blue-700/60 transition cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <div className="w-2 h-8 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden">
                  <div
                    className={`w-full h-full ${
                      isRecovered ? 'bg-emerald-500' : isFailed ? 'bg-rose-500' : 'bg-blue-500'
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-white group-hover:text-blue-400 transition">
                      {txn.id}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">{txn.merchantName}</span>
                    <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-slate-800 text-slate-300">
                      {txn.paymentMethod}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center space-x-2">
                    <span>₹{txn.amount.toLocaleString('en-IN')}</span>
                    <span>•</span>
                    {isFailed && (
                      <span className="text-rose-400 font-medium">
                        {txn.failureCategory || txn.failureCode || 'Bank Timeout'}
                      </span>
                    )}
                    {isRecovered && (
                      <span className="text-emerald-400 font-medium">
                        Recovered via {txn.recoveryStrategyApplied || 'Delayed Cascade'}
                      </span>
                    )}
                    {isSuccess && <span className="text-slate-400">Captured</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                {isFailed && (
                  <div className="text-right">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Recovery Prob</div>
                    <div className="text-xs font-mono font-bold text-amber-400">
                      {txn.recoveryProbability ? `${Math.round(txn.recoveryProbability * 100)}%` : '74%'}
                    </div>
                  </div>
                )}

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    isRecovered
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : isFailed
                      ? 'bg-rose-950 text-rose-300 border border-rose-800'
                      : 'bg-blue-950 text-blue-300 border border-blue-800'
                  }`}
                >
                  {txn.status}
                </span>

                <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition transform group-hover:translate-x-0.5" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
