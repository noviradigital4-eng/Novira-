import { useRef } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { CaseStudy, ServiceId } from '../data/agencyData';
import { PortalShell } from './PortalShell';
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
  const lastStudyRef = useRef<CaseStudy | null>(null);
  if (caseStudy) {
    lastStudyRef.current = caseStudy;
  }
  const activeStudy = caseStudy ?? lastStudyRef.current;

  return (
    <PortalShell
      isOpen={Boolean(caseStudy)}
      onClose={onClose}
      labelId="case-modal-title"
      maxWidthClass="max-w-3xl"
      transitionKey={activeStudy?.id ?? 'case-study'}
    >
      {activeStudy && (
        <div className="bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
          <div className="flex items-start justify-between gap-4 px-7 sm:px-9 pt-7 pb-6 border-b border-[#221C11] bg-[#08090C]/95">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E] mb-2.5">
                <span className="font-medium text-[#F5F2EB]">{activeStudy.client}</span>
                <span aria-hidden="true">·</span>
                <span>{activeStudy.category}</span>
                <span aria-hidden="true">·</span>
                <span>{activeStudy.sector}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#D4AF37] tabular-nums">{activeStudy.year}</span>
              </div>
              <h3
                id="case-modal-title"
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB] text-balance"
              >
                {activeStudy.metricHeadline}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case study details"
              className="inline-flex items-center justify-center w-11 h-11 -mr-2 -mt-2 text-[#A8A29E] hover:text-[#F5F2EB] hover:bg-white/5 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="novira-stage-rise max-h-[75vh] overflow-y-auto">
            {activeStudy.image && (
              <div className="p-4 sm:p-6 bg-[#070709] border-b border-[#221C11]">
                <div className="overflow-hidden border border-[#2A261E] rounded-lg">
                  <ResilientImage
                    src={activeStudy.image}
                    alt={activeStudy.imageAlt || activeStudy.title}
                    fallbackTitle={activeStudy.client}
                    aspectClass="aspect-[16/9]"
                    className="aspect-[16/9] max-h-[340px]"
                  />
                </div>
              </div>
            )}

            <div className="px-7 sm:px-9 py-7 space-y-7">
              <p className="font-display text-xl sm:text-2xl text-[#F5F2EB] font-medium leading-snug">
                {activeStudy.title}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[#221C11]">
                {activeStudy.results.map((result) => (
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
                    {activeStudy.challenge}
                  </p>
                </div>
                <div>
                  <h4 className="font-display text-lg font-semibold text-[#F5F2EB] mb-2">
                    NOVIRA Execution
                  </h4>
                  <p className="text-sm text-[#B8B3A8] leading-relaxed tracking-[0.01em]">
                    {activeStudy.execution}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-7 sm:px-9 py-5 bg-[#08090C] border-t border-[#221C11] flex flex-wrap items-center justify-between gap-4">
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
                onStartSimilar(activeStudy.serviceId, activeStudy.client);
                onClose();
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold tracking-[0.02em] text-[#080809] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Start a Similar Project</span>
              <ArrowRight className="w-4 h-4 text-[#080809]" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
