import React, { useState } from 'react';
import {
  Activity,
  Layers,
  Sparkles,
  PlayCircle,
  Cpu,
  BarChart3,
  ShieldCheck,
  RotateCcw,
  SlidersHorizontal,
  CreditCard,
  Server,
  Search,
  ChevronDown,
  Zap,
  Radio,
  FileCheck2,
  AlertTriangle
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'transactions'
  | 'checkout'
  | 'infra-core'
  | 'transaction-detail'
  | 'simulator'
  | 'replay'
  | 'infrastructure'
  | 'incidents'
  | 'agents'
  | 'analytics'
  | 'audit';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onResetDemo: () => void;
  isResetting: boolean;
  onOpenQuickSearch?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onResetDemo,
  isResetting,
  onOpenQuickSearch,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Grouped Navigation Categories for Institutional Polish
  const navSections = [
    {
      label: 'Core',
      items: [
        { id: 'dashboard' as ActiveTab, label: 'Command Center', icon: Activity, badge: 'Live' },
        { id: 'transactions' as ActiveTab, label: 'Transactions', icon: Layers, badge: undefined },
      ],
    },
    {
      label: 'Infrastructure & AI',
      items: [
        { id: 'infra-core' as ActiveTab, label: 'Payment Infra', icon: Server, badge: undefined },
        { id: 'infrastructure' as ActiveTab, label: 'Infra Doctor', icon: Radio, badge: 'CBS' },
        { id: 'incidents' as ActiveTab, label: 'Incident Commander', icon: AlertTriangle, badge: undefined },
        { id: 'agents' as ActiveTab, label: 'AI Operations', icon: Cpu, badge: '5 Agents' },
      ],
    },
    {
      label: 'Tools & Studio',
      items: [
        { id: 'checkout' as ActiveTab, label: 'Checkout Sandbox', icon: CreditCard, badge: undefined },
        { id: 'simulator' as ActiveTab, label: 'Simulator', icon: SlidersHorizontal, badge: undefined },
        { id: 'replay' as ActiveTab, label: 'Replay Studio', icon: PlayCircle, badge: undefined },
        { id: 'analytics' as ActiveTab, label: 'Analytics', icon: BarChart3, badge: undefined },
        { id: 'audit' as ActiveTab, label: 'Audit Trail', icon: FileCheck2, badge: undefined },
      ],
    },
  ];

  const allNavItems = navSections.flatMap((s) => s.items);

  return (
    <header id="main-header" className="bg-[#0b0f19]/95 backdrop-blur-md border-b border-slate-800/80 sticky top-0 z-50 text-slate-100">
      {/* 1. Ultra-dense Utility & Engine Telemetry Status Bar */}
      <div className="bg-[#070a12] px-4 sm:px-6 py-1.5 border-b border-slate-800/60 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-3 overflow-x-auto no-scrollbar py-0.5">
          <div className="flex items-center space-x-1.5 shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-mono font-semibold text-[11px] text-emerald-400 tracking-wider">
              ENGINE ONLINE
            </span>
          </div>

          <span className="text-slate-600 hidden sm:inline">•</span>

          <span className="text-[11px] text-slate-400 hidden sm:inline truncate">
            Razorpay Re:Pay Autonomous Recovery Matrix
          </span>

          <span className="text-slate-600 hidden md:inline">•</span>

          <span className="hidden md:inline-flex items-center space-x-1 text-[11px] text-indigo-300/90 font-mono">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            <span>Multi-Agent Consensus (5 Active)</span>
          </span>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0">
          <div className="hidden lg:flex items-center space-x-1.5 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800 text-[11px] font-mono text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>NPCI UPI: 99.4%</span>
            <span className="text-slate-700">|</span>
            <span>HDFC CBS: 98.9%</span>
          </div>

          <button
            id="btn-reset-demo-header"
            onClick={onResetDemo}
            disabled={isResetting}
            className="flex items-center space-x-1.5 text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700/90 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-700/80 transition shadow-sm active:scale-95 disabled:opacity-50"
            title="Reset demo state and sample transaction TXN_847291 to FAILED"
          >
            <RotateCcw className={`w-3 h-3 text-indigo-400 ${isResetting ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Reset Demo State</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>
      </div>

      {/* 2. Main Executive Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Brand Logo & Tagline */}
          <div
            className="flex items-center space-x-3 cursor-pointer group shrink-0"
            onClick={() => setActiveTab('dashboard')}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20 font-black text-white text-sm tracking-wider group-hover:scale-105 transition-transform">
              R:
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-white tracking-tight group-hover:text-indigo-200 transition-colors">
                  Razorpay Re:Pay
                </span>
                <span className="text-[10px] font-mono uppercase font-bold tracking-widest px-1.5 py-0.2 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/60">
                  RECOVERY OS
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs (Structured & Clean) */}
          <nav className="hidden lg:flex items-center space-x-1 bg-slate-950/60 p-1 rounded-xl border border-slate-800/60">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === 'transactions' && activeTab === 'transaction-detail');

              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-mono px-1 py-0.2 rounded font-bold ${
                        isActive
                          ? 'bg-indigo-800 text-indigo-100'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile & Tablet Dropdown Trigger */}
          <div className="flex lg:hidden items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center space-x-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200"
            >
              <span>
                {allNavItems.find((n) => n.id === activeTab)?.label || 'Menu'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center space-x-2 p-2 rounded-lg text-xs font-medium text-left transition ${
                    isActive
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};
