import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  FileSpreadsheet,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Zap,
  LayoutGrid,
  List,
  Download,
  Copy,
  Check,
  Radio,
  SlidersHorizontal,
  ArrowRight,
  TrendingUp,
  Activity,
  CreditCard,
  Building2,
  Smartphone,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { Transaction, PaymentMethod, TransactionStatus } from '../types/index.js';
import { CreateTransactionModal } from '../components/CreateTransactionModal.js';
import { ImportTransactionsModal } from '../components/ImportTransactionsModal.js';
import { RawErrorDiagnosticianModal } from '../components/RawErrorDiagnosticianModal.js';
import { executeRecovery } from '../lib/api.js';

interface TransactionsViewProps {
  transactions: Transaction[];
  onSelectTransaction: (id: string) => void;
  onRefresh: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  onSelectTransaction,
  onRefresh,
}) => {
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'TABLE' | 'CARDS'>('TABLE');
  const [sortBy, setSortBy] = useState<'TIME' | 'AMOUNT' | 'UPLIFT'>('TIME');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showDiagnosticianModal, setShowDiagnosticianModal] = useState<boolean>(false);

  // Quick action feedback
  const [recoveringId, setRecoveringId] = useState<string | null>(null);
  const [recoveredSuccessId, setRecoveredSuccessId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    showToast(`Copied ${id} to clipboard`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleQuickRecover = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecoveringId(id);
    try {
      await executeRecovery(id);
      setRecoveredSuccessId(id);
      showToast(`Autonomous recovery dispatched for ${id}!`);
      setTimeout(() => {
        setRecoveredSuccessId(null);
        onRefresh();
      }, 1000);
    } catch (err: any) {
      showToast(`Recovery failed: ${err.message}`);
    } finally {
      setRecoveringId(null);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Transaction ID', 'Amount', 'Currency', 'Payment Method', 'Merchant', 'Status', 'Failure Code', 'Created At'];
    const rows = filtered.map((t) => [
      t.id,
      t.amount,
      t.currency,
      t.paymentMethod,
      `"${t.merchantName || 'Direct'}"`,
      t.status,
      `"${t.failureCode || ''}"`,
      t.createdAt,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `repay_transactions_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filtered.length} transactions to CSV`);
  };

  // Filter & Sort Logic
  const filtered = transactions.filter((txn) => {
    if (statusFilter !== 'ALL' && txn.status !== statusFilter) return false;
    if (methodFilter !== 'ALL' && txn.paymentMethod !== methodFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchId = txn.id.toLowerCase().includes(q);
      const matchMerchant = txn.merchantName?.toLowerCase().includes(q);
      const matchMethod = txn.paymentMethod?.toLowerCase().includes(q);
      const matchCode = txn.failureCode?.toLowerCase().includes(q);
      if (!matchId && !matchMerchant && !matchMethod && !matchCode) return false;
    }
    return true;
  }).sort((a, b) => {
    let diff = 0;
    if (sortBy === 'TIME') {
      diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } else if (sortBy === 'AMOUNT') {
      diff = (b.amount || 0) - (a.amount || 0);
    } else if (sortBy === 'UPLIFT') {
      diff = (b.recoveryUplift || 0) - (a.recoveryUplift || 0);
    }
    return sortOrder === 'ASC' ? -diff : diff;
  });

  // Calculate High-level HUD Stats
  const totalVolume = transactions.reduce((acc, t) => acc + (t.amount || 0), 0);
  const successCount = transactions.filter((t) => t.status === 'SUCCESS').length;
  const recoveredCount = transactions.filter((t) => t.status === 'RECOVERED').length;
  const failedCount = transactions.filter((t) => t.status === 'FAILED').length;
  const totalCount = transactions.length || 1;
  const effectiveSuccessRate = (((successCount + recoveredCount) / totalCount) * 100).toFixed(1);
  const recoveredRevenue = transactions
    .filter((t) => t.status === 'RECOVERED')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  const getMethodIcon = (method: PaymentMethod) => {
    switch (method) {
      case 'UPI':
        return <Smartphone className="w-3.5 h-3.5 text-indigo-400" />;
      case 'CARD':
        return <CreditCard className="w-3.5 h-3.5 text-emerald-400" />;
      case 'NETBANKING':
        return <Building2 className="w-3.5 h-3.5 text-blue-400" />;
      default:
        return <Zap className="w-3.5 h-3.5 text-amber-400" />;
    }
  };

  return (
    <div id="repay-transactions-hub-view" className="space-y-6 select-none font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 right-6 z-50 bg-slate-900 border border-indigo-500/80 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-medium font-sans"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Real-Time Telemetry HUD Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Ingested */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md backdrop-blur">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>TOTAL VOLUME</span>
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-extrabold text-white font-mono mt-1">
            ₹{(totalVolume / 100000).toFixed(1)}L
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{transactions.length} total operations</div>
        </div>

        {/* Effective Success Rate */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md backdrop-blur">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>EFFECTIVE CONVERSION</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-extrabold text-emerald-400 font-mono mt-1">
            {effectiveSuccessRate}%
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-0.5">+{recoveredCount} recovered autonomously</div>
        </div>

        {/* Recovered Volume */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md backdrop-blur">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>RECOVERED VALUE</span>
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-extrabold text-indigo-300 font-mono mt-1">
            ₹{(recoveredRevenue / 100000).toFixed(1)}L
          </div>
          <div className="text-[11px] text-indigo-400 mt-0.5">Saved from gateway drops</div>
        </div>

        {/* Live Failure Ingestion */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-md backdrop-blur">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>ACTIVE AT RISK</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-extrabold text-rose-400 font-mono mt-1">
            {failedCount} Dropouts
          </div>
          <div className="text-[11px] text-rose-400/80 mt-0.5">Awaiting mitigation loop</div>
        </div>
      </div>

      {/* 2. Header & Action Center */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl backdrop-blur">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-white tracking-tight">Payment Operations Ledger</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-950/80 text-indigo-300 border border-indigo-700/60 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Stream Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Showing {filtered.length} of {transactions.length} audited payment lifecycle records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Diagnostic modal triggers */}
          <button
            id="btn-open-diagnostician"
            onClick={() => setShowDiagnosticianModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Raw Gateway Parse</span>
          </button>

          <button
            id="btn-import-transactions"
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition"
            title="Download CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-300" />
            <span>Export</span>
          </button>

          <button
            id="btn-create-transaction"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-900/30 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Custom Txn</span>
          </button>
        </div>
      </div>

      {/* 3. Search, Smart Filters & View Mode Toggles */}
      <div className="space-y-3 p-4 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-md">
        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'All Operations', count: transactions.length },
              { id: 'FAILED', label: 'Failed (Drops)', count: failedCount, color: 'text-rose-400' },
              { id: 'RECOVERED', label: 'Recovered', count: recoveredCount, color: 'text-indigo-400' },
              { id: 'SUCCESS', label: 'Healthy Success', count: successCount, color: 'text-emerald-400' },
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setStatusFilter(chip.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  statusFilter === chip.id
                    ? 'bg-slate-800 text-white border border-slate-700 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950/60'
                }`}
              >
                <span>{chip.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-slate-950 border border-slate-800 ${chip.color || 'text-slate-400'}`}>
                  {chip.count}
                </span>
              </button>
            ))}
          </div>

          {/* View mode toggle (Table vs Cards) */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setViewMode('TABLE')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'TABLE' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('CARDS')}
              className={`p-1.5 rounded-lg transition ${
                viewMode === 'CARDS' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Method dropdown */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-800/80">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Transaction ID, Merchant, Failure Reason Code, or Customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-2 text-[10px] text-slate-400 hover:text-white bg-slate-800 px-1.5 py-0.5 rounded"
              >
                Clear
              </button>
            )}
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition font-mono"
            >
              <option value="ALL">All Payment Rails</option>
              <option value="UPI">UPI (Turbo / Intent / QR)</option>
              <option value="CARD">Credit & Debit Cards (3DS)</option>
              <option value="NETBANKING">Netbanking Direct Switch</option>
              <option value="WALLET">Wallets / PPI</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Display View: Table or Cards */}
      {viewMode === 'TABLE' ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden backdrop-blur">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-950/90 text-slate-400 uppercase tracking-wider font-semibold font-mono border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th
                    className="py-3 px-4 cursor-pointer hover:text-white transition"
                    onClick={() => {
                      setSortBy('AMOUNT');
                      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <span>Amount</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-500" />
                    </div>
                  </th>
                  <th className="py-3 px-4">Rail</th>
                  <th className="py-3 px-4">Merchant</th>
                  <th className="py-3 px-4">Switch Route</th>
                  <th className="py-3 px-4">Lifecycle Status</th>
                  <th className="py-3 px-4">Autonomous Uplift</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filtered.map((txn, index) => {
                  const isSuccess = txn.status === 'SUCCESS';
                  const isRecovered = txn.status === 'RECOVERED';
                  const isFailed = txn.status === 'FAILED';
                  const uplift = txn.recoveryUplift || (isRecovered ? 87 : isFailed ? 78 : 0);
                  const isBeingRecovered = recoveringId === txn.id;
                  const isRecentlyRecovered = recoveredSuccessId === txn.id;

                  return (
                    <motion.tr
                      key={txn.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.15, delay: Math.min(index * 0.02, 0.3) }}
                      onClick={() => onSelectTransaction(txn.id)}
                      className="hover:bg-slate-800/60 cursor-pointer transition-colors group"
                    >
                      {/* ID with copyable hover */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSuccess ? 'bg-emerald-400' : isRecovered ? 'bg-indigo-400 animate-pulse' : 'bg-rose-400'
                            }`}
                          />
                          <span>{txn.id}</span>
                          <button
                            onClick={(e) => handleCopyId(txn.id, e)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-white transition"
                            title="Copy ID"
                          >
                            {copiedId === txn.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 font-bold font-mono text-white text-sm">
                        ₹{txn.amount?.toLocaleString('en-IN')}
                      </td>

                      {/* Method */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[10px] font-semibold">
                          {getMethodIcon(txn.paymentMethod)}
                          <span>{txn.paymentMethod}</span>
                        </span>
                      </td>

                      {/* Merchant */}
                      <td className="py-3.5 px-4 text-slate-300 font-medium">{txn.merchantName || 'Swiggy Direct'}</td>

                      {/* Route */}
                      <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                        {txn.routeName || 'Turbo UPI Multi-Rail'}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono ${
                            isSuccess
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : isRecovered || isRecentlyRecovered
                              ? 'bg-indigo-950 text-indigo-300 border border-indigo-800 shadow-sm shadow-indigo-950/50'
                              : 'bg-rose-950 text-rose-300 border border-rose-800'
                          }`}
                        >
                          {isSuccess && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                          {(isRecovered || isRecentlyRecovered) && <Sparkles className="w-3 h-3 text-indigo-400" />}
                          {isFailed && !isRecentlyRecovered && <AlertTriangle className="w-3 h-3 text-rose-400" />}
                          <span>{isRecentlyRecovered ? 'RECOVERED' : txn.status}</span>
                        </span>
                      </td>

                      {/* Uplift */}
                      <td className="py-3.5 px-4">
                        {isFailed || isRecovered ? (
                          <span className="text-emerald-400 font-mono font-bold text-[11px] flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-emerald-400" />
                            +{uplift}% Uplift
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px]">Nominal (0%)</span>
                        )}
                      </td>

                      {/* Timestamp */}
                      <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                        {new Date(txn.createdAt).toLocaleTimeString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          {isFailed && (
                            <button
                              onClick={(e) => handleQuickRecover(txn.id, e)}
                              disabled={isBeingRecovered}
                              className="px-2.5 py-1 bg-indigo-600/90 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 shadow-sm"
                            >
                              {isBeingRecovered ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <Zap className="w-3 h-3 text-amber-300" />
                              )}
                              <span>Smart Retry</span>
                            </button>
                          )}

                          <button
                            onClick={() => onSelectTransaction(txn.id)}
                            className="p-1.5 text-slate-400 hover:text-indigo-400 bg-slate-950 border border-slate-800 rounded-lg hover:border-slate-700 transition"
                            title="Inspect Deep Diagnostic"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((txn) => {
            const isSuccess = txn.status === 'SUCCESS';
            const isRecovered = txn.status === 'RECOVERED';
            const isFailed = txn.status === 'FAILED';

            return (
              <motion.div
                key={txn.id}
                whileHover={{ y: -3, scale: 1.01 }}
                onClick={() => onSelectTransaction(txn.id)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer bg-slate-900/90 shadow-md backdrop-blur flex flex-col justify-between space-y-4 ${
                  isFailed
                    ? 'border-rose-900/50 hover:border-rose-700/80'
                    : isRecovered
                    ? 'border-indigo-900/50 hover:border-indigo-700/80'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white">{txn.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
                          isSuccess
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : isRecovered
                            ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {txn.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-medium mt-1">{txn.merchantName}</div>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-base font-extrabold text-white">₹{txn.amount?.toLocaleString('en-IN')}</div>
                    <div className="text-[10px] text-slate-500">{new Date(txn.createdAt).toLocaleTimeString()}</div>
                  </div>
                </div>

                {/* Method & Route */}
                <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 text-xs space-y-1.5 font-mono">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Rail:</span>
                    <span className="text-slate-200 font-bold">{txn.paymentMethod}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Route:</span>
                    <span className="text-indigo-300 truncate max-w-[150px]">{txn.routeName || 'Turbo UPI Switch'}</span>
                  </div>
                  {txn.failureCode && (
                    <div className="flex items-center justify-between text-rose-400 pt-1 border-t border-slate-800">
                      <span>Dropout:</span>
                      <span className="font-bold">{txn.failureCode}</span>
                    </div>
                  )}
                </div>

                {/* Footer Action */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                  <span className="text-slate-400 font-mono text-[11px]">
                    Uplift: <strong className="text-emerald-400">+{txn.recoveryUplift || 84}%</strong>
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTransaction(txn.id);
                    }}
                    className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-bold text-xs"
                  >
                    <span>View Diagnostic</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateTransactionModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={(txn) => {
            setShowCreateModal(false);
            onRefresh();
            if (txn && txn.id) {
              onSelectTransaction(txn.id);
            }
          }}
          onCreated={(txn) => {
            setShowCreateModal(false);
            onRefresh();
            if (txn && txn.id) {
              onSelectTransaction(txn.id);
            }
          }}
        />
      )}

      {showImportModal && (
        <ImportTransactionsModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
          onImported={() => {
            setShowImportModal(false);
            onRefresh();
          }}
        />
      )}

      {showDiagnosticianModal && (
        <RawErrorDiagnosticianModal
          isOpen={showDiagnosticianModal}
          onClose={() => setShowDiagnosticianModal(false)}
          onSuccess={(txnId) => {
            setShowDiagnosticianModal(false);
            onSelectTransaction(txnId);
          }}
        />
      )}
    </div>
  );
};
