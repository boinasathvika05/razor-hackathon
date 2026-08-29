import React, { useState } from 'react';
import { PaymentMethod, CustomerTier, Transaction } from '../types/index.js';
import { createCustomTransaction } from '../lib/api.js';
import {
  X,
  PlusCircle,
  CreditCard,
  Building,
  AlertTriangle,
  User,
  ShoppingBag,
  Zap,
  CheckCircle2,
} from 'lucide-react';

interface CreateTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (txn: Transaction) => void;
  onCreated?: (txn: Transaction) => void;
}

export const CreateTransactionModal: React.FC<CreateTransactionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onCreated,
}) => {
  const [amount, setAmount] = useState<number>(4999);
  const [currency, setCurrency] = useState<string>('INR');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [merchantName, setMerchantName] = useState<string>('Zomato Enterprise');
  const [merchantId, setMerchantId] = useState<string>('merch_zomato_b2b');
  const [customerHash, setCustomerHash] = useState<string>('cust_a98f12c4');
  const [customerTier, setCustomerTier] = useState<CustomerTier>('RETURNING');
  const [bankName, setBankName] = useState<string>('HDFC Bank Ltd.');
  const [vpaOrCard, setVpaOrCard] = useState<string>('user@okhdfcbank');
  const [status, setStatus] = useState<'FAILED' | 'SUCCESS' | 'ABANDONED'>('SUCCESS');
  const [failureCode, setFailureCode] = useState<string>('BAD_REQUEST_ISSUER_TIMEOUT');
  const [customFailureCode, setCustomFailureCode] = useState<string>('');
  const [failureMessage, setFailureMessage] = useState<string>(
    'Issuing bank switch timed out waiting for core banking ledger response (30000ms SLA exceeded).'
  );
  const [deviceType, setDeviceType] = useState<'MOBILE_APP' | 'MOBILE_WEB' | 'DESKTOP_WEB'>('MOBILE_APP');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const activeFailCode = failureCode === 'CUSTOM' ? customFailureCode : failureCode;
      const res = await createCustomTransaction({
        amount: Number(amount),
        currency,
        paymentMethod,
        merchantName,
        merchantId,
        customerHash,
        customerTier,
        bankName,
        vpaMasked: paymentMethod === 'UPI' ? vpaOrCard : undefined,
        cardNetworkMasked: paymentMethod === 'CARD' ? vpaOrCard : undefined,
        status,
        failureCode: status === 'FAILED' ? activeFailCode : undefined,
        failureMessage: status === 'FAILED' ? failureMessage : undefined,
        deviceType,
      });

      if (typeof onSuccess === 'function') {
        onSuccess(res.transaction);
      }
      if (typeof onCreated === 'function') {
        onCreated(res.transaction);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create transaction');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePresetSelect = (preset: {
    merchant: string;
    amount: number;
    method: PaymentMethod;
    bank: string;
    code: string;
    vpa: string;
    msg: string;
    status?: 'FAILED' | 'SUCCESS' | 'ABANDONED';
  }) => {
    setMerchantName(preset.merchant);
    setAmount(preset.amount);
    setPaymentMethod(preset.method);
    setBankName(preset.bank);
    setFailureCode(preset.code);
    setVpaOrCard(preset.vpa);
    setFailureMessage(preset.msg);
    setStatus(preset.status || 'FAILED');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Create Real-World Transaction</h2>
              <p className="text-xs text-slate-400">
                Register a custom live or failed payment transaction into the Re:Pay decision engine.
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

        {/* Preset Quick-Buttons */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-800/80 bg-slate-900/50">
          <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Quick Real-World Presets:
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                handlePresetSelect({
                  merchant: 'Zomato Gold Delivery',
                  amount: 1999,
                  method: 'UPI',
                  bank: 'HDFC Bank Ltd.',
                  code: '',
                  vpa: 'priya@okhdfcbank',
                  msg: '',
                  status: 'SUCCESS',
                })
              }
              className="text-xs px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 rounded-md border border-emerald-700/60 transition font-medium"
            >
              ✅ HDFC UPI Success (₹1,999)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePresetSelect({
                  merchant: 'Flipkart Supermart',
                  amount: 4499,
                  method: 'CARD',
                  bank: 'ICICI Bank',
                  code: '',
                  vpa: 'VISA-4242',
                  msg: '',
                  status: 'SUCCESS',
                })
              }
              className="text-xs px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 rounded-md border border-emerald-700/60 transition font-medium"
            >
              ✅ ICICI Card Success (₹4,499)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePresetSelect({
                  merchant: 'Swiggy Instamart',
                  amount: 1249,
                  method: 'UPI',
                  bank: 'HDFC Bank Ltd.',
                  code: 'BAD_REQUEST_ISSUER_TIMEOUT',
                  vpa: 'priya@okhdfcbank',
                  msg: 'HDFC CBS timeout (30s threshold reached during UPI intent verification).',
                  status: 'FAILED',
                })
              }
              className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 transition font-medium"
            >
              ⚡ HDFC UPI 30s Timeout (₹1,249)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePresetSelect({
                  merchant: 'Apple India Store',
                  amount: 89900,
                  method: 'CARD',
                  bank: 'ICICI Bank',
                  code: 'AUTHENTICATION_FAILED',
                  vpa: 'VISA-4111',
                  msg: '3DS 2.0 Challenge failed due to customer OTP timeout.',
                  status: 'FAILED',
                })
              }
              className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 transition font-medium"
            >
              🔒 ICICI 3DS Auth Fail (₹89,900)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePresetSelect({
                  merchant: 'Amazon India Electronics',
                  amount: 24999,
                  method: 'UPI',
                  bank: 'State Bank of India',
                  code: 'INSUFFICIENT_FUNDS',
                  vpa: 'rahul@oksbi',
                  msg: 'Declined by SBI CBS: Insufficient account balance for transaction amount.',
                  status: 'FAILED',
                })
              }
              className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md border border-slate-700 transition font-medium"
            >
              💳 SBI Balance Decline (₹24,999)
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: Amount & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Transaction Amount (₹ / Currency Value) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-mono font-bold text-sm">₹</span>
                <input
                  type="number"
                  required
                  min={1}
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-sm text-white font-mono font-semibold focus:outline-none focus:border-blue-500"
                  placeholder="2999"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          {/* Row 2: Payment Method & Bank */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => {
                  const m = e.target.value as PaymentMethod;
                  setPaymentMethod(m);
                  if (m === 'UPI') setVpaOrCard('customer@okhdfcbank');
                  else if (m === 'CARD') setVpaOrCard('VISA-4242');
                  else if (m === 'NETBANKING') setVpaOrCard('NB-Retail-Auth');
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="UPI">UPI (Unified Payments Interface)</option>
                <option value="CARD">Credit / Debit Card</option>
                <option value="NETBANKING">NetBanking Direct</option>
                <option value="WALLET">Prepaid Wallet</option>
                <option value="EMI">EMI / PayLater</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Bank / Issuer Network</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                placeholder="HDFC Bank Ltd."
              />
            </div>
          </div>

          {/* Row 3: Merchant & Customer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Merchant Store Name</label>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                placeholder="Zomato Gold / Amazon India"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Customer Identifier / Hash</label>
              <input
                type="text"
                value={customerHash}
                onChange={(e) => setCustomerHash(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                placeholder="cust_98f12a"
              />
            </div>
          </div>

          {/* Row 4: Status & Failure Reason Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="FAILED">FAILED (Needs Recovery Evaluation)</option>
                <option value="SUCCESS">SUCCESS (Healthy Settlement)</option>
                <option value="ABANDONED">ABANDONED (Customer Dropped Off)</option>
              </select>
            </div>

            {status === 'FAILED' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Gateway Failure Code</label>
                <select
                  value={failureCode}
                  onChange={(e) => setFailureCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="BAD_REQUEST_ISSUER_TIMEOUT">BAD_REQUEST_ISSUER_TIMEOUT (Bank Switch Timeout)</option>
                  <option value="GATEWAY_SOCKET_TIMEOUT">GATEWAY_SOCKET_TIMEOUT (Network Latency Spike)</option>
                  <option value="AUTHENTICATION_FAILED">AUTHENTICATION_FAILED (3DS OTP / MPIN Error)</option>
                  <option value="INSUFFICIENT_FUNDS">INSUFFICIENT_FUNDS (Account Balance Decline)</option>
                  <option value="DAILY_LIMIT_EXCEEDED">DAILY_LIMIT_EXCEEDED (Threshold Exceeded)</option>
                  <option value="FRAUD_RISK_BLOCK">FRAUD_RISK_BLOCK (Risk Guardrail Triggered)</option>
                  <option value="CARD_EXPIRED">CARD_EXPIRED (Instrument Invalid)</option>
                  <option value="CUSTOM">Custom Code...</option>
                </select>
              </div>
            )}
          </div>

          {status === 'FAILED' && failureCode === 'CUSTOM' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Custom Error Code</label>
              <input
                type="text"
                value={customFailureCode}
                onChange={(e) => setCustomFailureCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                placeholder="E.g. NPCI_U19_CBS_DOWN"
              />
            </div>
          )}

          {status === 'FAILED' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Failure Log Message / Description</label>
              <textarea
                rows={2}
                value={failureMessage}
                onChange={(e) => setFailureMessage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                placeholder="Details of the failure from gateway callback or bank response..."
              />
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center space-x-2 px-5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/30 transition disabled:opacity-50"
            >
              {isLoading ? (
                <span>Ingesting Transaction...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Register & Analyze</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
