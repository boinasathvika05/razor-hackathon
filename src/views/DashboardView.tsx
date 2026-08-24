import React from 'react';
import { AnalyticsOverview, Transaction, RouteHealth } from '../types/index.js';
import { DemoHeroBanner } from '../components/DemoHeroBanner.js';
import { KpiMetrics } from '../components/KpiMetrics.js';
import { LiveFeed } from '../components/LiveFeed.js';
import { ArrowRight, Route, Activity, Sparkles } from 'lucide-react';

interface DashboardViewProps {
  analytics: AnalyticsOverview | null;
  isLoading: boolean;
  transactions: Transaction[];
  routes: RouteHealth[];
  onSelectTransaction: (id: string) => void;
  onOpenDemoTxn: () => void;
  onOpenReplay: () => void;
  onOpenSimulator: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  analytics,
  isLoading,
  transactions,
  routes,
  onSelectTransaction,
  onOpenDemoTxn,
  onOpenReplay,
  onOpenSimulator,
}) => {
  return (
    <div id="dashboard-view" className="space-y-6">
      {/* 1. Demo Hero Banner for Walkthrough */}
      <DemoHeroBanner
        onOpenDemoTxn={onOpenDemoTxn}
        onOpenReplay={onOpenReplay}
        onOpenSimulator={onOpenSimulator}
      />

      {/* 2. Database Calculated KPI Cards */}
      <KpiMetrics analytics={analytics} isLoading={isLoading} />

      {/* 3. Main Grid: Live Feed + Route Health Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Transaction Stream (8 Cols) */}
        <div className="lg:col-span-8">
          <LiveFeed
            initialTransactions={transactions}
            onSelectTransaction={onSelectTransaction}
          />
        </div>

        {/* Acquiring Route Telemetry & Switch Health (4 Cols) */}
        <div className="lg:col-span-4 bg-[#0e1424] border border-slate-800/90 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-800/80 mb-3.5">
              <div className="flex items-center space-x-2">
                <Route className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white tracking-wide">Acquiring Switch Telemetry</h3>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-800/60 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Live</span>
              </span>
            </div>

            <div className="space-y-3">
              {routes.slice(0, 5).map((route) => {
                const isHealthy = route.status === 'HEALTHY';
                return (
                  <div
                    key={route.id}
                    className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs space-y-1.5 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{route.routeName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          isHealthy
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {route.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400 text-[11px]">
                      <span>{route.paymentMethod} • {route.provider?.split('(')[0] || 'Switch'}</span>
                      <span className="font-mono text-slate-200">
                        {(route.successRate != null ? (route.successRate * 100).toFixed(1) : '94.0')}% SR • {route.latencyMs ?? 140}ms
                      </span>
                    </div>

                    {/* Health Availability Bar */}
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isHealthy ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${route.availability}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 mt-4">
            <button
              id="btn-goto-simulator"
              onClick={onOpenSimulator}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-950/80 hover:bg-indigo-900/90 text-indigo-200 border border-indigo-800/60 text-xs font-bold flex items-center justify-center space-x-2 transition shadow-sm active:scale-95"
            >
              <span>Test What-If Switch Scenarios</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
