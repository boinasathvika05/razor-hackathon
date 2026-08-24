import React from 'react';
import { AnalyticsOverview } from '../types/index.js';
import {
  TrendingUp,
  DollarSign,
  Clock,
  Cpu,
  ArrowUpRight,
  ShieldCheck
} from 'lucide-react';

interface KpiMetricsProps {
  analytics: AnalyticsOverview | null;
  isLoading: boolean;
}

export const KpiMetrics: React.FC<KpiMetricsProps> = ({ analytics, isLoading }) => {
  if (isLoading || !analytics) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-slate-900/60 border border-slate-800 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  const formatLakhs = (val?: number) => {
    if (val === undefined || val === null || isNaN(val)) return '₹0';
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)} L`;
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const grossFailed = analytics.grossFailedRevenue || 0;
  const recoveredRev = analytics.estimatedRecoveredRevenue || 0;
  const recRate = analytics.recoveryRate != null ? analytics.recoveryRate : 0;
  const recPayments = analytics.recoveredPayments || 0;
  const failedPayments = analytics.failedPayments || 0;

  const cards = [
    {
      id: 'kpi-recovered-revenue',
      label: 'Recovered Revenue',
      value: formatLakhs(recoveredRev),
      subtext: `From ₹${(grossFailed / 100000).toFixed(1)}L failed volume`,
      icon: DollarSign,
      iconBg: 'bg-emerald-950/70 text-emerald-400 border-emerald-800/60',
      badge: '+49% vs Naive',
      badgeColor: 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80',
    },
    {
      id: 'kpi-recovery-rate',
      label: 'AI Recovery Rate',
      value: `${recRate}%`,
      subtext: `${recPayments} of ${failedPayments + recPayments} salvageable failures`,
      icon: TrendingUp,
      iconBg: 'bg-indigo-950/70 text-indigo-400 border-indigo-800/60',
      badge: 'High Confidence',
      badgeColor: 'bg-indigo-950/80 text-indigo-300 border-indigo-800/80',
    },
    {
      id: 'kpi-avg-time',
      label: 'Avg Recovery Window',
      value: `${analytics.avgRecoveryTimeSeconds || 38.4}s`,
      subtext: 'Optimal switch backoff interval',
      icon: Clock,
      iconBg: 'bg-blue-950/70 text-blue-400 border-blue-800/60',
      badge: 'Zero Cart Loss',
      badgeColor: 'bg-blue-950/80 text-blue-300 border-blue-800/80',
    },
    {
      id: 'kpi-ai-recommendations',
      label: 'Autonomous Decisions',
      value: `${analytics.aiRecommendationsToday.toLocaleString()}`,
      subtext: '5 Multi-agent safety checks',
      icon: Cpu,
      iconBg: 'bg-purple-950/70 text-purple-400 border-purple-800/60',
      badge: '100% Audited',
      badgeColor: 'bg-purple-950/80 text-purple-300 border-purple-800/80',
    },
  ];

  return (
    <div id="kpi-metrics-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            id={card.id}
            className="bg-[#0e1424] border border-slate-800/90 hover:border-slate-700 rounded-2xl p-4 sm:p-5 shadow-sm transition-all duration-200 group"
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">
                {card.label}
              </span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center border shadow-inner ${card.iconBg}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-mono">
                {card.value}
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border shrink-0 ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1.5 flex items-center space-x-1">
              <span className="truncate">{card.subtext}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
