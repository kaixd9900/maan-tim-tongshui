import crypto from 'node:crypto';
import type { PaymentMethod } from './types';

export interface PaymentConfirmationRequest {
  orderCode: string;
  amountHkd: number;
  method: PaymentMethod;
  details?: {
    cardLast4?: string;
    cardExpiry?: string;
    walletApp?: string;
    payerRef?: string;
  };
}

export interface PaymentConfirmationResult {
  success: boolean;
  reference: string;
  providerLabel: string;
  paidAt: string;
  errorMessage?: string;
}

/**
 * Pluggable payment gateway abstraction.
 * Local development uses LocalMockPaymentProvider.
 * When deploying to Vercel / Cloudflare with live payments, swap or branch here
 * to call Stripe PaymentIntents / Checkout Sessions (or Airwallex / PayMe API).
 */
export interface PaymentProvider {
  confirmPayment(req: PaymentConfirmationRequest): Promise<PaymentConfirmationResult>;
}

const PROVIDER_LABELS: Record<PaymentMethod, string> = {
  card: '模擬信用卡（Demo Card）',
  fps: '模擬轉數快（FPS）',
  payme: '模擬 PayMe',
  ewallet: '模擬電子錢包（AlipayHK / WeChat Pay HK）',
};

export class LocalMockPaymentProvider implements PaymentProvider {
  async confirmPayment(
    req: PaymentConfirmationRequest
  ): Promise<PaymentConfirmationResult> {
    if (req.amountHkd <= 0) {
      return {
        success: false,
        reference: '',
        providerLabel: PROVIDER_LABELS[req.method],
        paidAt: new Date().toISOString(),
        errorMessage: '付款金額必須大於 HK$0',
      };
    }

    if (req.method === 'card') {
      const last4 = (req.details?.cardLast4 || '').replace(/\D/g, '');
      if (last4.length < 4) {
        return {
          success: false,
          reference: '',
          providerLabel: PROVIDER_LABELS.card,
          paidAt: new Date().toISOString(),
          errorMessage: '請輸入有效測試卡號或使用一鍵填入測試卡',
        };
      }
    }

    const prefixMap: Record<PaymentMethod, string> = {
      card: 'DEMO-CARD',
      fps: 'DEMO-FPS',
      payme: 'DEMO-PAYME',
      ewallet: 'DEMO-WALLET',
    };

    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const reference = `${prefixMap[req.method]}-${Date.now().toString().slice(-6)}-${suffix}`;

    return {
      success: true,
      reference,
      providerLabel: PROVIDER_LABELS[req.method],
      paidAt: new Date().toISOString(),
    };
  }
}

export const paymentProvider: PaymentProvider = new LocalMockPaymentProvider();
