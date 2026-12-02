import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  X,
} from 'lucide-react';
import { CONTACT_INFO, PRICING_PLANS, SERVICES, type ServiceId } from '../data/agencyData';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan: string;
  initialServices: ServiceId[];
  initialNote?: string;
  onInquirySubmitted?: (lead: {
    name: string;
    email: string;
    packageName: string;
    message: string;
  }) => void;
  onProceedToPayment?: (info: {
    title: string;
    amountKsh: number;
    clientName: string;
  }) => void;
}

export function InquiryModal({
  isOpen,
  onClose,
  initialPlan,
  initialServices,
  initialNote = '',
  onInquirySubmitted,
  onProceedToPayment,
}: InquiryModalProps) {
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>(initialServices);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(initialNote);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedPlan(initialPlan);
      setSelectedServices(initialServices);
      setMessage(initialNote);
      setError('');
      setSubmitted(false);
    }
  }, [isOpen, initialPlan, initialServices, initialNote]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleService = (id: ServiceId) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || selectedServices.length === 0) {
      setError('Please enter your name, a valid email address, and select at least one service.');
      return;
    }
    setError('');
    setSubmitted(true);
    onInquirySubmitted?.({
      name: name.trim(),
      email: email.trim(),
      packageName: selectedPlan,
      message: message.trim() || 'Requested project consultation.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[4px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#111114] border border-[#383020] rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-5 border-b border-[#262219]">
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
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 -mt-1 text-[#A8A29E] hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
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
                      clientName: name.trim() || 'Washington',
                    });
                  }}
                  className="px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] rounded-full cursor-pointer"
                >
                  Pay Now (M-Pesa)
                </button>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="modal-name" className="block text-xs font-semibold text-[#D6D1C7] mb-1">
                    Your Name
                  </label>
                  <input
                    id="modal-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Washington"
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
                        clientName: name.trim() || 'Washington',
                      });
                    }}
                    className="px-4 py-2.5 text-xs sm:text-sm font-bold text-[#D4AF37] bg-[#1A160D] border border-[#D4AF37]/60 hover:border-[#D4AF37] rounded-full cursor-pointer"
                  >
                    Pay Now (M-Pesa)
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] hover:brightness-110 rounded-full cursor-pointer"
                  >
                    <span>Send Message</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
