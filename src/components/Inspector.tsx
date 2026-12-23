import { useState } from 'react';
import type { ReactNode } from 'react';

/** Property panel frame: a side column on wide screens, a collapsed bottom sheet on narrow ones. */
export default function Inspector({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <aside aria-label={label} data-inspector=""
      className={`absolute bottom-[52px] right-2 z-30 flex w-[min(360px,calc(100%-16px))] flex-col overflow-hidden rounded-xl border border-black/5 bg-white shadow-xl lg:static lg:h-full lg:max-h-none lg:w-72 lg:shrink-0 lg:shadow-sm ${open ? 'max-h-[60%]' : 'max-h-[88px]'}`}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? '收起属性' : '展开属性'}
        className="flex h-6 w-full shrink-0 items-center justify-center lg:hidden">
        <span className="h-1 w-9 rounded-full bg-slate-300" aria-hidden="true" />
      </button>
      {children}
    </aside>
  );
}
