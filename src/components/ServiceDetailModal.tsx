import { useRef } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import type { ServiceId, ServiceItem } from '../data/agencyData';
import { PortalShell } from './PortalShell';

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
  const lastServiceRef = useRef<ServiceItem | null>(null);
  if (service) {
    lastServiceRef.current = service;
  }
  const activeService = service ?? lastServiceRef.current;

  return (
    <PortalShell
      isOpen={Boolean(service)}
      onClose={onClose}
      labelId="service-modal-title"
      maxWidthClass="max-w-2xl"
      transitionKey={activeService?.id ?? 'service'}
    >
      {activeService && (
        <div className="bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
          <div className="flex items-start justify-between gap-4 px-7 sm:px-9 pt-7 sm:pt-8 pb-6 border-b border-[#221C11] bg-[#08090C]/95">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-mono text-[#D4AF37] tabular-nums mb-2.5">
                <span>{activeService.index}.</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#A8A29E]">
                  Typical Timeline: {activeService.typicalTimeline}
                </span>
              </div>
              <h3
                id="service-modal-title"
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB]"
              >
                {activeService.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close service scope details"
              className="inline-flex items-center justify-center w-11 h-11 -mr-2 -mt-2 text-[#A8A29E] hover:text-[#F5F2EB] hover:bg-white/5 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="novira-stage-rise px-7 sm:px-9 py-7 space-y-6">
            <div>
              <p className="text-base text-[#E6E2D8] leading-relaxed tracking-[0.01em]">
                {activeService.shortDesc}
              </p>
              <p className="mt-3 text-sm text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
                {activeService.outcome}
              </p>
            </div>

            <div className="pt-5 border-t border-[#221C11]">
              <h4 className="font-display text-lg font-semibold text-[#F5F2EB] mb-3.5">
                Core Deliverables
              </h4>
              <ul className="space-y-3">
                {activeService.deliverables.map((item) => (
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

          <div className="px-7 sm:px-9 py-5 bg-[#08090C] border-t border-[#221C11] flex flex-wrap items-center justify-between gap-4">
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
                onSelectForBrief(activeService.id);
                onClose();
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-[0.02em] text-[#080809] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Include in Project Brief</span>
              <ArrowRight className="w-4 h-4 text-[#080809]" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
