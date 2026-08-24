import React from 'react';
import { NavigationTab } from './Sidebar.js';
import {
  Search,
  Activity,
  RotateCcw,
  Sparkles,
  RefreshCw,
  Zap,
  Server,
  User,
  Shield,
  Radio,
  Sliders,
  Terminal,
} from 'lucide-react';

interface TopBarProps {
  activeTab: NavigationTab;
  isCollapsed: boolean;
  onOpenCommandPalette: () => void;
  onResetDemo: () => void;
  isResetting?: boolean;
  onTriggerTick?: () => void;
  isTicking?: boolean;
  activeIncidentsCount?: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  isCollapsed,
  onOpenCommandPalette,
  onResetDemo,
  isResetting = false,
  onTriggerTick,
  isTicking = false,
  activeIncidentsCount = 0,
}) => {
  // Breadcrumb mapping
  const getTabDetails = (tab: NavigationTab) => {
    switch (tab) {
      case 'overview':
        return { section: 'COMMAND', title: 'Payment Command Center', desc: 'Real-time observability and conversion intelligence' };
      case 'live-ops':
        return { section: 'COMMAND', title: 'Live Operations Control Room', desc: 'Active payment telemetry & switch matrix' };
      case 'analytics':
        return { section: 'COMMAND', title: 'Analytics & ROI Intelligence', desc: 'Financial uplift breakdown and recovery metrics' };
      case 'transactions':
        return { section: 'PAYMENTS & RECOVERY', title: 'Payment Operations Ledger', desc: 'Audited directory of all transactions across payment rails' };
      case 'recovery':
        return { section: 'PAYMENTS & RECOVERY', title: 'Recovery Decision Engine', desc: 'Autonomous strategy formulation and revenue uplift' };
      case 'payment-journey':
        return { section: 'PAYMENTS & RECOVERY', title: 'Payment Flow Journey', desc: 'End-to-end lifecycle diagnostics and latency traces' };
      case 'simulator':
        return { section: 'PAYMENTS & RECOVERY', title: 'Counterfactual Strategy Simulator', desc: 'Hypothetical recovery policy simulation & risk estimation' };
      case 'replay':
        return { section: 'PAYMENTS & RECOVERY', title: 'Wire Protocol Replay Studio', desc: 'Multi-stage state-machine recovery and idempotency execution' };
      case 'intent':
        return { section: 'INTELLIGENCE', title: 'Intent Guardian Radar', desc: 'Pre-auth behavioral anomaly detection & duplicate prevention' };
      case 'disputes':
        return { section: 'INTELLIGENCE', title: 'Dispute Watch & Deflection', desc: 'Proactive chargeback predictions & prevention pack generation' };
      case 'ai-agents':
        return { section: 'INTELLIGENCE', title: 'AI Operations & Orchestration', desc: 'Live multi-agent decision propagation graph' };
      case 'system-health':
        return { section: 'INFRASTRUCTURE', title: 'Infrastructure Observatory', desc: 'Bank switches, payment gateways, and core network health' };
      case 'incidents':
        return { section: 'INFRASTRUCTURE', title: 'Incident Commander', desc: 'Active switch incidents and multi-tier mitigation controls' };
      case 'routes':
        return { section: 'INFRASTRUCTURE', title: 'Payment Routes & Scoring', desc: 'Dynamic route scoring engine and traffic weight topology' };
      case 'sandbox':
        return { section: 'DEVELOPER', title: 'Checkout & Switch Sandbox', desc: 'Simulate checkout flows and inject network switch errors' };
      case 'webhooks':
        return { section: 'DEVELOPER', title: 'Webhooks Telemetry Stream', desc: 'Merchant notification queue and redelivery inspector' };
      case 'audit':
        return { section: 'DEVELOPER', title: 'Immutable Audit Trail', desc: 'Chronological timeline of system, agent, and operator actions' };
      default:
        return { section: 'PAYMENTS', title: 'Re:Pay Control Room', desc: 'Intelligent payment recovery system' };
    }
  };

  const details = getTabDetails(activeTab);

  return (
    <header
      id="repay-top-bar"
      className={`sticky top-0 z-30 h-16 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between transition-all duration-200 ${
        isCollapsed ? 'ml-[72px]' : 'ml-[252px]'
      }`}
    >
      {/* Left: Contextual Breadcrumb & Title */}
      <div className="flex items-center space-x-3 overflow-hidden">
        <div className="flex flex-col">
          <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400">
            <span className="text-indigo-400 font-semibold">{details.section}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300 font-medium">{details.title}</span>
          </div>
          <h1 className="text-sm font-bold text-white tracking-tight truncate flex items-center gap-2">
            <span>{details.title}</span>
            {activeIncidentsCount > 0 && activeTab === 'incidents' && (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-950 text-rose-300 border border-rose-800 animate-pulse">
                {activeIncidentsCount} ACTIVE
              </span>
            )}
          </h1>
        </div>
      </div>

      {/* Right: Search, Quick Actions, Status, and Profile */}
      <div className="flex items-center space-x-3">
        {/* Global Command Palette Trigger */}
        <button
          id="btn-global-search"
          onClick={onOpenCommandPalette}
          className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 transition-colors shadow-inner"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span>Search transactions, routes, agents...</span>
          <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
            ⌘K
          </kbd>
        </button>

        {/* Live Event Stream Tick Action */}
        {onTriggerTick && (
          <button
            id="btn-stream-tick"
            onClick={onTriggerTick}
            disabled={isTicking}
            title="Inject real-time transaction event"
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition disabled:opacity-50"
          >
            <Radio className={`w-3.5 h-3.5 text-indigo-400 ${isTicking ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Stream Event</span>
          </button>
        )}

        {/* Demo Reset Trigger */}
        <button
          id="btn-reset-demo"
          onClick={onResetDemo}
          disabled={isResetting}
          title="Reset Demo Scenario (TXN_847291 to pristine failed state)"
          className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-50"
        >
          <RotateCcw className={`w-3.5 h-3.5 text-slate-400 ${isResetting ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>

        {/* Environment Badge */}
        <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-slate-300 font-semibold">SANDBOX</span>
        </div>

        {/* Operator Profile */}
        <div className="flex items-center space-x-2 pl-2 border-l border-slate-800/80">
          <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-200">
            OP
          </div>
        </div>
      </div>
    </header>
  );
};
