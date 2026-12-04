import { useEffect, useRef, useState, type ReactNode } from 'react';

interface PortalShellProps {
  isOpen: boolean;
  onClose: () => void;
  labelId: string;
  maxWidthClass?: string;
  transitionKey?: string;
  children: ReactNode;
}

export function PortalShell({
  isOpen,
  onClose,
  labelId,
  maxWidthClass = 'max-w-3xl',
  children,
}: PortalShellProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
    } else if (shouldRender) {
      setIsClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
        closeTimerRef.current = null;
      }, 150);
    }

    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 lg:p-6 overflow-y-auto ${
        isClosing ? 'novira-backdrop-exit' : 'novira-backdrop-enter'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelId}
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidthClass} my-auto bg-[#050507] border border-[#342B18] rounded-xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.9)] ${
          isClosing ? 'novira-aperture-exit' : 'novira-aperture-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#E5C158]/80 to-transparent"
        />
        {children}
      </div>
    </div>
  );
}
