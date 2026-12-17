'use client';
import { uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

export default function Toasts() {
  const toasts = useStore(uiStore, (s) => s.toasts);
  return (
    <div className="pointer-events-none absolute bottom-10 left-3 z-40 flex max-w-sm flex-col gap-1" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast nx-panel px-3 py-1.5 text-[13px] text-[#cfe8ff]">
          <span className="mr-2 text-[#5fe39a]">&gt;</span>{t.text}
        </div>
      ))}
    </div>
  );
}
