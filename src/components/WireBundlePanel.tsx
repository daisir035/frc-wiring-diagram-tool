import WireCard, { RoutingRows } from './WireCard';
import type { Wire, WireRoutingStyle } from '../lib/wiring';

export default function WireBundlePanel({ pathMode, cornerRadius, onGeometryChange, wireCount, value, onChange, onClose }: {
  pathMode?: Wire['pathMode'];
  cornerRadius?: number;
  onGeometryChange: (changes: Partial<Wire>) => void;
  wireCount: number;
  value?: WireRoutingStyle;
  onChange: (value: WireRoutingStyle) => void;
  onClose: () => void;
}) {
  return (
    <WireCard label="线束属性" onClose={onClose}
      heading={<span className="text-[13px] font-semibold text-slate-800">已选 {wireCount} 根导线</span>}
      more={<RoutingRows wire={{ pathMode, cornerRadius }} routingStyle={value} onChange={onGeometryChange} onRoutingStyleChange={onChange} />} />
  );
}
