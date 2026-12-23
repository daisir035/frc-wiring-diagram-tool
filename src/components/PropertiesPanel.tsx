import { useState } from 'react';
import { cylinderBores, MANIFOLD_STATIONS } from '../lib/pneumatics';
import {
  BookOpen,
  CircuitBoard,
  CircleDot,
  Hash,
  Lock,
  RotateCw,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Tag,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import Inspector from './Inspector';
import type { FuseRating, PartDef, PlacedPart, Wire, WireEnd } from '../lib/wiring';
import { BUILTIN_PARTS, FUSE_COLOR, PORT_TYPE_COLOR, allowedFuseRatings, cablePort, cablePorts, isPhysicalSize, partDimensions, partSize } from '../lib/wiring';

interface Props {
  part: PlacedPart;
  def: PartDef;
  onPartChange: (changes: Partial<PlacedPart>) => void;
  onFuseChange: (channel: number, rating?: FuseRating) => void;
  onClose: () => void;
  parts?: PlacedPart[];
  wires?: Wire[];
  partDefs?: ReadonlyMap<string, PartDef>;
  pendingFrom?: WireEnd | null;
  onPortClick?: (end: WireEnd) => void;
}

function FuseRow({
  channel,
  rating,
  ratings,
  onChange,
}: {
  channel: number;
  rating?: FuseRating;
  ratings: FuseRating[];
  onChange: (rating?: FuseRating) => void;
}) {
  return (
    <label className="flex h-9 items-center gap-2 border-b border-slate-100 last:border-b-0">
      <span className="w-10 text-[13px] font-semibold tabular-nums text-slate-600">CH {channel}</span>
      <span
        className="h-3 w-3 rounded-sm border border-black/10"
        style={{ background: rating === undefined ? '#e2e8f0' : FUSE_COLOR[rating] }}
      />
      <select
        value={rating ?? ''}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) as FuseRating : undefined)}
        className="h-7 min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 text-[13px] text-slate-700 outline-none focus:border-accent-400"
        aria-label={`CH ${channel} 保险丝`}
      >
        <option value="">空槽</option>
        {ratings.map((value) => (
          <option key={value} value={value}>{value}A</option>
        ))}
      </select>
    </label>
  );
}

const ROTATIONS: PlacedPart['rot'][] = [0, 90, 180, 270];

const pickerOption = (active: boolean) => `h-8 rounded border px-2 text-xs disabled:opacity-40 ${active
  ? 'border-accent-500 bg-accent-50 font-semibold text-accent-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`;

const inches = (mm: number) => `${Math.round(mm / 25.4 * 100) / 100} in`;

function ManifoldPicker({ def, disabled, onSelect }: { def: PartDef; disabled: boolean; onSelect: (partId: string) => void }) {
  return (
    <section className="border-b border-slate-100 py-3">
      <div className="mb-2 flex items-center gap-2">
        <Ruler className="h-4 w-4 text-accent-600" aria-hidden="true" />
        <span className="text-[13px] font-semibold text-slate-700">电磁阀数量</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {MANIFOLD_STATIONS.map((count) => (
          <button key={count} type="button" disabled={disabled} className={pickerOption(count === def.stations)}
            onClick={() => count !== def.stations && onSelect(count === 1 ? 'pneumatic-manifold-solenoid' : `pneumatic-manifold-solenoid-${count}`)}>
            {count} 联
          </button>
        ))}
      </div>
    </section>
  );
}

/** Side or top drawing of the same motor; the top view suits chassis layouts drawn from above. */
function ViewPicker({ part, def, onChange }: { part: PlacedPart; def: PartDef; onChange: (changes: Partial<PlacedPart>) => void }) {
  const views = BUILTIN_PARTS.filter((item) => item.variantOf === def.variantOf && item.view);
  const select = (next: PartDef) => {
    if (next.id === def.id) return;
    const previous = partSize(def, part);
    const size = partSize(next);
    // Keep the part centred where it was.
    onChange({ partId: next.id, sizeMm: undefined, x: part.x + (previous.w - size.w) / 2, y: part.y + (previous.h - size.h) / 2 });
  };
  return (
    <section className="border-b border-slate-100 py-3">
      <div className="mb-2 flex items-center gap-2">
        <RotateCw className="h-4 w-4 text-accent-600" aria-hidden="true" />
        <span className="text-[13px] font-semibold text-slate-700">电机视角</span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {views.map((item) => (
          <button key={item.id} type="button" disabled={Boolean(part.locked)} className={pickerOption(item.id === def.id)} onClick={() => select(item)}>
            {item.view === 'top' ? '俯视（底盘图）' : '侧视'}
          </button>
        ))}
      </div>
    </section>
  );
}

function CylinderPicker({ def, disabled, onSelect }: { def: PartDef; disabled: boolean; onSelect: (partId: string) => void }) {
  const spec = def.cylinder!;
  const bores = cylinderBores();
  const current = bores.find((bore) => bore.boreMm === spec.boreMm)!;
  return (
    <section className="border-b border-slate-100 py-3">
      <div className="mb-2 flex items-center gap-2">
        <Ruler className="h-4 w-4 text-accent-600" aria-hidden="true" />
        <span className="text-[13px] font-semibold text-slate-700">气缸规格（AndyMark）</span>
      </div>
      <div className="mb-1 text-xs text-slate-500">缸径</div>
      <div className="mb-2 grid grid-cols-2 gap-1">
        {bores.map((bore) => (
          <button key={bore.boreMm} type="button" disabled={disabled} className={pickerOption(bore.boreMm === spec.boreMm)}
            onClick={() => bore.boreMm !== spec.boreMm && onSelect(bore.options[0].id)}>
            {bore.boreMm > 15 ? `Ø${inches(bore.boreMm)} · ${bore.boreMm} mm` : `Ø${bore.boreMm} mm`}
          </button>
        ))}
      </div>
      <div className="mb-1 text-xs text-slate-500">行程 / 型号</div>
      <div className="grid grid-cols-3 gap-1">
        {current.options.map((item) => (
          <button key={item.id} type="button" disabled={disabled} className={pickerOption(item.id === def.id)} title={item.name}
            onClick={() => onSelect(item.id)}>
            {item.cylinder!.family === 'compact' ? `${item.cylinder!.strokeMm} mm` : inches(item.cylinder!.strokeMm)}
            {item.cylinder!.action === 'spring-extend' ? ' 弹簧' : ''}
          </button>
        ))}
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-slate-600">
        <dt className="text-slate-500">型号</dt><dd className="font-mono">{def.id}</dd>
        <dt className="text-slate-500">收缩总长</dt><dd>{spec.retractedMm.toFixed(1)} mm{spec.lengthVerified ? '' : '（参考）'}</dd>
        <dt className="text-slate-500">缸体外径</dt><dd>{spec.odMm.toFixed(1)} mm{spec.family === 'smc' ? '' : '（参考）'}</dd>
        <dt className="text-slate-500">动作</dt><dd>{spec.action === 'double' ? '双作用（A/B 两口）' : '弹簧伸出（单口）'}</dd>
      </dl>
      <a href={def.productUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-accent-700 underline">AndyMark 产品页</a>
    </section>
  );
}

const PORTS_SHOWN = 6;

export default function PropertiesPanel({ part, def, onPartChange, onFuseChange, onClose, parts, wires, partDefs, pendingFrom, onPortClick }: Props) {
  const installed = Object.keys(part.fuses ?? {}).length;
  const channelCount = def.fuseChannels ?? 0;
  const displayName = part.customName?.trim() || def.name;
  const dimensions = partDimensions(def, part);
  const ports = cablePorts(def);
  const [allPorts, setAllPorts] = useState(false);
  const visiblePorts = allPorts ? ports : ports.slice(0, PORTS_SHOWN);
  /** Where each port leads, e.g. 'PDH · CH 3 (+/-)'. */
  const destinations = new Map<string, string>();
  for (const wire of wires ?? []) for (const [own, far] of [[wire.a, wire.b], [wire.b, wire.a]]) {
    const raw = own.uid === part.uid && def.ports.find((port) => port.id === own.portId);
    const farPart = raw && parts?.find((item) => item.uid === far.uid);
    const farDef = farPart && partDefs?.get(farPart.partId);
    const farPort = farDef && farDef.ports.find((port) => port.id === far.portId);
    if (raw && farPart && farDef && farPort) destinations.set(cablePort(def, raw).id,
      `${farPart.customName?.trim() || farDef.name} · ${cablePort(farDef, farPort).label}`);
  }
  const resize = (sizeMm?: PlacedPart['sizeMm']) => {
    if (part.locked || (sizeMm && !isPhysicalSize(sizeMm))) return;
    const previous = partSize(def, part);
    const next = partSize(def, { sizeMm });
    onPartChange({ sizeMm, x: part.x + (previous.w - next.w) / 2, y: part.y + (previous.h - next.h) / 2 });
  };
  return (
    <Inspector label="器件属性">
      <div className="flex min-h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-4 py-3">
        <CircuitBoard className="h-4 w-4 text-accent-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="break-words text-[13px] font-semibold leading-relaxed text-slate-800">{displayName}</div>
          <div className="mt-0.5 text-xs text-slate-500">{def.category} · {ports.length} 个接口</div>
        </div>
        <button
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          title="关闭属性面板"
          aria-label="关闭器件属性面板"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {onPortClick && <section className="border-b border-slate-100 py-3">
          <div className="mb-2 flex items-center gap-2"><CircleDot className="h-4 w-4 text-accent-700" aria-hidden="true" /><h3 className="text-[13px] font-semibold text-slate-700">接线端口</h3></div>
          <div className="space-y-0.5">
            {visiblePorts.map((port) => {
              const isStart = pendingFrom?.uid === part.uid && pendingFrom.portId === port.id;
              const destination = destinations.get(port.id);
              return <button key={port.id} type="button" onClick={() => onPortClick({ uid: part.uid, portId: port.id })} aria-pressed={isStart}
                aria-label={`${isStart ? '取消起点' : pendingFrom ? '连接到' : '开始接线'} ${displayName} ${port.label}`}
                className={`flex min-h-9 w-full items-center gap-2 rounded px-2 py-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${isStart ? 'bg-accent-50 text-accent-800' : 'text-slate-600 hover:bg-slate-50'}`}>
                <span className="h-2 w-2 shrink-0 rounded-full border border-black/10" style={{ background: PORT_TYPE_COLOR[port.type] }} aria-hidden="true" />
                <span className="shrink-0">{port.label}</span>
                <span className={`min-w-0 flex-1 truncate text-right ${isStart ? 'text-accent-700' : 'text-slate-500'}`} title={destination}>{isStart ? '起点' : destination ?? ''}</span>
              </button>;
            })}
          </div>
          {ports.length > PORTS_SHOWN && <button type="button" onClick={() => setAllPorts(!allPorts)}
            className="mt-1 h-7 px-2 text-xs text-slate-500 hover:text-slate-900">{allPorts ? '收起' : `显示全部 ${ports.length} 个`}</button>}
        </section>}
        {def.cylinder && <CylinderPicker def={def} disabled={Boolean(part.locked)} onSelect={(partId) => onPartChange({ partId, sizeMm: undefined })} />}
        {def.variantOf && def.view && <ViewPicker part={part} def={def} onChange={onPartChange} />}
        {def.stations && <ManifoldPicker def={def} disabled={Boolean(part.locked)} onSelect={(partId) => onPartChange({ partId, sizeMm: undefined })} />}
        <section className="border-b border-slate-100 py-3">
          <div className="mb-2 flex items-center gap-2">
            <Ruler className="h-4 w-4 text-accent-600" aria-hidden="true" />
            <span className="text-[13px] font-semibold text-slate-700">外形尺寸（mm）</span>
            <button type="button" title="恢复默认尺寸" aria-label="恢复默认尺寸" disabled={part.locked || !part.sizeMm}
              className="ml-auto flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
              onClick={() => resize()}><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['w', 'h'] as const).map((axis) => (
              <label key={axis} className="min-w-0 text-xs text-slate-500">
                {axis === 'w' ? '宽度' : '高度'}
                <input key={`${part.uid}-${axis}-${dimensions[axis]}`} type="number" min={0.1} max={10000} step="0.001"
                  aria-label={axis === 'w' ? '器件宽度（mm）' : '器件高度（mm）'}
                  defaultValue={Number(dimensions[axis].toFixed(3))} disabled={part.locked}
                  className="mt-1 h-9 w-full rounded border border-slate-200 px-2 text-[13px] tabular-nums text-slate-700 outline-none focus:border-accent-400 disabled:bg-slate-50"
                  onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                  onBlur={(event) => {
                    const size = { w: dimensions.w, h: dimensions.h, [axis]: Number(event.currentTarget.value) };
                    if (isPhysicalSize(size) && size[axis] !== dimensions[axis]) resize(size);
                    else event.currentTarget.value = String(Number(dimensions[axis].toFixed(3)));
                  }} />
              </label>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{dimensions.status === 'verified' ? '厂家尺寸' : dimensions.status === 'measured' ? '实测尺寸' : '参考尺寸'}</span>
            {dimensions.source && <a href={dimensions.source} target="_blank" rel="noreferrer" className="text-accent-700 hover:underline">尺寸来源</a>}
          </div>
        </section>
        <section className="border-b border-slate-100 py-3">
          <div className="mb-2 flex items-center gap-2">
            <Tag className="h-4 w-4 text-accent-600" aria-hidden="true" />
            <span className="text-[13px] font-semibold text-slate-700">器件命名与编号</span>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">图纸显示名称</span>
            <input
              value={part.customName ?? ''}
              onChange={(event) => onPartChange({ customName: event.target.value || undefined })}
              className="h-9 w-full rounded border border-slate-200 px-2 text-[13px] text-slate-700 outline-none focus:border-accent-400"
              placeholder={def.name}
            />
          </label>
          <label className="mt-2 block">
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-500">
              <Hash className="h-3 w-3" aria-hidden="true" />
              内部编号 / CAN ID
            </span>
            <input
              value={part.deviceId ?? ''}
              onChange={(event) => onPartChange({ deviceId: event.target.value || undefined })}
              className="h-9 w-full rounded border border-slate-200 px-2 text-[13px] text-slate-700 outline-none focus:border-accent-400"
              placeholder="例如：M1、左前、CAN ID 3"
            />
          </label>
          <label className="mt-2 block">
            <span className="mb-1 block text-xs font-medium text-slate-500">说明文字（标签第二行，可换行）</span>
            <textarea
              value={part.caption ?? def.caption ?? ''}
              rows={2}
              onChange={(event) => onPartChange({ caption: event.target.value === (def.caption ?? '') ? undefined : event.target.value })}
              className="w-full resize-y rounded border border-slate-200 px-2 py-1.5 text-[13px] leading-4 text-slate-700 outline-none focus:border-accent-400"
              placeholder="例如：Viair 90C 示意 / 必须装在机器人上"
            />
          </label>
          <div className="mt-2">
            <span className="mb-1 block text-xs font-medium text-slate-500">标签位置（也可在画布上直接拖动标签）</span>
            <div className="grid grid-cols-5 gap-1">
              {([['bottom', '下'], ['right', '右'], ['left', '左'], ['top', '上'], ['none', '隐藏']] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => onPartChange({ labelPos: value === 'bottom' ? undefined : value, labelOffset: undefined })}
                  className={`h-7 rounded border text-xs ${(part.labelPos ?? 'bottom') === value ? 'border-accent-500 bg-accent-50 text-accent-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-slate-100 py-3">
          <div className="mb-2 flex items-center gap-2">
            <RotateCw className="h-4 w-4 text-accent-600" aria-hidden="true" />
            <span className="text-[13px] font-semibold text-slate-700">器件视图</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {ROTATIONS.map((rotation) => (
              <button
                key={rotation}
                onClick={() => onPartChange({ rot: rotation })}
                disabled={part.locked}
                className={`h-8 rounded border text-[13px] font-medium ${
                  part.rot === rotation
                    ? 'border-accent-500 bg-accent-50 text-accent-700'
                    : 'border-slate-200 text-slate-500 hover:border-accent-300'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                {rotation}°
              </button>
            ))}
          </div>
          <button
            onClick={() => onPartChange({ locked: !part.locked })}
            className={`mt-2 flex h-9 w-full items-center justify-center gap-2 rounded border text-[13px] font-semibold ${
              part.locked
                ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                : 'border-slate-200 text-slate-600 hover:border-accent-300 hover:bg-accent-50'
            }`}
          >
            {part.locked ? <Unlock className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
            {part.locked ? '解除锁定' : '固定 / 锁定器件'}
          </button>
        </section>

        {(def.productUrl || def.docsUrl) && (
          <section className="border-b border-slate-100 py-3">
            <div className="mb-2 text-[13px] font-semibold text-slate-700">供应商资源</div>
            <div className="grid grid-cols-2 gap-2">
              {def.productUrl && (
                <a
                  href={def.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 items-center justify-center gap-1.5 rounded border border-slate-200 text-[13px] text-slate-600 hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700"
                >
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  产品页
                </a>
              )}
              {def.docsUrl && (
                <a
                  href={def.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 items-center justify-center gap-1.5 rounded border border-slate-200 text-[13px] text-slate-600 hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  供应商文档
                </a>
              )}
            </div>
          </section>
        )}

        {channelCount > 0 && (
          <section className="py-3">
            <div className="flex items-center gap-2 pb-2">
              <Zap className="h-4 w-4 text-accent-600" aria-hidden="true" />
              <span className="text-[13px] font-semibold text-slate-700">通道保险丝</span>
              <span className="ml-auto text-xs tabular-nums text-slate-500">{installed}/{channelCount}</span>
            </div>
            <div className="sticky top-0 z-10 bg-white pb-1 pt-1 text-xs font-semibold uppercase text-slate-500">输出通道 0-{channelCount - 1}</div>
            {Array.from({ length: channelCount }, (_, channel) => (
              <FuseRow
                key={channel}
                channel={channel}
                rating={part.fuses?.[channel]}
                ratings={allowedFuseRatings(def, channel)}
                onChange={(rating) => onFuseChange(channel, rating)}
              />
            ))}
          </section>
        )}
      </div>
    </Inspector>
  );
}
