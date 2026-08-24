import React, { useState } from 'react';
import {
  ShoppingCart,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building2,
  Zap,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Sliders,
  RefreshCw,
  Clock,
  ChevronRight,
  Lock,
  Radio,
  Send,
  RotateCcw,
  Check,
} from 'lucide-react';
import { createPayment, refundPayment, executeRecovery, analyzeTransaction } from '../lib/api.js';
import {
  Transaction,
  FullAnalysisResponse,
  PaymentMethod,
  NormalizedPaymentEvent,
} from '../types/index.js';

interface CheckoutSandboxViewProps {
  onSelectTransaction: (txnId: string) => void;
}

export const CheckoutSandboxView: React.FC<CheckoutSandboxViewProps> = ({
  onSelectTransaction,
}) => {
  // Input fields
  const [productName, setProductName] = useState<string>('Razorpay Re:Pay Enterprise License');
  const [amount, setAmount] = useState<number>(3499);
  const [customerName, setCustomerName] = useState<string>('Priya Sharma');
  const [customerEmail, setCustomerEmail] = useState<string>('priya.sharma@example.com');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [vpaOrCard, setVpaOrCard] = useState<string>('priya@okhdfcbank');
  const [merchantName, setMerchantName] = useState<string>('Razorpay Merchant Store');
  const [bankId, setBankId] = useState<string>('bank_hdfc');
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');

  // Forced Failure Dropdown
  const [forceFailureCode, setForceFailureCode] = useState<string>('NONE');

  // Execution State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [resultTxn, setResultTxn] = useState<Transaction | null>(null);
  const [traceId, setTraceId] = useState<string | null>(null);
  const [lifecycleEvents, setLifecycleEvents] = useState<NormalizedPaymentEvent[]>([]);
  const [intentVerdict, setIntentVerdict] = useState<any>(null);
  const [disputeVerdict, setDisputeVerdict] = useState<any>(null);
  const [analysisResult, setAnalysisResult] = useState<FullAnalysisResponse | null>(null);
  const [recoveryLoading, setRecoveryLoading] = useState<boolean>(false);
  const [refundLoading, setRefundLoading] = useState<boolean>(false);
  const [refundMessage, setRefundMessage] = useState<string | null>(null);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);
    setResultTxn(null);
    setTraceId(null);
    setLifecycleEvents([]);
    setIntentVerdict(null);
    setDisputeVerdict(null);
    setAnalysisResult(null);
    setRefundMessage(null);
    setRecoveryMessage(null);

    try {
      const res = await createPayment({
        amount: Number(amount),
        currency: 'INR',
        paymentMethod,
        merchantName,
        customerName,
        customerEmail,
        vpaOrCard,
        bankId,
        forceFailureCode: forceFailureCode === 'NONE' ? undefined : forceFailureCode,
        idempotencyKey: idempotencyKey.trim() || undefined,
        metadata: {
          productName,
        },
      });

      setResultTxn(res.transaction);
      setTraceId(res.traceId);
      setLifecycleEvents(res.lifecycleEvents || []);
      setIntentVerdict(res.preAuthIntentVerdict);
      setDisputeVerdict(res.disputePrediction);

      // If failed, trigger analysis to give Re:Pay recovery recommendation
      if (res.transaction.status === 'FAILED') {
        try {
          const analysis = await analyzeTransaction(res.transaction.id);
          setAnalysisResult(analysis);
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      setError(err.message || 'Payment simulation failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteRecovery = async () => {
    if (!resultTxn) return;
    setRecoveryLoading(true);
    try {
      const rec = await executeRecovery(resultTxn.id);
      setRecoveryMessage(rec.message || 'Payment successfully recovered via optimal route.');
      setResultTxn(rec.transaction);
    } catch (err: any) {
      setError(`Recovery execution failed: ${err.message}`);
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!resultTxn) return;
    setRefundLoading(true);
    try {
      const rfnd = await refundPayment(resultTxn.id, resultTxn.amount, 'Customer requested refund in sandbox');
      setRefundMessage(`Refund ID ${rfnd.refund.refundId} processed. ₹${rfnd.refund.amount} returned.`);
      setResultTxn({ ...resultTxn, status: 'REFUNDED' as any });
    } catch (err: any) {
      setError(`Refund failed: ${err.message}`);
    } finally {
      setRefundLoading(false);
    }
  };

  return (
    <div id="checkout-sandbox-view" className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Payment Infrastructure Sandbox & Checkout Terminal
            </h2>
            <span className="text-[10px] font-mono font-bold bg-blue-950 text-blue-300 border border-blue-700/60 px-2 py-0.5 rounded uppercase">
              End-to-End Simulation Provider
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Triggers real adapter lifecycle events through Bank Core switches, Intent Guardian pre-auth validation, smart routing, and Re:Pay recovery agents.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Payment Form (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <CreditCard className="w-3.5 h-3.5 text-blue-400" />
              <span>Checkout Order Terminal</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">TLS 1.3 / NPCI Switch</span>
          </div>

          <form onSubmit={handleCheckoutSubmit} className="space-y-4">
            {/* Merchant & Item */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Item / Cart Description</label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Amount & Bank */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Amount (₹ INR) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-7 pr-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Issuing / Target Bank</label>
                <select
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="bank_hdfc">HDFC Bank Ltd.</option>
                  <option value="bank_icici">ICICI Bank Ltd.</option>
                  <option value="bank_sbi">State Bank of India</option>
                  <option value="bank_axis">Axis Bank Ltd.</option>
                  <option value="bank_kotak">Kotak Mahindra Bank</option>
                </select>
              </div>
            </div>

            {/* Customer Details */}
            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-lg space-y-3">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Customer Identity Details
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    required
                    placeholder="Customer Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('UPI');
                    setVpaOrCard('priya@okhdfcbank');
                  }}
                  className={`flex items-center justify-center space-x-1.5 py-2 text-xs font-semibold rounded-lg border transition ${
                    paymentMethod === 'UPI'
                      ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('CARD');
                    setVpaOrCard('4111 2222 3333 4242');
                  }}
                  className={`flex items-center justify-center space-x-1.5 py-2 text-xs font-semibold rounded-lg border transition ${
                    paymentMethod === 'CARD'
                      ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('NETBANKING');
                    setVpaOrCard('HDFC NetBanking Core');
                  }}
                  className={`flex items-center justify-center space-x-1.5 py-2 text-xs font-semibold rounded-lg border transition ${
                    paymentMethod === 'NETBANKING'
                      ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>NetBanking</span>
                </button>
              </div>

              <div className="mt-2">
                <input
                  type="text"
                  required
                  value={vpaOrCard}
                  onChange={(e) => setVpaOrCard(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  placeholder={paymentMethod === 'UPI' ? 'user@upi' : 'Card / Account Identifier'}
                />
              </div>
            </div>

            {/* Failure Code & Idempotency Injection */}
            <div className="p-3 bg-indigo-950/30 border border-indigo-800/40 rounded-lg space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-indigo-300 uppercase tracking-wider mb-1 flex items-center space-x-1.5">
                  <Zap className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Force Specific Error Code (Optional)</span>
                </label>
                <select
                  value={forceFailureCode}
                  onChange={(e) => setForceFailureCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="NONE">✨ Real Probabilistic Execution (No Force)</option>
                  <option value="BANK_TIMEOUT">BANK_TIMEOUT — CBS Bank Host 30s Timeout</option>
                  <option value="ISSUER_TIMEOUT">ISSUER_TIMEOUT — Customer Bank Queue Saturated</option>
                  <option value="NETWORK_ERROR">NETWORK_ERROR — TCP 3DS Handshake Reset</option>
                  <option value="ROUTE_UNAVAILABLE">ROUTE_UNAVAILABLE — Primary Switch Circuit Open</option>
                  <option value="INSUFFICIENT_FUNDS">INSUFFICIENT_FUNDS — Account Balance Decline</option>
                  <option value="LIMIT_EXCEEDED">LIMIT_EXCEEDED — Daily/Per-txn Limit Reached</option>
                  <option value="AUTHENTICATION_FAILED">AUTHENTICATION_FAILED — Bad MPIN / Expired OTP</option>
                  <option value="PAYMENT_DECLINED">PAYMENT_DECLINED — General Issuer Decline</option>
                  <option value="PROVIDER_ERROR">PROVIDER_ERROR — Gateway 503 Unavailable</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Idempotency Key (Test Deduplication)
                </label>
                <input
                  type="text"
                  placeholder="e.g. idemp_user123_cart99 (optional)"
                  value={idempotencyKey}
                  onChange={(e) => setIdempotencyKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/40 transition disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Executing Adapter Lifecycle...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Authorize & Pay ₹{amount.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Real-Time Lifecycle Trace & Intelligence Verdicts (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {error && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              {error}
            </div>
          )}

          {refundMessage && (
            <div className="p-3 bg-cyan-950/80 border border-cyan-800 text-cyan-200 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              {refundMessage}
            </div>
          )}

          {recoveryMessage && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-200 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {recoveryMessage}
            </div>
          )}

          {resultTxn ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              {/* Payment Summary Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  {resultTxn.status === 'SUCCESS' ? (
                    <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  ) : resultTxn.status === 'REFUNDED' ? (
                    <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-400">
                      <RotateCcw className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {resultTxn.status === 'SUCCESS'
                        ? 'Payment Captured & Settlement Confirmed'
                        : resultTxn.status === 'REFUNDED'
                        ? 'Payment Successfully Refunded'
                        : `Payment Failed (${resultTxn.failureCode})`}
                    </h4>
                    <p className="text-xs text-slate-400 font-mono">
                      ID: {resultTxn.id} • Trace: {traceId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {resultTxn.status === 'SUCCESS' && (
                    <button
                      onClick={handleRefund}
                      disabled={refundLoading}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                    >
                      {refundLoading ? 'Refunding...' : 'Refund Payment'}
                    </button>
                  )}

                  {resultTxn.status === 'FAILED' && (
                    <button
                      onClick={handleExecuteRecovery}
                      disabled={recoveryLoading}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow transition flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{recoveryLoading ? 'Executing...' : 'Re:Pay Auto-Recover'}</span>
                    </button>
                  )}

                  <button
                    onClick={() => onSelectTransaction(resultTxn.id)}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 transition"
                  >
                    <span>Full Analysis</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Pre-Auth & Dispute Intelligence Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    Intent Guardian Pre-Auth
                  </span>
                  <span
                    className={`font-bold ${
                      intentVerdict?.action === 'ALLOW' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {intentVerdict?.action || 'ALLOW'} (Risk: {intentVerdict?.riskScore || 8}/100)
                  </span>
                </div>

                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    Route Selected
                  </span>
                  <span className="font-bold text-slate-200 truncate block">
                    {resultTxn.routeName || 'Razorpay Turbo UPI'}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    Dispute Prediction
                  </span>
                  <span className="font-bold text-blue-400">
                    {disputeVerdict ? `${disputeVerdict.riskScore}% (${disputeVerdict.riskLevel})` : 'Low Risk (0.8%)'}
                  </span>
                </div>
              </div>

              {/* Lifecycle Events Sequence Timeline */}
              <div className="space-y-2">
                <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Emitted Payment Lifecycle Events ({lifecycleEvents.length})</span>
                </h5>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {lifecycleEvents.map((ev, idx) => {
                    const isFail = ev.status === 'FAILED' || ev.eventType.includes('FAIL') || ev.eventType.includes('TIMEOUT');
                    const isSuccess = ev.status === 'CAPTURED' || ev.status === 'AUTHORIZED' || ev.status === 'SUCCESS';
                    return (
                      <div
                        key={ev.eventId || idx}
                        className="flex items-center justify-between p-2 bg-slate-950/80 border border-slate-800/80 rounded text-xs font-mono"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500 text-[10px]">#{idx + 1}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isFail
                                ? 'bg-rose-950 text-rose-400 border border-rose-800'
                                : isSuccess
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {ev.eventType}
                          </span>
                          <span className="text-slate-400 text-[11px]">{ev.status}</span>
                        </div>

                        <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                          {ev.latencyMs && <span>{ev.latencyMs}ms</span>}
                          <span>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recovery Recommendation */}
              {analysisResult && resultTxn.status === 'FAILED' && (
                <div className="p-3.5 bg-indigo-950/40 border border-indigo-800/60 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Re:Pay Recovery Analysis</span>
                    </span>
                    <span className="text-xs font-bold text-emerald-400">
                      +{analysisResult.expectedUpliftPercent}% Recovery Uplift
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    Strategy: <strong>{analysisResult.recommendedStrategy?.name}</strong>. Reroute through{' '}
                    <strong>{analysisResult.optimalRoute?.routeName}</strong> with delay{' '}
                    {analysisResult.recommendedStrategy?.retryDelaySeconds}s.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 border border-dashed border-slate-800 rounded-xl text-center bg-slate-950/40 space-y-2">
              <Sliders className="w-8 h-8 text-slate-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-300">Ready for Live Transaction Simulation</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Configure payment parameters on the left and click Authorize & Pay to execute real-time lifecycle event flows through the simulation engine.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
