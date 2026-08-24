import React, { useState, useEffect } from 'react';
import {
  fetchInfrastructureSandboxState,
  redeliverSandboxWebhook,
} from '../lib/api.js';
import { WebhookDeliveryRecord } from '../types/index.js';
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  RotateCw,
  Terminal,
  Clock,
  ExternalLink,
  Zap,
} from 'lucide-react';

export const WebhooksView: React.FC = () => {
  const [webhooks, setWebhooks] = useState<WebhookDeliveryRecord[]>([]);
  const [selectedWebhook, setSelectedWebhook] = useState<WebhookDeliveryRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [redeliveringId, setRedeliveringId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const loadWebhooks = async () => {
    try {
      const data = await fetchInfrastructureSandboxState();
      setWebhooks(data.webhookQueue || []);
      if (data.webhookQueue?.length > 0 && !selectedWebhook) {
        setSelectedWebhook(data.webhookQueue[0]);
      }
    } catch (err) {
      console.error('Failed to load webhook queue', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWebhooks();
    const interval = setInterval(loadWebhooks, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRedeliver = async (webhookId: string) => {
    setRedeliveringId(webhookId);
    setNotification(null);
    try {
      await redeliverSandboxWebhook(webhookId);
      setNotification(`Webhook ${webhookId} redelivered successfully with HTTP 200 OK.`);
      await loadWebhooks();
      setTimeout(() => setNotification(null), 4000);
    } catch (err: any) {
      setNotification(`Redelivery failed: ${err.message}`);
    } finally {
      setRedeliveringId(null);
    }
  };

  return (
    <div id="webhooks-view" className="space-y-6 animate-in fade-in duration-200">
      {/* 1. View Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Send className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wide">
              DEVELOPER WEBHOOKS STREAM
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Merchant Event Notification Queue & Redelivery Telemetry
          </h2>
          <p className="text-xs text-slate-400">
            Inspect HMAC signatures, payload schema timestamps, HTTP response latency, and trigger manual redeliveries.
          </p>
        </div>

        <button
          onClick={loadWebhooks}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {notification && (
        <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-700/80 text-indigo-200 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="font-mono">{notification}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400">STATUS UPDATED</span>
        </div>
      )}

      {/* 2. Dual-Pane Layout: Webhook Queue (Left) + Payload Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Webhook List (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-400 uppercase font-mono">
              Delivery Queue ({webhooks.length})
            </h3>
            <span className="text-[10px] font-mono text-slate-400">Live Buffer</span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {webhooks.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 font-mono">
                No webhooks in queue. Trigger a transaction to emit events.
              </div>
            ) : (
              webhooks.map((wh) => {
                const isSelected = selectedWebhook?.id === wh.id;
                const isDelivered = wh.status === 'DELIVERED';

                return (
                  <div
                    key={wh.id}
                    onClick={() => setSelectedWebhook(wh)}
                    className={`p-3.5 rounded-xl border transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-950'
                        : isDelivered
                        ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                        : 'bg-rose-950/20 border-rose-900/60 hover:border-rose-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-white">
                        {wh.event}
                      </span>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isDelivered
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {wh.responseCode ? `${wh.responseCode} ${wh.status}` : wh.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>Txn: {wh.transactionId}</span>
                      <span>Attempts: {wh.attempts}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Webhook Payload & Headers Inspector (7 cols) */}
        {selectedWebhook ? (
          <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="space-y-1">
                <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase">
                  Webhook Inspector
                </span>
                <h3 className="text-base font-bold text-white font-mono">{selectedWebhook.event}</h3>
                <span className="text-xs font-mono text-slate-400">
                  Target Endpoint: {selectedWebhook.endpointUrl || 'https://merchant.api/webhooks/repay'}
                </span>
              </div>

              <button
                onClick={() => handleRedeliver(selectedWebhook.id)}
                disabled={redeliveringId === selectedWebhook.id}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                <RotateCw
                  className={`w-3.5 h-3.5 ${
                    redeliveringId === selectedWebhook.id ? 'animate-spin' : ''
                  }`}
                />
                <span>Redeliver Webhook</span>
              </button>
            </div>

            {/* Metric Strip */}
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-500 block">RESPONSE CODE</span>
                <span
                  className={`text-base font-bold ${
                    selectedWebhook.status === 'DELIVERED' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {selectedWebhook.responseCode || '504'}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">LATENCY</span>
                <span className="text-base font-bold text-white">
                  {selectedWebhook.latencyMs || 140}ms
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">ATTEMPTS</span>
                <span className="text-base font-bold text-indigo-300">
                  {selectedWebhook.attempts} / 5
                </span>
              </div>
            </div>

            {/* JSON Payload */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 font-mono text-xs">
              <div className="flex items-center space-x-2 text-indigo-400">
                <Terminal className="w-3.5 h-3.5" />
                <span>JSON Payload Body</span>
              </div>
              <pre className="p-3 rounded bg-slate-900 text-indigo-300 text-[11px] overflow-x-auto max-h-64 scrollbar-thin scrollbar-thumb-slate-800">
                {JSON.stringify(
                  selectedWebhook.payload || {
                    event: selectedWebhook.event,
                    transaction_id: selectedWebhook.transactionId,
                    timestamp: selectedWebhook.timestamp,
                    status: selectedWebhook.status,
                    signature: 'hmac_sha256_e829fa0129bca...',
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 p-12 text-center text-slate-500 text-xs">
            Select a webhook to inspect its payload and delivery telemetry.
          </div>
        )}
      </div>
    </div>
  );
};
