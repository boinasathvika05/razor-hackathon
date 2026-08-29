import { BankEntity, PaymentMethod } from '../types.js';
import { FailureDetail, getFailureDetail } from './failureEngine.js';

export interface BankExecutionOutcome {
  success: boolean;
  httpStatus: number;
  isoResponseCode: string;
  authCode?: string;
  rrn: string;
  latencyMs: number;
  failureDetail?: FailureDetail;
  bankId: string;
  bankName: string;
}

class BankSimulatorService {
  private banks: Map<string, BankEntity> = new Map();

  constructor() {
    this.initBanks();
  }

  private initBanks() {
    const initialBanks: BankEntity[] = [
      {
        bankId: 'bank_hdfc',
        name: 'HDFC Bank Ltd.',
        code: 'HDFC',
        status: 'HEALTHY',
        successRate: 0.95,
        latencyMs: 140,
        timeoutRate: 0.015,
        declineRate: 0.02,
        availability: 99.8,
        lastUpdated: new Date().toISOString(),
      },
      {
        bankId: 'bank_icici',
        name: 'ICICI Bank Ltd.',
        code: 'ICICI',
        status: 'HEALTHY',
        successRate: 0.94,
        latencyMs: 165,
        timeoutRate: 0.02,
        declineRate: 0.025,
        availability: 99.5,
        lastUpdated: new Date().toISOString(),
      },
      {
        bankId: 'bank_sbi',
        name: 'State Bank of India',
        code: 'SBI',
        status: 'HEALTHY',
        successRate: 0.89,
        latencyMs: 310,
        timeoutRate: 0.045,
        declineRate: 0.04,
        availability: 96.5,
        lastUpdated: new Date().toISOString(),
      },
      {
        bankId: 'bank_axis',
        name: 'Axis Bank Ltd.',
        code: 'AXIS',
        status: 'HEALTHY',
        successRate: 0.93,
        latencyMs: 180,
        timeoutRate: 0.02,
        declineRate: 0.03,
        availability: 98.9,
        lastUpdated: new Date().toISOString(),
      },
      {
        bankId: 'bank_kotak',
        name: 'Kotak Mahindra Bank',
        code: 'KOTAK',
        status: 'HEALTHY',
        successRate: 0.92,
        latencyMs: 195,
        timeoutRate: 0.025,
        declineRate: 0.035,
        availability: 98.2,
        lastUpdated: new Date().toISOString(),
      },
    ];

    for (const bank of initialBanks) {
      this.banks.set(bank.bankId, bank);
    }
  }

  public getAllBanks(): BankEntity[] {
    return Array.from(this.banks.values());
  }

  public getBank(bankId: string): BankEntity | undefined {
    return this.banks.get(bankId);
  }

  public updateBank(bankId: string, updates: Partial<BankEntity>): BankEntity {
    const existing = this.banks.get(bankId);
    if (!existing) {
      throw new Error(`Bank with ID ${bankId} not found`);
    }
    const updated: BankEntity = {
      ...existing,
      ...updates,
      lastUpdated: new Date().toISOString(),
    };
    this.banks.set(bankId, updated);
    return updated;
  }

  public setBankHealth(bankId: string, successRate: number, latencyMs: number, timeoutRate: number, status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE'): BankEntity {
    return this.updateBank(bankId, {
      successRate,
      latencyMs,
      timeoutRate,
      status,
      availability: status === 'OUTAGE' ? 45.0 : status === 'DEGRADED' ? 78.0 : 99.2,
    });
  }

  public resetAllBanks() {
    this.initBanks();
  }

  /**
   * Process a transaction through the bank core using realistic probabilistic distribution.
   * This is REAL simulation: if Bank B is degraded (e.g. successRate = 0.70, latency = 4500ms, timeoutRate = 0.20),
   * this method will actually yield 4-5 second latencies and 20% timeout rates!
   */
  public executeBankTransaction(
    bankId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    forcedFailureCode?: string
  ): BankExecutionOutcome {
    const bank = this.banks.get(bankId) || this.banks.get('bank_hdfc')!;
    const rrn = `${Math.floor(100000000000 + Math.random() * 900000000000)}`;

    if (forcedFailureCode && forcedFailureCode !== 'NONE') {
      const detail = getFailureDetail(forcedFailureCode);
      const isTimeout = forcedFailureCode.includes('TIMEOUT');
      const latency = isTimeout ? 3000 + Math.floor(Math.random() * 1500) : bank.latencyMs + Math.floor(Math.random() * 80);
      return {
        success: false,
        httpStatus: isTimeout ? 504 : 400,
        isoResponseCode: forcedFailureCode === 'INSUFFICIENT_FUNDS' ? '51' : forcedFailureCode === 'AUTHENTICATION_FAILED' ? '55' : '91',
        rrn,
        latencyMs: latency,
        failureDetail: detail,
        bankId: bank.bankId,
        bankName: bank.name,
      };
    }

    // Probabilistic Roll based on real-time bank state
    const roll = Math.random();
    const isAvailable = Math.random() * 100 <= bank.availability;

    if (!isAvailable || bank.status === 'OUTAGE') {
      return {
        success: false,
        httpStatus: 503,
        isoResponseCode: '96',
        rrn,
        latencyMs: bank.latencyMs * 2 + 500,
        failureDetail: getFailureDetail('BANK_TIMEOUT'),
        bankId: bank.bankId,
        bankName: bank.name,
      };
    }

    // Check timeout probability
    if (roll < bank.timeoutRate) {
      const timeoutLatency = Math.min(6000, Math.max(2800, bank.latencyMs * 3.5 + Math.floor(Math.random() * 1000)));
      return {
        success: false,
        httpStatus: 504,
        isoResponseCode: '91', // ISO 8583 System Error / Timeout
        rrn,
        latencyMs: timeoutLatency,
        failureDetail: getFailureDetail('BANK_TIMEOUT'),
        bankId: bank.bankId,
        bankName: bank.name,
      };
    }

    // Check decline probability
    if (roll < bank.timeoutRate + bank.declineRate) {
      const isAuth = Math.random() > 0.5;
      const failureCode = isAuth ? 'AUTHENTICATION_FAILED' : 'INSUFFICIENT_FUNDS';
      return {
        success: false,
        httpStatus: 402,
        isoResponseCode: failureCode === 'AUTHENTICATION_FAILED' ? '55' : '51',
        rrn,
        latencyMs: bank.latencyMs + Math.floor(Math.random() * 60),
        failureDetail: getFailureDetail(failureCode),
        bankId: bank.bankId,
        bankName: bank.name,
      };
    }

    // Check general success rate
    if (roll < bank.successRate) {
      // Successful authorization
      const jitter = (Math.random() - 0.5) * (bank.latencyMs * 0.25);
      const actualLatency = Math.max(80, Math.floor(bank.latencyMs + jitter));
      return {
        success: true,
        httpStatus: 200,
        isoResponseCode: '00', // ISO 8583 Approved
        authCode: `AUTH_${Math.floor(100000 + Math.random() * 900000)}`,
        rrn,
        latencyMs: actualLatency,
        bankId: bank.bankId,
        bankName: bank.name,
      };
    } else {
      // General bank decline
      return {
        success: false,
        httpStatus: 400,
        isoResponseCode: '05', // Do not honor
        rrn,
        latencyMs: bank.latencyMs + Math.floor(Math.random() * 50),
        failureDetail: getFailureDetail('PAYMENT_DECLINED'),
        bankId: bank.bankId,
        bankName: bank.name,
      };
    }
  }
}

export const bankSimulator = new BankSimulatorService();
