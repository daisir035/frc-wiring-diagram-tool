import type { PartDef, PlacedPart, Wire } from '../lib/wiring';
import { cablePort } from '../lib/wiring';

interface EndpointsProps {
  wire: Wire;
  parts: PlacedPart[];
  partDefs: ReadonlyMap<string, PartDef>;
}

export function ConnectionEndpoints({ wire, parts, partDefs }: EndpointsProps) {
  return (
    <span className="block space-y-2">
      {(['a', 'b'] as const).map((key) => {
        const end = wire[key];
        const part = parts.find((item) => item.uid === end.uid);
        const def = part && partDefs.get(part.partId);
        const port = def?.ports.find((item) => item.id === end.portId);
        const peers = part ? parts.filter((item) => item.partId === part.partId) : [];
        const suffix = part?.deviceId?.trim() || (peers.length > 1 ? `#${peers.findIndex((item) => item.uid === part?.uid) + 1}` : '');
        return (
          <span key={key} className="flex items-start gap-2">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-slate-100 text-[11px] font-medium text-slate-500">{key.toUpperCase()}</span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-xs font-medium leading-relaxed text-slate-800">{part?.customName?.trim() || def?.name || '未知器件'}{suffix && <span className="ml-1.5 text-slate-500">{suffix}</span>}</span>
              <span className="block break-words text-xs font-normal leading-relaxed text-slate-500">{def && port ? cablePort(def, port).label : end.portId}</span>
            </span>
          </span>
        );
      })}
    </span>
  );
}
