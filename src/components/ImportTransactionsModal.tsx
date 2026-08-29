import React, { useState } from 'react';
import { Transaction } from '../types/index.js';
import { importTransactionsData } from '../lib/api.js';
import {
  X,
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle,
  Code2,
  Database,
  ArrowRight,
} from 'lucide-react';

interface ImportTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (importedCount: number) => void;
  onImported?: (importedCount?: number) => void;
}

export const ImportTransactionsModal: React.FC<ImportTransactionsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onImported,
}) => {
  const [importMode, setImportMode] = useState<'csv' | 'json'>('csv');
  const [rawData, setRawData] = useState<string>('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const sampleCsv = `id,amount,currency,paymentMethod,merchantName,bankName,status,failureCode,failureMessage
TXN_PROD_847192,3499,INR,UPI,Swiggy Instamart,HDFC Bank Ltd.,FAILED,BAD_REQUEST_ISSUER_TIMEOUT,HDFC Switch timed out during payment authorization
TXN_PROD_847193,89900,INR,CARD,Apple India Store,ICICI Bank,FAILED,AUTHENTICATION_FAILED,3DS 2.0 Challenge OTP timeout
TXN_PROD_847194,1599,INR,UPI,Zomato Gold,State Bank of India,FAILED,INSUFFICIENT_FUNDS,Declined by issuing bank: Insufficient funds
TXN_PROD_847195,4999,INR,NETBANKING,Flipkart,Axis Bank,SUCCESS,,
TXN_PROD_847196,12499,INR,CARD,Nykaa Cosmetics,Kotak Mahindra Bank,FAILED,GATEWAY_SOCKET_TIMEOUT,Acquiring switch socket reset
TXN_PROD_847197,799,INR,UPI,Blinkit Express,Paytm Payments Bank,FAILED,BAD_REQUEST_ISSUER_TIMEOUT,UPI intent transaction expired`;

  const sampleJson = `[
  {
    "id": "TXN_PROD_99101",
    "amount": 4999,
    "currency": "INR",
    "paymentMethod": "UPI",
    "merchantName": "Zomato Enterprise",
    "bankName": "HDFC Bank Ltd.",
    "status": "FAILED",
    "failureCode": "BAD_REQUEST_ISSUER_TIMEOUT",
    "failureMessage": "Issuing bank CBS timeout (30s threshold reached)"
  },
  {
    "id": "TXN_PROD_99102",
    "amount": 28500,
    "currency": "INR",
    "paymentMethod": "CARD",
    "merchantName": "MakeMyTrip Flights",
    "bankName": "ICICI Bank",
    "status": "FAILED",
    "failureCode": "AUTHENTICATION_FAILED",
    "failureMessage": "Customer 3DS challenge canceled"
  },
  {
    "id": "TXN_PROD_99103",
    "amount": 1499,
    "currency": "INR",
    "paymentMethod": "UPI",
    "merchantName": "Uber Rides India",
    "bankName": "Axis Bank",
    "status": "SUCCESS"
  }
]`;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawData(content);
      if (file.name.endsWith('.json')) {
        setImportMode('json');
      } else {
        setImportMode('csv');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!rawData.trim()) {
      setError('Please provide CSV or JSON data to import.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await importTransactionsData({
        format: importMode,
        data: rawData,
      });

      setSuccessCount(res.count);
      setTimeout(() => {
        if (typeof onSuccess === 'function') {
          onSuccess(res.count);
        }
        if (typeof onImported === 'function') {
          onImported(res.count);
        }
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to import transaction dataset');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Bulk Ingest Real-World Payment Data
              </h2>
              <p className="text-xs text-slate-400">
                Import CSV or JSON batches from Razorpay, Stripe, Juspay, or internal merchant databases.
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
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successCount !== null && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>Successfully ingested {successCount} real-world transactions into active ledger!</span>
            </div>
          )}

          {/* Mode Switch & Sample Loaders */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => {
                  setImportMode('csv');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${
                  importMode === 'csv'
                    ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                CSV Format
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMode('json');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${
                  importMode === 'json'
                    ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                JSON Format
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-slate-400 font-medium">Load Template:</span>
              <button
                type="button"
                onClick={() => {
                  setImportMode('csv');
                  setRawData(sampleCsv);
                  setFileName('production_failures_sample.csv');
                }}
                className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded border border-slate-700 transition"
              >
                📄 Sample CSV (6 Txns)
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMode('json');
                  setRawData(sampleJson);
                  setFileName('production_failures_sample.json');
                }}
                className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded border border-slate-700 transition"
              >
                📦 Sample JSON (3 Txns)
              </button>
            </div>
          </div>

          {/* File Upload Zone */}
          <div className="relative border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-xl p-4 text-center transition bg-slate-950/40">
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="flex flex-col items-center space-y-1">
              <UploadCloud className="w-7 h-7 text-slate-400" />
              <p className="text-xs font-semibold text-slate-200">
                {fileName ? `Loaded: ${fileName}` : 'Drag & drop your CSV / JSON file here, or click to browse'}
              </p>
              <p className="text-[11px] text-slate-500">Supports standard headers: id, amount, paymentMethod, failureCode, bankName, status</p>
            </div>
          </div>

          {/* Text Area for Direct Data Editing */}
          <div>
            <div className="flex justify-between items-center text-xs text-slate-300 mb-1">
              <label className="font-semibold flex items-center space-x-1.5">
                <Code2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Raw Data Editor / Direct Paste ({importMode.toUpperCase()})</span>
              </label>
              <span className="text-[11px] text-slate-500 font-mono">
                {rawData.split('\n').filter((l) => l.trim().length > 0).length} records detected
              </span>
            </div>
            <textarea
              rows={8}
              value={rawData}
              onChange={(e) => setRawData(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500 leading-relaxed"
              placeholder={
                importMode === 'csv'
                  ? 'Paste CSV text here...'
                  : 'Paste JSON array here: [{"id": "TXN_1", "amount": 1000, "paymentMethod": "UPI"}]'
              }
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={() => setRawData('')}
            className="text-xs text-slate-400 hover:text-slate-200"
          >
            Clear Data
          </button>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLoading || !rawData.trim()}
              onClick={handleImport}
              className="flex items-center space-x-2 px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 transition disabled:opacity-50"
            >
              {isLoading ? (
                <span>Ingesting Data...</span>
              ) : (
                <>
                  <Database className="w-4 h-4" />
                  <span>Execute Bulk Ingestion</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
