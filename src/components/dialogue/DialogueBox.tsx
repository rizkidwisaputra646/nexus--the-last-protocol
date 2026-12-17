'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import PixelCanvas from '@/components/PixelCanvas';
import { DIALOGUES } from '@/data/dialogues';
import { drawPortrait } from '@/game/art/characters';
import { advanceDialogue, chooseDialogue, endDialogue } from '@/game/systems/dialogue';
import { playSfx } from '@/lib/audio/soundEngine';
import { checkCond, gameStore, settingsStore } from '@/lib/progression/state';
import { uiStore } from '@/lib/ui/uiStore';
import { useStore } from '@/lib/utilities/store';

const PORTRAIT: Record<string, string> = { 'Maya Santoso': 'maya', Rafi: 'rafi', 'Dr. Lina Hartono': 'lina', 'Adrian (Rekaman)': 'player' };

export default function DialogueBox() {
  const d = useStore(uiStore, (s) => s.dialogue);
  const typewriter = useStore(settingsStore, (s) => s.typewriter ?? true);
  useStore(gameStore, (s) => s); // re-evaluate choice conditions when state changes
  const node = d ? DIALOGUES[d.id]?.nodes[d.nodeId] : null;
  const choices = node?.choices?.filter((c) => checkCond(c.requires)) ?? [];
  const fullText = node?.text ?? '';
  const [shownLen, setShownLen] = useState(fullText.length);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const skipTyping = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setShownLen(fullText.length);
  }, [fullText.length]);

  useEffect(() => {
    if (!node) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!typewriter) {
      setShownLen(node.text.length);
      return;
    }
    setShownLen(0);
    let idx = 0;
    timerRef.current = setInterval(() => {
      idx += 1;
      if (idx >= node.text.length) {
        setShownLen(node.text.length);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } else {
        setShownLen(idx);
        if (idx % 3 === 0) playSfx('dialogue_blip');
      }
    }, 38);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [d?.id, d?.nodeId, node, typewriter]);

  const typing = shownLen < fullText.length;

  useEffect(() => {
    if (!node) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (typing && (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE')) {
        e.preventDefault();
        skipTyping();
        return;
      }
      if (/^[1-9]$/.test(e.key) && choices.length) {
        e.preventDefault();
        playSfx('ui_click');
        chooseDialogue(parseInt(e.key, 10) - 1);
      } else if (!choices.length && (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE')) {
        e.preventDefault();
        playSfx('ui_click');
        advanceDialogue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, choices.length, typing, skipTyping]);

  if (!node) return null;
  const look = PORTRAIT[node.speaker];
  const narration = node.speaker === 'Narasi' || node.speaker === 'Narration';
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center p-3">
      <div className="nx-panel flex w-full max-w-3xl gap-3 p-3" role="dialog" aria-label="Dialog">
        {look && (
          <div className="nx-slot shrink-0 self-start overflow-hidden" style={{ width: 84, height: 84 }}>
            <PixelCanvas source={() => drawPortrait(look)} scale={4} crop={{ x: 2, y: 0, w: 20, h: 21 }} label={node.speaker} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className={`nx-title mb-1 text-sm ${narration ? '!text-[#6b86a8]' : ''}`}>{node.speaker === 'Narration' ? 'Narasi' : node.speaker === 'You' ? 'Anda' : node.speaker}</div>
          <p className={`whitespace-pre-wrap text-[15px] leading-relaxed ${narration ? 'border-l-2 border-[#23407a] pl-3 italic text-[#aebfd8]' : 'text-white'}`}>
            {fullText.slice(0, shownLen)}
          </p>
          <div className="mt-3 flex flex-col gap-1">
            {!typing && choices.length > 0 ? (
              choices.map((c, i) => (
                <button key={i} onClick={() => { playSfx('ui_click'); chooseDialogue(i); }} className="nx-slot px-3 py-1.5 text-left text-sm text-[#cfe8ff] hover:border-[#37d6f0] hover:text-[#8cecfa]">
                  <span className="font-ui mr-2 font-bold text-[#37d6f0]">{i + 1}.</span>
                  {c.text}
                </button>
              ))
            ) : (
              <button
                onClick={() => {
                  if (typing) skipTyping();
                  else { playSfx('ui_click'); advanceDialogue(); }
                }}
                className="font-ui self-end text-sm font-semibold text-[#37d6f0] hover:text-white"
              >
                {typing ? 'Lewati' : node.next ? 'Lanjut' : 'Tutup'} <span className="bob inline-block">▼</span> <span className="text-[11px] text-[#6b86a8]">[Enter]</span>
              </button>
            )}
          </div>
        </div>
        <button onClick={endDialogue} className="sr-only">Akhiri dialog</button>
      </div>
    </div>
  );
}
