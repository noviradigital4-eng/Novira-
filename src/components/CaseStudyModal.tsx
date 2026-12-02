import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { CaseStudy, ServiceId } from '../data/agencyData';
import { ResilientImage } from './ResilientImage';

interface CaseStudyModalProps {
  caseStudy: CaseStudy | null;
  onClose: () => void;
  onStartSimilar: (serviceId: ServiceId, clientRef: string) => void;
}

export function CaseStudyModal({
  caseStudy,
  onClose,
  onStartSimilar,
}: CaseStudyModalProps) {
  useEffect(() => {
    if (!caseStudy) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [caseStudy, onClose]);

  if (!caseStudy) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-[4px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#111114] border border-[#2C2820] rounded-[2px] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-7 sm:px-9 pt-7 pb-6 border-b border-[#24211B]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E] mb-2.5">
              <span className="font-medium text-[#F5F2EB]">{caseStudy.client}</span>
              <span aria-hidden="true">·</span>
              <span>{caseStudy.category}</span>
              <span aria-hidden="true">·</span>
              <span>{caseStudy.sector}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#D4AF37] tabular-nums">{caseStudy.year}</span>
            </div>
            <h3
              id="case-modal-title"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB] text-balance"
            >
              {caseStudy.metricHeadline}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study details"
            className="inline-flex items-center justify-center w-11 h-11 -mr-2 -mt-2 text-[#A8A29E] hover:text-[#F5F2EB] hover:bg-[#1B1B20] rounded-[2px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto">
          {caseStudy.image && (
            <div className="p-4 sm:p-6 bg-[#0B0B0D] border-b border-[#24211B]">
              <div className="overflow-hidden border border-[#2A261E]">
                <ResilientImage
                  src={caseStudy.image}
                  alt={caseStudy.imageAlt || caseStudy.title}
                  fallbackTitle={caseStudy.client}
                  aspectClass="aspect-[16/9]"
                  className="aspect-[16/9] max-h-[340px]"
                />
              </div>
            </div>
          )}

          <div className="px-7 sm:px-9 py-7 space-y-7">
            <p className="font-display text-xl sm:text-2xl text-[#F5F2EB] font-medium leading-snug">
              {caseStudy.title}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[#24211B]">
              {caseStudy.results.map((result) => (
                <div key={result.label}>
                  <div className="font-display text-2xl font-semibold text-[#D4AF37] tabular-nums">
                    {result.value}
                  </div>
                  <div className="text-xs text-[#A8A29E] mt-1">{result.label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="font-display text-lg font-semibold text-[#F5F2EB] mb-2">
                  The Challenge
                </h4>
                <p className="text-sm text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
                  {caseStudy.challenge}
                </p>
              </div>
              <div>
                <h4 className="font-display text-lg font-semibold text-[#F5F2EB] mb-2">
                  NOVIRA Execution
                </h4>
                <p className="text-sm text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
                  {caseStudy.execution}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-7 sm:px-9 py-5 bg-[#0B0B0D] border-t border-[#24211B] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-[#B8B3A8] hover:text-[#F5F2EB] transition-colors cursor-pointer"
          >
            Back to Work
          </button>
          <button
            type="button"
            onClick={() => {
              onStartSimilar(caseStudy.serviceId, caseStudy.client);
              onClose();
            }}
            className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-[0.02em] text-[#080809] bg-[#C8A24A] hover:bg-[#D4AF37] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start a Similar Project</span>
            <ArrowRight className="w-4 h-4 text-[#080809]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
