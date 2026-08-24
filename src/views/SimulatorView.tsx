import React, { useState, useEffect } from 'react';
import { PaymentMethod, CustomerTier, SimulationResult } from '../types/index.js';
import { simulateRecovery } from '../lib/api.js';
import {
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  RotateCcw,
  Zap,
  ArrowRight,
  DollarSign,
  Layers,
  Clock,
} from 'lucide-react';

export const SimulatorView: React.FC = () => {
  const [amount, setAmount] = useState<number>(24999);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [failureCode, setFailureCode] = useState<string>('BAD_REQUEST_ISSUER_TIMEOUT');
  const [merchantCategory, setMerchantCategory] = useState<string>('E-Commerce');
  const [customerTier, setCustomerTier] = useState<CustomerTier>('RETURNING');
  const [routeHealthPercent, setRouteHealthPercent] = useState<number>(82);
  const [retryDelaySeconds, setRetryDelaySeconds] = useState<number>(45);
  const [initialRetryCount, setInitialRetryCount] = useState<number>(0);

  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const runSimulation = async () => {
    setIsLoading(true);
    try {
      const res = await simulateRecovery({
        amount,
        paymentMethod,
        failureCode,
        merchantCategory,
        customerTier,
        routeHealthPercent,
        retryDelaySeconds,
        initialRetryCount,
      });
      setSimulation(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [
    amount,
    paymentMethod,
    failureCode,
    merchantCategory,
    customerTier,
    routeHealthPercent,
    retryDelaySeconds,
    initialRetryCount,
  ]);

  return (
    <div id="simulator-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">What-If Payment Recovery Simulator</h2>
            <span className="text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-700/60 px-2 py-0.5 rounded uppercase">
              Sandbox Model
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Simulate payment failure scenarios and evaluate autonomous recovery probability curves in real time.
          </p>
        </div>

        <button
          onClick={() => {
            setAmount(24999);
            setPaymentMethod('UPI');
            setFailureCode('BAD_REQUEST_ISSUER_TIMEOUT');
            setRouteHealthPercent(82);
            setRetryDelaySeconds(45);
            setInitialRetryCount(0);
            setCustomerTier('RETURNING');
          }}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Defaults</span>
        </button>
      </div>

      {/* Main Two-Column Layout: Controls (Left) + Multi-Strategy Prediction (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Parameter Controls (5 Cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5 pb-2 border-b border-slate-800">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
            <span>Simulation Parameters</span>
          </h3>

          {/* 1. Transaction Amount */}
          <div>
            <div className="flex justify-between items-center text-xs text-slate-300 mb-1">
              <label className="font-semibold">Transaction Amount (₹)</label>
              <div className="relative w-32">
                <span className="absolute left-2.5 top-1 text-slate-400 font-bold text-xs">₹</span>
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 pl-6 py-0.5 text-xs text-right font-mono font-bold text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <input
              id="slider-sim-amount"
              type="range"
              min={200}
              max={100000}
              step={500}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 mt-1"
            />
          </div>

          {/* 2. Payment Method */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Method</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['UPI', 'CARD', 'NETBANKING'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`py-1.5 text-xs font-semibold rounded-lg border transition ${
                    paymentMethod === m
                      ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Failure Reason / Code */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Failure Reason Code</label>
            <select
              id="select-sim-failure"
              value={failureCode}
              onChange={(e) => setFailureCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              <option value="BAD_REQUEST_ISSUER_TIMEOUT">BAD_REQUEST_ISSUER_TIMEOUT (Bank Timeout)</option>
              <option value="GATEWAY_SOCKET_TIMEOUT">GATEWAY_SOCKET_TIMEOUT (Network Latency)</option>
              <option value="AUTH_CHALLENGE_FAILED">AUTH_CHALLENGE_FAILED (3DS OTP/MPIN Error)</option>
              <option value="INSUFFICIENT_FUNDS">INSUFFICIENT_FUNDS (Account Balance)</option>
              <option value="DAILY_LIMIT_EXCEEDED">DAILY_LIMIT_EXCEEDED (Threshold Block)</option>
            </select>
          </div>

          {/* 4. Route Health Slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <label className="font-semibold">Acquiring Route Health</label>
              <span className="font-mono font-bold text-emerald-400">{routeHealthPercent}% Available</span>
            </div>
            <input
              type="range"
              min={40}
              max={100}
              value={routeHealthPercent}
              onChange={(e) => setRouteHealthPercent(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* 5. Retry Delay Slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <label className="font-semibold">Retry Delay Window</label>
              <span className="font-mono font-bold text-amber-400">{retryDelaySeconds} seconds</span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={5}
              value={retryDelaySeconds}
              onChange={(e) => setRetryDelaySeconds(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
          </div>

          {/* 6. Customer Tier & Retry Count */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Customer Tier</label>
              <select
                value={customerTier}
                onChange={(e) => setCustomerTier(e.target.value as CustomerTier)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
              >
                <option value="NEW">New User</option>
                <option value="RETURNING">Returning (Default)</option>
                <option value="VIP">VIP Customer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Prior Retries</label>
              <select
                value={initialRetryCount}
                onChange={(e) => setInitialRetryCount(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white"
              >
                <option value={0}>0 (First Failure)</option>
                <option value={1}>1 Previous Retry</option>
                <option value={2}>2 Previous Retries</option>
                <option value={3}>3 (Max Threshold)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Simulation Matrix & Business Uplift (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {simulation ? (
            <>
              {/* Business Impact Card */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-800/40 rounded-xl p-5 shadow-sm">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-white">Expected Recovery Uplift</h3>
                  </div>
                  <span className="text-xs font-mono font-extrabold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                    +{simulation.upliftPercentagePoints} percentage points
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center mb-3">
                  <div className="p-2.5 bg-slate-950/70 border border-slate-800 rounded-lg">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">Revenue at Risk</div>
                    <div className="text-base font-extrabold text-white font-mono mt-0.5">
                      ₹{simulation.revenueAtRisk.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-2.5 bg-slate-950/70 border border-slate-800 rounded-lg">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">Baseline Chance</div>
                    <div className="text-base font-extrabold text-rose-400 font-mono mt-0.5">
                      {Math.round(simulation.baselineProbability * 100)}%
                    </div>
                  </div>
                  <div className="p-2.5 bg-slate-950/70 border border-slate-800 rounded-lg">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">Recoverable Revenue</div>
                    <div className="text-base font-extrabold text-emerald-400 font-mono mt-0.5">
                      ₹{simulation.expectedRecoveredRevenue.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {simulation.merchantExplanation.merchantSummary} {simulation.merchantExplanation.recommendedAction}
                </p>
              </div>

              {/* Multi-Strategy Probability Comparison Table */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5 pb-2 border-b border-slate-800">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Evaluated Recovery Strategies ({simulation.strategies.length})</span>
                </h3>

                <div className="space-y-2.5">
                  {simulation.strategies.map((strat) => {
                    const probPercent = Math.round(strat.estimatedProbability * 100);
                    return (
                      <div
                        key={strat.id}
                        className={`p-3 rounded-xl border transition ${
                          strat.isRecommended
                            ? 'bg-emerald-950/30 border-emerald-600/80 shadow-sm'
                            : 'bg-slate-950/50 border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center space-x-2">
                            {strat.isRecommended && (
                              <span className="bg-emerald-500 text-slate-950 text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase">
                                BEST
                              </span>
                            )}
                            <span className="font-bold text-white text-xs">{strat.name}</span>
                          </div>
                          <span className="font-mono font-extrabold text-sm text-white">
                            {probPercent}%
                          </span>
                        </div>

                        {/* Probability Progress Bar */}
                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-2">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              strat.isRecommended
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                : probPercent > 70
                                ? 'bg-blue-500'
                                : 'bg-slate-600'
                            }`}
                            style={{ width: `${probPercent}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{strat.explanation}</span>
                          <span className="font-mono text-emerald-400 font-semibold shrink-0 ml-2">
                            +{strat.expectedRevenueUpliftPercent} pp uplift
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="h-64 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center text-slate-500 text-xs">
              Calculating statistical model prediction...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
