import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';
import type { Wire, WireRoutingStyle } from '../lib/wiring';

export const CONTROL = 'h-8 w-full min-w-0 rounded-md border border-slate-200 bg-white px-2 text-[13px] text-slate-700 outline-none focus:border-accent-500';

/** One setting: its name on the left, its control on the right. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-3 text-[13px] text-slate-500">
      <span className="w-14 shrink-0 truncate" title={label}>{label}</span>
      <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
    </label>
  );
}

/** Small floating card for wires: what matters stays visible, everything else waits behind “更多”. */
export default function WireCard({ label, heading, children, more, partUids, onClose }: {
  /** Parts at the ends of the wire, which the card should not cover. */
  partUids?: string[]; label: string; heading: ReactNode; children?: ReactNode; more: ReactNode; onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const card = useRef<HTMLElement>(null);
  const ends = partUids?.join(' ') ?? '';
  // Top right by default; bottom right when the top would hide more of the connected parts.
  useLayoutEffect(() => {
    const element = card.current;
    if (!element) return;
    const parts = ends.split(' ').filter(Boolean).flatMap((uid) => {
      const part = document.querySelector(`[data-part-uid="${CSS.escape(uid)}"]`);
      return part ? [part.getBoundingClientRect()] : [];
    });
    const covered = (corner: string) => {
      element.dataset.corner = corner;
      const box = element.getBoundingClientRect();
      return parts.reduce((sum, part) => sum
        + Math.max(0, Math.min(box.right, part.right) - Math.max(box.left, part.left))
        * Math.max(0, Math.min(box.bottom, part.bottom) - Math.max(box.top, part.top)), 0);
    };
    const bottom = covered('bottom');
    if (covered('top') <= bottom) return;
    element.dataset.corner = 'bottom';
  }, [ends]);
  return (
    <aside ref={card} aria-label={label} data-inspector=""
      className="absolute bottom-[52px] right-2 z-30 flex max-h-[60%] w-[min(360px,calc(100%-16px))] flex-col gap-3 overflow-y-auto rounded-xl border border-black/5 bg-white p-3 shadow-xl lg:bottom-auto lg:right-4 lg:top-[68px] lg:max-h-[calc(100%-136px)] lg:w-64 lg:shadow-lg lg:data-[corner=bottom]:bottom-[68px] lg:data-[corner=bottom]:top-auto">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">{heading}</div>
        <button type="button" onClick={onClose} title="关闭" aria-label="关闭"
          className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {children}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="-my-1 flex h-7 items-center gap-1 self-start rounded-md text-xs text-slate-500 hover:text-slate-800">
        更多<ChevronDown className={`h-3.5 w-3.5 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && <div className="space-y-2">{more}</div>}
    </aside>
  );
}

/** Path shape, corner radius and protective cover, shared by one wire and by several. */
export function RoutingRows({ wire, routingStyle, onChange, onRoutingStyleChange }: {
  wire: Pick<Wire, 'pathMode' | 'cornerRadius'>;
  routingStyle?: WireRoutingStyle;
  onChange: (changes: Partial<Wire>) => void;
  onRoutingStyleChange: (style: WireRoutingStyle) => void;
}) {
  const radius = wire.cornerRadius ?? 8;
  return (
    <>
      <Row label="走线">
        <select className={CONTROL} value={wire.pathMode ?? 'orthogonal'} onChange={(event) => onChange({ pathMode: event.target.value as Wire['pathMode'] })}>
          <option value="orthogonal">横平竖直</option>
          <option value="free">折线</option>
          <option value="smooth">曲线</option>
        </select>
      </Row>
      {wire.pathMode !== 'smooth' && <Row label="圆角">
        <input type="range" min={0} max={60} step={1} value={Math.min(60, radius)} className="h-8 min-w-0 flex-1 accent-accent-600"
          onChange={(event) => onChange({ cornerRadius: Number(event.target.value) })} />
        <span className="w-11 text-right text-xs tabular-nums">{radius} mm</span>
      </Row>}
      <Row label="外套">
        <select className={CONTROL} value={routingStyle ?? ''} onChange={(event) => onRoutingStyleChange(event.target.value as WireRoutingStyle)}>
          {!routingStyle && <option value="" disabled>不一致</option>}
          <option value="standard">无</option>
          <option value="drag-chain">拖链</option>
          <option value="conduit">束线管</option>
        </select>
      </Row>
    </>
  );
}
