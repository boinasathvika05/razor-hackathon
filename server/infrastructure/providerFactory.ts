import { PaymentProvider } from './types.js';
import { SimulationPaymentProvider } from './simulationProvider.js';
import { RazorpayPaymentProvider } from './razorpayProvider.js';

class PaymentProviderFactory {
  private simulationProvider: SimulationPaymentProvider;
  private razorpayProvider: RazorpayPaymentProvider;

  constructor() {
    this.simulationProvider = new SimulationPaymentProvider();
    this.razorpayProvider = new RazorpayPaymentProvider();
  }

  public getProvider(): PaymentProvider {
    const mode = process.env.PAYMENT_PROVIDER || 'simulation';
    if (mode === 'razorpay') {
      return this.razorpayProvider;
    }
    return this.simulationProvider;
  }

  public getSimulationProvider(): SimulationPaymentProvider {
    return this.simulationProvider;
  }

  public getMode(): 'simulation' | 'razorpay' {
    return (process.env.PAYMENT_PROVIDER === 'razorpay') ? 'razorpay' : 'simulation';
  }
}

export const providerFactory = new PaymentProviderFactory();
export const paymentProvider = providerFactory.getProvider();
