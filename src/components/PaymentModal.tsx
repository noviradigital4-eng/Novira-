import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { CONTACT_INFO, PRICING_PLANS } from '../data/agencyData';
import { PortalShell } from './PortalShell';

export interface PaymentTarget {
  invoiceId?: string;
  title: string;
  amountKsh: number;
  clientName?: string;
}

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: PaymentTarget | null;
  onPaymentComplete: (result: {
    invoiceId?: string;
    title: string;
    amountKsh: number;
    method: 'M-Pesa';
    clientName: string;
    reference: string;
    phone?: string;
  }) => Promise<{ whatsappUrl?: string } | void> | void;
}

type PaymentMethodTab = 'mpesa-direct' | 'mpesa-express';

export function PaymentModal({
  isOpen,
  onClose,
  target,
  onPaymentComplete,
}: PaymentModalProps) {
  const [methodTab, setMethodTab] = useState<PaymentMethodTab>('mpesa-direct');
  const [selectedAmount, setSelectedAmount] = useState<number>(target?.amountKsh ?? 10000);
  const [selectedTitle, setSelectedTitle] = useState<string>(
    target?.title ?? 'Business Package'
  );
  const [clientName, setClientName] = useState<string>(target?.clientName ?? '');
  const [phone, setPhone] = useState('');
  const [mpesaCode, setMpesaCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receiptRef, setReceiptRef] = useState<string | null>(null);
  const [stkMessage, setStkMessage] = useState('');
  const [whatsappAlertUrl, setWhatsappAlertUrl] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedAmount(target?.amountKsh ?? 10000);
      setSelectedTitle(target?.title ?? 'Business Package');
      setClientName(target?.clientName ?? '');
      setPhone('');
      setMpesaCode('');
      setError('');
      setSubmitting(false);
      setReceiptRef(null);
      setStkMessage('');
      setWhatsappAlertUrl('');
    }
  }, [isOpen, target]);

  const handlePaySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Please enter your name or business name.');
      return;
    }

    let refCode = '';
    let cleanPhone: string | undefined;
    let extraMessage = '';

    setError('');
    setSubmitting(true);

    try {
      if (methodTab === 'mpesa-direct') {
        if (mpesaCode.trim().length < 6) {
          setError('Enter the M-Pesa SMS confirmation code (e.g. TLK8X4M2P9).');
          setSubmitting(false);
          return;
        }
        refCode = mpesaCode.trim().toUpperCase();
      } else {
        const cleaned = phone.replace(/\s+/g, '');
        if (!/^(\+?254|0)(7|1)\d{8}$/.test(cleaned)) {
          setError('Enter a valid Kenyan M-Pesa number (e.g. 0712345678 or 0118389239).');
          setSubmitting(false);
          return;
        }
        cleanPhone = cleaned;

        const stkRes = await fetch('/api/mpesa/stkpush', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: cleaned,
            amountKsh: selectedAmount,
            clientName: clientName.trim(),
            title: selectedTitle,
          }),
        });
        const stkData = (await stkRes.json()) as {
          stkTriggered?: boolean;
          checkoutRequestId?: string;
          customerMessage?: string;
          message?: string;
          error?: string;
        };
        if (!stkRes.ok) {
          setError(stkData.error || 'Unable to start M-Pesa STK prompt.');
          setSubmitting(false);
          return;
        }
        if (stkData.stkTriggered && stkData.checkoutRequestId) {
          refCode = stkData.checkoutRequestId.slice(0, 20).toUpperCase();
          extraMessage = stkData.customerMessage || 'M-Pesa PIN prompt sent to your phone.';
        } else {
          refCode = `MPESA-${cleaned.slice(-4)}`;
          extraMessage = stkData.message || '';
        }
      }

      const completionMeta = await onPaymentComplete({
        invoiceId: target?.invoiceId,
        title: selectedTitle,
        amountKsh: selectedAmount,
        method: 'M-Pesa',
        clientName: clientName.trim(),
        reference: refCode,
        phone: cleanPhone,
      });

      setStkMessage(extraMessage);
      if (completionMeta && typeof completionMeta === 'object' && completionMeta.whatsappUrl) {
        setWhatsappAlertUrl(completionMeta.whatsappUrl);
      }
      setReceiptRef(refCode);
    } catch {
      setError('Could not process your M-Pesa submission. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalShell
      isOpen={isOpen}
      onClose={onClose}
      labelId="payment-modal-title"
      maxWidthClass="max-w-xl"
      transitionKey={receiptRef ? 'receipt' : 'checkout'}
    >
      <div className="bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 border-b border-[#221C11] bg-[#08090C]/95">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37] mb-1">NOVIRA M-Pesa Checkout</p>
            <h3
              id="payment-modal-title"
              className="font-display text-2xl font-extrabold text-[#F5F2EB]"
            >
              Pay with M-Pesa
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment checkout"
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 text-[#A8A29E] hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="novira-stage-rise p-6 sm:p-8">
          {receiptRef ? (
            <div className="py-5 text-center space-y-5">
              <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
              <div>
                <h4 className="font-display text-2xl font-bold text-white">
                  M-Pesa Submission Logged
                </h4>
                <p className="mt-2 text-sm text-[#B8B3A8]">
                  <span className="text-[#D4AF37] font-bold tabular-nums">
                    KSh {selectedAmount.toLocaleString()}
                  </span>{' '}
                  for <span className="text-white font-semibold">{selectedTitle}</span> is marked{' '}
                  <span className="text-amber-300 font-semibold">Pending</span> until NOVIRA confirms
                  the M-Pesa SMS on <span className="font-mono text-white">0118 389 239</span>.
                </p>
                {stkMessage && (
                  <p className="mt-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                    {stkMessage}
                  </p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-[#0B0B0D] border border-[#26231D] text-xs space-y-2 text-left">
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">M-Pesa Reference</span>
                  <span className="font-mono font-bold text-[#D4AF37]">{receiptRef}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Client</span>
                  <span className="text-white font-semibold">{clientName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Send M-Pesa To</span>
                  <span className="font-mono text-emerald-400">{CONTACT_INFO.whatsapp}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A8A29E]">Recipient</span>
                  <span className="text-white font-semibold text-right">
                    {CONTACT_INFO.mpesaRecipient}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {whatsappAlertUrl && (
                  <a
                    href={whatsappAlertUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 rounded-full"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Confirm via WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-full cursor-pointer"
                >
                  Return to NOVIRA
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePaySubmit} noValidate className="space-y-5">
              <div className="p-4 rounded-lg bg-[#0B0B0D] border border-[#262219] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#A8A29E]">Paying For</div>
                  <div className="text-sm font-bold text-[#F5F2EB]">{selectedTitle}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#A8A29E]">Amount Due</div>
                  <div className="font-display text-2xl font-extrabold text-[#D4AF37] tabular-nums">
                    KSh {selectedAmount.toLocaleString()}
                  </div>
                </div>
              </div>

              {!target?.invoiceId && (
                <div className="grid grid-cols-3 gap-2">
                  {PRICING_PLANS.map((plan) => {
                    const numeric = Number(plan.price.replace(/[^\d]/g, ''));
                    const active = selectedAmount === numeric;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(numeric);
                          setSelectedTitle(`${plan.name} Package`);
                        }}
                        className={`p-2 rounded-md border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D1910] border-[#D4AF37] text-[#D4AF37]'
                            : 'bg-[#17171B] border-[#2C281F] text-[#B8B3A8]'
                        }`}
                      >
                        <div className="text-xs font-bold">{plan.name}</div>
                        <div className="text-[11px] tabular-nums">{plan.price}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold text-[#D6D1C7] mb-2">
                  M-Pesa Payment Option
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      id: 'mpesa-direct' as const,
                      label: 'Send M-Pesa Direct',
                      icon: MessageCircle,
                    },
                    {
                      id: 'mpesa-express' as const,
                      label: 'M-Pesa STK / Phone Prompt',
                      icon: Smartphone,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setMethodTab(tab.id);
                        setError('');
                      }}
                      className={`p-2.5 rounded-lg border flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                        methodTab === tab.id
                          ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37]'
                          : 'bg-[#17171B] text-[#D6D1C7] border-[#2C281F] hover:border-[#D4AF37]/60'
                      }`}
                    >
                      <tab.icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pay-client-name"
                  className="block text-xs font-semibold text-[#D6D1C7] mb-1"
                >
                  Client / Business Name
                </label>
                <input
                  id="pay-client-name"
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Your Full Name or Business Name"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {methodTab === 'mpesa-direct' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-lg bg-[#0B0B0D] border border-[#2C281F] text-xs space-y-1.5">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#A8A29E]">M-Pesa Send Money / Pochi</span>
                      <span className="font-mono font-bold text-[#D4AF37]">
                        {CONTACT_INFO.mpesaNumber}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#A8A29E]">Recipient</span>
                      <span className="font-semibold text-white text-right">
                        {CONTACT_INFO.mpesaRecipient}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="pay-mpesa-code"
                      className="block text-xs font-semibold text-[#D6D1C7] mb-1"
                    >
                      M-Pesa Confirmation Code
                    </label>
                    <input
                      id="pay-mpesa-code"
                      type="text"
                      value={mpesaCode}
                      onChange={(e) => setMpesaCode(e.target.value)}
                      placeholder="e.g. TLK8X4M2P9"
                      className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
              )}

              {methodTab === 'mpesa-express' && (
                <div className="space-y-2">
                  <label
                    htmlFor="pay-mpesa-phone"
                    className="block text-xs font-semibold text-[#D6D1C7]"
                  >
                    Your Safaricom M-Pesa Number
                  </label>
                  <input
                    id="pay-mpesa-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712 345 678"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <p className="text-[11px] text-[#A8A29E]">
                    Triggers an M-Pesa prompt or logs your request for{' '}
                    <span className="text-white font-semibold">
                      KSh {selectedAmount.toLocaleString()}
                    </span>{' '}
                    to {CONTACT_INFO.mpesaRecipient} ({CONTACT_INFO.whatsapp}).
                  </p>
                </div>
              )}

              {error && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#242018]">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A8A29E]">
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                  <span>M-Pesa · Synced to Cloud Portal</span>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 disabled:opacity-60 rounded-full cursor-pointer tabular-nums"
                >
                  {submitting
                    ? 'Submitting...'
                    : `Confirm M-Pesa KSh ${selectedAmount.toLocaleString()}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
