import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GitCommit,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Server,
  Building2,
  Send,
  Smartphone,
  CreditCard,
  Layers,
  ArrowRight,
  Activity,
  Zap,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Sparkles,
  SlidersHorizontal,
  Terminal,
  ShieldCheck,
  ShieldAlert,
  Radio,
  FileCode2,
  Copy,
  Check,
  CornerDownRight,
  ExternalLink,
  Flame,
  Globe,
  Lock,
  ArrowUpRight,
  Cpu,
  BarChart3,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertCircle,
  HelpCircle,
  Split,
  FastForward,
  Wifi,
  ChevronRight,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { Transaction, PaymentJourney, PaymentJourneyEvent, PaymentLifecycleStage } from '../types/index.js';
import { fetchPaymentJourney, fetchTransactions, executeRecovery } from '../lib/api.js';

interface PaymentJourneyViewProps {
  initialTransactionId?: string;
  onSelectTransaction: (id: string) => void;
}

interface NodeCoord {
  x: number;
  y: number;
  stageIndex: number;
}

export const PaymentJourneyView: React.FC<PaymentJourneyViewProps> = ({
  initialTransactionId,
  onSelectTransaction,
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedTxnId, setSelectedTxnId] = useState<string>(initialTransactionId || '');
  const [journey, setJourney] = useState<PaymentJourney | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTxn, setSearchTxn] = useState<string>('');

  // UI View Modes
  const [viewMode, setViewMode] = useState<'CIRCUIT' | 'WATERFALL' | 'AI_DETECTIVE'>('CIRCUIT');
  const [selectedStageIndex, setSelectedStageIndex] = useState<number>(0);
  const [activePayloadTab, setActivePayloadTab] = useState<'METADATA' | 'ISO_SPEC' | 'RAW_PAYLOAD' | 'CURL'>('METADATA');

  // Interactive Playback State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePlaybackIndex, setActivePlaybackIndex] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [copiedData, setCopiedData] = useState<string | null>(null);
  const [isRecovering, setIsRecovering] = useState<boolean>(false);
  const [recoverySuccess, setRecoverySuccess] = useState<boolean>(false);

  const playbackTimer = useRef<NodeJS.Timeout | null>(null);

  // Load Transactions List
  useEffect(() => {
    const loadTxns = async () => {
      try {
        const data = await fetchTransactions({ limit: 30 });
        setTransactions(data.transactions);
        if (data.transactions.length > 0 && !selectedTxnId) {
          setSelectedTxnId(data.transactions[0].id);
        }
      } catch (err) {
        console.error('Failed to load transactions for journey view', err);
      }
    };
    loadTxns();
  }, []);

  // Load Specific Transaction Journey
  const loadJourneyData = async (txnId: string) => {
    if (!txnId) return;
    setLoading(true);
    try {
      const res = await fetchPaymentJourney(txnId);
      setJourney(res);
      const stageCount = res.stages?.length || 1;
      // Default selected to failure point or last stage
      const failIdx = res.stages?.findIndex((s) => s.status === 'FAILED');
      const targetIdx = failIdx !== -1 && failIdx !== undefined ? failIdx : stageCount - 1;
      setSelectedStageIndex(targetIdx);
      setActivePlaybackIndex(targetIdx);
    } catch (err) {
      console.error('Failed to load payment journey payload', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTxnId) {
      loadJourneyData(selectedTxnId);
    }
  }, [selectedTxnId]);

  // Simulation Playback Loop
  useEffect(() => {
    if (isPlaying && journey?.stages?.length) {
      const intervalMs = Math.max(350, 1600 / playbackSpeed);
      playbackTimer.current = setInterval(() => {
        setActivePlaybackIndex((prev) => {
          if (prev >= journey.stages.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          const next = prev + 1;
          setSelectedStageIndex(next);
          return next;
        });
      }, intervalMs);
    } else {
      if (playbackTimer.current) clearInterval(playbackTimer.current);
    }
    return () => {
      if (playbackTimer.current) clearInterval(playbackTimer.current);
    };
  }, [isPlaying, playbackSpeed, journey?.stages]);

  const handleStartSimulation = () => {
    setActivePlaybackIndex(0);
    setSelectedStageIndex(0);
    setIsPlaying(true);
  };

  const handleQuickRecovery = async () => {
    if (!selectedTxnId) return;
    setIsRecovering(true);
    try {
      await executeRecovery(selectedTxnId);
      setRecoverySuccess(true);
      setTimeout(() => {
        setRecoverySuccess(false);
        loadJourneyData(selectedTxnId);
      }, 1500);
    } catch (err) {
      console.error('Recovery failed', err);
    } finally {
      setIsRecovering(false);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedData(label);
    setTimeout(() => setCopiedData(null), 2000);
  };

  const currentTransaction = transactions.find((t) => t.id === selectedTxnId);
  const stages = journey?.stages || [];
  const selectedStage = stages[selectedStageIndex] || stages[0];
  const isFailed = currentTransaction ? currentTransaction.status === 'FAILED' : true;
  const isRecovered = currentTransaction ? currentTransaction.status === 'RECOVERED' : false;

  const totalCalculatedLatency = stages.reduce((acc, s) => acc + (s.latencyMs || 0), 0) || journey?.overallLatencyMs || 8420;

  const getStageIcon = (stage: PaymentLifecycleStage) => {
    switch (stage) {
      case 'ORDER_CREATED':
        return Layers;
      case 'PAYMENT_INITIATED':
        return Smartphone;
      case 'AUTHENTICATION':
        return Lock;
      case 'PROVIDER_REQUEST':
        return Server;
      case 'BANK_REQUEST':
      case 'BANK_RESPONSE':
        return Building2;
      case 'WEBHOOK':
      case 'ORDER_UPDATE':
        return Send;
      default:
        return GitCommit;
    }
  };

  // SVG Dimension & Coordinate Math for Topological Flow Path
  const svgWidth = 980;
  const svgHeight = 220;
  const paddingX = 70;
  const mainRailY = 95;
  const fallbackRailY = 175;

  const nodeCoords = useMemo<NodeCoord[]>(() => {
    if (!stages.length) return [];
    const count = stages.length;
    return stages.map((_, i) => {
      const x = paddingX + (i / Math.max(1, count - 1)) * (svgWidth - 2 * paddingX);
      return {
        x,
        y: mainRailY,
        stageIndex: i,
      };
    });
  }, [stages.length]);

  // Generate SVG Path String through all points with smooth cubic bezier curve
  const mainPathD = useMemo(() => {
    if (nodeCoords.length < 2) return '';
    let d = `M ${nodeCoords[0].x} ${nodeCoords[0].y}`;
    for (let i = 0; i < nodeCoords.length - 1; i++) {
      const p0 = nodeCoords[i];
      const p1 = nodeCoords[i + 1];
      const cx1 = p0.x + (p1.x - p0.x) * 0.45;
      const cy1 = p0.y;
      const cx2 = p0.x + (p1.x - p0.x) * 0.55;
      const cy2 = p1.y;
      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [nodeCoords]);

  // Failover / Recovery Alternate Branching SVG Path
  const failoverPathD = useMemo(() => {
    if (nodeCoords.length < 4) return '';
    // Branch begins before the failed node (e.g. stage index 2 or 3) and joins the final stage
    const failIdx = stages.findIndex((s) => s.status === 'FAILED');
    const startIdx = failIdx > 0 ? failIdx - 1 : Math.max(0, nodeCoords.length - 3);
    const endIdx = nodeCoords.length - 1;
    const startNode = nodeCoords[startIdx];
    const endNode = nodeCoords[endIdx];

    const midX = (startNode.x + endNode.x) / 2;
    return `M ${startNode.x} ${startNode.y} C ${startNode.x + 50} ${fallbackRailY}, ${midX - 40} ${fallbackRailY}, ${midX} ${fallbackRailY} C ${midX + 40} ${fallbackRailY}, ${endNode.x - 50} ${fallbackRailY}, ${endNode.x} ${endNode.y}`;
  }, [nodeCoords, stages]);

  // Current Active Pulse Coordinate
  const currentPulsePos = useMemo(() => {
    if (!nodeCoords.length) return { x: paddingX, y: mainRailY };
    const targetIdx = Math.min(activePlaybackIndex, nodeCoords.length - 1);
    return nodeCoords[targetIdx] || { x: paddingX, y: mainRailY };
  }, [nodeCoords, activePlaybackIndex]);

  // Progress fraction along path (0 to 1)
  const progressRatio = useMemo(() => {
    if (!stages.length) return 0;
    return (activePlaybackIndex + 1) / stages.length;
  }, [activePlaybackIndex, stages.length]);

  return (
    <div id="payment-journey-interactive-view" className="space-y-6 font-sans text-slate-100">
      {/* 1. Header & Live Trace Selector HUD */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl backdrop-blur relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          {/* Title & Badge */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-600/30 to-violet-600/20 border border-indigo-500/40 text-indigo-400 shadow-lg shadow-indigo-950/60">
                <GitCommit className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-extrabold text-white tracking-tight">Payment Journey Circuit & Wire Traces</h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-700/60 flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Sub-ms Rail Telemetry
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Interactive packet routing diagnostics, SVG wire pulse visualization, and autonomous failover analysis
                </p>
              </div>
            </div>
          </div>

          {/* Transaction Picker & Mode Selector */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Transaction Dropdown */}
            <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-800 px-3.5 py-2 rounded-2xl text-xs font-mono">
              <span className="text-slate-500 text-[11px] uppercase font-bold">Trace ID:</span>
              <select
                value={selectedTxnId}
                onChange={(e) => setSelectedTxnId(e.target.value)}
                className="bg-transparent text-slate-200 font-mono text-xs focus:outline-none cursor-pointer pr-2"
              >
                {transactions.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                    {t.id} • ₹{t.amount?.toLocaleString('en-IN')} ({t.status}) - {t.merchantName || 'Direct'}
                  </option>
                ))}
              </select>
            </div>

            {/* Deep link button */}
            <button
              onClick={() => onSelectTransaction(selectedTxnId)}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-indigo-950/50"
            >
              <span>Full Diagnostic</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Transaction Summary Micro-Bar */}
        {currentTransaction && (
          <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">AMOUNT</span>
              <span className="text-white font-bold text-sm">₹{currentTransaction.amount?.toLocaleString('en-IN')}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">RAIL / METHOD</span>
              <span className="text-indigo-400 font-bold">{currentTransaction.paymentMethod}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">ROUTE GATEWAY</span>
              <span className="text-slate-300 font-medium truncate block">{currentTransaction.routeName || 'Turbo UPI Switch'}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">LIFECYCLE STATUS</span>
              <span
                className={`font-bold inline-block px-1.5 py-0.2 rounded text-[10px] ${
                  currentTransaction.status === 'SUCCESS'
                    ? 'text-emerald-400 bg-emerald-950/80 border border-emerald-800/60'
                    : currentTransaction.status === 'RECOVERED'
                    ? 'text-indigo-300 bg-indigo-950/80 border border-indigo-800/60'
                    : 'text-rose-400 bg-rose-950/80 border border-rose-800/60'
                }`}
              >
                {currentTransaction.status}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 block">TOTAL LATENCY</span>
              <span className={`font-bold ${isFailed ? 'text-rose-400' : 'text-emerald-400'}`}>
                {(totalCalculatedLatency / 1000).toFixed(2)}s {isFailed && '(Spike)'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 block">ACTION</span>
                <span className="text-amber-400 font-bold text-[11px]">
                  {isFailed ? 'Recovery Feasible' : 'Settled'}
                </span>
              </div>
              {isFailed && (
                <button
                  onClick={handleQuickRecovery}
                  disabled={isRecovering || recoverySuccess}
                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 shadow"
                >
                  <Zap className="w-3 h-3 text-amber-300" />
                  <span>{recoverySuccess ? 'Done!' : isRecovering ? '...' : 'Recover'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Interactive Navigation Mode Switcher & Simulation Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg backdrop-blur">
        {/* View Mode Buttons */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setViewMode('CIRCUIT')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === 'CIRCUIT'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Interactive SVG Circuit</span>
          </button>

          <button
            onClick={() => setViewMode('WATERFALL')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === 'WATERFALL'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Latency Waterfall Gantt</span>
          </button>

          <button
            onClick={() => setViewMode('AI_DETECTIVE')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === 'AI_DETECTIVE'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Root-Cause Detective</span>
          </button>
        </div>

        {/* Simulation Playback Toolbar */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                isPlaying
                  ? 'bg-amber-500 text-slate-950 font-extrabold'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause Packet' : 'Play Pulse'}</span>
            </button>

            <button
              onClick={() => {
                const next = Math.min(stages.length - 1, activePlaybackIndex + 1);
                setActivePlaybackIndex(next);
                setSelectedStageIndex(next);
              }}
              disabled={activePlaybackIndex >= stages.length - 1}
              className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-800 transition"
              title="Next Hop"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={handleStartSimulation}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              title="Replay from Hop 1"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-1 rounded-xl text-[11px] font-mono">
            {[0.5, 1, 2, 4].map((s) => (
              <button
                key={s}
                onClick={() => setPlaybackSpeed(s)}
                className={`px-2 py-0.5 rounded-lg font-bold transition ${
                  playbackSpeed === s ? 'bg-slate-800 text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Main Visual Canvas depending on View Mode */}
      {viewMode === 'CIRCUIT' && (
        <div className="space-y-6">
          {/* Animated SVG Path Canvas Board */}
          <div className="bg-slate-900/95 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 relative overflow-hidden backdrop-blur">
            {/* Ambient Background Grid Pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:20px_20px] opacity-20 pointer-events-none" />

            {/* Circuit Header Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 relative z-10 text-xs font-mono text-slate-400">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="text-white font-bold">INFRASTRUCTURE FIBER PATH:</span>
                <span className="text-slate-400">{stages.length} Connected Protocol Hops</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[11px]">Normal SLA</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-[11px]">Degraded Hop</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[11px]">Failure Anomaly</span>
                </span>
                {(isFailed || isRecovered) && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-violet-400" />
                    <span className="text-[11px]">Autonomous Bypass</span>
                  </span>
                )}
              </div>
            </div>

            {/* THE ANIMATED SVG CIRCUIT CANVAS */}
            <div className="relative w-full bg-slate-950/90 border border-slate-800/90 rounded-2xl p-4 overflow-x-auto shadow-inner">
              <div className="min-w-[840px] relative">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-auto overflow-visible select-none"
                  style={{ maxHeight: '280px' }}
                >
                  <defs>
                    {/* Glowing Neons */}
                    <filter id="neon-glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <filter id="neon-glow-rose" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    <filter id="neon-glow-emerald" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="3.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>

                    {/* Laser Gradients */}
                    <linearGradient id="active-wire-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="50%" stopColor="#06b6d4" />
                      <stop offset="85%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor={isFailed ? '#f43f5e' : '#10b981'} />
                    </linearGradient>

                    <linearGradient id="failover-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#818cf8" />
                      <stop offset="50%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>

                  {/* 1. Base Static Track (Dark Bus Conduit) */}
                  <path
                    d={mainPathD}
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />

                  {/* 2. Grid Tick Markers along Conduit */}
                  {nodeCoords.map((coord, idx) => (
                    <g key={`tick-${idx}`}>
                      <line
                        x1={coord.x}
                        y1={coord.y - 14}
                        x2={coord.x}
                        y2={coord.y + 14}
                        stroke="#334155"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                    </g>
                  ))}

                  {/* 3. Failover / Bypass Alternate Branch Path */}
                  {(isFailed || isRecovered) && failoverPathD && (
                    <g>
                      <path
                        d={failoverPathD}
                        fill="none"
                        stroke="#312e81"
                        strokeWidth="4"
                        strokeDasharray="6 6"
                      />
                      <motion.path
                        d={failoverPathD}
                        fill="none"
                        stroke="url(#failover-gradient)"
                        strokeWidth="3.5"
                        strokeDasharray="8 8"
                        animate={{ strokeDashoffset: [0, -40] }}
                        transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                        filter="url(#neon-glow-cyan)"
                      />
                      {/* Alternate Rail Label */}
                      <rect
                        x={svgWidth / 2 - 80}
                        y={fallbackRailY - 14}
                        width="160"
                        height="24"
                        rx="12"
                        fill="#0f172a"
                        stroke="#6366f1"
                        strokeWidth="1"
                      />
                      <text
                        x={svgWidth / 2}
                        y={fallbackRailY + 2}
                        textAnchor="middle"
                        fill="#c7d2fe"
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        ⚡ AUTONOMOUS BYPASS RAIL
                      </text>
                    </g>
                  )}

                  {/* 4. Active Animated SVG Conduit Path reflecting Actual Flow State */}
                  <motion.path
                    d={mainPathD}
                    fill="none"
                    stroke="url(#active-wire-gradient)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    filter="url(#neon-glow-cyan)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: progressRatio }}
                    transition={{ type: 'spring', stiffness: 80, damping: 18 }}
                  />

                  {/* 5. Flowing Laser Dashes on the active wire */}
                  <motion.path
                    d={mainPathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeDasharray="12 28"
                    animate={{ strokeDashoffset: isPlaying ? [0, -80] : 0 }}
                    transition={{ repeat: Infinity, duration: 1.2 / playbackSpeed, ease: 'linear' }}
                    opacity={0.8}
                  />

                  {/* 6. Framer Motion Transaction Pulse Particle Traveling along the Path */}
                  <motion.g
                    animate={{
                      x: currentPulsePos.x,
                      y: currentPulsePos.y,
                    }}
                    transition={{ type: 'spring', stiffness: 90, damping: 16 }}
                  >
                    {/* Outer Radiating Shockwave Ring */}
                    <motion.circle
                      r="22"
                      fill="none"
                      stroke={
                        selectedStage?.status === 'FAILED'
                          ? '#f43f5e'
                          : selectedStage?.status === 'COMPLETED'
                          ? '#10b981'
                          : '#06b6d4'
                      }
                      strokeWidth="2"
                      animate={{
                        scale: [0.8, 1.6, 2],
                        opacity: [0.8, 0.4, 0],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.4,
                        ease: 'easeOut',
                      }}
                    />

                    {/* Secondary Glowing Halo */}
                    <circle
                      r="12"
                      fill={
                        selectedStage?.status === 'FAILED'
                          ? '#f43f5e'
                          : '#06b6d4'
                      }
                      opacity="0.35"
                      filter="url(#neon-glow-cyan)"
                    />

                    {/* Core Pulse Particle */}
                    <circle
                      r="6.5"
                      fill="#ffffff"
                      stroke={selectedStage?.status === 'FAILED' ? '#f43f5e' : '#06b6d4'}
                      strokeWidth="2"
                      className="shadow-lg"
                    />

                    {/* Floating Packet Micro-Badge */}
                    <g transform="translate(0, -28)">
                      <rect
                        x="-45"
                        y="-12"
                        width="90"
                        height="20"
                        rx="10"
                        fill="#020617"
                        stroke={selectedStage?.status === 'FAILED' ? '#f43f5e' : '#06b6d4'}
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {selectedStage?.status === 'FAILED' ? '⚠️ DROP [504]' : `⚡ ${selectedStage?.latencyMs || 0}ms`}
                      </text>
                    </g>
                  </motion.g>

                  {/* 7. Interactive Stage Nodes on the SVG Canvas */}
                  {nodeCoords.map((coord, idx) => {
                    const stage = stages[idx];
                    if (!stage) return null;
                    const isSelected = selectedStageIndex === idx;
                    const isPassed = idx <= activePlaybackIndex;
                    const isFailedHop = stage.status === 'FAILED';
                    const isCurrentlyPlaying = idx === activePlaybackIndex && isPlaying;

                    return (
                      <g
                        key={`node-${idx}`}
                        transform={`translate(${coord.x}, ${coord.y})`}
                        onClick={() => {
                          setSelectedStageIndex(idx);
                          setActivePlaybackIndex(idx);
                        }}
                        className="cursor-pointer group"
                      >
                        {/* Outer Glow Halo on Select */}
                        {isSelected && (
                          <circle
                            r="28"
                            fill="none"
                            stroke="#6366f1"
                            strokeWidth="2"
                            strokeDasharray="4 4"
                            className="animate-spin"
                            style={{ animationDuration: '8s' }}
                          />
                        )}

                        {/* Node Background Disc */}
                        <circle
                          r="18"
                          fill={
                            isFailedHop
                              ? '#450a0a'
                              : isPassed
                              ? '#064e3b'
                              : '#0f172a'
                          }
                          stroke={
                            isSelected
                              ? '#818cf8'
                              : isFailedHop
                              ? '#f43f5e'
                              : isPassed
                              ? '#10b981'
                              : '#334155'
                          }
                          strokeWidth={isSelected ? '3' : '2'}
                          className="transition-all duration-200 group-hover:scale-110"
                        />

                        {/* Hop Index Number */}
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fill={
                            isFailedHop
                              ? '#fca5a5'
                              : isPassed
                              ? '#a7f3d0'
                              : '#94a3b8'
                          }
                          fontSize="11"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          {idx + 1}
                        </text>

                        {/* Node Label Below */}
                        <text
                          x="0"
                          y="34"
                          textAnchor="middle"
                          fill={isSelected ? '#ffffff' : '#cbd5e1'}
                          fontSize="10"
                          fontFamily="sans-serif"
                          fontWeight={isSelected ? 'bold' : 'normal'}
                          className="select-none"
                        >
                          {stage.name.length > 15 ? `${stage.name.slice(0, 14)}…` : stage.name}
                        </text>

                        {/* Provider & Latency Sub-label */}
                        <text
                          x="0"
                          y="48"
                          textAnchor="middle"
                          fill={isFailedHop ? '#f43f5e' : '#64748b'}
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight="bold"
                          className="select-none"
                        >
                          {isFailedHop ? 'FAILED' : `${stage.latencyMs}ms`}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Granular Inspector for Selected Hop */}
            {selectedStage && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-800/80">
                {/* Left: Hop Summary & Diagnostics */}
                <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Hop Telemetry: {selectedStage.name}
                      </h4>
                    </div>
                    <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                      Hop {selectedStageIndex + 1} of {stages.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">PROVIDER / SUBSYSTEM</span>
                      <span className="text-white font-bold truncate block mt-0.5">{selectedStage.provider}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">OBSERVED LATENCY</span>
                      <span
                        className={`font-bold block mt-0.5 ${
                          selectedStage.status === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {selectedStage.latencyMs}ms
                      </span>
                    </div>
                  </div>

                  {selectedStage.errorCode && (
                    <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800 text-xs font-mono space-y-1">
                      <div className="text-rose-400 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>ERROR CODE: {selectedStage.errorCode}</span>
                      </div>
                      <p className="text-rose-200 text-[11px] leading-relaxed">
                        {selectedStage.errorMessage || 'Transaction dropped due to downstream gateway SLA violation.'}
                      </p>
                    </div>
                  )}

                  {/* Latency Variance Bar */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">Transit Duration vs SLA Window:</span>
                      <span className="text-white font-bold">{selectedStage.latencyMs}ms / 250ms</span>
                    </div>
                    <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden flex">
                      <div
                        className={`h-full ${
                          selectedStage.status === 'FAILED'
                            ? 'bg-rose-500 w-full animate-pulse'
                            : selectedStage.latencyMs > 1000
                            ? 'bg-amber-500 w-2/3'
                            : 'bg-emerald-500 w-1/3'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Payload & Wire Sandbox */}
                <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-1.5">
                      {(['METADATA', 'ISO_SPEC', 'RAW_PAYLOAD', 'CURL'] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActivePayloadTab(tab)}
                          className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold transition ${
                            activePayloadTab === tab
                              ? 'bg-indigo-600 text-white shadow'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() =>
                        handleCopyText(
                          JSON.stringify(selectedStage.metadata || selectedStage, null, 2),
                          'payload'
                        )
                      }
                      className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-lg transition"
                    >
                      {copiedData === 'payload' ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedData === 'payload' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {/* Wire Code Viewer */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 max-h-56 overflow-y-auto leading-relaxed">
                    {activePayloadTab === 'METADATA' && (
                      <pre>{JSON.stringify(selectedStage.metadata || { status: selectedStage.status }, null, 2)}</pre>
                    )}
                    {activePayloadTab === 'ISO_SPEC' && (
                      <pre>{`ISO-8583 Protocol Map:
MTI: 0200 (Financial Transaction Request)
Primary Account: 4532-XXXXXXXX-8921
Processing Code: 000000 (Purchase of Goods)
STAN: 849201
Field 39 (Response Code): ${selectedStage.status === 'FAILED' ? '91 (Issuer Switch Inoperative)' : '00 (Approved)'}
Network International Identifier: 001 (NPCI / Domestic)`}</pre>
                    )}
                    {activePayloadTab === 'RAW_PAYLOAD' && (
                      <pre>{JSON.stringify(selectedStage, null, 2)}</pre>
                    )}
                    {activePayloadTab === 'CURL' && (
                      <pre>{`curl -X POST https://api.repay.network/v1/traces/${selectedTxnId}/replay \\
  -H "Authorization: Bearer rp_live_sec_99410" \\
  -H "Content-Type: application/json" \\
  -d '{"simulate_switch_failover": true, "trace_hop": "${selectedStage.stage}"}'`}</pre>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Waterfall Gantt Chart View */}
      {viewMode === 'WATERFALL' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 backdrop-blur">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-extrabold text-white">End-to-End Latency Waterfall Breakdown</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Proportional timing execution of each network hop in the payment lifecycle
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <span className="text-slate-400 block">Total Journey Latency</span>
              <strong className="text-white text-sm">{totalCalculatedLatency}ms</strong>
            </div>
          </div>

          <div className="space-y-4">
            {stages.map((stage, idx) => {
              const duration = stage.latencyMs || 50;
              const percent = Math.max(8, Math.min(100, (duration / totalCalculatedLatency) * 100));
              const isFailedHop = stage.status === 'FAILED';

              return (
                <div
                  key={stage.stage + idx}
                  className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-500 font-bold">#0{idx + 1}</span>
                      <strong className="text-white font-bold">{stage.name}</strong>
                      <span className="text-slate-400 font-mono text-[11px]">({stage.provider})</span>
                    </div>

                    <div className="flex items-center gap-3 font-mono">
                      <span className={isFailedHop ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                        {stage.latencyMs}ms ({percent.toFixed(1)}%)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          stage.status === 'COMPLETED'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {stage.status}
                      </span>
                    </div>
                  </div>

                  {/* Proportional Bar */}
                  <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.1 }}
                      className={`h-full rounded-full ${
                        isFailedHop
                          ? 'bg-gradient-to-r from-rose-600 to-rose-400 animate-pulse'
                          : duration > 1000
                          ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                          : 'bg-gradient-to-r from-emerald-500 to-indigo-500'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. AI Root-Cause Detective View */}
      {viewMode === 'AI_DETECTIVE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Detective Verdict */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 backdrop-blur">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
              <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">Autonomous Root Cause Verdict</h3>
                <p className="text-xs text-slate-400">Deep telemetry synthesis & failure point isolation</p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3 font-sans">
              <div className="text-xs font-mono text-indigo-400 font-bold uppercase tracking-wider">
                Isolated Failure Point
              </div>
              <div className="text-sm font-bold text-white leading-snug">
                {journey?.explanation?.failurePoint || 'Bank Authorization Settlement (CBS Gateway Timeout)'}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {journey?.explanation?.summary ||
                  'The transaction initiated smoothly, but the issuing core banking switch failed to return an ISO 8583 response within the designated 5,000ms window, resulting in a gateway timeout.'}
              </p>
            </div>

            {/* Evidence Checklist */}
            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-slate-400 uppercase">Supporting Telemetry Evidence:</h4>
              <div className="space-y-2">
                {(
                  journey?.explanation?.evidence || [
                    'Issuing CBS socket dropped after 8,200ms with error HTTP 504 Gateway Timeout.',
                    'Similar failures on HDFC Core UPI spiked by 14.8% in the last 15 minutes.',
                    'Biometric and 2FA challenge tokens passed with 100% cryptographic validity.',
                  ]
                ).map((ev, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300"
                  >
                    <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{ev}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Recommended Autonomous Failover Strategy */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 backdrop-blur flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                <span>RECOMMENDED MITIGATION</span>
              </div>

              <h3 className="text-lg font-extrabold text-white">Multi-Rail Fallback Cascade</h3>

              <p className="text-xs text-slate-300 leading-relaxed">
                Switch subsequent retries from <strong>HDFC Core UPI</strong> to <strong>ICICI Turbo UPI Multi-Rail</strong> with automated dynamic payload re-wrapping and zero customer friction.
              </p>

              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-300">Estimated Success Rate Uplift:</span>
                  <strong className="text-emerald-400 font-extrabold text-sm">+84.2%</strong>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-300">Expected Latency:</span>
                  <strong className="text-white">180ms (Fast-Path)</strong>
                </div>
              </div>
            </div>

            <button
              onClick={handleQuickRecovery}
              disabled={isRecovering || recoverySuccess}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-2xl text-xs font-extrabold shadow-xl shadow-indigo-950/60 transition flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>{recoverySuccess ? 'Recovery Dispatched!' : isRecovering ? 'Executing...' : 'Execute Autonomous Fallback'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
