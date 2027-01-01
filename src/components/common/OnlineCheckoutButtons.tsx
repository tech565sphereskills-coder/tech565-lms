import React, { useState } from 'react';
import { CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { paymentService } from '@/services/endpoints';

interface OnlineCheckoutButtonsProps {
  courseId: string;
  purpose: 'course' | 'certificate';
  label?: string;
}

export const OnlineCheckoutButtons: React.FC<OnlineCheckoutButtonsProps> = ({
  courseId,
  purpose,
  label = 'Or Pay Online Instantly',
}) => {
  const [loadingGateway, setLoadingGateway] = useState<'paystack' | 'flutterwave' | null>(null);

  const handleCheckout = async (gateway: 'paystack' | 'flutterwave') => {
    setLoadingGateway(gateway);
    try {
      const res = await paymentService.initializeGatewayCheckout({
        gateway,
        purpose,
        course_id: courseId,
        callback_url: window.location.href,
      });
      if (res.gateway_checkout_url) {
        window.location.href = res.gateway_checkout_url;
        return;
      }
      toast.info(
        `${gateway === 'paystack' ? 'Paystack' : 'Flutterwave'} reference created (${res.gateway_reference}). Configure live secret keys in backend/.env to launch hosted checkout.`
      );
    } catch (err: unknown) {
      const msg = (
        err as { response?: { data?: { message?: string; detail?: string } } }
      )?.response?.data;
      toast.error(
        msg?.message ||
          msg?.detail ||
          `${gateway === 'paystack' ? 'Paystack' : 'Flutterwave'} checkout is not active yet. Please use Moniepoint bank transfer.`
      );
    } finally {
      setLoadingGateway(null);
    }
  };

  return (
    <div className="mt-3 border-t border-brand-border/80 pt-3">
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
        <CreditCard className="h-3.5 w-3.5 text-brand-primary" />
        {label}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={loadingGateway !== null}
          onClick={() => void handleCheckout('paystack')}
          className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-800 transition hover:bg-sky-100 disabled:opacity-60"
        >
          {loadingGateway === 'paystack' ? 'Opening...' : 'Pay with Paystack'}
        </button>
        <button
          type="button"
          disabled={loadingGateway !== null}
          onClick={() => void handleCheckout('flutterwave')}
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
        >
          {loadingGateway === 'flutterwave' ? 'Opening...' : 'Pay with Flutterwave'}
        </button>
      </div>
    </div>
  );
};
