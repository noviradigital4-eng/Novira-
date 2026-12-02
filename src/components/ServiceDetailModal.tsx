import { useEffect } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import type { ServiceId, ServiceItem } from '../data/agencyData';

interface ServiceDetailModalProps {
  service: ServiceItem | null;
  onClose: () => void;
  onSelectForBrief: (serviceId: ServiceId) => void;
}

export function ServiceDetailModal({
  service,
  onClose,
  onSelectForBrief,
}: ServiceDetailModalProps) {
  useEffect(() => {
    if (!service) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [service, onClose]);

  if (!service) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[4px] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#111114] border border-[#2C2820] rounded-[2px] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-7 sm:px-9 pt-7 sm:pt-9 pb-6 border-b border-[#24211B]">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-mono text-[#D4AF37] tabular-nums mb-2.5">
              <span>{service.index}.</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#A8A29E]">Typical Timeline: {service.typicalTimeline}</span>
            </div>
            <h3
              id="service-modal-title"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB]"
            >
              {service.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service scope details"
            className="inline-flex items-center justify-center w-11 h-11 -mr-2 -mt-2 text-[#A8A29E] hover:text-[#F5F2EB] hover:bg-[#1B1B20] rounded-[2px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-7 sm:px-9 py-7 space-y-6">
          <div>
            <p className="text-base text-[#E6E2D8] leading-relaxed tracking-[0.01em]">
              {service.shortDesc}
            </p>
            <p className="mt-3 text-sm text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
              {service.outcome}
            </p>
          </div>

          <div className="pt-5 border-t border-[#24211B]">
            <h4 className="font-display text-lg font-semibold text-[#F5F2EB] mb-3.5">
              Core Deliverables
            </h4>
            <ul className="space-y-3">
              {service.deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-[#D6D1C7] tracking-[0.01em]"
                >
                  <Check
                    className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="px-7 sm:px-9 py-5 bg-[#0B0B0D] border-t border-[#24211B] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-[#B8B3A8] hover:text-[#F5F2EB] transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectForBrief(service.id);
              onClose();
            }}
            className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-[0.02em] text-[#080809] bg-[#C8A24A] hover:bg-[#D4AF37] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Include in Project Brief</span>
            <ArrowRight className="w-4 h-4 text-[#080809]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
