import React, { useState } from 'react';
import { Transaction, FullAnalysisResponse } from '../types/index.js';
import { diagnoseRawGatewayPayload } from '../lib/api.js';
import {
  X,
  Cpu,
  Sparkles,
  Terminal,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface RawErrorDiagnosticianModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDiagnosed?: (txn: Transaction, analysis: FullAnalysisResponse) => void;
  onSuccess?: (txnId: string) => void;
}

export const RawErrorDiagnosticianModal: React.FC<RawErrorDiagnosticianModalProps> = ({
  isOpen,
  onClose,
  onDiagnosed,
  onSuccess,
}) => {
  const [merchantName, setMerchantName] = useState<string>('Production Gateway Feed');
  const [rawText, setRawText] = useState<string>(`{
  "error": {
    "code": "BAD_REQUEST_ERROR",
    "description": "Payment failed because issuing bank switch timed out after 30000ms",
    "source": "bank_issuer",
    "step": "payment_authorization",
    "reason": "payment_failed",
    "metadata": {
      "payment_id": "pay_O19dK9a28Lp0",
      "order_id": "order_H891bLka8",
      "bank": "HDFC Bank Ltd.",
      "method": "upi",
      "amount": 349900
    }
  }
}`);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const presets = [
    {
      label: 'Razorpay UPI Timeout',
      payload: `{
  "error": {
    "code": "BAD_REQUEST_ERROR",
    "description": "Payment was declined by the bank switch due to timeout.",
    "source": "bank",
    "step": "payment_authorization",
    "metadata": {
      "method": "upi",
      "bank": "HDFC Bank Ltd.",
      "amount": 2499
    }
  }
}`,
    },
    {
      label: 'Stripe Card Declined',
      payload: `{
  "type": "card_error",
  "code": "card_declined",
  "decline_code": "insufficient_funds",
  "message": "Your card has insufficient funds.",
  "payment_intent": {
    "id": "pi_3MtwBwLkdIwHu7ix28a3tqPa",
    "amount": 14999,
    "currency": "inr",
    "payment_method_types": ["card"]
  }
}`,
    },
    {
      label: 'NPCI UPI Error U19',
      payload: `{
  "respCode": "U19",
  "respMessage": "UPI Core Banking System is currently down / unavailable",
  "amount": 500,
  "vpa": "user@axisbank",
  "txnRef": "NPCI_891238912"
}`,
    },
  ];

  const handleDiagnose = async () => {
    if (!rawText.trim()) {
      setError('Please paste raw error payload or webhook log.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await diagnoseRawGatewayPayload(rawText, merchantName);
      if (typeof onDiagnosed === 'function') {
        onDiagnosed(res.transaction, res.analysis);
      }
      if (typeof onSuccess === 'function') {
        onSuccess(res.transaction.id);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Diagnosis failed. Please check payload syntax.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-lg text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                AI Raw Gateway Error Diagnostician
              </h2>
              <p className="text-xs text-slate-400">
                Paste real-world JSON webhook payloads, stack traces, or gateway response bodies.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Presets */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Gateway Presets:
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setRawText(p.payload)}
                  className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded border border-slate-700 transition"
                >
                  ⚡ {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Source / Merchant Context Name
            </label>
            <input
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              placeholder="E.g. Razorpay Webhook Ingest"
            />
          </div>

          {/* Raw Text Box */}
          <div>
            <div className="flex justify-between items-center text-xs text-slate-300 mb-1">
              <label className="font-semibold flex items-center space-x-1.5">
                <Terminal className="w-3.5 h-3.5 text-purple-400" />
                <span>Raw Error JSON / Webhook Log Payload</span>
              </label>
            </div>
            <textarea
              rows={9}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-purple-200 font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
              placeholder="Paste raw JSON or error text here..."
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading || !rawText.trim()}
            onClick={handleDiagnose}
            className="flex items-center space-x-2 px-5 py-2 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/30 transition disabled:opacity-50"
          >
            {isLoading ? (
              <span>Running 9-Agent Pipeline...</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Parse & Run Recovery Engine</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
