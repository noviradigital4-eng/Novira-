import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { CONTACT_INFO, PRICING_PLANS, SERVICES, type ServiceId } from '../data/agencyData';
import { PortalShell } from './PortalShell';

export interface InquirySubmitResult {
  trackingCode?: string;
  whatsappUrl?: string;
  emailSent?: boolean;
}

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan: string;
  initialServices: ServiceId[];
  initialNote?: string;
  onInquirySubmitted?: (lead: {
    name: string;
    email: string;
    phone?: string;
    packageName: string;
    discipline?: string;
    message: string;
  }) => Promise<InquirySubmitResult | void> | InquirySubmitResult | void;
  onProceedToPayment?: (info: {
    title: string;
    amountKsh: number;
    clientName: string;
  }) => void;
  onOpenPortal?: () => void;
}

export function InquiryModal({
  isOpen,
  onClose,
  initialPlan,
  initialServices,
  initialNote = '',
  onInquirySubmitted,
  onProceedToPayment,
  onOpenPortal,
}: InquiryModalProps) {
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>(initialServices);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(initialNote);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedPlan(initialPlan);
      setSelectedServices(initialServices);
      setMessage(initialNote);
      setError('');
      setSubmitting(false);
      setSubmitted(false);
      setTrackingCode('');
      setWhatsappUrl('');
      setCodeCopied(false);
    }
  }, [isOpen, initialPlan, initialServices, initialNote]);

  const toggleService = (id: ServiceId) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || selectedServices.length === 0) {
      setError('Please enter your name, a valid email address, and select at least one service.');
      return;
    }
    const primaryServiceTitle =
      SERVICES.find((s) => s.id === selectedServices[0])?.title ?? 'Digital Solutions';
    setError('');
    setSubmitting(true);

    try {
      const res = await onInquirySubmitted?.({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        packageName: selectedPlan,
        discipline: primaryServiceTitle,
        message: message.trim() || 'Requested project consultation.',
      });
      if (res && typeof res === 'object') {
        setTrackingCode(res.trackingCode || '');
        setWhatsappUrl(res.whatsappUrl || '');
      }
      setSubmitted(true);
    } catch {
      setError('Unable to submit right now. Please try again or reach us on 0118389239.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!trackingCode) return;
    try {
      await navigator.clipboard.writeText(trackingCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      setCodeCopied(false);
    }
  };

  return (
    <PortalShell
      isOpen={isOpen}
      onClose={onClose}
      labelId="inquiry-modal-title"
      maxWidthClass="max-w-2xl"
      transitionKey={submitted ? 'submitted' : 'form'}
    >
      <div className="bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-5 border-b border-[#221C11] bg-[#08090C]/95">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37] mb-1">
              NOVIRA Digital Solutions Agency
            </p>
            <h3
              id="inquiry-modal-title"
              className="font-display text-2xl font-extrabold text-[#F5F2EB]"
            >
              Start Your Project
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project inquiry modal"
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 -mt-1 text-[#A8A29E] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="novira-stage-rise p-6 sm:p-8">
          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#D4AF37] mx-auto" />
              <h4 className="font-display text-2xl font-bold text-white">
                Inquiry Received, {name}
              </h4>
              <p className="text-sm text-[#B8B3A8] max-w-md mx-auto">
                We have logged your <span className="text-[#D4AF37] font-semibold">{selectedPlan}</span>{' '}
                request and will reach out via <span className="text-white">{email}</span> within 24
                hours.
              </p>

              {trackingCode && (
                <div className="max-w-sm mx-auto p-3.5 rounded-xl bg-[#0B0C10] border border-[#342B18] space-y-1.5">
                  <div className="text-[11px] text-[#8E897E]">
                    Save your Client Portal Tracking Code
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#F6DC88]">
                      {trackingCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#D6D1C7] bg-[#14110A] border border-[#2D2516] rounded cursor-pointer"
                    >
                      <Copy className="w-3 h-3 text-[#D4AF37]" />
                      <span>{codeCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const match = selectedPlan.match(/(\d[\d,]*)/);
                    const amount = match ? Number(match[1].replace(/,/g, '')) : 10000;
                    onClose();
                    onProceedToPayment?.({
                      title: selectedPlan,
                      amountKsh: amount,
                      clientName: name.trim(),
                    });
                  }}
                  className="px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] rounded-full cursor-pointer"
                >
                  Pay Now (M-Pesa)
                </button>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 rounded-full"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Ping on WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {onOpenPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPortal();
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-[#D4AF37] bg-[#1A160D] border border-[#D4AF37]/60 hover:border-[#D4AF37] rounded-full cursor-pointer"
                  >
                    Track in Client Portal
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-sm font-semibold text-[#F5F2EB] border border-[#383020] hover:border-[#D4AF37] rounded-full cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <span className="block text-xs font-semibold text-[#D6D1C7] mb-2">
                  Pricing Package
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ...PRICING_PLANS.map((p) => `${p.name} (${p.price})`),
                    'Custom Solution',
                  ].map((planLabel) => (
                    <button
                      key={planLabel}
                      type="button"
                      onClick={() => setSelectedPlan(planLabel)}
                      className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer tabular-nums ${
                        selectedPlan === planLabel
                          ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37]'
                          : 'bg-[#17171B] text-[#B8B3A8] border-[#2C281F] hover:border-[#D4AF37]'
                      }`}
                    >
                      {planLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#D6D1C7] mb-2">
                  Services Needed
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SERVICES.map((service) => {
                    const active = selectedServices.includes(service.id);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => toggleService(service.id)}
                        className={`px-3 py-2 text-xs font-medium rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37]/20 text-[#F5D77A] border-[#D4AF37]'
                            : 'bg-[#17171B] text-[#B8B3A8] border-[#2C281F] hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {service.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="modal-name" className="block text-xs font-semibold text-[#D6D1C7] mb-1">
                    Your Name
                  </label>
                  <input
                    id="modal-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label htmlFor="modal-email" className="block text-xs font-semibold text-[#D6D1C7] mb-1">
                    Your Email
                  </label>
                  <input
                    id="modal-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label htmlFor="modal-phone" className="block text-xs font-semibold text-[#D6D1C7] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="modal-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="07XX XXX XXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="modal-msg" className="block text-xs font-semibold text-[#D6D1C7] mb-1">
                  Project Details
                </label>
                <textarea
                  id="modal-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your goals, timeline, and vision..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#242018]">
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#A8A29E]">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-[#D4AF37]" /> {CONTACT_INFO.email}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#D4AF37]" /> {CONTACT_INFO.phone}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />{' '}
                    {CONTACT_INFO.whatsapp}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" /> {CONTACT_INFO.location}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const match = selectedPlan.match(/(\d[\d,]*)/);
                      const amount = match ? Number(match[1].replace(/,/g, '')) : 10000;
                      onClose();
                      onProceedToPayment?.({
                        title: selectedPlan,
                        amountKsh: amount,
                        clientName: name.trim(),
                      });
                    }}
                    className="px-4 py-2.5 text-xs sm:text-sm font-bold text-[#D4AF37] bg-[#1A160D] border border-[#D4AF37]/60 hover:border-[#D4AF37] rounded-full cursor-pointer"
                  >
                    Pay Now (M-Pesa)
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] hover:brightness-110 disabled:opacity-60 rounded-full cursor-pointer"
                  >
                    <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </PortalShell>
  );
}
