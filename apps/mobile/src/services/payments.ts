import { Platform } from 'react-native';
import {
  confirmPlatformPayPayment,
  isPlatformPaySupported,
  PlatformPay,
} from '@stripe/stripe-react-native';

export async function checkNativePayAvailable(): Promise<{
  supported: boolean;
  provider: 'Apple Pay' | 'Google Pay' | 'None';
}> {
  try {
    const supported = await isPlatformPaySupported({
      googlePay: { testEnv: __DEV__ },
    });
    if (!supported) {
      return { supported: false, provider: 'None' };
    }
    return {
      supported: true,
      provider: Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay',
    };
  } catch {
    return { supported: false, provider: 'None' };
  }
}

export async function paySubscriptionWithNativePay(
  clientSecret: string,
  planName: string,
  amountLabel: string,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await confirmPlatformPayPayment(clientSecret, {
    applePay: {
      cartItems: [
        {
          label: `AgroPulse (${planName})`,
          amount: amountLabel,
          paymentType: PlatformPay.PaymentType.Immediate,
        },
      ],
      merchantCountryCode: 'UA',
      currencyCode: 'USD',
    },
    googlePay: {
      testEnv: __DEV__,
      merchantName: 'AgroPulse',
      merchantCountryCode: 'UA',
      currencyCode: 'USD',
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
