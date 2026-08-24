import React, { useState, useEffect } from 'react';
import {
  Server,
  Building2,
  Activity,
  Layers,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Zap,
  Clock,
  Radio,
  Send,
  RefreshCw,
  Cpu,
  ArrowRight,
  Shield,
  Search,
} from 'lucide-react';
import {
  fetchInfrastructureSandboxState,
  applySandboxScenario,
  resetSandboxScenario,
  updateSandboxBank,
  updateSandboxRoutingWeights,
  redeliverSandboxWebhook,
} from '../lib/api.js';
import {
  BankEntity,
  SimulatedRoute,
  PaymentProviderEntity,
  RoutingWeights,
  InfrastructureScenario,
  NormalizedPaymentEvent,
  WebhookDeliveryRecord,
} from '../types/index.js';

export const PaymentInfrastructureView: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [providerMode, setProviderMode] = useState<string>('simulation');
  const [banks, setBanks] = useState<BankEntity[]>([]);
  const [providers, setProviders] = useState<PaymentProviderEntity[]>([]);
  const [routes, setRoutes] = useState<SimulatedRoute[]>([]);
  const [weights, setWeights] = useState<RoutingWeights>({
    successRateWeight: 0.45,
    availabilityWeight: 0.25,
    latencyWeight: 0.2,
    reliabilityWeight: 0.1,
  });
  const [scenarios, setScenarios] = useState<InfrastructureScenario[]>([]);
  const [recentEvents, setRecentEvents] = useState<NormalizedPaymentEvent[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookDeliveryRecord[]>([]);
  const [avgLatencyMs, setAvgLatencyMs] = useState<number>(160);
  const [currentSuccessRate, setCurrentSuccessRate] = useState<number>(0.94);

  // Active tab
  const [activeTab, setActiveTab] = useState<'topology' | 'banks' | 'scenarios' | 'events' | 'webhooks'>('topology');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [selectedBankId, setSelectedBankId] = useState<string>('bank_hdfc');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const loadData = async () => {
    try {
      const data = await fetchInfrastructureSandboxState();
      setProviderMode(data.providerMode);
      setBanks(data.banks || []);
      setProviders(data.providers || []);
      setRoutes(data.routes || []);
      if (data.routingWeights) setWeights(data.routingWeights);
      setScenarios(data.activeScenarios || []);
      setRecentEvents(data.recentEvents || []);
      setWebhooks(data.webhookQueue || []);
      setAvgLatencyMs(data.avgLatencyMs || 160);
      setCurrentSuccessRate(data.currentSuccessRate || 0.94);
    } catch (err) {
      console.error('Failed to load sandbox infrastructure state:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleApplyScenario = async (scenarioId: string) => {
    try {
      await applySandboxScenario(scenarioId);
      setActionMessage(`Scenario applied: Simulation behavior dynamically updated.`);
      await loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleResetScenario = async (scenarioId?: string) => {
    try {
      await resetSandboxScenario(scenarioId);
      setActionMessage(scenarioId ? `Scenario reset.` : `All scenarios reset to baseline health.`);
      await loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleBankHealthChange = async (bankId: string, status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE', latency: number, success: number) => {
    try {
      await updateSandboxBank(bankId, {
        status,
        latencyMs: latency,
        successRate: success,
        timeoutRate: status === 'DEGRADED' ? 0.18 : status === 'OUTAGE' ? 0.45 : 0.02,
      });
      setActionMessage(`Bank ${bankId} parameters updated.`);
      await loadData();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleWeightSave = async () => {
    try {
      await updateSandboxRoutingWeights(weights);
      setActionMessage('Routing scoring weights saved and applied to route selection engine.');
      await loadData();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  const handleRedeliverWebhook = async (webhookId: string) => {
    try {
      await redeliverSandboxWebhook(webhookId);
      setActionMessage(`Webhook ${webhookId} redelivered successfully.`);
      await loadData();
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      setActionMessage(`Error: ${err.message}`);
    }
  };

  return (
    <div id="payment-infrastructure-view" className="space-y-6">
      {/* Top Banner / Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg border border-indigo-500/30">
                <Server className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Payment Infrastructure & Simulation Core</h1>
                <p className="text-sm text-slate-400">
                  Backend-driven payment rail orchestration with dynamic bank degradation, smart routing & normalized event telemetry
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-3 py-1.5 bg-slate-800/80 border border-slate-700 rounded-lg text-xs flex items-center gap-2">
              <span className="text-slate-400">Provider:</span>
              <span className="font-semibold text-emerald-400 uppercase tracking-wider">{providerMode}</span>
            </div>

            <div className="px-3 py-1.5 bg-slate-800/80 border border-slate-700 rounded-lg text-xs flex items-center gap-2">
              <span className="text-slate-400">Avg CBS Latency:</span>
              <span className="font-semibold text-cyan-300">{avgLatencyMs} ms</span>
            </div>

            <div className="px-3 py-1.5 bg-slate-800/80 border border-slate-700 rounded-lg text-xs flex items-center gap-2">
              <span className="text-slate-400">Network Success:</span>
              <span className="font-semibold text-indigo-300">{(currentSuccessRate * 100).toFixed(1)}%</span>
            </div>

            <button
              id="btn-refresh-infra"
              onClick={loadData}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors border border-slate-700"
              title="Refresh Infrastructure State"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionMessage && (
          <div className="mt-4 p-3 bg-indigo-950/80 border border-indigo-800 text-indigo-200 rounded-lg text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-400" />
            {actionMessage}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 mt-6 border-t border-slate-800/80 pt-4 overflow-x-auto">
          {[
            { id: 'topology', label: 'Route & Gateway Topology', icon: Layers },
            { id: 'banks', label: 'Bank Entities Matrix', icon: Building2 },
            { id: 'scenarios', label: 'Chaos & Incident Injection', icon: AlertTriangle },
            { id: 'events', label: 'Normalized Event Bus', icon: Radio },
            { id: 'webhooks', label: 'Webhook Delivery Queue', icon: Send },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-infra-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: ROUTE & GATEWAY TOPOLOGY */}
      {activeTab === 'topology' && (
        <div className="space-y-6">
          {/* Scoring Weights Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                  Dynamic Route Scoring Engine Weights
                </h3>
              </div>
              <button
                id="btn-save-weights"
                onClick={handleWeightSave}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium shadow transition-colors"
              >
                Save & Apply Weights
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Success Rate Weight</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(weights.successRateWeight * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={weights.successRateWeight}
                  onChange={(e) => setWeights({ ...weights, successRateWeight: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Availability Weight</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(weights.availabilityWeight * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={weights.availabilityWeight}
                  onChange={(e) => setWeights({ ...weights, availabilityWeight: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Latency Penalty Weight</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(weights.latencyWeight * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={weights.latencyWeight}
                  onChange={(e) => setWeights({ ...weights, latencyWeight: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Reliability / SLA Weight</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {(weights.reliabilityWeight * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={weights.reliabilityWeight}
                  onChange={(e) => setWeights({ ...weights, reliabilityWeight: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Active Routes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {routes.map((route) => {
              const isDegraded = route.status === 'DEGRADED';
              const isOutage = route.status === 'OUTAGE';
              return (
                <div
                  key={route.routeId}
                  id={`card-route-${route.routeId}`}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-4 shadow-sm relative overflow-hidden transition-all ${
                    isOutage
                      ? 'border-rose-500/50 bg-rose-50/10'
                      : isDegraded
                      ? 'border-amber-500/50 bg-amber-50/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                          {route.routeName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {route.paymentMethod}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {route.providerName}
                      </p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isOutage
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border border-rose-300'
                          : isDegraded
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-300'
                      }`}
                    >
                      {route.status}
                    </span>
                  </div>

                  {route.activeMitigation && (
                    <div className="mt-2.5 p-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded text-[11px] text-amber-800 dark:text-amber-300">
                      ⚡ <strong>Mitigation:</strong> {route.activeMitigation}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Success</span>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {(route.successRate != null ? (route.successRate * 100).toFixed(1) : '94.0')}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Latency</span>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {route.latencyMs ?? 150}ms
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Weight</span>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {(route.weight != null ? route.weight : 1.0).toFixed(2)}x
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: BANK ENTITIES MATRIX */}
      {activeTab === 'banks' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {banks.map((bank) => {
              const isDegraded = bank.status === 'DEGRADED';
              const isOutage = bank.status === 'OUTAGE';
              return (
                <div
                  key={bank.bankId}
                  id={`card-bank-${bank.bankId}`}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm space-y-4 ${
                    isOutage
                      ? 'border-rose-500 bg-rose-50/10'
                      : isDegraded
                      ? 'border-amber-500 bg-amber-50/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{bank.name}</h4>
                        <span className="text-xs text-slate-500">Core Switch Code: {bank.code}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isOutage
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400'
                          : isDegraded
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {bank.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                    <div>
                      <span className="text-slate-500">Success Rate:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 ml-1">
                        {(bank.successRate != null ? (bank.successRate * 100).toFixed(1) : '95.0')}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Latency:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 ml-1">{bank.latencyMs ?? 150} ms</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Timeout Rate:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 ml-1">
                        {(bank.timeoutRate != null ? (bank.timeoutRate * 100).toFixed(1) : '2.0')}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Availability:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 ml-1">
                        {(bank.availability != null ? bank.availability : 99.0).toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Manual Quick State Controls */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      id={`btn-bank-healthy-${bank.bankId}`}
                      onClick={() => handleBankHealthChange(bank.bankId, 'HEALTHY', 150, 0.95)}
                      className="flex-1 py-1.5 px-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-medium rounded border border-emerald-300 dark:border-emerald-800 transition-colors text-center"
                    >
                      Set Healthy
                    </button>
                    <button
                      id={`btn-bank-degrade-${bank.bankId}`}
                      onClick={() => handleBankHealthChange(bank.bankId, 'DEGRADED', 4800, 0.72)}
                      className="flex-1 py-1.5 px-2 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-xs font-medium rounded border border-amber-300 dark:border-amber-800 transition-colors text-center"
                    >
                      Degrade (4.8s)
                    </button>
                    <button
                      id={`btn-bank-outage-${bank.bankId}`}
                      onClick={() => handleBankHealthChange(bank.bankId, 'OUTAGE', 6000, 0.45)}
                      className="flex-1 py-1.5 px-2 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-medium rounded border border-rose-300 dark:border-rose-800 transition-colors text-center"
                    >
                      Outage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CHAOS & SCENARIO INJECTION */}
      {activeTab === 'scenarios' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Scenarios directly modify the behavioral parameters of the underlying payment engine, provoking genuine downstream latency, timeout, and failure events.
            </p>
            <button
              id="btn-reset-all-scenarios"
              onClick={() => handleResetScenario()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All to Healthy
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scenarios.map((scn) => {
              return (
                <div
                  key={scn.scenarioId}
                  id={`scenario-${scn.scenarioId}`}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm space-y-3 ${
                    scn.isActive
                      ? 'border-indigo-500 bg-indigo-50/10 ring-1 ring-indigo-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{scn.title}</h4>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            scn.severity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : scn.severity === 'HIGH'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          }`}
                        >
                          {scn.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{scn.description}</p>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg text-xs text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-slate-800">
                    <strong>Simulated Impact:</strong> {scn.impactSummary}
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Status: {scn.isActive ? <span className="text-amber-500">ACTIVE INJECTION</span> : <span className="text-slate-400">INACTIVE</span>}
                    </span>

                    {scn.isActive ? (
                      <button
                        id={`btn-stop-scenario-${scn.scenarioId}`}
                        onClick={() => handleResetScenario(scn.scenarioId)}
                        className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg transition-colors"
                      >
                        Deactivate Scenario
                      </button>
                    ) : (
                      <button
                        id={`btn-apply-scenario-${scn.scenarioId}`}
                        onClick={() => handleApplyScenario(scn.scenarioId)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg shadow transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Inject Scenario
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: NORMALIZED EVENT BUS */}
      {activeTab === 'events' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                Normalized Payment Event Stream (Live Telemetry)
              </h3>
              <p className="text-xs text-slate-500">
                All payment state machine events emitted by the infrastructure engine for Re:Pay intelligence agents
              </p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter by transaction or event..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 sticky top-0 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Event Type</th>
                  <th className="py-2.5 px-3">Transaction ID</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentEvents
                  .filter(
                    (e) =>
                      !searchTerm ||
                      e.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      e.eventType.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .map((ev) => {
                    const isSuccess = ev.status === 'CAPTURED' || ev.status === 'AUTHORIZED' || ev.status === 'SUCCESS';
                    const isFail = ev.status === 'FAILED' || ev.eventType.includes('FAIL') || ev.eventType.includes('TIMEOUT');
                    return (
                      <tr key={ev.eventId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-3 font-semibold">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                              isFail
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : isSuccess
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {ev.eventType}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-300">{ev.transactionId}</td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">{ev.paymentMethod}</td>
                        <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200">
                          ₹{(ev.amount || 0).toLocaleString()}
                        </td>
                        <td className="py-2 px-3 font-bold text-[11px]">
                          {isFail ? (
                            <span className="text-rose-500">{ev.failureCode || 'FAILED'}</span>
                          ) : isSuccess ? (
                            <span className="text-emerald-500">CAPTURED</span>
                          ) : (
                            <span className="text-slate-400">{ev.status}</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-500 font-mono">
                          {ev.latencyMs ? `${ev.latencyMs}ms` : '—'}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: WEBHOOK DELIVERY QUEUE */}
      {activeTab === 'webhooks' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                Merchant Webhook Queue & Delivery Observability
              </h3>
              <p className="text-xs text-slate-500">
                Simulated asynchronous webhook notifications sent to merchant endpoints with delivery attempt tracking
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Webhook ID</th>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Payment ID</th>
                  <th className="py-2.5 px-3">Delivery Status</th>
                  <th className="py-2.5 px-3">Attempts</th>
                  <th className="py-2.5 px-3">HTTP Code</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {webhooks.map((wh) => {
                  return (
                    <tr key={wh.webhookId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{wh.webhookId}</td>
                      <td className="py-2.5 px-3 font-mono font-medium text-indigo-600 dark:text-indigo-400">
                        {wh.eventType}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">{wh.transactionId}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            wh.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : wh.status === 'DELAYED'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {wh.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{wh.deliveryAttempts}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 dark:text-slate-300">
                        {wh.responseCode || 200}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          id={`btn-redeliver-${wh.webhookId}`}
                          onClick={() => handleRedeliverWebhook(wh.webhookId)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white rounded text-[11px] font-medium text-slate-700 dark:text-slate-300 transition-colors"
                        >
                          Redeliver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
