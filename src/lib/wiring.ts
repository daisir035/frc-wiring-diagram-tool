import { PNEUMATIC_PARTS } from './pneumatics.ts';
import type { CylinderSpec } from './pneumatics.ts';
// FRC 接线图工具 - 类型、端口和内置元件定义

export type PortType =
  | 'pwr+'
  | 'pwr-'
  | 'canH'
  | 'canL'
  | 'signal'
  | 'data'
  | 'phaseA'
  | 'phaseB'
  | 'phaseC'
  | 'air'
  | 'airExhaust';

export type PortSide = 'left' | 'right' | 'top' | 'bottom';
export type FuseRating = 5 | 10 | 15 | 20 | 30 | 40;
export type WireGauge = 4 | 6 | 8 | 10 | 12 | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28;
export type WireAssembly = 'field' | 'jumper';
export type WireRoutingStyle = 'standard' | 'drag-chain' | 'conduit';
export type WireTerminalType =
  | 'none'
  | 'ferrule'
  | 'ring'
  | 'fork'
  | 'anderson'
  | 'wago'
  | 'pwm'
  | 'jst'
  | 'rj45'
  | 'usb';

export interface WireGaugeRule {
  id: string;
  label: string;
  recommended?: WireGauge;
  allowed: WireGauge[];
  note: string;
}

export interface PortDef {
  id: string;
  label: string;
  /** 相对坐标 0~1（基于元件外框） */
  x: number;
  y: number;
  type: PortType;
  /** 导线从端口离开器件的方向 */
  side?: PortSide;
  /** 同一双芯连接器中另一端口的 ID；自定义端口不依赖命名规则。 */
  pairId?: string;
}

export interface PartDef {
  /** Built-in footprint and its published source, when not in PART_FOOTPRINTS_MM. */
  footprintMm?: { w: number; h: number };
  dimensionSource?: string;
  cylinder?: CylinderSpec;
  /** Valve manifold station count; lib/pneumatics generates one part per count. */
  stations?: number;
  /** Reached through the properties panel instead of its own library card. */
  hideInLibrary?: boolean;
  /** Small fittings such as tees omit the canvas name unless the user names them. */
  hideLabel?: boolean;
  /** Same physical product drawn from another angle; BOM and the view picker group by this id. */
  variantOf?: string;
  /** Drawing angle of a part offered in several views, such as motors seen from the side or from above. */
  view?: 'side' | 'top';
  /** Vector drawing key in components/PneumaticArtwork. */
  art?: string;
  /** Default second label line, e.g. the model shown. */
  caption?: string;
  id: string;
  name: string;
  category: string;
  /** 供应商商店或产品介绍页 */
  productUrl?: string;
  /** 供应商硬件/软件文档页 */
  docsUrl?: string;
  /** public/parts 下的文件名；自定义板卡用 imgData */
  img?: string;
  imgData?: string;
  /** 图片或矢量画板的宽高比 */
  w: number;
  h: number;
  /** 画布上的默认显示宽度（世界坐标） */
  displayWidth: number;
  ports: PortDef[];
  visual?: 'vector' | 'image';
  custom?: boolean;
  /** 具有可配置保险丝槽的配电器件通道数 */
  fuseChannels?: number;
  /** 图片器件上的保险丝槽位置（相对坐标 0~1） */
  fuseSlots?: Array<{ channel: number; x: number; y: number; w: number; h: number }>;
  /** 保险丝规格对应的 public/parts 图片 */
  fuseImages?: Partial<Record<FuseRating, string>>;
  /** 此器件允许的默认保险丝规格 */
  fuseRatings?: FuseRating[];
  /** Draw every breaker bay (empty ones as a numbered bay) over a photo that shows fitted breakers. */
  fuseSlotCover?: boolean;
  /** 从指定通道开始覆盖允许的保险丝规格 */
  fuseRatingRules?: Array<{ fromChannel: number; ratings: FuseRating[] }>;
}

export interface PlacedPart {
  uid: string;
  partId: string;
  x: number;
  y: number;
  rot: 0 | 90 | 180 | 270;
  /** 图纸上显示的自定义名称，如“左前驱动电机” */
  customName?: string;
  /** Second label line under the name; falls back to the part's default caption, '' hides it. */
  caption?: string;
  /** Side of the part the label sits on; 'none' hides it. */
  labelPos?: 'bottom' | 'right' | 'left' | 'top' | 'none';
  /** Label dragged away from its anchored spot, in mm. */
  labelOffset?: { x: number; y: number };
  /** CAN ID、电机编号或队内器件编号 */
  deviceId?: string;
  /** 锁定后禁止移动、旋转和普通删除 */
  locked?: boolean;
  /** Measured footprint for this instance, before rotation, in millimeters. */
  sizeMm?: { w: number; h: number };
  /** 可配置保险丝槽；key 是通道号 */
  fuses?: Record<number, FuseRating>;
}

/** 作为画布底层参考使用的底盘俯视图 */
export interface CanvasBackground {
  name: string;
  imageData: string;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  /** Measured width of the entire reference image after page calibration. */
  calibratedWidthMm?: number;
}

export interface WireEnd {
  uid: string;
  portId: string;
}

export interface WireWaypoint {
  /** Preserve sharp jacket junctions when detaching a bundle. */
  cornerRadius?: number;
  kind?: 'guide' | 'terminal';
  locked?: boolean;
  id: string;
  x: number;
  y: number;
  /** 线路中间插入的可见端子/接插件 */
  terminal?: WireTerminalType;
}

export type InlineConnectorKind = 'terminal2x2' | 'solder';

export const INLINE_CONNECTOR_STYLES = {
  terminal2x2: { label: '2 转 2 端子', width: 24, height: 12, clearance: 26 },
  solder: { label: '焊接点', width: 10, height: 8, clearance: 16 },
} as const;

export interface InlineConnector {
  id: string;
  /** Missing on older drawings; defaults to a two-in/two-out terminal. */
  kind?: InlineConnectorKind;
  /** Fraction of the complete cable route, measured from this wire's A end. */
  position: number;
}

export interface Wire {
  tubeOdMm?: number;
  /** Unset tubes take the side traced from the compressor (lib/pneumaticZones). */
  pressureSide?: 'high' | 'working' | 'secondary' | 'vacuum';
  /** orthogonal: auto elbows; free: straight segments between guides; smooth: spline through guides. */
  pathMode?: 'orthogonal' | 'free' | 'smooth';
  cornerRadius?: number;
  id: string;
  a: WireEnd;
  b: WireEnd;
  color: string;
  /** 导线线规；数据成品线可以不设置 */
  awg?: WireGauge;
  /** 现场压接导线或带连接器的成品跳线 */
  assembly?: WireAssembly;
  terminalA?: WireTerminalType;
  terminalB?: WireTerminalType;
  /** 特殊布线显示：拖链或束线管；不设置时为普通导线 */
  routingStyle?: WireRoutingStyle;
  /** 多根导线共享同一个 ID 时，作为一组线束共同显示与调整 */
  bundleId?: string;
  /** Legacy coverage percentage, consumed only when migrating old files. */
  bundleStart?: number;
  /** Legacy coverage percentage, consumed only when migrating old files. */
  bundleEnd?: number;
  /** Independent jacket ports in world coordinates; normals point outward. */
  bundleEndpoints?: { entry: WorldPort; exit: WorldPort };
  /** Stable A/B assignment to the independent jacket ports. */
  bundleReversed?: boolean;
  bundleLeadIn?: WireWaypoint[];
  bundleLeadOut?: WireWaypoint[];
  /** 用户拖动后的正交布线路径控制点（世界坐标） */
  control?: { x: number; y: number };
  /** 用户在线路中间添加的可拖动端子，按从 A 端到 B 端的顺序排列 */
  waypoints?: WireWaypoint[];
  /** Two-in/two-out terminal blocks carried by this cable, not route controls. */
  inlineConnectors?: InlineConnector[];
}

export interface ViewTransform {
  x: number;
  y: number;
  k: number;
}

export interface WorldPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export const PORT_TYPE_COLOR: Record<PortType, string> = {
  'pwr+': '#e8262c',
  'pwr-': '#231f20',
  canH: '#f2d22e',
  canL: '#2fae4a',
  signal: '#2563eb',
  data: '#7c3aed',
  phaseA: '#f59e0b',
  phaseB: '#0ea5e9',
  phaseC: '#a855f7',
  air: '#00cc00',
  airExhaust: '#94a3b8',
};

export const PORT_TYPE_NAME: Record<PortType, string> = {
  'pwr+': '电源 +',
  'pwr-': '电源 -',
  canH: 'CAN-H',
  canL: 'CAN-L',
  signal: '信号',
  data: '数据',
  phaseA: '三相 A',
  phaseB: '三相 B',
  phaseC: '三相 C',
  air: '气路',
  airExhaust: '排气口',
};

export const WIRE_COLORS = [
  { c: PORT_TYPE_COLOR['pwr+'], n: '红' },
  { c: PORT_TYPE_COLOR['pwr-'], n: '黑' },
  { c: PORT_TYPE_COLOR.canH, n: '黄' },
  { c: PORT_TYPE_COLOR.canL, n: '绿' },
  { c: '#2563eb', n: '蓝' },
  { c: '#f97316', n: '橙' },
  { c: '#8b5cf6', n: '紫' },
  { c: '#f8fafc', n: '白' },
];

export const FUSE_RATINGS: FuseRating[] = [5, 10, 15, 20, 30, 40];
export const FUSE_COLOR: Record<FuseRating, string> = {
  5: '#b78a66',
  10: '#c94b64',
  15: '#5b9bda',
  20: '#d8b51f',
  30: '#2f9e69',
  40: '#df9a22',
};
const DEFAULT_FUSE_RATINGS: FuseRating[] = [10, 20, 30, 40];
export const WIRE_GAUGES: WireGauge[] = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28];

export const WIRE_TERMINAL_OPTIONS: Array<{ value: WireTerminalType; label: string }> = [
  { value: 'none', label: '不显示端子' },
  { value: 'ferrule', label: '管型冷压端子' },
  { value: 'ring', label: '环形端子' },
  { value: 'fork', label: '叉形端子' },
  { value: 'anderson', label: 'Anderson 连接器' },
  { value: 'wago', label: 'WAGO 接线端子' },
  { value: 'pwm', label: 'PWM 3-pin 端子' },
  { value: 'jst', label: 'JST / Molex 端子' },
  { value: 'rj45', label: 'RJ45 水晶头' },
  { value: 'usb', label: 'USB 接头' },
];

export function allowedFuseRatings(def: PartDef, channel: number): FuseRating[] {
  let ratings = def.fuseRatings ?? DEFAULT_FUSE_RATINGS;
  def.fuseRatingRules?.forEach((rule) => {
    if (channel >= rule.fromChannel) ratings = rule.ratings;
  });
  return ratings;
}

export function pairedPowerPort(def: PartDef, portId: string): PortDef | undefined {
  const source = def.ports.find((port) => port.id === portId);
  if (!source || (source.type !== 'pwr+' && source.type !== 'pwr-')) return undefined;
  if (source.pairId !== undefined || def.ports.some((port) => port.pairId === portId)) return explicitPairedPort(def, source);
  const oppositeType: PortType = source.type === 'pwr+' ? 'pwr-' : 'pwr+';
  const matchingId = source.id.endsWith('+') ? source.id.slice(0, -1) + '-'
    : source.id.endsWith('-') ? source.id.slice(0, -1) + '+' : undefined;
  const namedPair = def.ports.find((port) => port.id === matchingId && port.type === oppositeType);
  if (namedPair) return namedPair;
  const candidates = def.ports.filter(
    (port) => port.type === oppositeType && port.side === source.side,
  );
  return candidates.reduce<PortDef | undefined>((closest, candidate) => {
    if (!closest) return candidate;
    const candidateDistance = Math.hypot(candidate.x - source.x, candidate.y - source.y);
    const closestDistance = Math.hypot(closest.x - source.x, closest.y - source.y);
    return candidateDistance < closestDistance ? candidate : closest;
  }, undefined);
}

function wireEndContext(
  end: WireEnd,
  parts: PlacedPart[],
  partDefs: ReadonlyMap<string, PartDef>,
) {
  const part = parts.find((item) => item.uid === end.uid);
  const def = part && partDefs.get(part.partId);
  const port = def?.ports.find((item) => item.id === end.portId);
  return { part, def, port };
}

export function wireGaugeRule(
  wire: Pick<Wire, 'a' | 'b'>,
  parts: PlacedPart[],
  partDefs: ReadonlyMap<string, PartDef>,
): WireGaugeRule {
  const a = wireEndContext(wire.a, parts, partDefs);
  const b = wireEndContext(wire.b, parts, partDefs);
  const contexts = [a, b];
  const partIds = contexts.map((context) => context.part?.partId ?? '');
  const portTypes = contexts.map((context) => context.port?.type);
  if (portTypes.some(type => type === 'air' || type === 'airExhaust')) return { id: 'pneumatic', label: '气管', allowed: [], note: '按管外径和额定压力选择气管，不适用 AWG。' };

  const mainPower = contexts.some((context) =>
    context.part?.partId === 'battery12v' ||
    context.part?.partId === 'breaker120' ||
    ((context.part?.partId === 'pdh' || context.part?.partId === 'pdp') && context.port?.id.startsWith('batt')),
  );
  if (mainPower && portTypes.every((type) => type === 'pwr+' || type === 'pwr-')) {
    return {
      id: 'main-120a',
      label: '主电源回路 · 120A',
      recommended: 4,
      allowed: [4, 6],
      note: 'Team 3255 推荐 4 AWG；2026 FRC 手册允许的最低线径为 6 AWG。',
    };
  }

  const distribution = contexts.find((context) =>
    Boolean(context.def?.fuseChannels) && /^ch\d+[+-]$/.test(context.port?.id ?? ''),
  );
  if (distribution?.part && distribution.port && distribution.def) {
    const channel = Number(distribution.port.id.match(/^ch(\d+)/)?.[1]);
    const rating = distribution.part.fuses?.[channel];
    const rules: Record<FuseRating, Omit<WireGaugeRule, 'id' | 'label'>> = {
      40: { recommended: 10, allowed: [10, 12], note: 'Team 3255 对 Kraken/Falcon 推荐 10 AWG；2026 FRC 手册最低为 12 AWG。' },
      30: { recommended: 14, allowed: [10, 12, 14], note: '30A 支路推荐 14 AWG，这也是 2026 FRC 手册的最低线径。' },
      20: { recommended: 18, allowed: [10, 12, 14, 16, 18], note: '20A 断路器或 11–20A 保险丝支路最低为 18 AWG。' },
      15: { recommended: 18, allowed: [10, 12, 14, 16, 18], note: '15A 保险丝支路推荐 18 AWG；同时核对器件接头支持的线径。' },
      10: { recommended: 18, allowed: [10, 12, 14, 16, 18], note: '10A 断路器支路推荐 18 AWG；若使用 PDH 小保险丝端口，可使用更细线径。' },
      5: { recommended: 18, allowed: [10, 12, 14, 16, 18], note: '5A 保险丝支路推荐 18 AWG；同时核对器件接头支持的线径。' },
    };
    if (rating !== undefined && (!FUSE_RATINGS.includes(rating) || !allowedFuseRatings(distribution.def, channel).includes(rating))) {
      return {
        id: 'distribution-invalid-fuse',
        label: `${distribution.def?.name ?? '配电'} CH ${channel} · 保险丝规格无效`,
        recommended: 12,
        allowed: [10, 12, 14, 16, 18],
        note: '无法根据此保险丝规格判断线规，请先修正通道保护规格。',
      };
    }
    if (rating !== undefined) {
      if (distribution.part.partId === 'miniPdp') {
        return {
          id: `distribution-${rating}a`,
          label: `${distribution.def.name} CH ${channel} · ${rating}A ATM 保险丝`,
          recommended: 18,
          allowed: [16, 18],
          note: 'MPM 每路最大 15A，整机总电流最大 40A；推荐 18 AWG。16 AWG 仅用于裸线连接，使用管型端子时按 REV 规格选择 18 AWG。',
        };
      }
      const smallPdhFuse = distribution.part.partId === 'pdh' && channel >= 20;
      const leadDevice = ctre22AwgDevice(partIds);
      if (smallPdhFuse && rating === 10 && leadDevice) {
        return {
          id: 'cancoder-10a-fuse',
          label: `${distribution.def?.name ?? '配电'} CH ${channel} · ${leadDevice}`,
          recommended: 22,
          allowed: [18, 20, 22],
          note: `${leadDevice} 原厂电源引线为 22 AWG，适合由 PDH 10A 小保险丝端口供电。`,
        };
      }
      if (smallPdhFuse && rating === 10) {
        return {
          id: 'distribution-10a-fuse',
          label: `${distribution.def?.name ?? '配电'} CH ${channel} · 10A 保险丝`,
          recommended: 18,
          allowed: [10, 12, 14, 16, 18, 20, 22],
          note: 'Team 3255 对 roboRIO 等控制设备推荐 18 AWG；2026 FRC 手册允许 10A 保险丝支路最低 22 AWG。',
        };
      }
      return {
        id: `distribution-${rating}a`,
        label: `${distribution.def?.name ?? '配电'} CH ${channel} · ${rating}A`,
        ...rules[rating],
      };
    }
    return {
      id: 'distribution-unfused',
      label: `${distribution.def?.name ?? '配电'} CH ${channel} · 未设置保险丝`,
      recommended: 12,
      allowed: [10, 12, 14, 16, 18],
      note: '请先设置通道保险丝；当前暂按常见支路提供候选线规。',
    };
  }

  if (portTypes.every((type) => type === 'canH' || type === 'canL')) {
    return {
      id: 'can',
      label: 'CAN 总线',
      recommended: 22,
      allowed: [20, 22, 24, 26, 28],
      note: 'CAN-H/CAN-L 推荐 22 AWG 双绞线；信号级回路可按 2026 FRC 手册使用至 28 AWG。',
    };
  }

  if (portTypes.some((type) => type === 'data')) {
    return {
      id: 'data-cable',
      label: '成品数据线',
      allowed: [],
      note: 'Ethernet/USB 等成品数据线不使用本工具的单芯 AWG 规则。',
    };
  }

  if (portTypes.every((type) => type === 'signal')) {
    const pwmCircuit = contexts.some((context) =>
      `${context.port?.id ?? ''} ${context.port?.label ?? ''}`.toLocaleLowerCase().includes('pwm'),
    );
    return {
      id: pwmCircuit ? 'pwm' : 'signal',
      label: pwmCircuit ? 'PWM 信号线' : 'DIO / 低电流信号线',
      recommended: 22,
      allowed: pwmCircuit ? [20, 22, 24, 26] : [20, 22, 24, 26, 28],
      note: pwmCircuit
        ? '常用 PWM 成品跳线推荐 22 AWG；2026 FRC 手册规定 roboRIO PWM 输出最低 26 AWG。'
        : '常用信号线推荐 22 AWG；2026 FRC 手册允许信号级回路最低 28 AWG。',
    };
  }

  if (portTypes.some((type) => type === 'phaseA' || type === 'phaseB' || type === 'phaseC')) {
    return {
      id: 'motor-phase',
      label: '电机相线',
      recommended: 12,
      allowed: [10, 12, 14],
      note: '电机大电流相线推荐 12 AWG。',
    };
  }

  if (portTypes.every((type) => type === 'pwr+' || type === 'pwr-')) {
    const leadDevice = ctre22AwgDevice(partIds);
    if (leadDevice) {
      return {
        id: 'cancoder-power',
        label: `${leadDevice} 电源线`,
        recommended: 22,
        allowed: [18, 20, 22],
        note: `CTRE 有线版 ${leadDevice} 的红黑电源引线为 22 AWG；接入配电时仍需匹配上游保护规格。`,
      };
    }
    const controlPower = partIds.some((id) => ['roborio', 'vrm', 'vh109', 'limelight3', 'limelight4', 'rsl'].includes(id));
    return controlPower
      ? {
          id: 'control-power',
          label: '控制器电源',
          recommended: 18,
          allowed: [16, 18],
          note: 'roboRIO、Radio、VRM 与视觉设备电源推荐 18 AWG。',
        }
      : {
          id: 'aux-power',
          label: '辅助电源线',
          recommended: 18,
          allowed: [14, 16, 18],
          note: '未识别到断路器容量，默认按辅助电源线提供选择。',
        };
  }

  return {
    id: 'general',
    label: '通用低电流导线',
    recommended: 22,
    allowed: [20, 22, 24, 26, 28],
    note: '无法自动识别回路，默认推荐 22 AWG。',
  };
}

export function defaultTerminalForPort(port?: PortDef): WireTerminalType {
  if (!port || port.type === 'air' || port.type === 'airExhaust') return 'none';
  const name = `${port.id} ${port.label}`.toLocaleLowerCase();
  if (name.includes('ethernet') || name.includes('eth')) return 'rj45';
  if (name.includes('usb')) return 'usb';
  if (port.type === 'canH' || port.type === 'canL') return 'jst';
  if (port.type === 'signal') return 'pwm';
  if (port.type === 'pwr+' || port.type === 'pwr-' || port.type.startsWith('phase')) return 'ferrule';
  return 'jst';
}

let counter = 0;
export const uid = () => `u${Date.now().toString(36)}_${counter++}`;

function spread(a: number, b: number, n: number): number[] {
  if (n === 1) return [(a + b) / 2];
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

const p = (
  id: string,
  label: string,
  x: number,
  y: number,
  type: PortType,
  side?: PortSide,
): PortDef => ({ id, label, x, y, type, side });

const vector = (def: Omit<PartDef, 'visual'>): PartDef => ({ ...def, visual: 'vector' });
const imagePart = (img: string, def: Omit<PartDef, 'visual' | 'img'>): PartDef => ({
  ...def,
  img,
  visual: 'image',
});

/* ---------------- 内置 FRC 元件库 ---------------- */

const roboRIO = imagePart('RoboRIO 2.0.svg', {
  id: 'roborio',
  name: 'roboRIO 2.0',
  category: '控制',
  docsUrl: 'https://docs.wpilib.org/en/stable/docs/software/roborio-info/roborio-introduction.html',
  w: 1009,
  h: 994,
  displayWidth: 260,
  ports: [
    // Connector openings in the source SVG's 504 × 496.51 viewBox.
    // Signal headers use the inner signal pin, rather than the housing edge.
    p('canH', 'CAN-H', 25 / 504, 59.95 / 496.51, 'canH', 'left'),
    p('canL', 'CAN-L', 25 / 504, 75.9 / 496.51, 'canL', 'left'),
    p('vin+', '电源 V+', 111.735 / 504, 39.98 / 496.51, 'pwr+', 'right'),
    p('vin-', '电源 C-', 111.735 / 504, 51.85 / 496.51, 'pwr-', 'right'),
    p('usbB', 'USB-B Device', 169.795 / 504, 37.585 / 496.51, 'data', 'top'),
    p('usbA1', 'USB-A Host 1', 258.035 / 504, 23.94 / 496.51, 'data', 'top'),
    p('usbA2', 'USB-A Host 2', 258.015 / 504, 53.81 / 496.51, 'data', 'top'),
    p('eth', 'Ethernet', 327.5 / 504, 49.395 / 496.51, 'data', 'top'),
    p('spi', 'SPI', 403.57 / 504, 46.955 / 496.51, 'signal', 'top'),
    p('rslA', 'RSL A', 117.57 / 504, 467.48 / 496.51, 'signal', 'left'),
    p('rslB', 'RSL B', 117.57 / 504, 475.32 / 496.51, 'signal', 'left'),
    ...spread(185.36, 394.67, 10).map((y, i) => p(`PWM${i}`, `PWM ${i}`, 467.74 / 504, y / 496.51, 'signal', 'right')),
    ...spread(190.11, 399.41, 10).map((y, i) => p(`DIO${i}`, `DIO ${i}`, 35.85 / 504, y / 496.51, 'signal', 'left')),
    ...[154.14, 180.13, 206.44, 232.73].map((x, i) => p(`RELAY${i}`, `Relay ${i}`, x / 504, 459.21 / 496.51, 'signal', 'bottom')),
    ...[269.52, 295.52, 321.83, 348.11].map((x, i) => p(`AI${i}`, `Analog In ${i}`, x / 504, 459.21 / 496.51, 'signal', 'bottom')),
  ],
});

/**
 * Rows preserved from the CTRE PDP 2.0 top view, as fractions of
 * its height: left column CH 12-23 and right column CH 11-0, top to bottom. Each channel has a
 * red (+) and black (-) WAGO 745 lever at the outer edge.
 */
const PDP_LEFT_ROW = (row: number) => (138 + 83 * row) / 1354;
const PDP_RIGHT_ROW = (row: number) => (140 + 85.4 * row) / 1354;
const PDP_LEVER_OFFSET = 21 / 1354;

function pdpChannelPorts(): PortDef[] {
  const ports: PortDef[] = [];
  for (let row = 0; row < 12; row++) {
    const right = PDP_RIGHT_ROW(row);
    const rightChannel = 11 - row;
    ports.push(p(`ch${rightChannel}+`, `CH ${rightChannel} +`, 1, right - PDP_LEVER_OFFSET, 'pwr+', 'right'));
    ports.push(p(`ch${rightChannel}-`, `CH ${rightChannel} -`, 1, right + PDP_LEVER_OFFSET, 'pwr-', 'right'));

    const left = PDP_LEFT_ROW(row);
    const leftChannel = 12 + row;
    ports.push(p(`ch${leftChannel}-`, `CH ${leftChannel} -`, 0, left - PDP_LEVER_OFFSET, 'pwr-', 'left'));
    ports.push(p(`ch${leftChannel}+`, `CH ${leftChannel} +`, 0, left + PDP_LEVER_OFFSET, 'pwr+', 'left'));
  }
  return ports;
}

/** Breaker bays retain the original top-view coordinates for saved projects. */
function pdpFuseSlots(): NonNullable<PartDef['fuseSlots']> {
  const h = 72 / 1354;
  const slots: NonNullable<PartDef['fuseSlots']> = [];
  for (let row = 0; row < 12; row++) {
    slots.push({ channel: 12 + row, x: 178 / 600, y: PDP_LEFT_ROW(row) - h / 2, w: 97 / 600, h });
    slots.push({ channel: 11 - row, x: 311 / 600, y: PDP_RIGHT_ROW(row) - h / 2, w: 98 / 600, h });
  }
  return slots;
}

const pdp = imagePart('CTRE PDP 2.0 Diagram.svg', {
  id: 'pdp',
  name: 'CTRE PDP 2.0',
  category: '配电',
  productUrl: 'https://store.ctr-electronics.com/products/pdp-2',
  docsUrl: 'https://ctre.download/files/user-manual/PDP%202.0%20User%27s%20Guide.pdf',
  // Artwork coordinates preserve the original 600 × 1354 image; footprint is 4.08 × 9.21 in.
  w: 600,
  h: 600 * 233.934 / 103.632,
  displayWidth: 220,
  fuseChannels: 24,
  fuseSlots: pdpFuseSlots(),
  ports: [
    p('batt-', '电池输入 -', 0.225, 1, 'pwr-', 'bottom'),
    p('batt+', '电池输入 +', 0.758, 1, 'pwr+', 'bottom'),
    ...pdpChannelPorts(),
  ],
});

function pdhChannelPorts(): PortDef[] {
  const ports: PortDef[] = [];
  spread(0.079, 0.679, 10).forEach((y, row) => {
    const rightChannel = 9 - row;
    ports.push(p(`ch${rightChannel}+`, `CH ${rightChannel} +`, 0.955, y, 'pwr+', 'right'));
    ports.push(p(`ch${rightChannel}-`, `CH ${rightChannel} -`, 0.955, y + 0.032, 'pwr-', 'right'));

    const leftChannel = 10 + row;
    ports.push(p(`ch${leftChannel}-`, `CH ${leftChannel} -`, 0.045, y, 'pwr-', 'left'));
    ports.push(p(`ch${leftChannel}+`, `CH ${leftChannel} +`, 0.045, y + 0.032, 'pwr+', 'left'));
  });

  [0.762, 0.797, 0.832, 0.867].forEach((y, index) => {
    const channel = 20 + index;
    ports.push(p(`ch${channel}-`, `CH ${channel} -`, 0.05, y, 'pwr-', 'left'));
    ports.push(p(`ch${channel}+`, `CH ${channel} +`, 0.05, y + 0.017, 'pwr+', 'left'));
  });
  return ports;
}

function pdhFuseSlots(): NonNullable<PartDef['fuseSlots']> {
  // Socket centers measured in the PDH SVG viewBox (463.36 × 920.75).
  // The two columns are staggered, with a wider gap after the fifth row.
  const slots: NonNullable<PartDef['fuseSlots']> = [];
  const add = (channel: number, cx: number, cy: number, width: number) => {
    const height = width / 2.08; // Match the fuse SVG aspect ratio.
    slots.push({
      channel,
      x: (cx - width / 2) / 463.36,
      y: (cy - height / 2) / 920.75,
      w: width / 463.36,
      h: height / 920.75,
    });
  };
  const left = [70.6, 131.75, 191.88, 253.03, 313.22, 386.15, 446.92, 508.37, 568.26, 629.71];
  const right = [86.52, 147.21, 207.55, 268.55, 329.32, 402.25, 463.21, 524.36, 584.48, 644.87];
  left.forEach((y, row) => {
    add(10 + row, 171.82, y + 6.215, 72);
    add(9 - row, 293.47, right[row] + 6.215, 72);
  });
  [700.64, 729.05, 757.59, 786].forEach((y, row) => {
    add(20 + row, row % 2 ? 120.90 : 142.91, y + 10.865, 54);
  });
  return slots;
}

const pdh = imagePart('PDH (No Fuses).svg', {
  id: 'pdh',
  name: 'REV Power Distribution Hub',
  category: '配电',
  productUrl: 'https://www.revrobotics.com/rev-11-1850/',
  docsUrl: 'https://docs.revrobotics.com/ion-control/pdh/gs',
  w: 928,
  h: 1842,
  displayWidth: 205,
  fuseChannels: 24,
  fuseSlots: pdhFuseSlots(),
  fuseImages: {
    10: '10A PDH Fuse.svg',
    20: '20A PDH Fuse.svg',
    40: '40A PDH Fuse.svg',
  },
  fuseRatings: [10, 20, 40],
  fuseRatingRules: [{ fromChannel: 20, ratings: [10, 20] }],
  ports: [
    p('batt+', '电池输入 +', 0.664, 0.982, 'pwr+', 'bottom'),
    p('batt-', '电池输入 -', 0.798, 0.982, 'pwr-', 'bottom'),
    p('usbC', 'USB-C', 0.17, 0.925, 'data', 'bottom'),
    p('canInH', 'CAN IN H', 0.265, 0.925, 'canH', 'bottom'),
    p('canInL', 'CAN IN L', 0.307, 0.925, 'canL', 'bottom'),
    p('canOutH', 'CAN OUT H', 0.349, 0.925, 'canH', 'bottom'),
    p('canOutL', 'CAN OUT L', 0.391, 0.925, 'canL', 'bottom'),
    p('rs485A', 'RS485 A', 0.492, 0.925, 'data', 'bottom'),
    p('rs485B', 'RS485 B', 0.535, 0.925, 'data', 'bottom'),
    ...pdhChannelPorts(),
  ],
});

const miniPdp = imagePart('REV Mini Power Module Diagram.svg', {
  id: 'miniPdp',
  name: 'miniPDH（REV MPM）',
  category: '配电',
  productUrl: 'https://www.revrobotics.com/rev-11-1956/',
  docsUrl: 'https://docs.revrobotics.com/ion-control/mpm/overview',
  w: 307,
  h: 552,
  displayWidth: 180,
  // REV-11-1956: six ATM fuse-protected outputs, 15 A per channel / 40 A total.
  // The supplied 5 / 10 / 15 A fuses match the six empty sockets in the artwork.
  fuseChannels: 6,
  fuseRatings: [5, 10, 15],
  fuseSlots: spread(0.185, 0.585, 6).map((y, index) => ({
    channel: 5 - index, x: 66 / 307, y: y - 14 / 552, w: 112 / 307, h: 28 / 552,
  })),
  ports: [
    p('batt+', '12V 输入 +', 0.39, 1, 'pwr+', 'bottom'),
    p('batt-', '12V 输入 -', 0.57, 1, 'pwr-', 'bottom'),
    ...spread(0.185, 0.585, 6).flatMap((y, index) => [
      p(`ch${5 - index}+`, `CH ${5 - index} +`, 1, y - 0.018, 'pwr+', 'right'),
      p(`ch${5 - index}-`, `CH ${5 - index} -`, 1, y + 0.018, 'pwr-', 'right'),
    ]),
  ],
});

function vrmOutputPorts(): PortDef[] {
  const ports: PortDef[] = [];
  const xs = [0.27, 0.4, 0.6, 0.73];
  const topNames = ['12V/2A A', '12V/2A B', '12V/500mA A', '12V/500mA B'];
  const bottomNames = ['5V/2A A', '5V/2A B', '5V/500mA A', '5V/500mA B'];
  xs.forEach((x, i) => {
    ports.push(p(`top${i}+`, `${topNames[i]} +`, x - 0.022, 0, 'pwr+', 'top'));
    ports.push(p(`top${i}-`, `${topNames[i]} -`, x + 0.022, 0, 'pwr-', 'top'));
    ports.push(p(`bottom${i}+`, `${bottomNames[i]} +`, x - 0.022, 1, 'pwr+', 'bottom'));
    ports.push(p(`bottom${i}-`, `${bottomNames[i]} -`, x + 0.022, 1, 'pwr-', 'bottom'));
  });
  return ports;
}

const vrm = imagePart('VRM.svg', {
  id: 'vrm',
  name: 'VRM 稳压模块',
  category: '配电',
  productUrl: 'https://store.ctr-electronics.com/products/voltage-regulator-module',
  w: 359,
  h: 389,
  displayWidth: 150,
  ports: [
    p('vin+', '12V 输入 +', 1, 0.46, 'pwr+', 'right'),
    p('vin-', '12V 输入 -', 1, 0.54, 'pwr-', 'right'),
    ...vrmOutputPorts(),
  ],
});

const vh109 = imagePart('VH-109 Radio.svg', {
  id: 'vh109',
  name: 'VH-109 Radio',
  category: '控制',
  w: 914,
  h: 421,
  displayWidth: 220,
  ports: [
    p('vin+', '电源 +', 0, 0.43, 'pwr+', 'left'),
    p('vin-', '电源 -', 0, 0.58, 'pwr-', 'left'),
    p('eth1', 'Ethernet 1', 1, 0.42, 'data', 'right'),
    p('eth2', 'Ethernet 2', 1, 0.64, 'data', 'right'),
  ],
});

const rsl = imagePart('RSL.svg', {
  id: 'rsl',
  name: 'RSL 机器人信号灯',
  category: '控制',
  w: 372,
  h: 219,
  displayWidth: 105,
  ports: [
    // La–Lb are bridged; retain the legacy "lb" connection ID for the middle N return terminal.
    p('la', 'La', 0, 84 / 219, 'signal', 'left'),
    p('lb', 'N', 0, 109 / 219, 'signal', 'left'),
  ],
});

const breaker120 = imagePart('120A Fuse.svg', {
  id: 'breaker120',
  name: '120A 主断路器',
  category: '配电',
  w: 340,
  h: 521,
  displayWidth: 100,
  ports: [
    // On the two brass studs in the 169.75 × 259.75 artwork, so the lead lines up with its stud.
    p('batt', 'BAT（电池）', 126.36 / 169.75, 31.04 / 259.75, 'pwr+', 'top'),
    p('aux', 'AUX（配电输入）', 41.16 / 169.75, 228.71 / 259.75, 'pwr+', 'bottom'),
  ],
});

const fuseAuto10 = imagePart('10A Automotive Fuse.svg', {
  id: 'fuseAuto10',
  name: '10A 汽车保险丝',
  category: '配电',
  // Fuses are set by clicking a PDH / PDP / miniPDH channel; this stays only so older drawings still open.
  hideInLibrary: true,
  w: 107,
  h: 26,
  displayWidth: 95,
  ports: [
    p('a', 'A', 0, 0.5, 'pwr+', 'left'),
    p('b', 'B', 1, 0.5, 'pwr+', 'right'),
  ],
});

function canMotor(id: string, name: string): PartDef {
  const fileName = id === 'falcon500' ? 'Falcon 500.svg' : id === 'krakenX44' ? 'Kraken X44.svg' : 'Kraken X60.svg';
  const size = id === 'falcon500'
    ? { w: 580, h: 358 }
    : id === 'krakenX44'
      ? { w: 582, h: 266 }
      : { w: 585, h: 367 };
  return imagePart(fileName, {
    id,
    name,
    category: '电机',
    productUrl: id === 'falcon500'
      ? 'https://store.ctr-electronics.com/products/falcon-500-powered-by-talon-fx'
      : 'https://wcproducts.com/products/kraken',
    docsUrl: 'https://pro.docs.ctr-electronics.com/en/stable/docs/hardware-reference/talonfx/index.html',
    variantOf: id,
    view: 'side',
    ...size,
    displayWidth: 175,
    ports: [
      p('pwr+', '电源 +', 0, 0.22, 'pwr+', 'left'),
      p('pwr-', '电源 -', 0, 0.34, 'pwr-', 'left'),
      p('canInH', 'CAN IN H', 0, 0.58, 'canH', 'left'),
      p('canInL', 'CAN IN L', 0, 0.67, 'canL', 'left'),
      p('canOutH', 'CAN OUT H', 0, 0.79, 'canH', 'left'),
      p('canOutL', 'CAN OUT L', 0, 0.88, 'canL', 'left'),
    ],
  });
}

/** Motor seen from above, for chassis layouts: round face on the right, the leads fan out to the left. */
function canMotorTop(id: string, name: string): PartDef {
  const face = id === 'krakenX44' ? 44 : 64;
  const side = canMotor(id, name);
  // Three endpoints on the left rim of the round face: power, CAN in, CAN out.
  const rows: Record<string, number> = { 'pwr+': 0.27, 'pwr-': 0.35, canInH: 0.46, canInL: 0.54, canOutH: 0.65, canOutL: 0.73 };
  const rimX = (y: number) => 0.5 - Math.sqrt(0.25 - (y - 0.5) ** 2);
  return vector({
    ...side,
    img: undefined,
    id: `${id}-top`,
    name: `${name}（俯视）`,
    variantOf: id,
    view: 'top',
    // Reached from the motor's view switch in the properties panel, not as its own library card.
    hideInLibrary: true,
    w: face * 2,
    h: face * 2,
    displayWidth: face,
    footprintMm: { w: face, h: face },
    ports: side.ports.map((port) => ({ ...port, x: rimX(rows[port.id]), y: rows[port.id] })),
  });
}

const beamBreak = imagePart('2168 Type Beam Break.svg', {
  id: 'beamBreak',
  name: '对射传感器 (2168)',
  category: '传感器',
  w: 229,
  h: 150,
  displayWidth: 135,
  ports: [
    p('eV', '发射 V+', 0.12, 0, 'pwr+', 'top'),
    p('eG', '发射 GND', 0.2, 0, 'pwr-', 'top'),
    p('rV', '接收 V+', 0.76, 0, 'pwr+', 'top'),
    p('rG', '接收 GND', 0.84, 0, 'pwr-', 'top'),
    p('rS', '接收 SIG', 0.92, 0, 'signal', 'top'),
  ],
});

const npnPhoto = imagePart('NPN Photoelectric Sensor.svg', {
  id: 'npnPhoto',
  name: 'NPN 光电传感器',
  category: '传感器',
  w: 155,
  h: 422,
  displayWidth: 72,
  ports: [
    p('bn', '棕 BN (V+)', 0.34, 1, 'pwr+', 'bottom'),
    p('bk', '黑 BK (SIG)', 0.5, 1, 'signal', 'bottom'),
    p('bu', '蓝 BU (GND)', 0.66, 1, 'pwr-', 'bottom'),
  ],
});

const lmSwitch = imagePart('LM Switch.svg', {
  id: 'lmSwitch',
  name: '限位开关',
  category: '传感器',
  w: 209,
  h: 369,
  displayWidth: 78,
  ports: [
    p('com', 'COM', 0.18, 1, 'signal', 'bottom'),
    p('no', 'NO', 0.5, 1, 'signal', 'bottom'),
    p('nc', 'NC', 0.82, 1, 'signal', 'bottom'),
  ],
});

const potentiometer = imagePart('Potentiometer.svg', {
  id: 'pot',
  name: '电位器',
  category: '传感器',
  w: 94,
  h: 134,
  displayWidth: 70,
  ports: [
    p('v', 'V+', 0.28, 1, 'pwr+', 'bottom'),
    p('w', 'SIG', 0.5, 1, 'signal', 'bottom'),
    p('g', 'GND', 0.72, 1, 'pwr-', 'bottom'),
  ],
});

const ttbEncoder = imagePart('TTB Analog Encoder.svg', {
  id: 'ttb',
  name: 'TTB 模拟编码器',
  category: '传感器',
  w: 150,
  h: 168,
  displayWidth: 82,
  ports: [
    p('v', 'V+', 0.34, 1, 'pwr+', 'bottom'),
    p('s', 'SIG', 0.5, 1, 'signal', 'bottom'),
    p('g', 'GND', 0.66, 1, 'pwr-', 'bottom'),
  ],
});

const cancoder = vector({
  id: 'cancoder',
  name: 'CTRE CANcoder',
  category: '传感器',
  productUrl: 'https://store.ctr-electronics.com/products/cancoder',
  docsUrl: 'https://pro.docs.ctr-electronics.com/en/stable/docs/hardware-reference/cancoder/index.html',
  // Housing only; the three lead pairs (power, CAN 1, CAN 2) end on its bottom edge.
  w: 100,
  h: 116,
  footprintMm: { w: 24.4, h: 28.4 },
  displayWidth: 24.4,
  ports: [
    p('vin+', '电源 V+（红，22 AWG）', 0.22, 0.97, 'pwr+', 'bottom'),
    p('vin-', '电源 GND（黑，22 AWG）', 0.32, 0.97, 'pwr-', 'bottom'),
    p('canInH', 'CAN 1 H（黄，22 AWG）', 0.45, 0.97, 'canH', 'bottom'),
    p('canInL', 'CAN 1 L（绿，22 AWG）', 0.55, 0.97, 'canL', 'bottom'),
    p('canOutH', 'CAN 2 H（黄，22 AWG）', 0.68, 0.97, 'canH', 'bottom'),
    p('canOutL', 'CAN 2 L（绿，22 AWG）', 0.78, 0.97, 'canL', 'bottom'),
  ],
});

const pigeon2 = imagePart('CTRE Pigeon 2.0 Diagram.svg', {
  id: 'pigeon2',
  name: 'CTRE Pigeon 2.0 陀螺仪',
  category: '传感器',
  productUrl: 'https://store.ctr-electronics.com/products/pigeon-2',
  docsUrl: 'https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/pigeon2/index.html',
  // Reference envelope includes the connector edge; retain measured-size overrides for exact hardware.
  footprintMm: { w: 49.2, h: 49.2 * 441 / 400 },
  w: 400,
  h: 441,
  displayWidth: 49.2,
  ports: [
    p('vin+', '电源 V+（红，22 AWG）', 0.26, 0.97, 'pwr+', 'bottom'),
    p('vin-', '电源 GND（黑，22 AWG）', 0.34, 0.97, 'pwr-', 'bottom'),
    p('canInH', 'CAN 1 H（黄，22 AWG）', 0.46, 0.97, 'canH', 'bottom'),
    p('canInL', 'CAN 1 L（绿，22 AWG）', 0.54, 0.97, 'canL', 'bottom'),
    p('canOutH', 'CAN 2 H（黄，22 AWG）', 0.66, 0.97, 'canH', 'bottom'),
    p('canOutL', 'CAN 2 L（绿，22 AWG）', 0.74, 0.97, 'canL', 'bottom'),
  ],
});

/** CTRE sensors whose factory leads are 22 AWG, by part id. */
const CTRE_22AWG_LEADS: Record<string, string> = { cancoder: 'CANcoder', pigeon2: 'Pigeon 2.0' };

function ctre22AwgDevice(partIds: string[]): string | undefined {
  const id = partIds.find((item) => item in CTRE_22AWG_LEADS);
  return id && CTRE_22AWG_LEADS[id];
}

const ws2812 = imagePart('WS2812B Strip.svg', {
  id: 'ws2812',
  name: 'WS2812B 灯带',
  category: '视觉与灯光',
  w: 352,
  h: 46,
  displayWidth: 230,
  ports: [
    p('v', '5V IN', 0, 0.25, 'pwr+', 'left'),
    p('din', 'DIN', 0, 0.5, 'signal', 'left'),
    p('g', 'GND IN', 0, 0.75, 'pwr-', 'left'),
    p('vout', '5V OUT', 1, 0.25, 'pwr+', 'right'),
    p('dout', 'DOUT', 1, 0.5, 'signal', 'right'),
    p('gout', 'GND OUT', 1, 0.75, 'pwr-', 'right'),
  ],
});

const c270 = imagePart('C270 Camera.svg', {
  id: 'c270',
  name: 'C270 摄像头',
  category: '视觉与灯光',
  w: 356,
  h: 156,
  displayWidth: 135,
  ports: [p('usb', 'USB', 1, 0.5, 'data', 'right')],
});

const battery = vector({
  id: 'battery12v',
  name: '12V FRC 电池',
  category: '配电',
  w: 181,
  h: 76,
  displayWidth: 155,
  ports: [
    p('positive', '电池 +', 1, 0.4, 'pwr+', 'right'),
    p('negative', '电池 -', 1, 0.62, 'pwr-', 'right'),
  ],
});

const terminalPair = vector({
  id: 'terminalPair',
  name: '双极直通接线端子',
  category: '配电',
  w: 40,
  h: 22,
  displayWidth: 40,
  ports: [
    p('in+', '正极输入 +', 0, 0.3, 'pwr+', 'left'),
    p('out+', '正极输出 +', 1, 0.3, 'pwr+', 'right'),
    p('in-', '负极输入 -', 0, 0.7, 'pwr-', 'left'),
    p('out-', '负极输出 -', 1, 0.7, 'pwr-', 'right'),
  ],
});

const terminal2To4 = vector({
  id: 'terminal2To4',
  name: '2 进 4 出接线端子',
  category: '配电',
  w: 48,
  h: 26,
  displayWidth: 48,
  ports: [
    p('in+', '正极输入 +', 0, 0.3, 'pwr+', 'left'),
    p('in-', '负极输入 -', 0, 0.7, 'pwr-', 'left'),
    p('outA+', '输出 A +', 1, 0.16, 'pwr+', 'right'),
    p('outA-', '输出 A -', 1, 0.37, 'pwr-', 'right'),
    p('outB+', '输出 B +', 1, 0.63, 'pwr+', 'right'),
    p('outB-', '输出 B -', 1, 0.84, 'pwr-', 'right'),
  ],
});

const limelight3 = vector({
  id: 'limelight3',
  name: 'Limelight 3',
  category: '视觉与灯光',
  productUrl: 'https://limelightvision.io/products/limelight-3',
  docsUrl: 'https://docs.limelightvision.io/',
  w: 161.22,
  h: 98.02,
  displayWidth: 190,
  ports: [
    p('usb', 'USB-A', 0.255, 1, 'data', 'bottom'),
    p('eth', 'Ethernet', 0.765, 1, 'data', 'bottom'),
    p('vin-', '电源 -', 1, 0.66, 'pwr-', 'right'),
    p('vin+', '电源 +', 1, 0.56, 'pwr+', 'right'),
  ],
});

const limelight4 = vector({
  id: 'limelight4',
  name: 'Limelight 4',
  category: '视觉与灯光',
  productUrl: 'https://limelightvision.io/products/limelight-4',
  docsUrl: 'https://docs.limelightvision.io/',
  w: 160.22,
  h: 96.22,
  displayWidth: 180,
  ports: [
    p('eth', 'Ethernet', 0.77, 1, 'data', 'bottom'),
    p('usbC', 'USB-C', 0.67, 0, 'data', 'top'),
    p('vin+', '电源 +', 1, 0.68, 'pwr+', 'right'),
    p('vin-', '电源 -', 1, 0.78, 'pwr-', 'right'),
  ],
});

const canivore = imagePart('CANivore Diagram.svg', {
  id: 'canivore',
  name: 'CTRE CANivore',
  category: '控制',
  productUrl: 'https://store.ctr-electronics.com/products/canivore',
  docsUrl: 'https://ctre.download/files/user-manual/CANivore%20User%27s%20Guide.pdf',
  w: 512,
  h: 353,
  displayWidth: 130,
  ports: [
    p('usbC', 'USB-C', 0, 0.5, 'data', 'left'),
    p('vin+', 'VBAT + (6-28V)', 1, 0.37, 'pwr+', 'right'),
    p('vin-', 'VBAT -', 1, 0.45, 'pwr-', 'right'),
    p('canH', 'CAN H', 1, 0.54, 'canH', 'right'),
    p('canL', 'CAN L', 1, 0.63, 'canL', 'right'),
  ],
});

export const BUILTIN_PARTS: PartDef[] = [
  ...PNEUMATIC_PARTS,
  roboRIO,
  canivore,
  pdp,
  pdh,
  miniPdp,
  battery,
  terminalPair,
  terminal2To4,
  breaker120,
  vrm,
  vh109,
  rsl,
  fuseAuto10,
  canMotor('falcon500', 'Falcon 500 (Talon FX)'),
  canMotor('krakenX60', 'Kraken X60'),
  canMotor('krakenX44', 'Kraken X44'),
  canMotorTop('falcon500', 'Falcon 500 (Talon FX)'),
  canMotorTop('krakenX60', 'Kraken X60'),
  canMotorTop('krakenX44', 'Kraken X44'),
  beamBreak,
  npnPhoto,
  lmSwitch,
  potentiometer,
  ttbEncoder,
  cancoder,
  pigeon2,
  ws2812,
  c270,
  limelight3,
  limelight4,
];

/** Library and inspector categories, in library order. Groups within each live in partCatalog.ts. */
export const PART_CATEGORIES = ['控制', '配电', '电机', '传感器', '视觉与灯光', '气动', '自定义'];

export function partImageSrc(def: PartDef): string {
  if (def.imgData) return def.imgData;
  return partAssetSrc(def.img ?? '');
}

export function partAssetSrc(fileName: string): string {
  return `${import.meta.env.BASE_URL}parts/${fileName.split('/').map(encodeURIComponent).join('/')}`;
}

/**
 * 常用 FRC 器件的俯视安装外形（毫米）。统一比例用于表达器件之间的真实相对大小；
 * 通用传感器和接线端子没有唯一型号，因此采用元件库图片所代表型号的近似外形。
 */
const PART_FOOTPRINTS_MM: Record<string, { w: number; h: number }> = {
  canivore: { w: 55.12, h: 39.37 },
  roborio: { w: 146, h: 143 },
  pdp: { w: 103.632, h: 233.934 },
  pdh: { w: 111.125, h: 225.425 },
  miniPdp: { w: 47.625, h: 85.725 },
  battery12v: { w: 181, h: 76 },
  // Generic lever terminals, sized like two WAGO 221 splices side by side.
  terminalPair: { w: 40, h: 22 },
  terminal2To4: { w: 48, h: 26 },
  breaker120: { w: 51, h: 76 },
  vrm: { w: 51.562, h: 56.388 },
  vh109: { w: 145, h: 67 },
  rsl: { w: 59, h: 35 },
  fuseAuto10: { w: 19, h: 5 },
  falcon500: { w: 139, h: 64 },
  krakenX60: { w: 139, h: 64 },
  krakenX44: { w: 112, h: 44 },
  beamBreak: { w: 70, h: 45 },
  npnPhoto: { w: 18, h: 50 },
  lmSwitch: { w: 28, h: 50 },
  pot: { w: 24, h: 34 },
  ttb: { w: 38, h: 43 },
  c270: { w: 70, h: 31 },
  limelight3: { w: 80.61, h: 49.01 },
  limelight4: { w: 80.11, h: 48.11 },
  ws2812: { w: 240, h: 12 },
};

export const WORLD_UNITS_PER_MM = 1;

const VERIFIED_DIMENSION_SOURCES: Record<string, string> = {
  roborio: 'https://www.ni.com/docs/en-US/bundle/roborio-20-specs/page/specs.html',
  canivore: 'https://ctre.download/files/user-manual/CANivore%20User%27s%20Guide.pdf',
  pdp: 'https://store.ctr-electronics.com/products/pdp-2',
  pdh: 'https://www.revrobotics.com/rev-11-1850/',
  miniPdp: 'https://www.revrobotics.com/rev-11-1956/',
  vrm: 'https://ctre.download/files/user-manual/VRM%20User%27s%20Guide.pdf',
  limelight3: 'https://docs.limelightvision.io/docs/docs-limelight/getting-started/limelight-3',
  limelight4: 'https://docs.limelightvision.io/docs/docs-limelight/getting-started/limelight-4',
};

export function isPhysicalSize(value: unknown): value is { w: number; h: number } {
  if (!value || typeof value !== 'object' || !('w' in value) || !('h' in value)) return false;
  return typeof value.w === 'number' && typeof value.h === 'number'
    && Number.isFinite(value.w) && Number.isFinite(value.h)
    && value.w >= 0.1 && value.h >= 0.1 && value.w <= 10000 && value.h <= 10000;
}

export function partDimensions(def: PartDef, part?: Pick<PlacedPart, 'sizeMm'>) {
  const fallback = { w: def.displayWidth, h: def.displayWidth * def.h / def.w };
  const measured = isPhysicalSize(part?.sizeMm);
  const dimensions = measured ? part!.sizeMm! : (!def.custom && (def.footprintMm ?? PART_FOOTPRINTS_MM[def.id])) || fallback;
  const source = !def.custom ? def.dimensionSource ?? VERIFIED_DIMENSION_SOURCES[def.id] : undefined;
  return { ...dimensions, status: measured ? 'measured' as const : source ? 'verified' as const : 'reference' as const,
    source: measured ? undefined : source };
}

export function partSize(def: PartDef, part?: Pick<PlacedPart, 'sizeMm'>): { w: number; h: number } {
  const size = partDimensions(def, part);
  return { w: size.w * WORLD_UNITS_PER_MM, h: size.h * WORLD_UNITS_PER_MM };
}

export function portWorld(part: PlacedPart, def: PartDef, port: PortDef): WorldPort {
  const { w, h } = partSize(def, part);
  const cx = w / 2;
  const cy = h / 2;
  const px = port.x * w;
  const py = port.y * h;
  const r = (part.rot * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const dx = px - cx;
  const dy = py - cy;
  const wx = part.x + cx + dx * cos - dy * sin;
  const wy = part.y + cy + dx * sin + dy * cos;

  const fallbackLength = Math.hypot(dx, dy) || 1;
  const localNormal = port.side
    ? {
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 },
        top: { x: 0, y: -1 },
        bottom: { x: 0, y: 1 },
      }[port.side]
    : { x: dx / fallbackLength, y: dy / fallbackLength };

  return {
    x: wx,
    y: wy,
    nx: localNormal.x * cos - localNormal.y * sin,
    ny: localNormal.x * sin + localNormal.y * cos,
  };
}

export type RoutePoint = { x: number; y: number; cornerRadius?: number };

export function roundedOrthogonalPath(points: RoutePoint[], radius = 8): string {
  const filtered = points.filter((point, index) => {
    const prev = points[index - 1];
    return !prev || Math.hypot(point.x - prev.x, point.y - prev.y) > 0.1;
  });

  const compact = filtered.filter((point, index) => {
    if (index === 0 || index === filtered.length - 1) return true;
    const prev = filtered[index - 1];
    const next = filtered[index + 1];
    const vertical = Math.abs(prev.x - point.x) < 0.1 && Math.abs(next.x - point.x) < 0.1;
    const horizontal = Math.abs(prev.y - point.y) < 0.1 && Math.abs(next.y - point.y) < 0.1;
    const forward = (point.x - prev.x) * (next.x - point.x) + (point.y - prev.y) * (next.y - point.y) > 0;
    return !(forward && (vertical || horizontal));
  });

  if (compact.length < 2) return '';
  let d = `M ${compact[0].x} ${compact[0].y}`;
  for (let i = 1; i < compact.length - 1; i += 1) {
    const prev = compact[i - 1];
    const current = compact[i];
    const next = compact[i + 1];
    const incoming = Math.hypot(current.x - prev.x, current.y - prev.y);
    const outgoing = Math.hypot(next.x - current.x, next.y - current.y);
    const r = Math.max(0, Math.min(current.cornerRadius ?? (Number.isFinite(radius) ? radius : 8), incoming / 2, outgoing / 2));
    if (!r) { d += ` L ${current.x} ${current.y}`; continue; }
    const before = {
      x: current.x + ((prev.x - current.x) / incoming) * r,
      y: current.y + ((prev.y - current.y) / incoming) * r,
    };
    const after = {
      x: current.x + ((next.x - current.x) / outgoing) * r,
      y: current.y + ((next.y - current.y) / outgoing) * r,
    };
    d += ` L ${before.x} ${before.y} Q ${current.x} ${current.y} ${after.x} ${after.y}`;
  }
  const last = compact[compact.length - 1];
  return `${d} L ${last.x} ${last.y}`;
}

/** 生成带端口引出段的圆角正交路径及其可拖动控制点。 */
function proposedWireRoute(
  p1: WorldPort,
  p2: WorldPort,
  lane = 0,
  manualControl?: { x: number; y: number },
  waypoints?: WireWaypoint[],
): { path: string; control: RoutePoint; points: RoutePoint[] } {
  const cardinal = (port: WorldPort): WorldPort => Math.abs(port.nx) > Math.abs(port.ny)
    ? { ...port, nx: Math.sign(port.nx), ny: 0 }
    : { ...port, nx: 0, ny: Math.sign(port.ny) || 1 };
  p1 = cardinal(p1);
  p2 = cardinal(p2);
  const p1Horizontal = Math.abs(p1.nx) > Math.abs(p1.ny);
  const p2Horizontal = Math.abs(p2.nx) > Math.abs(p2.ny);
  const automatic = !manualControl && !waypoints?.length;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const facingDistance = dx * p1.nx + dy * p1.ny;
  const opposing = p1.nx * p2.nx + p1.ny * p2.ny < 0;
  const aligned = p1Horizontal ? Math.abs(dy) < 0.0001 : Math.abs(dx) < 0.0001;
  if (automatic && (Math.hypot(dx, dy) < 0.0001 || (opposing && aligned && facingDistance > 0))) {
    const points = [{ x: p1.x, y: p1.y }, { x: p2.x, y: p2.y }];
    return { path: roundedOrthogonalPath(points), points, control: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } };
  }
  if (automatic && p1Horizontal !== p2Horizontal) {
    const elbow = p1Horizontal ? { x: p2.x, y: p1.y } : { x: p1.x, y: p2.y };
    const fromDistance = (elbow.x - p1.x) * p1.nx + (elbow.y - p1.y) * p1.ny;
    const toDistance = (elbow.x - p2.x) * p2.nx + (elbow.y - p2.y) * p2.ny;
    if (fromDistance > 0 && toDistance > 0) {
      const points = [p1, elbow, p2];
      return { path: roundedOrthogonalPath(points), points, control: elbow };
    }
  }
  // Short facing connections must not have overlapping outward stubs.
  const stub = automatic && opposing && facingDistance > 0 ? Math.min(18, facingDistance / 3) : 18;
  const a = { x: p1.x + p1.nx * stub, y: p1.y + p1.ny * stub };
  const b = { x: p2.x + p2.nx * stub, y: p2.y + p2.ny * stub };
  if (waypoints && waypoints.length > 0) {
    const points: Array<{ x: number; y: number }> = [{ x: p1.x, y: p1.y }, a];
    let current = a;
    const horizontalFirst = p1Horizontal;
    waypoints.forEach((waypoint) => {
      if (Math.abs(current.x - waypoint.x) > 0.1 && Math.abs(current.y - waypoint.y) > 0.1) {
        points.push(horizontalFirst
          ? { x: waypoint.x, y: current.y }
          : { x: current.x, y: waypoint.y });
      }
      points.push({ x: waypoint.x, y: waypoint.y });
      current = waypoint;
    });
    if (Math.abs(current.x - b.x) > 0.1 && Math.abs(current.y - b.y) > 0.1) {
      points.push(p2Horizontal
        ? { x: current.x, y: b.y }
        : { x: b.x, y: current.y });
    }
    points.push(b, { x: p2.x, y: p2.y });
    const control = waypoints[Math.floor(waypoints.length / 2)];
    return { path: roundedOrthogonalPath(points), control: { x: control.x, y: control.y }, points };
  }
  let control: { x: number; y: number };

  if (p1Horizontal && p2Horizontal) {
    const normalsOppose = Math.sign(p1.nx) !== Math.sign(p2.nx);
    const facing = (p1.nx > 0 && a.x <= b.x) || (p1.nx < 0 && a.x >= b.x);
    const midX = normalsOppose && facing
      ? (a.x + b.x) / 2 + lane
      : p1.nx > 0
        ? Math.max(a.x, b.x) + 30 + lane
        : Math.min(a.x, b.x) - 30 - lane;
    control = { x: midX, y: (a.y + b.y) / 2 };
  } else if (!p1Horizontal && !p2Horizontal) {
    const normalsOppose = Math.sign(p1.ny) !== Math.sign(p2.ny);
    const facing = (p1.ny > 0 && a.y <= b.y) || (p1.ny < 0 && a.y >= b.y);
    const midY = normalsOppose && facing
      ? (a.y + b.y) / 2 + lane
      : p1.ny > 0
        ? Math.max(a.y, b.y) + 30 + lane
        : Math.min(a.y, b.y) - 30 - lane;
    control = { x: (a.x + b.x) / 2, y: midY };
  } else {
    // Opposite local offsets keep adjacent lanes in order through both turns.
    // The normal cross product preserves that order under rotation and endpoint reversal.
    const turn = p1.nx * p2.ny - p1.ny * p2.nx;
    const fromOffset = 30 + (automatic ? lane * turn : lane);
    const toOffset = 30 + (automatic ? -lane * turn : lane);
    control = p1Horizontal
      ? { x: a.x + p1.nx * fromOffset, y: b.y + p2.ny * toOffset }
      : { x: b.x + p2.nx * toOffset, y: a.y + p1.ny * fromOffset };
  }

  if (manualControl) control = { ...manualControl };
  if (p1Horizontal === p2Horizontal) {
    const axis = p1Horizontal ? 'x' : 'y';
    const cross = p1Horizontal ? 'y' : 'x';
    const n1 = p1Horizontal ? p1.nx : p1.ny;
    const n2 = p2Horizontal ? p2.nx : p2.ny;
    if (n1 * n2 < 0 && (b[axis] - a[axis]) * n1 < 0) {
      const outside = manualControl?.[cross] ?? Math.min(a[cross], b[cross]) - 30 - Math.abs(lane);
      const detour = [p1, a, { ...a, [cross]: outside }, { ...b, [cross]: outside }, b, p2];
      return {
        path: roundedOrthogonalPath(detour), points: detour,
        control: { ...a, [axis]: (a[axis] + b[axis]) / 2, [cross]: outside },
      };
    }
    if (automatic && opposing && facingDistance > 0) {
      control[axis] = Math.max(Math.min(a[axis], b[axis]), Math.min(Math.max(a[axis], b[axis]), control[axis]));
    }
    control[cross] = (a[cross] + b[cross]) / 2;
  }
  const fromControl = p1Horizontal
    ? { x: control.x, y: a.y }
    : { x: a.x, y: control.y };
  const toControl = p2Horizontal
    ? { x: control.x, y: b.y }
    : { x: b.x, y: control.y };
  const points = [
    { x: p1.x, y: p1.y },
    a,
    fromControl,
    control,
    toControl,
    b,
    { x: p2.x, y: p2.y },
  ];
  return { path: roundedOrthogonalPath(points), control, points };
}

export function compactRoute(points: RoutePoint[]): RoutePoint[] {
  const result: RoutePoint[] = [];
  for (const point of points) {
    const b = result.at(-1);
    if (b && Math.hypot(point.x - b.x, point.y - b.y) < 0.0001) continue;
    const a = result.at(-2);
    if (a && b && Math.abs((b.x - a.x) * (point.y - b.y) - (b.y - a.y) * (point.x - b.x)) < 0.0001
      && (b.x - a.x) * (point.x - b.x) + (b.y - a.y) * (point.y - b.y) > 0) result.pop();
    result.push({ x: point.x, y: point.y, ...(point.cornerRadius === undefined ? {} : {cornerRadius:point.cornerRadius}) });
  }
  return result;
}

/** Reject folded stubs and crossings before rounding can hide the defect. */
export function isSimpleRoute(input: RoutePoint[]): boolean {
  const points = compactRoute(input);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    if (c && (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y) < -0.0001) return false;
    for (let j = i + 2; j < points.length; j++) {
      const c = points[j - 1];
      const d = points[j];
      if (Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)) <= Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) + 0.0001
        && Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)) <= Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) + 0.0001) return false;
    }
  }
  return true;
}

export function wireRoute(p1: WorldPort, p2: WorldPort, lane = 0, manualControl?: RoutePoint, waypoints?: WireWaypoint[]) {
  if (!waypoints?.length && Math.hypot(p1.x - p2.x, p1.y - p2.y) < 0.0001) {
    return { points: [p1, p2], path: '', control: { x: p1.x, y: p1.y } };
  }
  const proposed = proposedWireRoute(p1, p2, lane, manualControl, waypoints);
  if (isSimpleRoute(proposed.points)) return proposed;
  const cardinal = (p: WorldPort): WorldPort => Math.abs(p.nx) > Math.abs(p.ny)
    ? { ...p, nx: Math.sign(p.nx), ny: 0 } : { ...p, nx: 0, ny: Math.sign(p.ny) || 1 };
  p1 = cardinal(p1);
  p2 = cardinal(p2);
  if (waypoints?.length) {
    const points: RoutePoint[] = [p1];
    let from = p1;
    waypoints.forEach((point, index) => {
      const next = waypoints[index + 1] ?? p2;
      const direction = cardinal({ ...point, nx: next.x - point.x, ny: next.y - point.y });
      points.push(...wireRoute(from, { ...direction, nx: -direction.nx, ny: -direction.ny }).points);
      from = direction;
    });
    points.push(...wireRoute(from, p2).points);
    return { points: compactRoute(points), path: roundedOrthogonalPath(points), control: proposed.control };
  }
  const facing = (p2.x - p1.x) * p1.nx + (p2.y - p1.y) * p1.ny;
  const stub = Math.min(18, Math.hypot(p2.x - p1.x, p2.y - p1.y) / 3,
    facing > 0 && p1.nx * p2.nx + p1.ny * p2.ny < 0 ? facing / 3 : Infinity);
  const a = { x: p1.x + p1.nx * stub, y: p1.y + p1.ny * stub };
  const b = { x: p2.x + p2.nx * stub, y: p2.y + p2.ny * stub };
  const margin = 30 + Math.abs(lane);
  const xs = [(a.x + b.x) / 2, Math.min(a.x, b.x) - margin, Math.max(a.x, b.x) + margin];
  const ys = [(a.y + b.y) / 2, Math.min(a.y, b.y) - margin, Math.max(a.y, b.y) + margin];
  if (manualControl) { xs.unshift(manualControl.x); ys.unshift(manualControl.y); }
  const candidates: RoutePoint[][] = [[a, { x: b.x, y: a.y }, b], [a, { x: a.x, y: b.y }, b]];
  for (const x of xs) candidates.push([a, { x, y: a.y }, { x, y: b.y }, b]);
  for (const y of ys) candidates.push([a, { x: a.x, y }, { x: b.x, y }, b]);
  for (const x of xs) for (const y of ys) {
    candidates.push([a, { x, y: a.y }, { x, y }, { x: b.x, y }, b]);
    candidates.push([a, { x: a.x, y }, { x, y }, { x, y: b.y }, b]);
  }
  const valid = candidates.map((middle) => compactRoute([p1, ...middle, p2])).filter(isSimpleRoute);
  const cost = (points: RoutePoint[]) => routeLength(points) + points.length * 12
    + (manualControl ? projectOntoRoute(points, manualControl).distance * 2 : 0);
  let points = proposed.points;
  let lowestCost = Infinity;
  for (const candidate of valid) {
    const candidateCost = cost(candidate);
    if (candidateCost < lowestCost) { points = candidate; lowestCost = candidateCost; }
  }
  return { points, path: roundedOrthogonalPath(points), control: pointAlongRoute(points, routeLength(points) / 2) };
}

function explicitPairedPort(def: PartDef, source: PortDef): PortDef | undefined {
  const opposite: Partial<Record<PortType, PortType>> = { 'pwr+': 'pwr-', 'pwr-': 'pwr+', canH: 'canL', canL: 'canH' };
  if (!opposite[source.type]) return undefined;
  const incoming = def.ports.filter((port) => port.pairId === source.id);
  const pair = source.pairId !== undefined ? def.ports.find((port) => port.id === source.pairId)
    : incoming.length === 1 ? incoming[0] : undefined;
  if (!pair || pair.type !== opposite[source.type] || (pair.pairId !== undefined && pair.pairId !== source.id)
    || incoming.some((port) => port.id !== pair.id)
    || def.ports.some((port) => port.id !== source.id && port.pairId === pair.id)) return undefined;
  return pair;
}

function isPdhMainPort(def: PartDef, portId: string) {
  return def.id === 'pdh' && (portId === 'batt+' || portId === 'batt-');
}

export function pairedCablePort(def: PartDef, portId: string): PortDef | undefined {
  // The battery and PDH main terminals carry independently routed positive and return leads.
  if (def.id === 'battery12v' || isPdhMainPort(def, portId)) return undefined;
  const source = def.ports.find((port) => port.id === portId);
  if (!source) return undefined;
  if (source.pairId !== undefined || def.ports.some((port) => port.pairId === portId)) return explicitPairedPort(def, source);
  if (source.type === 'pwr+' || source.type === 'pwr-') {
    const pair = pairedPowerPort(def, portId);
    return pair && pairedPowerPort(def, pair.id)?.id === portId ? pair : undefined;
  }
  if (source.type !== 'canH' && source.type !== 'canL') return undefined;
  const otherType = source.type === 'canH' ? 'canL' : 'canH';
  const otherId = source.id.replace(/[HL]$/, source.type === 'canH' ? 'L' : 'H');
  return def.ports.find((port) => port.id === otherId && port.type === otherType && port.pairId === undefined
    && !def.ports.some((other) => other.pairId === port.id));
}

/** One interactive port per two-conductor connector, retaining physical IDs. */
export function cablePort(def: PartDef, port: PortDef): PortDef {
  const pair = pairedCablePort(def, port.id);
  if (!pair) return port;
  const primary = port.type === 'pwr+' || port.type === 'canH' ? port : pair;
  return { ...primary, x: (port.x + pair.x) / 2, y: (port.y + pair.y) / 2,
    label: primary.type === 'canH' ? primary.label.replace(/\s*H.*$/, '') + ' (H/L)'
      : primary.label.replace(/\s*[+].*$/, '') + ' (+/-)' };
}

export function cablePorts(def: PartDef): PortDef[] {
  // Exhaust ports vent to air or take a screwed-on muffler, so they never offer a wire connection.
  return def.ports.filter((port) => port.type !== 'airExhaust' && (!pairedCablePort(def, port.id) || port.type === 'pwr+' || port.type === 'canH'))
    .map((port) => cablePort(def, port));
}

/** Local direction from the secondary pin toward positive / CAN-H. */
export function cablePortPolarity(def: PartDef, port: PortDef, size = partSize(def)): RoutePoint | undefined {
  const source = def.ports.find((item) => item.id === port.id);
  const pair = source && pairedCablePort(def, source.id);
  if (!source || !pair) return undefined;
  const sign = source.type === 'pwr+' || source.type === 'canH' ? 1 : -1;
  const dx = (source.x - pair.x) * size.w * sign;
  const dy = (source.y - pair.y) * size.h * sign;
  const length = Math.hypot(dx, dy);
  if (length < 0.0001) return source.side === 'top' || source.side === 'bottom' ? { x: -1, y: 0 } : { x: 0, y: -1 };
  return { x: dx / length || 0, y: dy / length || 0 };
}

export function pairedWireGroups(wires: Wire[], parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>) {
  const partByUid = new Map(parts.map((part) => [part.uid, part]));
  const endKey = (end: WireEnd) => JSON.stringify([end.uid, end.portId]);
  const key = (a: WireEnd, b: WireEnd) => JSON.stringify([endKey(a), endKey(b)].sort());
  const wireByEnds = new Map(wires.map((wire) => [key(wire.a, wire.b), wire]));
  const groups = new Map<string, Wire[]>();
  for (const wire of wires) {
    if (groups.has(wire.id)) continue;
    const defA = defs.get(partByUid.get(wire.a.uid)?.partId ?? '');
    const defB = defs.get(partByUid.get(wire.b.uid)?.partId ?? '');
    if (!defA || !defB) continue;
    const typeA = defA.ports.find((port) => port.id === wire.a.portId)?.type;
    const typeB = defB.ports.find((port) => port.id === wire.b.portId)?.type;
    if (typeA !== typeB || (typeA !== 'pwr+' && typeA !== 'canH')) continue;
    const legacyMain = isPdhMainPort(defA, wire.a.portId) || isPdhMainPort(defB, wire.b.portId);
    const pairA = pairedCablePort(defA, wire.a.portId)
      ?? (isPdhMainPort(defA, wire.a.portId) ? pairedPowerPort(defA, wire.a.portId) : undefined);
    const pairB = pairedCablePort(defB, wire.b.portId)
      ?? (isPdhMainPort(defB, wire.b.portId) ? pairedPowerPort(defB, wire.b.portId) : undefined);
    if (!pairA || !pairB) continue;
    const companion = wireByEnds.get(key({ ...wire.a, portId: pairA.id }, { ...wire.b, portId: pairB.id }));
    if (!companion || companion.bundleId !== wire.bundleId
      || (companion.routingStyle ?? 'standard') !== (wire.routingStyle ?? 'standard')) continue;
    // Older drawings stored one 2x2 attachment on both PDH main conductors.
    // Its shared identity keeps that existing cable editable; bare new leads stay independent.
    if (legacyMain && !wire.inlineConnectors?.some(connector => isInlineConnector(connector)
      && connector.kind !== 'solder' && companion.inlineConnectors?.some(other => isInlineConnector(other)
        && other.kind !== 'solder' && other.id === connector.id))) continue;
    const group = [wire, companion];
    groups.set(wire.id, group);
    groups.set(companion.id, group);
  }
  return groups;
}

/** Shared cable centreline; individual physical ports remain available through getPort. */
export function cableRouteEnd(wire: Wire, side: 'a' | 'b', cables: ReadonlyMap<string, Wire[]>,
  getPort: (end: WireEnd) => WorldPort | null): WorldPort | null {
  const end = wire[side];
  const port = getPort(end);
  const companion = cables.get(wire.id)?.find(member => member.id !== wire.id);
  if (!port || !companion) return port;
  const other = getPort(companion.a.uid === end.uid ? companion.a : companion.b);
  return other ? { ...port, x: (port.x + other.x) / 2, y: (port.y + other.y) / 2 } : port;
}

export function wireRoutingLane(wire: Wire, cables: ReadonlyMap<string, Wire[]>, getPort: (end: WireEnd) => PortDef | undefined) {
  if (cables.has(wire.id)) return 0;
  const typeA = getPort(wire.a)?.type;
  const typeB = getPort(wire.b)?.type;
  const lanes: Partial<Record<PortType, number>> = { 'pwr+': -7, 'pwr-': 7, canH: -5, canL: 5, phaseA: -6, phaseB: 0, phaseC: 6 };
  if (typeA && typeA === typeB && lanes[typeA] !== undefined) return lanes[typeA]!;
  let hash = 0;
  for (const char of wire.id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 5) - 2) * 2;
}

export function isInlineConnector(value: unknown): value is InlineConnector {
  if (!value || typeof value !== 'object' || !('id' in value) || !('position' in value)) return false;
  return typeof value.id === 'string' && value.id.length > 0 && typeof value.position === 'number'
    && Number.isFinite(value.position) && value.position >= 0 && value.position <= 1
    && (!('kind' in value) || value.kind === undefined || value.kind === 'terminal2x2' || value.kind === 'solder');
}

export function cableInlineConnectors(wire: Wire, cables: ReadonlyMap<string, Wire[]>) {
  const connectors = new Map<string, InlineConnector>();
  const members = [wire, ...(cables.get(wire.id) ?? []).filter((member) => member.id !== wire.id)];
  for (const member of members) {
    for (const connector of member.inlineConnectors ?? []) {
      if (!isInlineConnector(connector) || connectors.has(connector.id)) continue;
      connectors.set(connector.id, { ...connector, position: member.a.uid === wire.a.uid ? connector.position : 1 - connector.position });
    }
  }
  return [...connectors.values()].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

export function canInsertInlineConnector(wire: Wire, parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>, cables: ReadonlyMap<string, Wire[]>, kind: InlineConnectorKind = 'terminal2x2') {
  if (kind === 'terminal2x2' && (cables.get(wire.id)?.length ?? 0) !== 2) return false;
  const a = wireEndContext(wire.a, parts, defs).port;
  const b = wireEndContext(wire.b, parts, defs).port;
  return a?.type === b?.type && ['pwr+', 'pwr-', 'canH', 'canL'].includes(a?.type ?? '');
}

export function updateInlineConnector(wires: Wire[], wireId: string, connectorId: string, position: number | undefined,
  parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>, kind?: InlineConnectorKind) {
  const target = wires.find((wire) => wire.id === wireId);
  if (!target || !connectorId || (position !== undefined && !isInlineConnector({ id: connectorId, position, kind }))) return wires;
  const cables = pairedWireGroups(wires, parts, defs);
  const existing = cableInlineConnectors(target, cables).find((item) => item.id === connectorId);
  if (position !== undefined && !canInsertInlineConnector(target, parts, defs, cables, kind ?? existing?.kind ?? 'terminal2x2')) return wires;
  const members = cables.get(wireId) ?? [target];
  const ids = new Set(members.map((wire) => wire.id));
  const connectors = cableInlineConnectors(target, cables).filter((item) => item.id !== connectorId);
  if (position !== undefined) connectors.push({ ...existing, id: connectorId, position, ...(kind ? { kind } : {}) });
  return wires.map((wire) => ids.has(wire.id) ? { ...wire, inlineConnectors: connectors.length ? connectors.map((item) => ({
    ...item, position: wire.a.uid === target.a.uid ? item.position : 1 - item.position,
  })) : undefined } : wire);
}

export function compareWireEditors(a: Wire, b: Wire, cables: ReadonlyMap<string, Wire[]>) {
  const secondary = (wire: Wire) => Number(cables.has(wire.id) && cables.get(wire.id)![0].id !== wire.id);
  return secondary(a) - secondary(b) || a.id.localeCompare(b.id);
}

function connectionPorts(from: WireEnd, to: WireEnd, parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>, resolvePairs: boolean) {
  const a = wireEndContext(from, parts, defs);
  const b = wireEndContext(to, parts, defs);
  let portA = a.port;
  let portB = b.port;
  if (resolvePairs && a.def && b.def && portA && portB && portA.type !== portB.type) {
    const alternateA = pairedCablePort(a.def, portA.id);
    const alternateB = pairedCablePort(b.def, portB.id);
    if (alternateA?.type === portB.type) portA = alternateA;
    else if (alternateB?.type === portA.type) portB = alternateB;
  }
  return { a, b, portA, portB };
}

function dataInterface(port: PortDef): string | undefined {
  const name = `${port.id} ${port.label}`;
  if (/usb/i.test(name)) return 'USB';
  if (/ethernet|(?:^|[\s_-])eth\d*(?:$|[\s_-])/i.test(name)) return 'Ethernet';
  const rs485 = name.match(/rs[\s-]*485[\s_-]*([ab])?/i);
  if (rs485) return `RS485${rs485[1] ? ` ${rs485[1].toUpperCase()}` : ''}`;
  return undefined;
}

/** New connections resolve merged connector polarity; saved conductors must be checked literally. */
export function connectionIssue(from: WireEnd, to: WireEnd, parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>, resolvePairs = true): string | null {
  if (from.uid === to.uid) return '不能连接同一器件的两个端口。';
  const { portA, portB } = connectionPorts(from, to, parts, defs, resolvePairs);
  if (!portA || !portB) return '器件或端口不存在，请重新选择连接端口。';
  if (portA.type !== portB.type) return `${PORT_TYPE_NAME[portA.type]} 与 ${PORT_TYPE_NAME[portB.type]} 不兼容，无法连接。`;
  if (portA.type === 'airExhaust') return '排气口应通向大气，不能作为供气口连接。';
  if (portA.type === 'data') {
    const interfaceA = dataInterface(portA);
    const interfaceB = dataInterface(portB);
    if (interfaceA && interfaceB && interfaceA !== interfaceB) return `${interfaceA} 与 ${interfaceB} 数据接口不兼容。`;
  }
  return null;
}

/** Basic diagram checks only; does not infer voltage, device current, or unseen upstream protection. */
export function wireEngineeringIssues(wire: Wire, parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>): string[] {
  const issue = connectionIssue(wire.a, wire.b, parts, defs, false);
  const issues = issue ? [issue] : [];
  if (wire.awg !== undefined && !WIRE_GAUGES.includes(wire.awg)) issues.push(`线规 ${wire.awg} AWG 无效。`);
  if (issue) return issues;
  const rule = wireGaugeRule(wire, parts, defs);
  if (wire.awg === undefined && wire.assembly !== 'jumper' && rule.allowed.length) issues.push('线规未设置。');
  else if (wire.awg !== undefined && WIRE_GAUGES.includes(wire.awg) && rule.allowed.length && !rule.allowed.includes(wire.awg)) {
    issues.push(`${wire.awg} AWG 不符合「${rule.label}」的线规范围（${rule.allowed.join(' / ')} AWG）。`);
  }
  for (const end of [wire.a, wire.b]) {
    const { part, def, port } = wireEndContext(end, parts, defs);
    if (!part || !def?.fuseChannels || !port) continue;
    const match = port.id.match(/^ch(\d+)[+-]$/);
    if (!match) continue;
    const channel = Number(match[1]);
    const rating = part.fuses?.[channel];
    const name = `${part.customName || def.name} CH ${channel}`;
    if (rating === undefined) issues.push(`${name} 未设置上游保险丝 / 断路器，线规需在配置保护规格后确认。`);
    else if (!FUSE_RATINGS.includes(rating) || !allowedFuseRatings(def, channel).includes(rating)) {
      issues.push(`${name} 的 ${rating} A 保护规格无效或不符合槽位限制。`);
    }
  }
  return issues;
}

/** The first wire that leaves the battery's positive post for anything but the main breaker. */
export function breakerBypass(wires: Wire[], parts: PlacedPart[]): Wire | undefined {
  const partId = new Map(parts.map((part) => [part.uid, part.partId]));
  return wires.find((wire) => [[wire.a, wire.b], [wire.b, wire.a]].some(([from, to]) =>
    partId.get(from.uid) === 'battery12v' && from.portId === 'positive' && partId.get(to.uid) !== 'breaker120'));
}

export function connectWireEnds(wires: Wire[], from: WireEnd, to: WireEnd, parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>, color: string) {
  if (connectionIssue(from, to, parts, defs)) return wires;
  const { a, b, portA, portB } = connectionPorts(from, to, parts, defs, true);
  if (!a.def || !b.def || !portA || !portB) return wires;
  if (portA.type === 'air' && wires.some(w => [w.a, w.b].some(e =>
    (e.uid === from.uid && e.portId === from.portId) || (e.uid === to.uid && e.portId === to.portId)))) return wires;
  const pairA = pairedCablePort(a.def, portA.id);
  const pairB = pairedCablePort(b.def, portB.id);
  const connections = [[portA, portB]];
  if (portA.type === portB.type && pairA && pairB && pairA.type === pairB.type) connections.push([pairA, pairB]);
  const next = [...wires];
  const sameEnd = (a: WireEnd, b: WireEnd) => a.uid === b.uid && a.portId === b.portId;
  for (const [left, right] of connections) {
    const a = { ...from, portId: left.id };
    const b = { ...to, portId: right.id };
    if (next.some((wire) => (sameEnd(wire.a, a) && sameEnd(wire.b, b)) || (sameEnd(wire.a, b) && sameEnd(wire.b, a)))) continue;
    const jumper = left.type === 'data' && right.type === 'data';
    const wire: Wire = {
      id: uid(), a, b, color: left.type === right.type ? PORT_TYPE_COLOR[left.type] : color,
      ...(left.type === 'air' ? { tubeOdMm: 6.35, cornerRadius: 18 } : {}),
      assembly: jumper ? 'jumper' : 'field',
      terminalA: jumper ? defaultTerminalForPort(left) : undefined,
      terminalB: jumper ? defaultTerminalForPort(right) : undefined,
    };
    wire.awg = wireGaugeRule(wire, parts, defs).recommended;
    next.push(wire);
  }
  return next.length === wires.length ? wires : next;
}

/** 兼容临时导线等只需要 SVG path 的调用。 */
export function wirePath(p1: WorldPort, p2: WorldPort, lane = 0): string {
  return wireRoute(p1, p2, lane).path;
}

export function wireBundleRange(wire: Pick<Wire, 'bundleStart' | 'bundleEnd'>) {
  const start = Math.max(0, Math.min(Number.isFinite(wire.bundleStart) ? wire.bundleStart! : 0.18, 0.9));
  const end = Math.min(1, Math.max(Number.isFinite(wire.bundleEnd) ? wire.bundleEnd! : 0.82, start + 0.1));
  return { start, end };
}

export function routeLength(points: RoutePoint[]) {
  return points.reduce((sum, point, index) => index === 0 ? sum
    : sum + Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y), 0);
}

export function pointAlongRoute(points: RoutePoint[], distance: number): WorldPort {
  let remaining = Math.max(0, distance);
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 0.0001) continue;
    if (remaining < length || index === points.length - 1) {
      const t = Math.min(1, remaining / length);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
        nx: (b.x - a.x) / length, ny: (b.y - a.y) / length };
    }
    remaining -= length;
  }
  return { ...(points.at(-1) ?? { x: 0, y: 0 }), nx: 1, ny: 0 };
}

export function sliceRoute(points: RoutePoint[], start: number, end: number): RoutePoint[] {
  const result: RoutePoint[] = [pointAlongRoute(points, start)];
  let distance = 0;
  for (let index = 1; index < points.length; index += 1) {
    distance += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
    if (distance > start && distance < end) result.push(points[index]);
  }
  result.push(pointAlongRoute(points, end));
  return result;
}

export function projectOntoRoute(points: RoutePoint[], point: RoutePoint) {
  let distance = 0;
  let best = { distance: Infinity, along: 0, point: points[0] ?? point };
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.0001) continue;
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (length * length)));
    const projected = { x: a.x + t * dx, y: a.y + t * dy };
    const gap = Math.hypot(point.x - projected.x, point.y - projected.y);
    if (gap < best.distance) best = { distance: gap, along: distance + t * length, point: projected };
    distance += length;
  }
  return best;
}

export interface WireGeometry {
  vertices?: RoutePoint[];
  path: string;
  visiblePaths: string[];
  visiblePoints: RoutePoint[][];
  points: RoutePoint[];
  control: RoutePoint;
  editorWire: Wire;
}

export interface BundleGeometry {
  key: string;
  style: Exclude<WireRoutingStyle, 'standard'>;
  wireIds: string[];
  path: string;
  points: RoutePoint[];
  startPoint: WorldPort;
  endPoint: WorldPort;
  labelPoint: RoutePoint;
}

export function inlineConnectorAnchor(points: RoutePoint[], point: RoutePoint, clearance: number = INLINE_CONNECTOR_STYLES.terminal2x2.clearance) {
  const compact = compactRoute(points);
  let along = 0;
  let best: { distance: number; along: number; point: RoutePoint } | null = null;
  for (let index = 1; index < compact.length; index++) {
    const a = compact[index - 1];
    const b = compact[index];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length >= clearance * 2) {
      const nx = (b.x - a.x) / length;
      const ny = (b.y - a.y) / length;
      const start = { x: a.x + nx * clearance, y: a.y + ny * clearance };
      const end = { x: b.x - nx * clearance, y: b.y - ny * clearance };
      const projection = length === clearance * 2
        ? { distance: Math.hypot(point.x - start.x, point.y - start.y), along: 0, point: start }
        : projectOntoRoute([start, end], point);
      if (!best || projection.distance < best.distance) best = { ...projection, along: along + clearance + projection.along };
    }
    along += length;
  }
  return best;
}

export function inlineConnectorPosition(wire: Wire, route: WireGeometry, point: RoutePoint, getPort: (end: WireEnd) => WorldPort | null, clearance: number = INLINE_CONNECTOR_STYLES.terminal2x2.clearance) {
  const length = routeLength(route.points);
  const anchor = inlineConnectorAnchor(route.points, point, clearance);
  if (!anchor || length < 0.0001) return null;
  const a = getPort(wire.a);
  const b = getPort(wire.b);
  const reverse = a && b && wireEndsReversed(a, b, route.points[0], route.points.at(-1)!);
  const fraction = anchor.along / length;
  return Math.max(0, Math.min(1, reverse ? 1 - fraction : fraction));
}

export function inlineConnectorLocation(wire: Wire, connector: InlineConnector, route: WireGeometry, getPort: (end: WireEnd) => WorldPort | null,
  clearance: number = INLINE_CONNECTOR_STYLES[connector.kind ?? 'terminal2x2'].clearance) {
  const length = routeLength(route.points);
  const a = getPort(wire.a);
  const b = getPort(wire.b);
  const reverse = a && b && wireEndsReversed(a, b, route.points[0], route.points.at(-1)!);
  const desiredDistance = (reverse ? 1 - connector.position : connector.position) * length;
  const anchor = inlineConnectorAnchor(route.points, pointAlongRoute(route.points, desiredDistance), clearance);
  const distance = anchor?.along ?? desiredDistance;
  const point = pointAlongRoute(route.points, distance);
  const start = routeLength(route.visiblePoints[0] ?? []);
  const end = length - routeLength(route.visiblePoints[1] ?? []);
  const covered = route.visiblePoints.length === 2 && distance > start + 0.001 && distance < end - 0.001;
  return { ...point, covered, fits: Boolean(anchor), angle: Math.atan2(point.ny, point.nx) * 180 / Math.PI };
}

export function wireEndsReversed(a: RoutePoint, b: RoutePoint, referenceA: RoutePoint, referenceB: RoutePoint) {
  const gap = (left: RoutePoint, right: RoutePoint) => Math.hypot(left.x - right.x, left.y - right.y);
  return gap(a, referenceB) + gap(b, referenceA) < gap(a, referenceA) + gap(b, referenceB);
}

export function wireWaypoints(wire: Wire) {
  return [...(wire.bundleLeadIn ?? []), ...(wire.waypoints ?? []), ...(wire.bundleLeadOut ?? [])];
}

/** Trunk points are shared; lead points belong to the individual cable. */
export function updateWireWaypoints(wires: Wire[], wireId: string, update: (points: WireWaypoint[]) => WireWaypoint[],
  cables: ReadonlyMap<string, Wire[]> = new Map(), newPointField: 'waypoints' | 'bundleLeadIn' | 'bundleLeadOut' = 'waypoints') {
  const target = wires.find(w => w.id === wireId);
  if (!target) return wires;
  const before = new Set(target.bundleLeadIn?.map(p=>p.id));
  const after = new Set(target.bundleLeadOut?.map(p=>p.id));
  const existing = new Set(wireWaypoints(target).map(p=>p.id));
  const next = update(wireWaypoints(target));
  for (const p of next) if (!existing.has(p.id)) {
    if (newPointField === 'bundleLeadIn') before.add(p.id);
    if (newPointField === 'bundleLeadOut') after.add(p.id);
  }
  const fields = {
    bundleLeadIn: next.filter(p=>before.has(p.id)),
    bundleLeadOut: next.filter(p=>after.has(p.id)),
    waypoints: next.filter(p=>!before.has(p.id) && !after.has(p.id)),
  };
  const changed = (field: keyof typeof fields) => JSON.stringify(target[field] ?? []) !== JSON.stringify(fields[field]);
  const cableIds = new Set((cables.get(wireId) ?? [target]).map(w=>w.id));
  return wires.map(w => {
    const sameCable = cableIds.has(w.id);
    const sameTrunk = sameCable || Boolean(target.bundleId && w.bundleId === target.bundleId);
    const patch: Partial<Wire> = {};
    if (sameCable) for (const field of ['bundleLeadIn','bundleLeadOut'] as const) if(changed(field)) patch[field]=fields[field];
    if (sameTrunk && changed('waypoints')) { patch.waypoints=fields.waypoints; patch.control=undefined; }
    return Object.keys(patch).length ? {...w,...patch} : w;
  });
}

export function sampleRoundedRoute(input: RoutePoint[], radius = 8) {
  const points = compactRoute(input);
  if (points.length < 2) return points;
  const samples: RoutePoint[] = [points[0]];
  const lineTo = (to: RoutePoint) => {
    const from = samples.at(-1)!;
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
    for (let i = 1; i <= count; i++) samples.push({ x: from.x + (to.x - from.x) * i / count, y: from.y + (to.y - from.y) * i / count });
  };
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    const incoming = Math.hypot(b.x - a.x, b.y - a.y);
    const outgoing = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.max(0, Math.min(b.cornerRadius ?? radius, incoming / 2, outgoing / 2));
    const before = { x: b.x + (a.x - b.x) * r / incoming, y: b.y + (a.y - b.y) * r / incoming };
    const after = { x: b.x + (c.x - b.x) * r / outgoing, y: b.y + (c.y - b.y) * r / outgoing };
    lineTo(before);
    const count = Math.max(4, Math.ceil(r * 2));
    for (let step = 1; step <= count; step++) {
      const t = step / count;
      samples.push({ x: (1 - t) ** 2 * before.x + 2 * (1 - t) * t * b.x + t * t * after.x,
        y: (1 - t) ** 2 * before.y + 2 * (1 - t) * t * b.y + t * t * after.y });
    }
  }
  lineTo(points.at(-1)!);
  return samples;
}

/** Free and smooth routes keep guides where the user puts them; no grid snapping or auto elbows. */
export const isFreeRoute = (wire?: Pick<Wire, 'pathMode'>) => wire?.pathMode === 'free' || wire?.pathMode === 'smooth';

/**
 * Cubic spline through the guides. The ends leave along the port normals, so tubes
 * come straight out of a fitting before bending, as in the FIRST pneumatics manual.
 */
export function smoothWireRoute(a: WorldPort, b: WorldPort, guides: RoutePoint[], tension = 1) {
  const knots: RoutePoint[] = [a, ...guides, b].filter((point, index, all) =>
    index === 0 || Math.hypot(point.x - all[index - 1].x, point.y - all[index - 1].y) > 0.01);
  if (knots.length < 2) return { points: [a, b], vertices: [a, b], path: `M ${a.x} ${a.y} L ${b.x} ${b.y}` };
  const span = (i: number) => Math.hypot(knots[i + 1].x - knots[i].x, knots[i + 1].y - knots[i].y);
  const tangents = knots.map((_, i) => {
    if (i === 0) return { x: a.nx * span(0) * tension, y: a.ny * span(0) * tension };
    if (i === knots.length - 1) return { x: -b.nx * span(i - 1) * tension, y: -b.ny * span(i - 1) * tension };
    const prev = knots[i - 1];
    const next = knots[i + 1];
    return { x: (next.x - prev.x) / 2, y: (next.y - prev.y) / 2 };
  });
  let path = `M ${knots[0].x} ${knots[0].y}`;
  const points: RoutePoint[] = [{ x: knots[0].x, y: knots[0].y }];
  for (let i = 0; i < knots.length - 1; i++) {
    const p0 = knots[i];
    const p3 = knots[i + 1];
    const c1 = { x: p0.x + tangents[i].x / 3, y: p0.y + tangents[i].y / 3 };
    const c2 = { x: p3.x - tangents[i + 1].x / 3, y: p3.y - tangents[i + 1].y / 3 };
    path += ` C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p3.x} ${p3.y}`;
    const count = Math.max(4, Math.ceil(span(i) / 3));
    for (let step = 1; step <= count; step++) {
      const t = step / count;
      const u = 1 - t;
      points.push({
        x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y,
      });
    }
  }
  return { points, vertices: knots.map(({ x, y }) => ({ x, y })), path };
}

/** Explicit guides are world-space anchors; free routes never insert elbows. */
const cardinalPort = (port: WorldPort): WorldPort => Math.abs(port.nx) > Math.abs(port.ny)
  ? { ...port, nx: Math.sign(port.nx), ny: 0 } : { ...port, nx: 0, ny: Math.sign(port.ny) || 1 };
/** Shortest straight run kept out of a port before the first bend, in mm. */
export const ORTHOGONAL_STUB = 12;

/**
 * Orthogonal polyline through explicit corners: every bend is 90°. Corner pairs that are not lined
 * up get one elbow — leaving a port along its normal, arriving along the far port's normal, and
 * otherwise turning from the previous leg — so the route never bends at an angle.
 */
export function orthogonalCornerRoute(a: WorldPort, b: WorldPort, corners: RoutePoint[]): RoutePoint[] {
  const start = cardinalPort(a);
  const end = cardinalPort(b);
  const points: RoutePoint[] = [{ x: a.x, y: a.y }];
  const targets = [...corners.map(({ x, y }) => ({ x, y })), { x: b.x, y: b.y }];
  let current = points[0];
  let horizontal = start.nx !== 0;
  targets.forEach((target, index) => {
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    if (Math.abs(dx) > 0.01 && Math.abs(dy) > 0.01) {
      const last = index === targets.length - 1;
      const firstLegHorizontal = last ? end.nx === 0 : index === 0 ? start.nx !== 0 : !horizontal;
      points.push(firstLegHorizontal ? { x: target.x, y: current.y } : { x: current.x, y: target.y });
      horizontal = !firstLegHorizontal;
    } else if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
      horizontal = Math.abs(dx) > Math.abs(dy);
    }
    points.push(target);
    current = target;
  });
  return compactRoute(points);
}

/** Interior bends of a route, i.e. the corners that reproduce it in orthogonalCornerRoute. */
export function routeCorners(points: RoutePoint[]): RoutePoint[] {
  return compactRoute(points).slice(1, -1).map(({ x, y }) => ({ x, y }));
}

/**
 * Corners after one end's port moved by (dx, dy): the first corner slides with the port across its
 * leg so that leg stays straight, and is pushed ahead (with its neighbour) only when the port would
 * otherwise pass it. Everything further along the route stays where the user left it.
 */
export function followOrthogonalEnd<T extends RoutePoint & { locked?: boolean }>(corners: T[], port: WorldPort, dx: number, dy: number,
  end: 'a' | 'b'): T[] {
  const list = corners.map((corner) => ({ ...corner }));
  if (!list.length) return list;
  const first = end === 'a' ? 0 : list.length - 1;
  const next = end === 'a' ? 1 : list.length - 2;
  const corner = list[first];
  if (corner.locked) return list;
  const normal = cardinalPort(port);
  const moved = { x: port.x + dx, y: port.y + dy };
  if (normal.nx !== 0) {
    corner.y += dy;
    if ((corner.x - moved.x) * normal.nx < ORTHOGONAL_STUB) {
      const x = moved.x + normal.nx * ORTHOGONAL_STUB;
      if (list[next] && !list[next].locked && Math.abs(list[next].x - corner.x) < 0.01) list[next].x = x;
      corner.x = x;
    }
  } else {
    corner.x += dx;
    if ((corner.y - moved.y) * normal.ny < ORTHOGONAL_STUB) {
      const y = moved.y + normal.ny * ORTHOGONAL_STUB;
      if (list[next] && !list[next].locked && Math.abs(list[next].y - corner.y) < 0.01) list[next].y = y;
      corner.y = y;
    }
  }
  return list;
}

/**
 * Corners after sliding one segment of an orthogonal route sideways by `offset` (mm, along the
 * segment's normal). Segments touching a port keep a short stub at the port and gain a jog.
 */
export function dragOrthogonalSegment(route: RoutePoint[], index: number, offset: number): RoutePoint[] {
  const points = compactRoute(route).map(({ x, y }) => ({ x, y }));
  const last = points.length - 1;
  if (index < 0 || index >= last) return routeCorners(points);
  const a = points[index];
  const b = points[index + 1];
  const horizontal = Math.abs(a.y - b.y) < 0.01;
  const shift = (point: RoutePoint) => horizontal ? { x: point.x, y: point.y + offset } : { x: point.x + offset, y: point.y };
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const stub = Math.min(ORTHOGONAL_STUB, length / 3);
  const toward = (from: RoutePoint, to: RoutePoint) => ({ x: from.x + (to.x - from.x) / length * stub, y: from.y + (to.y - from.y) / length * stub });
  const head = index === 0 ? [points[0], toward(a, b), shift(toward(a, b))] : [...points.slice(0, index), shift(a)];
  const tail = index + 1 === last ? [shift(toward(b, a)), toward(b, a), points[last]] : [shift(b), ...points.slice(index + 2)];
  return routeCorners([...head, ...tail]);
}

/** Move one corner; the neighbours sharing its horizontal / vertical legs follow so bends stay 90°. */
export function moveOrthogonalCorner<T extends RoutePoint & { id: string; locked?: boolean }>(corners: T[], id: string, point: RoutePoint): T[] {
  const index = corners.findIndex((corner) => corner.id === id);
  if (index < 0 || corners[index].locked) return corners;
  const old = corners[index];
  return corners.map((corner, i) => {
    if (i === index) return { ...corner, x: point.x, y: point.y };
    if (Math.abs(i - index) !== 1 || corner.locked) return corner;
    if (Math.abs(corner.y - old.y) < 0.01) return { ...corner, y: point.y };
    if (Math.abs(corner.x - old.x) < 0.01) return { ...corner, x: point.x };
    return corner;
  });
}

/** Orthogonal wires whose only waypoints are guides are routed as explicit 90° polylines. */
export const usesOrthogonalCorners = (wire: Wire) => !isFreeRoute(wire)
  && Boolean(wire.waypoints?.length) && wire.waypoints!.every((point) => point.kind === 'guide');

export function editableWireRoute(wire: Wire, a: WorldPort, b: WorldPort, lane = 0) {
  if (wire.pathMode === 'smooth') {
    const route = smoothWireRoute(a, b, wire.waypoints?.length ? wire.waypoints : wire.control ? [wire.control] : []);
    return { ...route, control: pointAlongRoute(route.points, routeLength(route.points) / 2) };
  }
  const route = wire.pathMode === 'free'
    ? (() => {
        const points = [a, ...(wire.waypoints?.length ? wire.waypoints : wire.control ? [wire.control] : []), b];
        return { points, control: pointAlongRoute(points, routeLength(points) / 2) };
      })()
    : usesOrthogonalCorners(wire)
      ? (() => {
          const points = orthogonalCornerRoute(a, b, wire.waypoints!);
          return { points, control: pointAlongRoute(points, routeLength(points) / 2) };
        })()
      : wireRoute(a, b, lane, wire.control, wire.waypoints);
  return { ...route, path: roundedOrthogonalPath(route.points, wire.cornerRadius ?? 8) };
}

function bundleRoute(wire: Wire, a: WorldPort, b: WorldPort) {
  const inward = (port: WorldPort): WorldPort => ({ ...port, nx: -port.nx, ny: -port.ny });
  if (wire.bundleEndpoints) {
    return {
      ...editableWireRoute(wire, inward(wire.bundleEndpoints.entry), inward(wire.bundleEndpoints.exit)),
      before: wire.bundleLeadIn, inside: wire.waypoints, after: wire.bundleLeadOut,
    };
  }
  // Old files used percentages. Resolve them once when materializing the ports.
  const spine = editableWireRoute(wire, a, b);
  const length = routeLength(spine.points);
  const { start, end } = wireBundleRange(wire);
  const before = wire.waypoints?.filter((point) => projectOntoRoute(spine.points, point).along < length * start);
  const after = wire.waypoints?.filter((point) => projectOntoRoute(spine.points, point).along > length * end);
  const inside = wire.waypoints?.filter((point) => !before?.includes(point) && !after?.includes(point));
  return { ...spine, points: sliceRoute(spine.points, length * start, length * end), before, inside, after };
}

/** Jacket mouths are fan-out junctions, not direction-locked device sockets. */
export function bundleLeadRoute(junction: WorldPort, device: WorldPort, lane = 0, waypoints?: WireWaypoint[]) {
  const directions = [[junction.nx, junction.ny], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const candidates = directions
    // Do not send a lead back into the jacket along its own centerline.
    .filter(([nx, ny]) => nx * junction.nx + ny * junction.ny >= -0.1)
    .map(([nx, ny]) => {
      const gap = nx ? device.x - junction.x : device.y - junction.y;
      const offset = Math.sign(gap) * Math.max(-Math.abs(gap) / 4, Math.min(Math.abs(gap) / 4, lane));
      return wireRoute({ ...junction, nx, ny }, device, offset, undefined, waypoints);
    });
  const cost = (route: ReturnType<typeof wireRoute>) => routeLength(route.points) + Math.max(0, compactRoute(route.points).length - 2) * 16;
  let best = candidates[0];
  let lowestCost = cost(best);
  for (const candidate of candidates.slice(1)) {
    const candidateCost = cost(candidate);
    if (candidateCost < lowestCost) { best = candidate; lowestCost = candidateCost; }
  }
  return best;
}

/** One source of geometry for rendering, picking, and shared route editing. */
export function buildWireGeometry(
  wires: Wire[],
  getPort: (end: WireEnd) => WorldPort | null,
  getLane: (wire: Wire) => number = () => 0,
  cables: ReadonlyMap<string, Wire[]> = new Map(),
) {
  const routes = new Map<string, WireGeometry>();
  const groups = new Map<string, Array<{ wire: Wire; a: WorldPort; b: WorldPort }>>();
  for (const wire of wires) {
    const a = cableRouteEnd(wire, 'a', cables, getPort);
    const b = cableRouteEnd(wire, 'b', cables, getPort);
    if (!a || !b) continue;
    if (wire.routingStyle && wire.routingStyle !== 'standard') {
      const key = `${wire.routingStyle}:${wire.bundleId ?? `wire:${wire.id}`}`;
      const group = groups.get(key) ?? [];
      group.push({ wire, a, b });
      groups.set(key, group);
    } else {
      // Paired conductors share their primary wire's final geometry below.
      if (cables.has(wire.id) && cables.get(wire.id)![0].id !== wire.id) continue;
      const route = editableWireRoute(wire, a, b, getLane(wire));
      routes.set(wire.id, { ...route, visiblePaths: [route.path], visiblePoints: [route.points], editorWire: wire });
    }
  }
  const bundles: BundleGeometry[] = [];
  for (const [key, items] of groups) {
    // Array reordering must not change which wire defines the shared spine.
    items.sort((a, b) => compareWireEditors(a.wire, b.wire, cables));
    const representative = items[0];
    const { wire, a, b } = representative;
    const spine = bundleRoute(wire, a, b);
    const { before, after } = spine;
    const inward = (port: WorldPort): WorldPort => ({ ...port, nx: -port.nx || 0, ny: -port.ny || 0 });
    const trunk = spine.points;
    // Endpoint normals follow the jacket itself, including when its end is
    // exactly at a bend in the original full-length route.
    const start = pointAlongRoute(trunk, 0);
    const end = pointAlongRoute(trunk, routeLength(trunk));
    const path = roundedOrthogonalPath(trunk, wire.cornerRadius ?? 8);
    const oriented = items.map((item) => {
      const reversed = item.wire.bundleReversed ?? wireEndsReversed(item.a, item.b, a, b);
      return { ...item, from: reversed ? item.b : item.a, to: reversed ? item.a : item.b };
    });
    const fanoutLanes = (junction: WorldPort, side: 'from' | 'to') => {
      const branches = oriented.filter((item) => !cables.has(item.wire.id) || cables.get(item.wire.id)![0].id === item.wire.id);
      // Farther devices use the inner rail, so nearer branches do not cross them.
      branches.sort((a, b) => Math.hypot(b[side].x - junction.x, b[side].y - junction.y)
        - Math.hypot(a[side].x - junction.x, a[side].y - junction.y) || a.wire.id.localeCompare(b.wire.id));
      return new Map(branches.map((item, index) => [item.wire.id, (index - (branches.length - 1) / 2) * 10]));
    };
    const entryLanes = fanoutLanes(start, 'from');
    const exitLanes = fanoutLanes(end, 'to');
    oriented.forEach((item) => {
      if (cables.has(item.wire.id) && cables.get(item.wire.id)![0].id !== item.wire.id) return;
      const { from, to } = item;
      const entry = { ...start, nx: -start.nx, ny: -start.ny };
      const cableId = cables.get(item.wire.id)?.[0].id ?? item.wire.id;
      const memberBefore = item.wire.bundleEndpoints ? item.wire.bundleLeadIn : before;
      const memberAfter = item.wire.bundleEndpoints ? item.wire.bundleLeadOut : after;
      const leadIn = wire.pathMode === 'smooth'
        ? smoothWireRoute(from, entry, memberBefore ?? []).points
        : isFreeRoute(wire)
        ? [from, ...(memberBefore ?? []), entry]
        : bundleLeadRoute(entry, from, entryLanes.get(cableId) ?? getLane(item.wire), memberBefore?.slice().reverse()).points.slice().reverse();
      const leadOut = wire.pathMode === 'smooth'
        ? smoothWireRoute(end, to, memberAfter ?? []).points
        : isFreeRoute(wire)
        ? [end, ...(memberAfter ?? []), to]
        : bundleLeadRoute(end, to, exitLanes.get(cableId) ?? getLane(item.wire), memberAfter).points;
      const visiblePoints = [leadIn, leadOut];
      const visiblePaths = visiblePoints.map((points) => roundedOrthogonalPath(points, wire.cornerRadius ?? 8));
      routes.set(item.wire.id, {
        path: [...visiblePaths, path].join(' '), visiblePaths, visiblePoints,
        points: [...leadIn.slice(0,-1), {...entry,cornerRadius:0}, ...trunk.slice(1,-1), {...end,cornerRadius:0}, ...leadOut.slice(1)], control: spine.control, editorWire: wire,
      });
    });
    bundles.push({ key, style: wire.routingStyle as BundleGeometry['style'], wireIds: items.map((item) => item.wire.id),
      path, points: trunk, startPoint: inward(start), endPoint: end,
      labelPoint: pointAlongRoute(trunk, routeLength(trunk) / 2) });
  }
  for (const [id, cable] of cables) {
    const route = routes.get(cable[0].id);
    if (route) routes.set(id, route);
  }
  // Explicit rounding shares its sampled centerline with hit testing, BOM and inline connectors.
  const sampled = new Set<WireGeometry>();
  for (const route of routes.values()) {
    if (sampled.has(route) || route.editorWire.cornerRadius === undefined || route.vertices) continue;
    sampled.add(route);
    route.vertices = route.points;
    if (route.editorWire.cornerRadius > 0) route.points = sampleRoundedRoute(route.points, route.editorWire.cornerRadius);
  }
  for (const bundle of bundles) {
    const editor = routes.get(bundle.wireIds[0])?.editorWire;
    const radius = editor?.pathMode === 'smooth' ? undefined : editor?.cornerRadius;
    if (radius !== undefined && radius > 0) bundle.points = sampleRoundedRoute(bundle.points, radius);
  }
  return { routes, bundles };
}

/** Freeze the full drawn centerline before removing its jacket. */
export function detachWireBundle(wire: Wire, route: WireGeometry): Wire {
  const points = [...(route.vertices ?? route.points)];
  if (wire.bundleReversed) points.reverse();
  const guides = wireWaypoints(wire);
  const used = new Set<string>();
  const waypoints = points.slice(1,-1).filter((p,i,all)=>i === 0 || Math.hypot(p.x-all[i-1].x,p.y-all[i-1].y)>0.01).map(p => {
    const original = guides.find(g => !used.has(g.id) && Math.hypot(g.x-p.x,g.y-p.y)<0.01);
    if (original) { used.add(original.id); return {...original}; }
    return {id:uid(),x:p.x,y:p.y,kind:'guide' as const, ...(p.cornerRadius === undefined ? {} : {cornerRadius:p.cornerRadius})};
  });
  for (const guide of guides) if (!used.has(guide.id)) {
    const along = projectOntoRoute(points, guide).along;
    const index = waypoints.findIndex(p=>projectOntoRoute(points,p).along > along);
    waypoints.splice(index < 0 ? waypoints.length : index, 0, {...guide});
  }
  return {...wire,routingStyle:undefined,bundleId:undefined,bundleStart:undefined,bundleEnd:undefined,
    bundleEndpoints:undefined,bundleReversed:undefined,bundleLeadIn:undefined,bundleLeadOut:undefined,
    control:undefined,pathMode:'free',waypoints};
}

export function anchorWireBundles(wires: Wire[], parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>) {
  if (!wires.some((wire) => wire.routingStyle && wire.routingStyle !== 'standard'
    && (!wire.bundleEndpoints || wire.bundleReversed === undefined))) return wires;
  const getPort = (end: WireEnd) => {
    const part = parts.find((part) => part.uid === end.uid);
    const def = part && defs.get(part.partId);
    const port = def?.ports.find((port) => port.id === end.portId);
    return part && def && port ? portWorld(part, def, cablePort(def, port)) : null;
  };
  const cables = pairedWireGroups(wires, parts, defs);
  const layout = buildWireGeometry(wires, getPort, () => 0, cables);
  const updates = new Map<string, Partial<Wire>>();
  for (const bundle of layout.bundles) {
    if (bundle.wireIds.every((id) => {
      const wire = wires.find((wire) => wire.id === id)!;
      return wire.bundleEndpoints && wire.bundleReversed !== undefined;
    })) continue;
    const editor = layout.routes.get(bundle.wireIds[0])!.editorWire;
    const a = cableRouteEnd(editor, editor.bundleReversed ? 'b' : 'a', cables, getPort)!;
    const b = cableRouteEnd(editor, editor.bundleReversed ? 'a' : 'b', cables, getPort)!;
    const route = bundleRoute(editor, a, b);
    for (const id of bundle.wireIds) {
      const wire = wires.find((wire) => wire.id === id)!;
      updates.set(id, {
        bundleEndpoints: { entry: bundle.startPoint, exit: bundle.endPoint },
        bundleReversed: wire.bundleReversed ?? wireEndsReversed(getPort(wire.a)!, getPort(wire.b)!, a, b),
        bundleStart: undefined, bundleEnd: undefined,
        bundleLeadIn: route.before, bundleLeadOut: route.after, waypoints: route.inside,
        control: editor.bundleEndpoints ? editor.control : undefined,
      });
    }
  }
  return wires.map((wire) => updates.has(wire.id) ? { ...wire, ...updates.get(wire.id) } : wire);
}

/**
 * Moving parts by (dx, dy): wires with both ends moving translate as before. An orthogonal wire with
 * one moving end first freezes its current auto route into corners — so it can no longer jump to a
 * different detour mid-drag — and then only the corners next to the moving port follow it. If that
 * would fold the route back on itself, it is re-routed once and frozen again.
 */
export function followMovedParts(wires: Wire[], parts: PlacedPart[], defs: ReadonlyMap<string, PartDef>,
  movedUids: Set<string>, dx: number, dy: number): Wire[] {
  const translated = translateWireRoutes(wires, movedUids, dx, dy);
  const byUid = new Map(parts.map((part) => [part.uid, part]));
  const portDef = (end: WireEnd) => defs.get(byUid.get(end.uid)?.partId ?? '')?.ports.find((port) => port.id === end.portId);
  const resolve = (end: WireEnd) => {
    const part = byUid.get(end.uid);
    const def = part && defs.get(part.partId);
    const port = portDef(end);
    return part && def && port ? portWorld(part, def, cablePort(def, port)) : null;
  };
  const cables = pairedWireGroups(wires, parts, defs);
  const lane = (wire: Wire) => wireRoutingLane(wire, cables, portDef);
  let layout: ReturnType<typeof buildWireGeometry> | undefined;
  return translated.map((wire, index) => {
    const aMoved = movedUids.has(wire.a.uid);
    if (aMoved === movedUids.has(wire.b.uid)) return wire;
    if (isFreeRoute(wire) || wire.bundleId || (wire.routingStyle && wire.routingStyle !== 'standard')
      || wire.waypoints?.some((point) => point.kind !== 'guide')) return wire;
    const a = cableRouteEnd(wire, 'a', cables, resolve);
    const b = cableRouteEnd(wire, 'b', cables, resolve);
    if (!a || !b) return wire;
    let corners: WireWaypoint[] = wire.waypoints?.length ? wire.waypoints : [];
    if (!corners.length) {
      layout ??= buildWireGeometry(wires, resolve, lane, cables);
      const route = layout.routes.get(wires[index].id);
      corners = routeCorners(route?.vertices ?? route?.points ?? []).map((point) => ({ ...point, id: uid(), kind: 'guide' as const }));
    }
    corners = followOrthogonalEnd(corners, aMoved ? a : b, dx, dy, aMoved ? 'a' : 'b');
    const movedA = aMoved ? { ...a, x: a.x + dx, y: a.y + dy } : a;
    const movedB = aMoved ? b : { ...b, x: b.x + dx, y: b.y + dy };
    if (!isSimpleRoute(orthogonalCornerRoute(movedA, movedB, corners))) {
      corners = routeCorners(wireRoute(movedA, movedB, lane(wire)).points).map((point) => ({ ...point, id: uid(), kind: 'guide' as const }));
    }
    return { ...wire, control: undefined, waypoints: corners };
  });
}

export function translateWireRoutes(wires: Wire[], movedUids: Set<string>, dx: number, dy: number): Wire[] {
  const fixedBundles = new Set(wires.filter((wire) => wire.bundleId
    && (!movedUids.has(wire.a.uid) || !movedUids.has(wire.b.uid))).map((wire) => wire.bundleId));
  return wires.map((wire) => {
    if (wire.bundleEndpoints && wire.routingStyle && wire.routingStyle !== 'standard') return wire;
    if (!movedUids.has(wire.a.uid) || !movedUids.has(wire.b.uid) || fixedBundles.has(wire.bundleId)) return wire;
    return { ...wire,
      bundleEndpoints: wire.bundleEndpoints ? {
        entry: { ...wire.bundleEndpoints.entry, x: wire.bundleEndpoints.entry.x + dx, y: wire.bundleEndpoints.entry.y + dy },
        exit: { ...wire.bundleEndpoints.exit, x: wire.bundleEndpoints.exit.x + dx, y: wire.bundleEndpoints.exit.y + dy },
      } : undefined,
      control: wire.control ? { x: wire.control.x + dx, y: wire.control.y + dy } : undefined,
      waypoints: wire.waypoints?.map((point) => point.locked ? point : ({ ...point, x: point.x + dx, y: point.y + dy })),
    };
  });
}
