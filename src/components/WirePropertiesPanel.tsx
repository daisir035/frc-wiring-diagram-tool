import { PRESSURE_SIDES } from '../lib/pneumaticZones';
import type { PressureSide } from '../lib/pneumaticZones';
import type { InlineConnectorKind, PartDef, PlacedPart, Wire, WireGauge, WireGaugeRule, WireRoutingStyle, WireTerminalType } from '../lib/wiring';
import { cablePort, defaultTerminalForPort, INLINE_CONNECTOR_STYLES, wireWaypoints, WIRE_TERMINAL_OPTIONS } from '../lib/wiring';
import WireCard, { CONTROL, Row, RoutingRows } from './WireCard';

interface Props {
  /** Side traced from the compressor, or the explicit one. */
  pressureSide?: PressureSide;
  wire: Wire;
  parts: PlacedPart[];
  partDefs: ReadonlyMap<string, PartDef>;
  rule: WireGaugeRule;
  onChange: (changes: Partial<Wire>) => void;
  onRoutingStyleChange: (style: WireRoutingStyle) => void;
  /** Connector kinds this cable can take. */
  inlineKinds: InlineConnectorKind[];
  /** Kind being placed on the drawing right now. */
  inlinePlacing?: InlineConnectorKind;
  onPlaceInline: (kind: InlineConnectorKind) => void;
  onWaypointTerminalChange: (waypointId: string, terminal: WireTerminalType) => void;
  onClose: () => void;
}

function endInfo(wire: Wire, key: 'a' | 'b', parts: PlacedPart[], partDefs: ReadonlyMap<string, PartDef>) {
  const end = wire[key];
  const part = parts.find((item) => item.uid === end.uid);
  const def = part && partDefs.get(part.partId);
  const port = def?.ports.find((item) => item.id === end.portId);
  const peers = part ? parts.filter((item) => item.partId === part.partId) : [];
  const suffix = part?.deviceId?.trim() || (peers.length > 1 ? `#${peers.findIndex((item) => item.uid === part?.uid) + 1}` : '');
  return {
    port,
    part: [part?.customName?.trim() || def?.name || '未知器件', suffix].filter(Boolean).join(' '),
    label: def && port ? cablePort(def, port).label : end.portId,
  };
}

function TerminalSelect({ value, onChange }: { value: WireTerminalType; onChange: (value: WireTerminalType) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as WireTerminalType)} className={CONTROL}>
      {WIRE_TERMINAL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

const TUBE_SIZES = [{ od: 4, label: '4 mm' }, { od: 6.35, label: '1/4 in' }, { od: 9.53, label: '3/8 in' }];

export default function WirePropertiesPanel({ wire, pressureSide, parts, partDefs, rule, onChange, onRoutingStyleChange,
  inlineKinds, inlinePlacing, onPlaceInline, onWaypointTerminalChange, onClose }: Props) {
  const ends = [endInfo(wire, 'a', parts, partDefs), endInfo(wire, 'b', parts, partDefs)];
  const pneumatic = ends[0].port?.type === 'air';
  const terminalA = wire.terminalA ?? defaultTerminalForPort(ends[0].port);
  const terminalB = wire.terminalB ?? defaultTerminalForPort(ends[1].port);
  const gaugeApplies = !pneumatic && rule.allowed.length > 0;
  const compliant = !gaugeApplies || (wire.awg !== undefined && rule.allowed.includes(wire.awg));
  const gauges = wire.awg !== undefined && !rule.allowed.includes(wire.awg) ? [wire.awg, ...rule.allowed] : rule.allowed;
  // Drawings from older versions can hold terminals on the wire itself.
  const middle = wireWaypoints(wire).filter((point) => point.kind !== 'guide');

  return (
    <WireCard label={pneumatic ? '气管属性' : '导线属性'} partUids={[wire.a.uid, wire.b.uid]} onClose={onClose}
      heading={<div className="space-y-1">
        {ends.map((end, index) => (
          <div key={index} className="text-[13px] leading-5">
            <span className="font-semibold text-slate-800">{end.part}</span>{' '}
            <span className="text-slate-500">{end.label}</span>
          </div>
        ))}
      </div>}
      more={<>
        <RoutingRows wire={wire} routingStyle={wire.routingStyle ?? 'standard'} onChange={onChange} onRoutingStyleChange={onRoutingStyleChange} />
        {!pneumatic && <Row label="端子">
          <select className={CONTROL} value={wire.assembly ?? 'field'}
            onChange={(event) => onChange(event.target.value === 'jumper' ? { assembly: 'jumper', terminalA, terminalB } : { assembly: 'field' })}>
            <option value="field">不显示</option>
            <option value="jumper">显示</option>
          </select>
        </Row>}
        {!pneumatic && wire.assembly === 'jumper' && <>
          <Row label={ends[0].part}><TerminalSelect value={terminalA} onChange={(value) => onChange({ terminalA: value })} /></Row>
          <Row label={ends[1].part}><TerminalSelect value={terminalB} onChange={(value) => onChange({ terminalB: value })} /></Row>
        </>}
        {middle.map((point, index) => <Row key={point.id} label={`中间端子 ${index + 1}`}>
          <TerminalSelect value={point.terminal ?? 'wago'} onChange={(terminal) => onWaypointTerminalChange(point.id, terminal)} />
        </Row>)}
        {inlineKinds.length > 0 && <div className="flex gap-2 pt-1">
          {inlineKinds.map((kind) => (
            <button key={kind} type="button" aria-pressed={inlinePlacing === kind} onClick={() => onPlaceInline(kind)}
              className={`h-8 flex-1 rounded-md border text-xs ${inlinePlacing === kind ? 'border-accent-500 bg-accent-50 text-accent-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {inlinePlacing === kind ? '取消放置' : `插入${INLINE_CONNECTOR_STYLES[kind].label.replace(/^2/, ' 2')}`}
            </button>
          ))}
        </div>}
      </>}>
      {gaugeApplies && <div>
        <Row label="线规">
          <select value={wire.awg ?? ''} title={`${rule.label}：${rule.note}`} aria-label="导线线规" aria-invalid={!compliant}
            onChange={(event) => onChange({ awg: Number(event.target.value) as WireGauge })}
            className={`${CONTROL} ${compliant ? '' : '!border-red-400 !text-red-700'}`}>
            {!wire.awg && <option value="">请选择</option>}
            {gauges.map((gauge) => <option key={gauge} value={gauge}>{gauge} AWG{gauge === rule.recommended ? '（推荐）' : ''}</option>)}
          </select>
        </Row>
        {!compliant && <p className="mt-1.5 text-xs text-red-600" role="alert">此回路最细 {Math.max(...rule.allowed)} AWG</p>}
      </div>}
      {pneumatic && <div className="space-y-2">
        <Row label="管径">
          <select className={CONTROL} value={wire.tubeOdMm ?? 6.35} onChange={(event) => onChange({ tubeOdMm: Number(event.target.value) })}>
            {TUBE_SIZES.map((size) => <option key={size.od} value={size.od}>{size.label}</option>)}
          </select>
        </Row>
        <Row label="压力侧">
          <select className={CONTROL} value={wire.pressureSide ?? 'auto'}
            onChange={(event) => onChange({ pressureSide: event.target.value === 'auto' ? undefined : event.target.value as Wire['pressureSide'] })}>
            <option value="auto">自动（{pressureSide ? PRESSURE_SIDES[pressureSide].label : '未接到空压机'}）</option>
            {(Object.keys(PRESSURE_SIDES) as PressureSide[]).map((side) => <option key={side} value={side}>{PRESSURE_SIDES[side].label}</option>)}
          </select>
        </Row>
      </div>}
    </WireCard>
  );
}
