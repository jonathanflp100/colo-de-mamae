import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { onKindToast } from '../lib/kindMessages';

/** Balãozinho carinhoso que aparece por alguns segundos depois de um registro. */
export const KindToastHost: React.FC = () => {
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = onKindToast((text) => {
      setToast({ id: Date.now(), text });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 4200);
    });
    return () => {
      off();
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      onClick={() => setToast(null)}
      className="cdm-toast fixed left-1/2 bottom-24 z-[70] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl bg-[#3A2440] text-white shadow-xl flex items-start gap-3 cursor-pointer"
    >
      <span className="w-8 h-8 rounded-full bg-[#C93468] flex items-center justify-center shrink-0">
        <Heart className="w-4 h-4 fill-white" />
      </span>
      <p className="text-sm leading-snug pt-1">{toast.text}</p>
    </div>
  );
};
