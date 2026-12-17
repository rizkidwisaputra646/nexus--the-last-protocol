'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Btn({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`nx-btn px-4 py-2 text-sm ${className}`} />;
}

export function Panel({ title, onClose, children, wide }: { title: string; onClose?: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#04061a]/75 p-4">
      <div className={`nx-panel flex max-h-full w-full flex-col ${wide ? 'max-w-4xl' : 'max-w-2xl'}`} style={{ height: wide ? '80vh' : undefined }}>
        <div className="flex items-center justify-between border-b border-[#23407a] px-4 py-2">
          <h2 className="nx-title text-sm">{title}</h2>
          {onClose && (
            <button onClick={onClose} className="text-xs text-[#6b86a8] hover:text-white" aria-label="Close">
              [ESC] close
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
