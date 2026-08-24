import React, { useState, useEffect, useRef } from 'react';
import { NavigationTab } from './Sidebar.js';
import { Transaction } from '../types/index.js';
import {
  Search,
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
  ArrowRight,
  Zap,
  Sparkles,
  Command,
  BarChart3,
  Sliders,
  PlayCircle,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: NavigationTab) => void;
  onSelectTransaction: (id: string) => void;
  transactions: Transaction[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onSelectTransaction,
  transactions,
}) => {
  const [query, setQuery] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent will handle opening
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Search items list
  const navItems: { id: NavigationTab; title: string; category: string; icon: any }[] = [
    { id: 'overview', title: 'Payment Command Center', category: 'Navigation', icon: LayoutDashboard },
    { id: 'live-ops', title: 'Live Operations Control Room', category: 'Navigation', icon: Radio },
    { id: 'analytics', title: 'Analytics & ROI Intelligence', category: 'Navigation', icon: BarChart3 },
    { id: 'transactions', title: 'Payment Operations Ledger', category: 'Navigation', icon: ReceiptText },
    { id: 'recovery', title: 'Recovery Decision Engine', category: 'Navigation', icon: RotateCw },
    { id: 'payment-journey', title: 'Payment Flow Journey', category: 'Navigation', icon: GitCommit },
    { id: 'simulator', title: 'Strategy Simulator', category: 'Navigation', icon: Sliders },
    { id: 'replay', title: 'Replay Studio', category: 'Navigation', icon: PlayCircle },
    { id: 'intent', title: 'Intent Guardian Radar', category: 'Navigation', icon: ShieldAlert },
    { id: 'disputes', title: 'Dispute Watch & Deflection', category: 'Navigation', icon: ShieldCheck },
    { id: 'ai-agents', title: 'AI Operations & Live Graph', category: 'Navigation', icon: Cpu },
    { id: 'system-health', title: 'Infrastructure Observatory', category: 'Navigation', icon: Server },
    { id: 'incidents', title: 'Incident Commander', category: 'Navigation', icon: AlertOctagon },
    { id: 'routes', title: 'Payment Routes & Scoring', category: 'Navigation', icon: Network },
    { id: 'sandbox', title: 'Checkout & Switch Sandbox', category: 'Navigation', icon: CreditCard },
    { id: 'webhooks', title: 'Webhooks Telemetry Stream', category: 'Navigation', icon: Send },
    { id: 'audit', title: 'Immutable Audit Trail', category: 'Navigation', icon: History },
  ];

  const filteredNav = navItems.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.id.toLowerCase().includes(query.toLowerCase())
  );

  const filteredTxns = transactions
    .filter(
      (txn) =>
        txn.id.toLowerCase().includes(query.toLowerCase()) ||
        txn.merchantName.toLowerCase().includes(query.toLowerCase()) ||
        txn.paymentMethod.toLowerCase().includes(query.toLowerCase()) ||
        (txn.failureCategory && txn.failureCategory.toLowerCase().includes(query.toLowerCase()))
    )
    .slice(0, 5);

  const handleSelectNav = (tab: NavigationTab) => {
    onSelectTab(tab);
    onClose();
  };

  const handleSelectTxn = (id: string) => {
    onSelectTransaction(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
      />

      <div
        id="command-palette-modal"
        className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150"
      >
        {/* Search input header */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 bg-slate-950/60">
          <Search className="w-5 h-5 text-indigo-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, transaction ID, or destination..."
            className="w-full bg-transparent text-white placeholder-slate-500 text-sm focus:outline-none font-sans"
          />
          <kbd className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
          {/* Matching Navigation Pages */}
          {filteredNav.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">
                Capabilities & Views
              </div>
              {filteredNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectNav(item.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-800/80 transition group text-left"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon className="w-4 h-4 text-indigo-400 group-hover:text-indigo-300" />
                      <span className="font-medium">{item.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-400">
                      Jump →
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Matching Transactions */}
          {filteredTxns.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-800/80">
              <div className="px-3 py-1 text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">
                Matching Transactions
              </div>
              {filteredTxns.map((txn) => (
                <button
                  key={txn.id}
                  onClick={() => handleSelectTxn(txn.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-800/80 transition group text-left"
                >
                  <div className="flex items-center space-x-2.5">
                    <ReceiptText className="w-4 h-4 text-emerald-400" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-white">{txn.id}</span>
                        <span className="text-[10px] text-slate-400 font-mono">₹{txn.amount}</span>
                        <span className="text-[10px] text-slate-500">• {txn.merchantName}</span>
                      </div>
                      {txn.failureCategory && (
                        <span className="text-[10px] text-rose-400 font-mono">
                          {txn.failureCategory}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-indigo-400 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800/60">
                    Open Drawer
                  </span>
                </button>
              ))}
            </div>
          )}

          {filteredNav.length === 0 && filteredTxns.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No matching capabilities or transactions found.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between font-mono">
          <span>Use ⌘K to open command palette anywhere</span>
          <span>Re:Pay Intelligence Core</span>
        </div>
      </div>
    </div>
  );
};
