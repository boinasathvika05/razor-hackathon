import { PaymentProvider, PaymentRequest, PaymentResult } from './types.js';
import { SimulationPaymentProvider } from './simulationProvider.js';
import { RazorpayPaymentProvider } from './razorpayProvider.js';

class PaymentProviderFactory {
  private simulationProvider: SimulationPaymentProvider;
  private razorpayProvider: RazorpayPaymentProvider;
  private runtimeMode: 'simulation' | 'razorpay' = 'simulation';

  constructor() {
    this.simulationProvider = new SimulationPaymentProvider();
    this.razorpayProvider = new RazorpayPaymentProvider();
    this.runtimeMode = (process.env.PAYMENT_PROVIDER === 'razorpay') ? 'razorpay' : 'simulation';
  }

  public setMode(mode: 'simulation' | 'razorpay') {
    this.runtimeMode = mode;
  }

  public getMode(): 'simulation' | 'razorpay' {
    return this.runtimeMode;
  }

  public getProvider(request?: PaymentRequest): PaymentProvider {
    // If request contains simulated bank failure, custom routing, or if mode is simulation, always use simulation provider
    if (request && (request.forceFailureCode || request.metadata?.isDemo || this.runtimeMode === 'simulation')) {
      return this.simulationProvider;
    }
    if (this.runtimeMode === 'razorpay' && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      return this.razorpayProvider;
    }
    return this.simulationProvider;
  }

  public getSimulationProvider(): SimulationPaymentProvider {
    return this.simulationProvider;
  }

  public getRazorpayProvider(): RazorpayPaymentProvider {
    return this.razorpayProvider;
  }
}

export const providerFactory = new PaymentProviderFactory();

export const paymentProvider: PaymentProvider = {
  get providerName() {
    return providerFactory.getProvider().providerName;
  },
  get providerId() {
    return providerFactory.getProvider().providerId;
  },
  createPayment(request: PaymentRequest): Promise<PaymentResult> {
    return providerFactory.getProvider(request).createPayment(request);
  },
  getPayment(paymentId: string) {
    return providerFactory.getProvider().getPayment(paymentId);
  },
  capturePayment(paymentId: string) {
    return providerFactory.getProvider().capturePayment(paymentId);
  },
  refundPayment(request) {
    return providerFactory.getProvider().refundPayment(request);
  },
  createWebhookEvent(event, delayMs) {
    return providerFactory.getProvider().createWebhookEvent(event, delayMs);
  },
};
