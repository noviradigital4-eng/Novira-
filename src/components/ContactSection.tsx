import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';
import { CONTACT_INFO, PRICING_PLANS, SERVICES, type ServiceId } from '../data/agencyData';

interface ContactSectionProps {
  selectedServices: ServiceId[];
  onToggleService: (id: ServiceId) => void;
  selectedPlanName: string;
  onSelectPlanName: (name: string) => void;
  prefillNote: string;
  onClearPrefillNote: () => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  services?: string;
  message?: string;
}

export function ContactSection({
  selectedServices,
  onToggleService,
  selectedPlanName,
  onSelectPlanName,
  prefillNote,
  onClearPrefillNote,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRef, setSubmittedRef] = useState<{
    name: string;
    email: string;
    services: string[];
    plan: string;
  } | null>(null);

  const effectiveMessage = message || prefillNote;

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      nextErrors.email = 'Please provide an email address.';
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@company.com).';
    }
    if (selectedServices.length === 0) {
      nextErrors.services = 'Select at least one service for your project.';
    }
    if (!effectiveMessage.trim() || effectiveMessage.trim().length < 10) {
      nextErrors.message = 'Share a brief overview of your project goals.';
    }
    return nextErrors;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const chosenLabels = SERVICES.filter((s) => selectedServices.includes(s.id)).map(
      (s) => s.title
    );

    setSubmittedRef({
      name: name.trim(),
      email: email.trim(),
      services: chosenLabels,
      plan: selectedPlanName,
    });
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setName('');
    setEmail('');
    setCompany('');
    setMessage('');
    setErrors({});
    onClearPrefillNote();
  };

  return (
    <section id="contact" className="py-20 lg:py-28 bg-[#080809] border-t border-[#242018]">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Nairobi Contact Channels */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <p className="text-xs font-semibold tracking-[0.08em] text-[#D4AF37] mb-3">
                Get in Touch
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5F2EB] text-balance">
                We&apos;d love to hear from you.
              </h2>
              <p className="mt-4 text-base text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
                Turn your ideas into powerful digital experiences. Reach out via email, WhatsApp,
                or submit your project brief below.
              </p>
            </div>

            <div className="space-y-3.5 pt-4 border-t border-[#222018]">
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="flex items-center gap-4 p-4 bg-[#111114] border border-[#26231D] hover:border-[#D4AF37] rounded-lg transition-colors"
              >
                <div className="w-10 h-10 rounded-md bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#A8A29E]">Email Us</div>
                  <div className="text-sm font-semibold text-[#F5F2EB]">{CONTACT_INFO.email}</div>
                </div>
              </a>

              <div className="flex items-center gap-4 p-4 bg-[#111114] border border-[#26231D] rounded-lg">
                <div className="w-10 h-10 rounded-md bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#A8A29E]">WhatsApp Us</div>
                  <div className="text-sm font-semibold text-[#F5F2EB] tabular-nums">
                    {CONTACT_INFO.whatsapp}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-[#111114] border border-[#26231D] rounded-lg">
                <div className="w-10 h-10 rounded-md bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#A8A29E]">Our Location</div>
                  <div className="text-sm font-semibold text-[#F5F2EB]">{CONTACT_INFO.location}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Validated Inquiry Form */}
          <div className="lg:col-span-7 bg-[#111114] border border-[#26231D] rounded-xl p-6 sm:p-10">
            {submittedRef ? (
              <div className="py-6 space-y-6" role="status" aria-live="polite">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2 className="w-6 h-6 text-[#D4AF37] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#F5F2EB]">
                      Message received
                    </h3>
                    <p className="mt-2 text-sm text-[#B8B3A8] leading-relaxed">
                      Thank you, {submittedRef.name}. We have received your inquiry and will reply
                      to <span className="font-semibold text-[#F5F2EB]">{submittedRef.email}</span>{' '}
                      shortly.
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-[#0B0B0D] border border-[#26231D] rounded-lg space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-[#222018] pb-2.5">
                    <span className="text-[#A8A29E]">Services</span>
                    <span className="font-medium text-[#F5F2EB] text-right">
                      {submittedRef.services.join(', ')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#A8A29E]">Selected Package</span>
                    <span className="font-semibold text-[#D4AF37] tabular-nums">
                      {submittedRef.plan}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 text-sm font-semibold text-[#F5F2EB] border border-[#383329] hover:border-[#D4AF37] hover:text-[#D4AF37] rounded-md transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {/* Services Multi-Select */}
                <div>
                  <label className="block text-sm font-semibold text-[#F5F2EB] mb-2.5">
                    Select Services
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SERVICES.map((service) => {
                      const active = selectedServices.includes(service.id);
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => {
                            onToggleService(service.id);
                            if (errors.services) {
                              setErrors((prev) => ({ ...prev, services: undefined }));
                            }
                          }}
                          aria-pressed={active}
                          className={`flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-md border text-left transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37] font-bold'
                              : 'bg-[#17171B] text-[#D6D1C7] border-[#2A2720] hover:border-[#D4AF37]/60'
                          }`}
                        >
                          <span className="truncate">{service.title}</span>
                          <span
                            className={`text-xs font-mono ml-2 tabular-nums ${
                              active ? 'text-[#080809]/80' : 'text-[#A8A29E]'
                            }`}
                          >
                            {service.index}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.services && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Error: {errors.services}</span>
                    </p>
                  )}
                </div>

                {/* Package Selector */}
                <div>
                  <span className="block text-sm font-semibold text-[#F5F2EB] mb-2">
                    Pricing Package
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      ...PRICING_PLANS.map((p) => `${p.name} (${p.price})`),
                      'Custom Enterprise',
                    ].map((planLabel) => {
                      const active = selectedPlanName === planLabel;
                      return (
                        <button
                          key={planLabel}
                          type="button"
                          onClick={() => onSelectPlanName(planLabel)}
                          aria-pressed={active}
                          className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                            active
                              ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37]'
                              : 'bg-[#17171B] text-[#B8B3A8] border-[#2A2720] hover:border-[#D4AF37]/60'
                          }`}
                        >
                          {planLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-[#F5F2EB] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Washington"
                      aria-invalid={Boolean(errors.name)}
                      className={`w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border rounded-md text-[#F5F2EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37] ${
                        errors.name ? 'border-red-500' : 'border-[#2B2821]'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Error: {errors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-[#F5F2EB] mb-1.5"
                    >
                      Your Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="you@business.com"
                      aria-invalid={Boolean(errors.email)}
                      className={`w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border rounded-md text-[#F5F2EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37] ${
                        errors.email ? 'border-red-500' : 'border-[#2B2821]'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Error: {errors.email}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-company"
                    className="block text-sm font-semibold text-[#F5F2EB] mb-1.5"
                  >
                    Business / Brand Name{' '}
                    <span className="text-[#8E897E] font-normal">(Optional)</span>
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Savannah Ventures Ltd"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2B2821] rounded-md text-[#F5F2EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-[#F5F2EB] mb-1.5"
                  >
                    Your Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={effectiveMessage}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (prefillNote) onClearPrefillNote();
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder="Tell us about your website, branding, creative media, or marketing goals..."
                    aria-invalid={Boolean(errors.message)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border rounded-md text-[#F5F2EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37] resize-y ${
                      errors.message ? 'border-red-500' : 'border-[#2B2821]'
                    }`}
                  />
                  {errors.message && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Error: {errors.message}</span>
                    </p>
                  )}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#8E897E]">
                    Fast response from our Nairobi studio team.
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-7 py-3 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] hover:brightness-110 rounded-full transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Send Message</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
