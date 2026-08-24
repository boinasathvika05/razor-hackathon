import React, { useState, useEffect } from 'react';
import { Sidebar, NavigationTab } from './components/Sidebar.js';
import { TopBar } from './components/TopBar.js';
import { CommandPalette } from './components/CommandPalette.js';
import { TransactionDrawer } from './components/TransactionDrawer.js';

// Views
import { DashboardView } from './views/DashboardView.js';
import { LiveOpsView } from './views/LiveOpsView.js';
import { TransactionsView } from './views/TransactionsView.js';
import { TransactionDetailView } from './views/TransactionDetailView.js';
import { RecoveryView } from './views/RecoveryView.js';
import { PaymentJourneyView } from './views/PaymentJourneyView.js';
import { SimulatorView } from './views/SimulatorView.js';
import { ReplayView } from './views/ReplayView.js';
import { IntentGuardianView } from './views/IntentGuardianView.js';
import { DisputeIntelligenceView } from './views/DisputeIntelligenceView.js';
import { AgentsView } from './views/AgentsView.js';
import { InfrastructureDoctorView } from './views/InfrastructureDoctorView.js';
import { IncidentCommanderView } from './views/IncidentCommanderView.js';
import { PaymentInfrastructureView } from './views/PaymentInfrastructureView.js';
import { CheckoutSandboxView } from './views/CheckoutSandboxView.js';
import { WebhooksView } from './views/WebhooksView.js';
import { AnalyticsView } from './views/AnalyticsView.js';
import { AuditLogView } from './views/AuditLogView.js';

// APIs & Types
import {
  fetchAnalyticsOverview,
  fetchTransactions,
  fetchRouteHealth,
  resetDemoTransaction,
  tickLiveStream,
  fetchIncidents,
} from './lib/api.js';
import { AnalyticsOverview, Transaction, RouteHealth } from './types/index.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab | 'transaction-detail'>('overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [selectedTxnId, setSelectedTxnId] = useState<string>('TXN_847291');
  const [drawerTxnId, setDrawerTxnId] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [routes, setRoutes] = useState<RouteHealth[]>([]);
  const [activeIncidentsCount, setActiveIncidentsCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [isTicking, setIsTicking] = useState<boolean>(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [analyticsData, txnsData, routesData, incidentsData] = await Promise.all([
        fetchAnalyticsOverview(),
        fetchTransactions({ limit: 50 }),
        fetchRouteHealth(),
        fetchIncidents().catch(() => []),
      ]);
      setAnalytics(analyticsData);
      setTransactions(txnsData.transactions);
      setRoutes(routesData);
      const activeIncidents = Array.isArray(incidentsData)
        ? incidentsData.filter((i) => i.status === 'ACTIVE' || i.status === 'MITIGATING')
        : [];
      setActiveIncidentsCount(activeIncidents.length);
    } catch (err) {
      console.error('Failed to load application telemetry data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectTransaction = (id: string, openDrawerOnly: boolean = false) => {
    setSelectedTxnId(id);
    if (openDrawerOnly) {
      setDrawerTxnId(id);
    } else {
      setActiveTab('transaction-detail');
    }
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await resetDemoTransaction();
      await loadData();
      setSelectedTxnId('TXN_847291');
    } catch (err) {
      console.error('Failed to reset demo transaction', err);
    } finally {
      setIsResetting(false);
    }
  };

  const handleTriggerTick = async () => {
    setIsTicking(true);
    try {
      await tickLiveStream();
      await loadData();
    } catch (err) {
      console.error('Failed to trigger stream tick', err);
    } finally {
      setIsTicking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
      {/* 1. Left Side Panel Navigation */}
      <Sidebar
        activeTab={activeTab === 'transaction-detail' ? 'transactions' : activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        systemStatus={activeIncidentsCount > 0 ? 'DEGRADED' : 'HEALTHY'}
        activeIncidentsCount={activeIncidentsCount}
      />

      {/* 2. Top Bar with Search, Breadcrumbs, and Quick Controls */}
      <TopBar
        activeTab={activeTab === 'transaction-detail' ? 'transactions' : activeTab}
        isCollapsed={isSidebarCollapsed}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
        onTriggerTick={handleTriggerTick}
        isTicking={isTicking}
        activeIncidentsCount={activeIncidentsCount}
      />

      {/* 3. Global Command Palette (⌘K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTab={(tab) => setActiveTab(tab)}
        onSelectTransaction={(id) => handleSelectTransaction(id, true)}
        transactions={transactions}
      />

      {/* 4. Slide-over Transaction Quick Drawer */}
      <TransactionDrawer
        isOpen={drawerTxnId !== null}
        onClose={() => setDrawerTxnId(null)}
        transactionId={drawerTxnId}
        onOpenFullDetail={(id) => {
          setDrawerTxnId(null);
          handleSelectTransaction(id, false);
        }}
      />

      {/* 5. Main Viewport Content Area (adjusted for collapsible side panel) */}
      <main
        className={`flex-1 transition-all duration-200 ease-out px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full ${
          isSidebarCollapsed ? 'ml-[72px]' : 'ml-[252px]'
        }`}
      >
        {/* Command: Overview / Dashboard */}
        {activeTab === 'overview' && (
          <DashboardView
            analytics={analytics}
            isLoading={isLoading}
            transactions={transactions}
            routes={routes}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
            onOpenDemoTxn={() => handleSelectTransaction('TXN_847291', false)}
            onOpenReplay={() => {
              setSelectedTxnId('TXN_847291');
              setActiveTab('replay');
            }}
            onOpenSimulator={() => setActiveTab('simulator')}
          />
        )}

        {/* Command: Live Operations */}
        {activeTab === 'live-ops' && (
          <LiveOpsView
            transactions={transactions}
            routes={routes}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Command: Analytics & ROI */}
        {activeTab === 'analytics' && (
          <AnalyticsView />
        )}

        {/* Payments: Transactions Ledger */}
        {activeTab === 'transactions' && (
          <TransactionsView
            transactions={transactions}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
            onRefresh={loadData}
          />
        )}

        {/* Payments: Single Transaction Deep Diagnostic */}
        {activeTab === 'transaction-detail' && (
          <TransactionDetailView
            transactionId={selectedTxnId}
            onBack={() => setActiveTab('transactions')}
            onOpenReplay={() => setActiveTab('replay')}
          />
        )}

        {/* Payments: Recovery Engine */}
        {activeTab === 'recovery' && (
          <RecoveryView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Payments: Payment Journey Traces */}
        {activeTab === 'payment-journey' && (
          <PaymentJourneyView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Payments: Counterfactual Strategy Simulator */}
        {activeTab === 'simulator' && (
          <SimulatorView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Payments: Wire Protocol Replay Studio */}
        {activeTab === 'replay' && (
          <ReplayView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Intelligence: Intent Guardian */}
        {activeTab === 'intent' && (
          <IntentGuardianView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Intelligence: Dispute Watch */}
        {activeTab === 'disputes' && (
          <DisputeIntelligenceView
            initialTransactionId={selectedTxnId}
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Intelligence: AI Operations */}
        {activeTab === 'ai-agents' && (
          <AgentsView />
        )}

        {/* Infrastructure: System Health & Doctor */}
        {activeTab === 'system-health' && (
          <InfrastructureDoctorView />
        )}

        {/* Infrastructure: Incident Commander */}
        {activeTab === 'incidents' && (
          <IncidentCommanderView />
        )}

        {/* Infrastructure: Payment Routes & Scoring */}
        {activeTab === 'routes' && (
          <PaymentInfrastructureView />
        )}

        {/* Developer: Checkout & Switch Sandbox */}
        {activeTab === 'sandbox' && (
          <CheckoutSandboxView
            onSelectTransaction={(id) => handleSelectTransaction(id, false)}
          />
        )}

        {/* Developer: Webhooks Telemetry Stream */}
        {activeTab === 'webhooks' && (
          <WebhooksView />
        )}

        {/* Developer: Immutable Audit Trail */}
        {activeTab === 'audit' && (
          <AuditLogView />
        )}
      </main>
    </div>
  );
}
