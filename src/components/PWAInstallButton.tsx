import { useEffect, useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGuideModal]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 rounded-full transition-all cursor-pointer whitespace-nowrap shadow-lg"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-[4px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#111114] border border-[#383020] rounded-xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#1C180E] border border-[#D4AF37]/50 text-[#D4AF37] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="pwa-guide-title" className="font-display text-lg font-bold text-white">
                    {isIOS ? 'Install on iPhone / iPad' : 'Install NOVIRA App'}
                  </h3>
                  <p className="text-xs text-[#A8A29E]">
                    {isInIframe
                      ? 'Browser blocks install inside preview frames'
                      : 'Add NOVIRA directly to your home screen'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="inline-flex items-center justify-center w-8 h-8 text-[#A8A29E] hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs sm:text-sm text-[#D6D1C7] bg-[#0B0B0D] border border-[#262219] rounded-lg p-4">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">1.</span>
                  <span>
                    Open your published app link in <strong>Safari</strong>, then tap{' '}
                    <strong className="inline-flex items-center gap-1 text-white">
                      Share <Share className="w-3.5 h-3.5 text-[#D4AF37]" />
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
            ) : isInIframe ? (
              <ol className="space-y-2.5 text-xs sm:text-sm text-[#D6D1C7] bg-[#0B0B0D] border border-[#262219] rounded-lg p-4">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">1.</span>
                  <span>
                    First tap <strong className="text-white">Publish</strong> in AI Studio, then open
                    your live app link in its own Chrome tab (not inside the AI Studio preview frame).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">2.</span>
                  <span>
                    In that Chrome tab, tap <strong className="text-white">Install App</strong> or tap
                    Chrome&apos;s{' '}
                    <strong className="inline-flex items-center text-white">
                      <MoreVertical className="w-3.5 h-3.5 text-[#D4AF37]" /> menu
                    </strong>{' '}
                    → <strong className="text-white">Add to home screen</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs sm:text-sm text-[#D6D1C7] bg-[#0B0B0D] border border-[#262219] rounded-lg p-4">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">1.</span>
                  <span>
                    Tap the{' '}
                    <strong className="inline-flex items-center text-white">
                      <MoreVertical className="w-3.5 h-3.5 text-[#D4AF37]" /> browser menu
                    </strong>{' '}
                    at the top-right corner of Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#D4AF37]">2.</span>
                  <span>
                    Select <strong className="text-white">Add to home screen</strong> (or{' '}
                    <strong className="text-white">Install app</strong>) and confirm{' '}
                    <strong className="text-white">Install</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 text-xs sm:text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-full cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
