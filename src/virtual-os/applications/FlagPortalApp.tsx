'use client';
import { useState } from 'react';
import { requestHint, revealedHints, submitFlag, visibleChallenges, type SubmitResult } from '@/challenges/engine';
import { gameStore } from '@/lib/progression/state';
import { useStore } from '@/lib/utilities/store';

export default function FlagPortalApp() {
  const state = useStore(gameStore, (s) => s);
  const [value, setValue] = useState('');
  const [result, setResult] = useState<SubmitResult | null>(null);
  const challenges = visibleChallenges().filter((c) => c.category !== 'tutorial');

  const submit = () => {
    if (!value.trim()) return;
    setResult(submitFlag(value));
    setValue('');
  };
  const color = result?.status === 'correct' ? 'text-[#5fe39a] border-emerald-500/60' : result?.status === 'duplicate' ? 'text-[#f0b429] border-amber-500/60' : 'text-[#ff6b78] border-red-500/60';

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#0a1030] p-4 text-sm text-[#cfe8ff]">
      <h3 className="mb-1 text-xs font-bold uppercase tracking-widest text-[#37d6f0]">Flag Portal</h3>
      <p className="mb-3 text-xs text-[#6b86a8]">Submit flags in the format NCS&#123;...&#125;. Flags are validated locally.</p>
      <div className="mb-2 flex gap-2">
        <input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="NCS{...}" spellCheck={false} autoComplete="off" aria-label="Flag input" data-testid="flag-input" className="min-w-0 flex-1 border border-[#2c4fa8] bg-[#050820] px-3 py-1.5 font-mono outline-none focus:border-[#37d6f0]" />
        <button onClick={submit} data-testid="flag-submit" className="border border-[#37d6f0] px-4 py-1.5 text-[#8cecfa] hover:bg-cyan-950/40">Submit</button>
      </div>
      {result && <div role="status" data-testid="flag-result" className={`mb-4 border px-3 py-2 text-xs ${color}`}>{result.message}</div>}

      <h4 className="mb-2 mt-2 text-xs uppercase tracking-widest text-[#6b86a8]">Challenges</h4>
      <div className="space-y-3">
        {challenges.map((c) => {
          const done = state.completedChallenges.includes(c.id);
          const hints = revealedHints(c.id);
          return (
            <div key={c.id} className={`border p-3 ${done ? 'border-emerald-500/40' : 'border-[#1c3266]'}`}>
              <div className="mb-1 flex items-center justify-between">
                <span className="font-bold text-white">{c.title}{c.optional && <span className="ml-2 text-[10px] text-[#f0b429]">OPTIONAL</span>}</span>
                <span className={`text-[10px] uppercase ${done ? 'text-[#5fe39a]' : 'text-[#6b86a8]'}`}>{done ? 'solved' : 'open'}</span>
              </div>
              <p className="mb-2 text-xs text-[#aebfd8]">{c.description}</p>
              <ol className="mb-2 list-decimal pl-5 text-xs text-[#aebfd8]">{c.instructions.map((i) => <li key={i}>{i}</li>)}</ol>
              <p className="mb-2 text-[11px] text-[#6b86a8]">Evidence: {c.evidence.join(' • ')}</p>
              {hints.map((h, i) => <p key={i} className="mb-1 border-l-2 border-[#37d6f0] pl-2 text-xs"><span className="text-[#37d6f0]">Hint {i + 1}:</span> {h}</p>)}
              {!done && <button disabled={hints.length >= 3} onClick={() => requestHint(c.id)} className="border border-[#2c4fa8] px-2 py-0.5 text-xs hover:border-[#37d6f0] disabled:opacity-40">{hints.length >= 3 ? 'All hints revealed' : `Request hint ${hints.length + 1} of 3`}</button>}
            </div>
          );
        })}
      </div>
      <h4 className="mb-2 mt-4 text-xs uppercase tracking-widest text-[#6b86a8]">Captured flags ({state.obtainedFlags.length})</h4>
      {state.obtainedFlags.map((f) => <div key={f} className="mb-1 font-mono text-xs text-[#5fe39a]">{f}</div>)}
    </div>
  );
}
