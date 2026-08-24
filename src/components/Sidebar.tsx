import React, { useState } from 'react';
import {
  LayoutDashboard,
  Radio,
  ReceiptText,
  RotateCw,
  GitCommit,
  ShieldAlert,
  ShieldCheck,
  Cpu,
  Server,
  AlertOctagon,
  Network,
  CreditCard,
  Send,
  History,
  ChevronLeft,
  ChevronRight,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Sliders,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';

export type NavigationTab =
  | 'overview'
  | 'live-ops'
  | 'analytics'
  | 'transactions'
  | 'recovery'
  | 'payment-journey'
  | 'simulator'
  | 'replay'
  | 'intent'
  | 'disputes'
  | 'ai-agents'
  | 'system-health'
  | 'incidents'
  | 'routes'
  | 'sandbox'
  | 'webhooks'
  | 'audit';

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  systemStatus?: 'HEALTHY' | 'DEGRADED' | 'INCIDENT';
  activeIncidentsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  systemStatus = 'HEALTHY',
  activeIncidentsCount = 0,
}) => {
  const sections: NavSection[] = [
    {
      title: 'COMMAND',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'live-ops', label: 'Live Operations', icon: Radio, badge: 'LIVE' },
        { id: 'analytics', label: 'Analytics & ROI', icon: BarChart3 },
      ],
    },
    {
      title: 'PAYMENTS & RECOVERY',
      items: [
        { id: 'transactions', label: 'Transactions Ledger', icon: ReceiptText },
        { id: 'recovery', label: 'Recovery Engine', icon: RotateCw },
        { id: 'payment-journey', label: 'Payment Journey', icon: GitCommit },
        { id: 'simulator', label: 'Strategy Simulator', icon: Sliders },
        { id: 'replay', label: 'Replay Studio', icon: PlayCircle },
      ],
    },
    {
      title: 'INTELLIGENCE & AI',
      items: [
        { id: 'intent', label: 'Intent Guardian', icon: ShieldAlert },
        { id: 'disputes', label: 'Dispute Intelligence', icon: ShieldCheck },
        { id: 'ai-agents', label: 'AI Operations', icon: Cpu, badge: '5 AGENTS' },
      ],
    },
    {
      title: 'INFRASTRUCTURE',
      items: [
        { id: 'system-health', label: 'System Health', icon: Server },
        {
          id: 'incidents',
          label: 'Incident Commander',
          icon: AlertOctagon,
          badge: activeIncidentsCount > 0 ? `${activeIncidentsCount} ACTIVE` : undefined,
        },
        { id: 'routes', label: 'Payment Routes', icon: Network },
      ],
    },
    {
      title: 'DEVELOPER',
      items: [
        { id: 'sandbox', label: 'Payment Sandbox', icon: CreditCard },
        { id: 'webhooks', label: 'Webhooks Stream', icon: Send },
        { id: 'audit', label: 'Audit Trail', icon: History },
      ],
    },
  ];

  return (
    <aside
      id="repay-command-sidebar"
      className={`fixed top-0 left-0 bottom-0 z-40 bg-slate-950/95 backdrop-blur-md border-r border-slate-800/80 flex flex-col justify-between transition-all duration-200 ease-out select-none ${
        isCollapsed ? 'w-[72px]' : 'w-[252px]'
      }`}
    >
      {/* Brand Header */}
      <div>
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/70">
          {!isCollapsed ? (
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-blue-700 shadow-md shadow-indigo-900/30 text-white font-black text-sm">
                <span className="font-mono">R:</span>
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950 animate-pulse" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center space-x-1.5">
                  <span className="text-sm font-bold text-white tracking-tight">Re:Pay</span>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/60">
                    CORE
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">
                  Payment Intelligence
                </span>
              </div>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-700 text-white font-black text-sm shadow-md">
                <span className="font-mono">R:</span>
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950 animate-pulse" />
              </div>
            </div>
          )}

          <button
            id="btn-toggle-sidebar"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Grouped Navigation List */}
        <div className="px-2.5 py-3 overflow-y-auto max-h-[calc(100vh-140px)] space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
          {sections.map((sec) => (
            <div key={sec.title} className="space-y-1">
              {!isCollapsed ? (
                <div className="px-2.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                  {sec.title}
                </div>
              ) : (
                <div className="w-full h-2 border-t border-slate-800/60 my-2" />
              )}

              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    id={`nav-item-${item.id}`}
                    onClick={() => onSelectTab(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full group relative flex items-center ${
                      isCollapsed ? 'justify-center px-0' : 'px-2.5'
                    } py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                      isActive
                        ? 'text-white bg-slate-900/90 shadow-sm border border-slate-700/60 font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                    }`}
                  >
                    {/* Active Visual Indicator - Distinctive Terminal Accent */}
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-indigo-500 rounded-r-full shadow-sm shadow-indigo-400" />
                    )}

                    <div className="flex items-center space-x-2.5">
                      <Icon
                        className={`w-4 h-4 transition-colors ${
                          isActive
                            ? 'text-indigo-400'
                            : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>

                    {!isCollapsed && item.badge && (
                      <span
                        className={`ml-auto text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          item.badge === 'LIVE'
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 animate-pulse'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {/* Collapsed Tooltip helper */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-2 px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md shadow-lg border border-slate-800 whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50">
                        {item.label}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Sidebar Footer / System Status */}
      <div className="p-3 border-t border-slate-800/70 bg-slate-950">
        {!isCollapsed ? (
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    systemStatus === 'HEALTHY'
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-amber-400 animate-ping'
                  }`}
                />
                <span className="font-bold text-[11px] text-slate-200 font-mono tracking-tight">
                  {systemStatus === 'HEALTHY' ? 'SYSTEM OPERATIONAL' : 'DEGRADATION DETECTED'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Simulation Rails</span>
              <span className="text-emerald-400 font-semibold">LIVE CONNECTED</span>
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title="System Status: Operational">
            <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        )}
      </div>
    </aside>
  );
};
