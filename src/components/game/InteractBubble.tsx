'use client';
import { useEffect, useRef } from 'react';
import { anchors } from '@/game/systems/anchors';
import { uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

/** Speech-bubble prompt that floats above the player. Position is updated imperatively every frame. */
export default function InteractBubble() {
  const prompt = useStore(uiStore, (s) => s.prompt);
  const overlay = useStore(uiStore, (s) => s.overlay);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const w = el.offsetWidth;
        el.style.transform = `translate(${Math.round(anchors.bubble.x - w / 2)}px, ${Math.round(anchors.bubble.y - el.offsetHeight - 12)}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const m = prompt?.match(/^\[(.+?)\]\s*(.*)$/);
  if (!m || overlay !== 'none') return null;
  return (
    <div ref={ref} className="nx-panel absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap px-3 py-1.5" role="status" data-testid="interact-bubble">
      <span className="nx-cap" data-testid="interact-key">{m[1]}</span>
      <span className="font-ui text-sm font-semibold text-white" data-testid="interact-label">{m[2]}</span>
      <span className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#23407a] bg-[#0a1030]" />
    </div>
  );
}
