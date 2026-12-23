import { followMountedMufflers, screwOnDropped } from '../lib/pneumaticMounts';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SetStateAction } from 'react';
import { Keyboard, Maximize, Minus, Plus, MousePointer2, Hand,
  Undo2, Redo2, Ellipsis, Type, Settings2, Download, PanelLeft, RotateCw, Lock, Unlock, Route, Trash2 } from 'lucide-react';
import WiringCanvas, { ZOOM_MAX, ZOOM_MIN } from '../components/WiringCanvas';
import LibraryPanel from '../components/LibraryPanel';
import CustomBoardModal from '../components/CustomBoardModal';
import PropertiesPanel from '../components/PropertiesPanel';
import WirePropertiesPanel from '../components/WirePropertiesPanel';
import WireBundlePanel from '../components/WireBundlePanel';
import { IS_MAC, keyLabel } from '../lib/platform';
import PartArtwork from '../components/PartArtwork';
import ToolMenu, { ContextMenu } from '../components/ToolMenu';
import type { ToolMenuItem } from '../components/ToolMenu';
import { embeddedDrawingFontCss } from '../lib/drawingFont';
import Sidebar from '../components/Sidebar';
import SelectionToolbar from '../components/SelectionToolbar';
import type { SelectionAction } from '../components/SelectionToolbar';
import BackgroundPanel from '../components/BackgroundPanel';
import AnnotationPanel from '../components/AnnotationPanel';
import { ANNOTATION_DEFAULTS } from '../lib/annotations';
import type { Annotation, AnnotationKind } from '../lib/annotations';
import BomExportSettings from '../components/BomExportSettings';
import { buildBom, calibrateBomPage, DEFAULT_BOM_OPTIONS, validateBomOptions } from '../lib/bom';
import type { BomOptions } from '../lib/bom';
import type {
  CanvasBackground,
  FuseRating,
  PartDef,
  PlacedPart,
  Wire,
  WireEnd,
  WireRoutingStyle,
  WireTerminalType,
  InlineConnectorKind,
  WireWaypoint,
  ViewTransform,
} from '../lib/wiring';
import { pneumaticPressureSides } from '../lib/pneumaticZones';
import {
  BUILTIN_PARTS,
  FUSE_COLOR,
  breakerBypass,
  allowedFuseRatings,
  WIRE_COLORS,
  cablePort,
  pairedWireGroups,
  connectWireEnds,
  connectionIssue,
  compareWireEditors,
  canInsertInlineConnector,
  updateInlineConnector,
  INLINE_CONNECTOR_STYLES,
  anchorWireBundles,
  wireWaypoints,
  projectOntoRoute,
  buildWireGeometry,
  detachWireBundle,
  updateWireWaypoints,
  portWorld,
  wireGaugeRule,
  wireEndsReversed,
  followMovedParts,
  usesOrthogonalCorners,
  moveOrthogonalCorner,
  partSize,
  uid,
} from '../lib/wiring';

import { createEmptyPage, createEmptyEngineeringProject, createEmptySavedState, parseSourceFile,
  SOURCE_FILE_FORMAT, SOURCE_FILE_VERSION, SOURCE_FILE_MAX_BYTES } from '../lib/projectState';
import type { ProjectState, EngineeringProjectState, SavedState, SourceFile } from '../lib/projectState';
import { createWorkspaceBackend, loadWorkspace, WorkspaceLoadError } from '../lib/workspaceStorage';
import type { WorkspaceBackend } from '../lib/workspaceStorage';
import { useWorkspaceHistory } from '../hooks/useWorkspaceHistory';
import { useWorkspacePersistence } from '../hooks/useWorkspacePersistence';
import { imageDisplaySize } from '../lib/imageSize';

const BOM_OPTIONS_KEY = 'frc-bom-options-v1';
interface WorkspaceClipboard {
  sourceEngineeringProjectId: string;
  sourcePageId: string;
  parts: PlacedPart[];
  wires: Wire[];
}

function downloadRecovery(raw: unknown) {
  const data = typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'frc-workspace-recovery.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface WorkspaceSession {
  initial: SavedState;
  backend: WorkspaceBackend | null;
  message: string;
  recovery?: unknown;
}

export default function Home() {
  const [session, setSession] = useState<WorkspaceSession>();
  const [failure, setFailure] = useState<{ message: string; raw?: unknown }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const backend = await createWorkspaceBackend();
        const result = await loadWorkspace(backend, localStorage);
        if (!cancelled) setSession({ initial: result.state, backend, message: result.message, recovery: result.recovery });
      } catch (error) {
        if (!cancelled) setFailure({ message: error instanceof Error ? error.message : '本地存储不可用',
          raw: error instanceof WorkspaceLoadError ? error.raw : undefined });
      }
    })();
    return () => { cancelled = true; };
  }, [attempt]);
  if (session) return <Workspace {...session} />;
  return <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
    <div className="max-w-xl rounded-xl bg-white p-6 shadow space-y-4">
      <h1 className="text-lg font-semibold">FRC 接线图工具</h1>
      <p role={failure ? 'alert' : 'status'}>{failure?.message ?? '正在读取本地工程…'}</p>
      {failure && <>
        <p className="text-sm text-slate-600">原存档不会被覆盖。可以导出备份后重试，或在临时工作区导入工程。</p>
        <div className="flex flex-wrap gap-3">
          {failure.raw !== undefined && <button className="rounded bg-accent-600 px-3 py-2 text-white" onClick={() => downloadRecovery(failure.raw)}>导出原始存档</button>}
          <button className="rounded border px-3 py-2" onClick={() => { setFailure(undefined); setAttempt(n => n + 1); }}>重试读取</button>
          <button className="rounded border px-3 py-2" onClick={() => setSession({ initial: createEmptySavedState(), backend: null, message: '' })}>以临时工作区继续</button>
        </div>
      </>}
    </div>
  </main>;
}

function cloneProjectContent(parts: PlacedPart[], wires: Wire[], offsetX = 0, offsetY = 0) {
  const partUidMap = new Map(parts.map((part) => [part.uid, uid()]));
  const bundleIdMap = new Map<string, string>();
  const inlineIdMap = new Map<string, string>();
  const clonedParts = parts.map((part) => ({
    ...part,
    uid: partUidMap.get(part.uid) as string,
    x: part.x + offsetX,
    y: part.y + offsetY,
    fuses: part.fuses ? { ...part.fuses } : undefined,
  }));
  const clonedWires = wires.flatMap((wire) => {
    const aUid = partUidMap.get(wire.a.uid);
    const bUid = partUidMap.get(wire.b.uid);
    if (!aUid || !bUid) return [];
    let bundleId: string | undefined;
    if (wire.bundleId) {
      bundleId = bundleIdMap.get(wire.bundleId);
      if (!bundleId) {
        bundleId = uid();
        bundleIdMap.set(wire.bundleId, bundleId);
      }
    }
    return [{
      ...wire,
      id: uid(),
      a: { ...wire.a, uid: aUid },
      b: { ...wire.b, uid: bUid },
      bundleId,
      inlineConnectors: wire.inlineConnectors?.map((connector) => {
        if (!inlineIdMap.has(connector.id)) inlineIdMap.set(connector.id, uid());
        return { ...connector, id: inlineIdMap.get(connector.id)! };
      }),
      bundleLeadIn: wire.bundleLeadIn?.map((point) => ({ ...point, id: uid(), x: point.x + offsetX, y: point.y + offsetY })),
      bundleLeadOut: wire.bundleLeadOut?.map((point) => ({ ...point, id: uid(), x: point.x + offsetX, y: point.y + offsetY })),
      bundleEndpoints: wire.bundleEndpoints ? {
        entry: { ...wire.bundleEndpoints.entry, x: wire.bundleEndpoints.entry.x + offsetX, y: wire.bundleEndpoints.entry.y + offsetY },
        exit: { ...wire.bundleEndpoints.exit, x: wire.bundleEndpoints.exit.x + offsetX, y: wire.bundleEndpoints.exit.y + offsetY },
      } : undefined,
      control: wire.control ? { x: wire.control.x + offsetX, y: wire.control.y + offsetY } : undefined,
      waypoints: wire.waypoints?.map((waypoint) => ({
        ...waypoint,
        id: uid(),
        x: waypoint.x + offsetX,
        y: waypoint.y + offsetY,
      })),
    }];
  });
  return { parts: clonedParts, wires: clonedWires };
}

function sourceFilename(name: string) {
  const safeName = name
    .replace(/[<>:"/\\|?*]/g, '_')
    .split('')
    .map((character) => character.charCodeAt(0) < 32 ? '_' : character)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'FRC 接线工程';
  return `${safeName}.frcwire`;
}

function Workspace({ initial, backend, message, recovery }: WorkspaceSession) {
  const history = useWorkspaceHistory(initial);
  const { state: workspace, set: setWorkspace } = history;
  const { customParts, engineeringProjects, activeEngineeringProjectId } = workspace;
  const partDefs = useMemo<ReadonlyMap<string, PartDef>>(
    () => new Map([...BUILTIN_PARTS, ...customParts].map(def => [def.id, def])), [customParts],
  );
  const setCustomParts = (action: SetStateAction<PartDef[]>) => setWorkspace(current => ({ ...current,
    customParts: typeof action === 'function' ? action(current.customParts) : action }));
  const setEngineeringProjects = (action: SetStateAction<EngineeringProjectState[]>, record = true) => setWorkspace(current => ({ ...current,
    engineeringProjects: typeof action === 'function' ? action(current.engineeringProjects) : action }), record);
  const setActiveEngineeringProjectId = (id: string) => setWorkspace(current => ({ ...current, activeEngineeringProjectId: id }), false);
  const persistence = useWorkspacePersistence(workspace, backend, history.interacting);
  const [notice, setNoticeText] = useState(message);
  /** 'info' confirms something worked and fades; 'warning' explains a refusal or problem and stays until closed. */
  const [noticeTone, setNoticeTone] = useState<'info' | 'warning'>('warning');
  const setNotice = (text: string, tone: 'info' | 'warning' = 'warning') => {
    setNoticeTone(tone);
    setNoticeText(text);
  };
  useEffect(() => {
    if (!notice || noticeTone !== 'info') return;
    const timer = window.setTimeout(() => setNoticeText(''), 3500);
    return () => window.clearTimeout(timer);
  }, [notice, noticeTone]);
  const activeEngineeringProject = engineeringProjects.find(
    (project) => project.id === activeEngineeringProjectId,
  ) ?? engineeringProjects[0];
  const projects = activeEngineeringProject.pages;
  const activeProjectId = activeEngineeringProject.activePageId;
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? projects[0];
  const parts = activeProject.parts;
  const wires = activeProject.wires;
  const backgroundImage = activeProject.backgroundImage;
  const view = activeProject.view;
  const setProjects = (action: SetStateAction<ProjectState[]>) => {
    setEngineeringProjects((current) => current.map((project) => {
      if (project.id !== activeEngineeringProjectId) return project;
      const pages = typeof action === 'function' ? action(project.pages) : action;
      return { ...project, pages };
    }));
  };
  const setActiveProjectId = (pageId: string) => {
    setEngineeringProjects((current) => current.map((project) =>
      project.id === activeEngineeringProjectId ? { ...project, activePageId: pageId } : project,
    ), false);
  };
  const updateActiveProject = (update: (project: ProjectState) => ProjectState) => {
    setProjects((current) => current.map((project) => {
      if (project.id !== activeProjectId) return project;
      const next = update({ ...project, wires: anchorWireBundles(project.wires, project.parts, partDefs) });
      return { ...next, wires: anchorWireBundles(next.wires, next.parts, partDefs) };
    }));
  };
  const setParts = (action: SetStateAction<PlacedPart[]>) => updateActiveProject((project) => ({
    ...project,
    parts: typeof action === 'function' ? action(project.parts) : action,
  }));
  const setWires = (action: SetStateAction<Wire[]>) => updateActiveProject((project) => ({
    ...project,
    wires: typeof action === 'function' ? action(project.wires) : action,
  }));
  const annotations = activeProject.annotations ?? [];
  const setAnnotations = (action: SetStateAction<Annotation[]>) => updateActiveProject((project) => ({
    ...project,
    annotations: typeof action === 'function' ? action(project.annotations ?? []) : action,
  }));
  const setBackgroundImage = (action: SetStateAction<CanvasBackground | undefined>) => updateActiveProject((project) => ({
    ...project,
    backgroundImage: typeof action === 'function' ? action(project.backgroundImage) : action,
  }));
  // View movement is persisted, but never recomputes wire anchors or enters undo history.
  const setView = (action: SetStateAction<ViewTransform>) => setEngineeringProjects(current => current.map(engineering =>
    engineering.id !== activeEngineeringProjectId ? engineering : { ...engineering,
      pages: engineering.pages.map(page => page.id !== activeProjectId ? page : { ...page,
        view: typeof action === 'function' ? action(page.view) : action }) }), false);
  const [selectedParts, setSelectedParts] = useState<Set<string>>(new Set());
  const [selectedWires, setSelectedWires] = useState<Set<string>>(new Set());
  const [pendingFrom, setPendingFrom] = useState<WireEnd | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [tool, setTool] = useState<'select' | 'pan'>('select');
  const [showGrid, setShowGrid] = useState(true);
  const [showPartLabels, setShowPartLabels] = useState(() => {
    try { return localStorage.getItem('wiresheet.partLabels') !== '0'; } catch { return true; }
  });
  const togglePartLabels = () => setShowPartLabels((current) => {
    try { localStorage.setItem('wiresheet.partLabels', current ? '0' : '1'); } catch { /* per-viewer convenience only */ }
    return !current;
  });
  const [backgroundPanelOpen, setBackgroundPanelOpen] = useState(false);
  const [backgroundEditing, setBackgroundEditing] = useState(false);
  const [posterMode, setPosterMode] = useState(() => {
    try { return localStorage.getItem('wiresheet.posterMode') === '1'; } catch { return false; }
  });
  const togglePosterMode = () => setPosterMode((current) => {
    try { localStorage.setItem('wiresheet.posterMode', current ? '0' : '1'); } catch { /* per-viewer convenience only */ }
    return !current;
  });
  const [pendingInlineWireId, setPendingInlineWireId] = useState<string | null>(null);
  const [inlineKind, setInlineKind] = useState<InlineConnectorKind>('terminal2x2');
  /** Part attached to the pointer, waiting for a click on the canvas. */
  const [placing, setPlacing] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  /** Last press inside the canvas, in page pixels. */
  const pointerRef = useRef({ x: 0, y: 0 });
  const [menu, setMenu] = useState<{ x: number; y: number } & ({ kind: 'canvas'; guide?: { wireId: string; id: string; locked: boolean }; connector?: { wireId: string; id: string } } | { kind: 'fuse'; uid: string; channel: number }) | null>(null);
  const [clipboard, setClipboard] = useState<WorkspaceClipboard | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [showBomSettings, setShowBomSettings] = useState(false);
  const [bomOptions, setBomOptions] = useState<BomOptions>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BOM_OPTIONS_KEY) ?? 'null') as BomOptions;
      validateBomOptions(saved);
      return { scope: saved.scope, sparePercent: saved.sparePercent, tailMm: saved.tailMm };
    } catch { return { ...DEFAULT_BOM_OPTIONS }; }
  });
  useEffect(() => {
    try { localStorage.setItem(BOM_OPTIONS_KEY, JSON.stringify(bomOptions)); } catch { /* Export still works when preference storage is full. */ }
  }, [bomOptions]);
  const [bomExportBusy, setBomExportBusy] = useState(false);
  const bomPages = bomOptions.scope === 'page' ? [activeProject] : projects;
  const bomHasContent = bomPages.some((page) => page.parts.length > 0 || page.wires.length > 0);
  const [libraryOpen, setLibraryOpen] = useState(() => window.innerWidth >= 768);
  const [renamingProjectId, setRenamingProjectId] = useState<string | null>(null);
  const [projectNameDraft, setProjectNameDraft] = useState('');
  const [renamingEngineeringProjectId, setRenamingEngineeringProjectId] = useState<string | null>(null);
  const [engineeringProjectNameDraft, setEngineeringProjectNameDraft] = useState('');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasAreaRef = useRef<HTMLDivElement | null>(null);
  /** Opened files and examples carry the view of whoever saved them; refit to this screen instead. */
  const fitAfterOpenRef = useRef(false);
  const backgroundInputRef = useRef<HTMLInputElement | null>(null);
  const pasteCountRef = useRef(0);
  const walkRef = useRef(-1);
  const cancelProjectRenameRef = useRef(false);
  const cancelEngineeringProjectRenameRef = useRef(false);
  const sourceInputRef = useRef<HTMLInputElement | null>(null);

  const cables = useMemo(() => pairedWireGroups(wires, parts, partDefs), [wires, parts, partDefs]);

  const selCount = selectedParts.size + new Set([...selectedWires].map((id) => cables.get(id)?.[0].id ?? id)).size;

  const selectedPart = useMemo(() => {
    if (selectedParts.size !== 1) return null;
    return parts.find((part) => selectedParts.has(part.uid)) ?? null;
  }, [parts, selectedParts]);
  const selectedPartDef = selectedPart ? partDefs.get(selectedPart.partId) ?? null : null;
  const selectedPartItems = parts.filter((part) => selectedParts.has(part.uid));
  const canRotateSelected = selectedPartItems.some((part) => !part.locked);
  const shouldLockSelected = selectedPartItems.some((part) => !part.locked);
  const deletableSelectionCount = selectedWires.size + selectedPartItems.filter((part) => !part.locked).length;
  const selectedWire = useMemo(() => {
    const first = wires.find((wire) => selectedWires.has(wire.id));
    if (!first) return null;
    const cable = cables.get(first.id);
    if (cable && [...selectedWires].every((id) => cable.some((wire) => wire.id === id))) return cable[0];
    return selectedWires.size === 1 ? first : null;
  }, [selectedWires, wires, cables]);
  const selectedWireRule = selectedWire ? wireGaugeRule(selectedWire, parts, partDefs) : null;
  const selectedWireItems = wires.filter((wire) => selectedWires.has(wire.id));
  const selectedWireRoutingStyle = selectedWireItems.length > 0 && selectedWireItems.every(
    (wire) => (wire.routingStyle ?? 'standard') === (selectedWireItems[0].routingStyle ?? 'standard'),
  )
    ? (selectedWireItems[0].routingStyle ?? 'standard')
    : undefined;
  const selectedBundleIds = new Set(selectedWireItems.map((wire) => wire.bundleId).filter((id): id is string => Boolean(id)));
  const canRestoreSelectedWiring = wires.some((wire) =>
    (Boolean(wire.control) || Boolean(wireWaypoints(wire).length)) &&
    (selectedWires.has(wire.id) || Boolean(wire.bundleId && selectedBundleIds.has(wire.bundleId))),
  );

  /* ---------- 工程与页面 ---------- */

  const resetInteraction = () => {
    setPlacing(null);
    setMenu(null);
    setBackgroundEditing(false);
    setBackgroundPanelOpen(false);
    setSelectedParts(new Set());
    setSelectedWires(new Set());
    setPendingFrom(null);
    setPendingInlineWireId(null);
    setRenamingProjectId(null);
    setRenamingEngineeringProjectId(null);
  };

  // Keep the selection across undo/redo so the change stays visible in its panel; items that no
  // longer exist drop out of the selection on the next render. Only in-progress gestures are cancelled.
  const cancelGestures = () => {
    setPendingFrom(null);
    setPendingInlineWireId(null);
    setRenamingProjectId(null);
    setRenamingEngineeringProjectId(null);
  };
  const undo = () => { history.undo(); cancelGestures(); };
  const redo = () => { history.redo(); cancelGestures(); };
  const deleteCustomPart = (id: string) => {
    const uses = engineeringProjects.flatMap(project => project.pages.filter(page => page.parts.some(part => part.partId === id))
      .map(page => `${project.name} / ${page.name}`));
    if (uses.length || clipboard?.parts.some(part => part.partId === id)) {
      setNotice(`无法删除：此器件仍被${uses.length ? uses.join('、') : '剪贴板'}引用。请先移除引用，已有图纸已保留。`);
      return;
    }
    setCustomParts(current => current.filter(part => part.id !== id));
  };

  const switchEngineeringProject = (projectId: string) => {
    if (projectId === activeEngineeringProjectId) return;
    setActiveEngineeringProjectId(projectId);
    resetInteraction();
    pasteCountRef.current = 0;
  };

  const addEngineeringProject = () => {
    const existingNames = new Set(engineeringProjects.map((project) => project.name));
    let number = engineeringProjects.length + 1;
    while (existingNames.has(`工程 ${number}`)) number += 1;
    const project = createEmptyEngineeringProject(`工程 ${number}`);
    setEngineeringProjects((current) => [...current, project]);
    setActiveEngineeringProjectId(project.id);
    resetInteraction();
  };

  const renameActiveEngineeringProject = () => {
    cancelEngineeringProjectRenameRef.current = false;
    setEngineeringProjectNameDraft(activeEngineeringProject.name);
    setRenamingEngineeringProjectId(activeEngineeringProjectId);
  };

  const commitEngineeringProjectRename = (projectId: string) => {
    if (cancelEngineeringProjectRenameRef.current) {
      cancelEngineeringProjectRenameRef.current = false;
      return;
    }
    const name = engineeringProjectNameDraft.trim();
    setRenamingEngineeringProjectId(null);
    if (!name) return;
    setEngineeringProjects((current) => current.map((project) =>
      project.id === projectId && project.name !== name ? { ...project, name } : project,
    ));
  };

  const closeActiveEngineeringProject = () => {
    if (engineeringProjects.length <= 1) return;
    const activeIndex = engineeringProjects.findIndex((project) => project.id === activeEngineeringProjectId);
    const remaining = engineeringProjects.filter((project) => project.id !== activeEngineeringProjectId);
    const nextProject = remaining[Math.min(activeIndex, remaining.length - 1)];
    setEngineeringProjects(remaining);
    setActiveEngineeringProjectId(nextProject.id);
    resetInteraction();
    setNotice(`已关闭“${activeEngineeringProject.name}”，${keyLabel('Ctrl+Z')} 可撤销`, 'info');
  };

  const switchProject = (projectId: string) => {
    if (projectId === activeProjectId) return;
    setActiveProjectId(projectId);
    resetInteraction();
    pasteCountRef.current = 0;
  };

  const addProject = () => {
    const existingNames = new Set(projects.map((project) => project.name));
    let number = projects.length + 1;
    while (existingNames.has(`页面 ${number}`)) number += 1;
    const project = createEmptyPage(`页面 ${number}`);
    setProjects((current) => [...current, project]);
    setActiveProjectId(project.id);
    resetInteraction();
  };

  const renameActiveProject = () => {
    cancelProjectRenameRef.current = false;
    setProjectNameDraft(activeProject.name);
    setRenamingProjectId(activeProjectId);
  };

  const commitProjectRename = (projectId: string) => {
    if (cancelProjectRenameRef.current) {
      cancelProjectRenameRef.current = false;
      return;
    }
    const name = projectNameDraft.trim();
    setRenamingProjectId(null);
    if (!name) return;
    setProjects((current) => current.map((project) =>
      project.id === projectId && project.name !== name ? { ...project, name } : project,
    ));
  };

  const duplicateActiveProject = () => {
    const cloned = cloneProjectContent(parts, wires);
    const project: ProjectState = {
      id: uid(),
      name: `${activeProject.name} 副本`,
      parts: cloned.parts,
      wires: cloned.wires,
      backgroundImage: backgroundImage ? { ...backgroundImage } : undefined,
      view: { ...view },
    };
    setProjects((current) => [...current, project]);
    setActiveProjectId(project.id);
    resetInteraction();
  };

  const deleteActiveProject = () => {
    if (projects.length <= 1) return;
    const activeIndex = projects.findIndex((project) => project.id === activeProjectId);
    const remaining = projects.filter((project) => project.id !== activeProjectId);
    const nextProject = remaining[Math.min(activeIndex, remaining.length - 1)];
    setProjects(remaining);
    setActiveProjectId(nextProject.id);
    resetInteraction();
    setNotice(`已删除“${activeProject.name}”，${keyLabel('Ctrl+Z')} 可撤销`, 'info');
  };

  const exportBOM = async () => {
    if (bomExportBusy || !bomHasContent) return;
    setBomExportBusy(true);
    try {
      const report = buildBom(activeEngineeringProject.name, bomPages, partDefs, bomOptions);
      const { exportBomBuffer } = await import('../lib/bomExcel');
      const buffer = await exportBomBuffer(report);
      const blob = new Blob([new Uint8Array(buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = sourceFilename(activeEngineeringProject.name).replace(/\.frcwire$/, '-BOM.xlsx');
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('BOM export failed', error);
      setNotice('BOM 导出失败，请重试。');
    } finally {
      setBomExportBusy(false);
    }
  };

  const saveSourceFile = () => {
    const sourceFile: SourceFile = {
      format: SOURCE_FILE_FORMAT,
      version: SOURCE_FILE_VERSION,
      savedAt: new Date().toISOString(),
      project: activeEngineeringProject,
      customParts: customParts.filter(def => activeEngineeringProject.pages.some(page => page.parts.some(part => part.partId === def.id))),
    };
    const blob = new Blob([JSON.stringify(sourceFile, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = sourceFilename(activeEngineeringProject.name);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const openSourceFile = async (file: File, quiet = false) => {
    if (file.size > SOURCE_FILE_MAX_BYTES) {
      setNotice('工程文件请小于 50 MB');
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const nextState = parseSourceFile(parsed);
      const fallbackName = file.name.replace(/\.frcwire$/i, '').trim() || '导入的工程';
      setWorkspace(current => {
        const existing = new Map(current.customParts.map(part => [part.id, part]));
        const remap = new Map<string, string>();
        const merged = [...current.customParts];
        nextState.customParts.forEach(part => {
          const previous = existing.get(part.id);
          if (previous && JSON.stringify(previous) === JSON.stringify(part)) return;
          const id = previous ? uid() : part.id;
          remap.set(part.id, id);
          existing.set(id, { ...part, id });
          merged.push({ ...part, id });
        });
        const names = new Set(current.engineeringProjects.map(project => project.name));
        const imported = nextState.engineeringProjects.map(project => {
          const baseName = nextState.engineeringProjects.length === 1 && (parsed as { version?: number }).version === 1 ? fallbackName : project.name;
          let name = baseName, copy = 2;
          while (names.has(name)) name = `${baseName} (${copy++})`;
          names.add(name);
          const pageIds = new Map(project.pages.map(page => [page.id, uid()]));
          return { ...project, id: uid(), name,
            activePageId: pageIds.get(project.activePageId)!,
            pages: project.pages.map(page => ({ ...page, id: pageIds.get(page.id)!,
              parts: page.parts.map(part => ({ ...part, partId: remap.get(part.partId) ?? part.partId })) })) };
        });
        return { ...current, customParts: merged, engineeringProjects: [...current.engineeringProjects, ...imported],
          activeEngineeringProjectId: imported[0].id };
      });
      resetInteraction();
      pasteCountRef.current = 0;
      if (!quiet) setNotice('工程已导入', 'info');
      fitAfterOpenRef.current = true;
    } catch (error) {
      setNotice(`无法导入：${error instanceof Error ? error.message : '工程文件损坏'}。当前工程未被修改。`);
    }
  };

  const copySelection = () => {
    if (selectedParts.size === 0 && selectedWires.size === 0) return;
    const copiedPartUids = new Set(selectedParts);
    if (copiedPartUids.size === 0) {
      wires.forEach((wire) => {
        if (!selectedWires.has(wire.id)) return;
        copiedPartUids.add(wire.a.uid);
        copiedPartUids.add(wire.b.uid);
      });
    }
    const copiedParts = parts
      .filter((part) => copiedPartUids.has(part.uid))
      .map((part) => ({ ...part, fuses: part.fuses ? { ...part.fuses } : undefined }));
    const copiedWires = wires
      .filter((wire) => {
        if (!copiedPartUids.has(wire.a.uid) || !copiedPartUids.has(wire.b.uid)) return false;
        return selectedParts.size > 0 || selectedWires.has(wire.id);
      })
      .map((wire) => ({
        ...wire,
        a: { ...wire.a },
        b: { ...wire.b },
        control: wire.control ? { ...wire.control } : undefined,
        waypoints: wire.waypoints?.map((waypoint) => ({ ...waypoint })),
      }));
    if (copiedParts.length === 0) return;
    setClipboard({
      sourceEngineeringProjectId: activeEngineeringProjectId,
      sourcePageId: activeProjectId,
      parts: copiedParts,
      wires: copiedWires,
    });
    pasteCountRef.current = 0;
  };

  const pasteSelection = () => {
    if (!clipboard || clipboard.parts.length === 0) return;
    if (clipboard.parts.some(part => !partDefs.has(part.partId))) {
      setNotice('剪贴板引用的自定义器件已不可用，请重新复制。');
      setClipboard(null);
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    clipboard.parts.forEach((part) => {
      const def = partDefs.get(part.partId);
      const size = def ? partSize(def, part) : { w: 0, h: 0 };
      minX = Math.min(minX, part.x);
      minY = Math.min(minY, part.y);
      maxX = Math.max(maxX, part.x + size.w);
      maxY = Math.max(maxY, part.y + size.h);
    });
    const rect = svgRef.current?.getBoundingClientRect();
    const targetCenter = rect
      ? { x: (rect.width / 2 - view.x) / view.k, y: (rect.height / 2 - view.y) / view.k }
      : { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    pasteCountRef.current += 1;
    const cascadeOffset = clipboard.sourceEngineeringProjectId === activeEngineeringProjectId
      && clipboard.sourcePageId === activeProjectId
      ? pasteCountRef.current * 24
      : 0;
    const offsetX = targetCenter.x - (minX + maxX) / 2 + cascadeOffset;
    const offsetY = targetCenter.y - (minY + maxY) / 2 + cascadeOffset;
    const cloned = cloneProjectContent(clipboard.parts, clipboard.wires, offsetX, offsetY);
    setParts((current) => [...current, ...cloned.parts]);
    setWires((current) => [...current, ...cloned.wires]);
    setSelectedParts(new Set(cloned.parts.map((part) => part.uid)));
    setSelectedWires(new Set());
    setPendingFrom(null);
  };

  /* ---------- 元件操作 ---------- */

  const startPlacing = (partId: string) => {
    setBackgroundEditing(false);
    setTool('select');
    setPendingFrom(null);
    setPendingInlineWireId(null);
    setGhost(null);
    setPlacing((current) => current === partId ? null : partId);
  };

  const addPart = (partId: string, position?: { x: number; y: number }) => {
    setBackgroundEditing(false);
    setTool('select');
    setPendingInlineWireId(null);
    const def = partDefs.get(partId);
    if (!def || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const { w, h } = partSize(def);
    const cx = (rect.width / 2 - view.x) / view.k;
    const cy = (rect.height / 2 - view.y) / view.k;
    // Clicked parts land on the nearest free spot instead of piling up.
    let free = { x: cx - w / 2, y: cy - h / 2 };
    const taken = () => parts.some((other) => {
      const otherDef = partDefs.get(other.partId);
      if (!otherDef) return false;
      const size = partSize(otherDef, other);
      return free.x < other.x + size.w + 40 && free.x + w + 40 > other.x && free.y < other.y + size.h + 40 && free.y + h + 40 > other.y;
    });
    for (let i = 1; !position && taken() && i < 600; i++) {
      const r = 18 * i ** 0.62;
      free = { x: cx - w / 2 + Math.cos(i * 0.7) * r * 1.5, y: cy - h / 2 + Math.sin(i * 0.7) * r };
    }
    const p: PlacedPart = {
      uid: uid(),
      partId,
      x: position ? position.x - w / 2 : free.x,
      y: position ? position.y - h / 2 : free.y,
      rot: 0,
    };
    setParts((ps) => [...ps, p]);
    setSelectedParts(new Set([p.uid]));
    setSelectedWires(new Set());
  };

  const rotateSelected = () => {
    const rotated = new Set(parts.filter((part) => selectedParts.has(part.uid) && !part.locked).map((part) => part.uid));
    setParts((ps) => followMountedMufflers(ps,
      ps.map((p) =>
        rotated.has(p.uid) ? { ...p, rot: (((p.rot + 90) % 360) as PlacedPart['rot']) } : p,
      ), partDefs),
    );
    // Rotating turns the port normals, so frozen 90° corners no longer fit: route those wires afresh.
    setWires((current) => current.map((wire) => (rotated.has(wire.a.uid) || rotated.has(wire.b.uid)) && usesOrthogonalCorners(wire)
      && !(rotated.has(wire.a.uid) && rotated.has(wire.b.uid)) ? { ...wire, waypoints: undefined, control: undefined } : wire));
  };

  const toggleLockSelected = () => {
    if (selectedParts.size === 0) return;
    const locked = shouldLockSelected;
    setParts((current) => current.map((part) =>
      selectedParts.has(part.uid) ? { ...part, locked } : part,
    ));
  };

  const deleteSelection = () => {
    setPendingInlineWireId(null);
    if (selectedParts.size === 0 && selectedWires.size === 0) return;
    const deletablePartUids = new Set(
      parts.filter((part) => selectedParts.has(part.uid) && !part.locked).map((part) => part.uid),
    );
    if (deletablePartUids.size === 0 && selectedWires.size === 0) return;
    setParts((ps) => ps.filter((p) => !deletablePartUids.has(p.uid)));
    setWires((ws) =>
      ws.filter(
        (w) =>
          !selectedWires.has(w.id) &&
          !deletablePartUids.has(w.a.uid) &&
          !deletablePartUids.has(w.b.uid),
      ),
    );
    setSelectedParts(new Set(selectedPartItems.filter((part) => part.locked).map((part) => part.uid)));
    setSelectedWires(new Set());
  };

  // Undoable, so no blocking confirmation; the notice says how to get it back.
  const clearAll = () => {
    if (parts.length === 0 && wires.length === 0 && !backgroundImage && annotations.length === 0) return;
    updateActiveProject((project) => ({ ...project, parts: [], wires: [], annotations: [], backgroundImage: undefined }));
    setNotice(`已清空当前页面，${keyLabel('Ctrl+Z')} 可撤销`, 'info');
    setSelectedAnnotationId(null);
    setSelectedParts(new Set());
    setSelectedWires(new Set());
    setPendingFrom(null);
  };

  const importBackgroundImage = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setNotice('请选择 PNG、JPG 或 WEBP 图片');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setNotice('底盘图片请小于 15 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const source = reader.result as string;
      const image = new window.Image();
      image.onload = () => {
        const maxDimension = 1800;
        const rasterScale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const rasterWidth = Math.max(1, Math.round(image.naturalWidth * rasterScale));
        const rasterHeight = Math.max(1, Math.round(image.naturalHeight * rasterScale));
        const canvas = document.createElement('canvas');
        canvas.width = rasterWidth;
        canvas.height = rasterHeight;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.drawImage(image, 0, 0, rasterWidth, rasterHeight);
        const imageData = canvas.toDataURL('image/webp', 0.86);
        const { w: width, h: height } = imageDisplaySize(rasterWidth, rasterHeight, 1000);
        const rect = svgRef.current?.getBoundingClientRect();
        const centerX = rect ? (rect.width / 2 - view.x) / view.k : width / 2;
        const centerY = rect ? (rect.height / 2 - view.y) / view.k : height / 2;
        const nextBackground: CanvasBackground = {
          name: file.name.replace(/\.[^.]+$/, '') || '底盘俯视图',
          imageData,
          x: centerX - width / 2,
          y: centerY - height / 2,
          width,
          height,
          opacity: 0.38,
        };
        setBackgroundImage(nextBackground);
        setBackgroundPanelOpen(true);
        setBackgroundEditing(true);
        setTool('select');
        setSelectedParts(new Set());
        setSelectedWires(new Set());
        setPendingFrom(null);
        if (rect) {
          const pad = 50;
          const k = Math.min(2, Math.max(0.15, Math.min(
            (rect.width - pad * 2) / width,
            (rect.height - pad * 2) / height,
          )));
          setView({
            k,
            x: rect.width / 2 - (nextBackground.x + width / 2) * k,
            y: rect.height / 2 - (nextBackground.y + height / 2) * k,
          });
        }
      };
      image.onerror = () => setNotice('无法读取这张图片，请换一张重试');
      image.src = source;
    };
    reader.onerror = () => setNotice('图片读取失败，请重新选择文件。');
    reader.readAsDataURL(file);
  };

  /* ---------- 接线 ---------- */

  const resolveWorldPort = (end: WireEnd) => {
    const part = parts.find((item) => item.uid === end.uid);
    const def = part && partDefs.get(part.partId);
    const port = def?.ports.find((item) => item.id === end.portId);
    return part && def && port ? portWorld(part, def, cablePort(def, port)) : null;
  };

  const applyWireRoutingStyle = (style: WireRoutingStyle) => {
    const selected = wires.filter((wire) => selectedWires.has(wire.id));
    if (selected.length === 0) return;
    const bundleIds = new Set(selected.flatMap((wire) => wire.bundleId ? [wire.bundleId] : []));
    const existingBundleId = bundleIds.size === 1 && selected.every((wire) => wire.bundleId)
      ? selected[0].bundleId : undefined;
    const affectedIds = new Set(
      wires.filter((wire) => selectedWires.has(wire.id) || Boolean(wire.bundleId && bundleIds.has(wire.bundleId)))
        .map((wire) => wire.id),
    );
    const affectedWires = wires.filter((wire) => affectedIds.has(wire.id)).sort((a, b) => compareWireEditors(a, b, cables));

    if (style === 'standard') {
      const layout = buildWireGeometry(wires, resolveWorldPort, () => 0, cables);
      setWires((current) => current.map((wire) => {
        if (!affectedIds.has(wire.id)) return wire;
        const geometry = layout.routes.get(wire.id);
        if (geometry && wire.routingStyle && wire.routingStyle !== 'standard') return detachWireBundle(wire, geometry);
        const reference = wire.bundleId ? affectedWires.find((item) => item.bundleId === wire.bundleId) : wire;
        const a = resolveWorldPort(wire.a);
        const b = resolveWorldPort(wire.b);
        const referenceA = reference && resolveWorldPort(reference.a);
        const referenceB = reference && resolveWorldPort(reference.b);
        const reversed = wire.bundleReversed ?? (a && b && referenceA && referenceB && wireEndsReversed(a, b, referenceA, referenceB));
        return {
          ...wire, routingStyle: undefined, bundleId: undefined, bundleStart: undefined, bundleEnd: undefined, bundleEndpoints: undefined,
          bundleReversed: undefined, bundleLeadIn: undefined, bundleLeadOut: undefined,
          waypoints: reversed ? wireWaypoints(wire).reverse() : wireWaypoints(wire),
        };
      }));
      return;
    }

    const nextBundleId = affectedWires.length > 1 ? (existingBundleId ?? uid()) : undefined;
    const sharedWire = affectedWires.find((wire) => wire.bundleEndpoints) ?? affectedWires[0];
    const sharedControl = sharedWire.control;
    const sharedWaypoints = sharedWire.waypoints ?? affectedWires.find((wire) => wire.waypoints?.length)?.waypoints;
    const sharedA = resolveWorldPort(sharedWire.bundleReversed ? sharedWire.b : sharedWire.a);
    const sharedB = resolveWorldPort(sharedWire.bundleReversed ? sharedWire.a : sharedWire.b);
    // Guides are pure geometry and the trunk adopts the shared wire's; only real terminals must agree.
    const waypointShape = (points: WireWaypoint[] = []) => JSON.stringify(points.filter((point) => point.kind !== 'guide')
      .map(({ x, y, terminal }) => [x, y, terminal ?? 'wago']));
    const sharedTerminals = waypointShape(sharedWaypoints);
    if (affectedWires.some((wire) => wire.waypoints?.some((point) => point.kind !== 'guide')
      && waypointShape(wire.waypoints) !== sharedTerminals)) {
      setNotice('所选导线有不同的中间端子路径，请先统一端子路径再合并线束。现有端子已保留。');
      return;
    }

    setWires((current) => current.map((wire) => affectedIds.has(wire.id)
      ? {
          ...wire,
          routingStyle: style,
          bundleId: nextBundleId,
          bundleStart: undefined,
          bundleEnd: undefined,
          bundleEndpoints: sharedWire.bundleEndpoints,
          bundleReversed: wire.bundleEndpoints && wire.bundleId === sharedWire.bundleId ? wire.bundleReversed
            : sharedWire.bundleEndpoints && sharedA && sharedB && resolveWorldPort(wire.a) && resolveWorldPort(wire.b)
              ? wireEndsReversed(resolveWorldPort(wire.a)!, resolveWorldPort(wire.b)!, sharedA, sharedB) : undefined,
          bundleLeadIn: wire.bundleEndpoints ? wire.bundleLeadIn : sharedWire.bundleLeadIn,
          bundleLeadOut: wire.bundleEndpoints ? wire.bundleLeadOut : sharedWire.bundleLeadOut,
          pathMode: sharedWire.pathMode,
          cornerRadius: sharedWire.cornerRadius,
          control: sharedControl,
          waypoints: sharedWaypoints?.map((point) => ({ ...point })),
        }
      : wire));
  };

  const restoreSelectedWiring = () => {
    setWires((current) => current.map((wire) =>
      selectedWires.has(wire.id) || Boolean(wire.bundleId && selectedBundleIds.has(wire.bundleId))
        ? { ...wire, control: undefined, waypoints: undefined, bundleLeadIn: undefined, bundleLeadOut: undefined }
        : wire,
    ));
  };

  const applyWaypointsToWireGroup = (wireId: string, update: (points: WireWaypoint[]) => WireWaypoint[],
    field: 'waypoints' | 'bundleLeadIn' | 'bundleLeadOut' = 'waypoints') => {
    setWires(current => updateWireWaypoints(current, wireId, update, pairedWireGroups(current, parts, partDefs), field));
  };

  const changeWireWaypoint = (wireId: string, waypointId: string, point?: { x: number; y: number }) => {
    const orthogonal = wires.find((wire) => wire.id === wireId);
    applyWaypointsToWireGroup(wireId, (waypoints) => point
      ? orthogonal && usesOrthogonalCorners(orthogonal) ? moveOrthogonalCorner(waypoints, waypointId, point)
        : waypoints.map((waypoint) => waypoint.id === waypointId && !waypoint.locked ? { ...waypoint, ...point } : waypoint)
      : waypoints.filter((waypoint) => waypoint.id !== waypointId));
  };

  /** Replace an orthogonal wire's corners, e.g. after sliding one of its segments. */
  const setWireCorners = (wireId: string, corners: Array<{ x: number; y: number }>) => {
    applyWaypointsToWireGroup(wireId, (waypoints) => corners.map((corner, index) => ({
      id: waypoints[index]?.kind === 'guide' ? waypoints[index].id : uid(), x: corner.x, y: corner.y, kind: 'guide' as const })));
    setWires((current) => current.map((wire) => wire.id === wireId ? { ...wire, control: undefined } : wire));
  };

  /** Returns the wire that owns the new guide, so the canvas can keep dragging it. */
  const addWireGuide = (wireId: string, point?: { x: number; y: number }, trunk = false) => {
    const target = wires.find(w => w.id === wireId);
    if (!target) return null;
    const geometry = buildWireGeometry(wires, resolveWorldPort, () => 0, cables);
    const route = geometry.routes.get(wireId);
    if (!route) return null;
    const editor = route.editorWire;
    const location = point ?? route.control;
    let field: 'waypoints' | 'bundleLeadIn' | 'bundleLeadOut' = 'waypoints';
    const bundle = geometry.bundles.find(b => b.wireIds.includes(wireId));
    if (bundle && point && !trunk) {
      const trunkDistance = projectOntoRoute(bundle.points, location).distance;
      const inDistance = projectOntoRoute(route.visiblePoints[0], location).distance;
      const outDistance = projectOntoRoute(route.visiblePoints[1], location).distance;
      if (inDistance < trunkDistance || outDistance < trunkDistance) field = inDistance <= outDistance ? 'bundleLeadIn' : 'bundleLeadOut';
    }
    const editId = field === 'waypoints' ? editor.id : wireId;
    const guideId = uid();
    applyWaypointsToWireGroup(editId, points => {
      const guide: WireWaypoint = { x: location.x, y: location.y, id: guideId, kind: 'guide' };
      const along = projectOntoRoute(route.points, location).along;
      const index = points.findIndex(p => projectOntoRoute(route.points, p).along > along);
      const next = [...points];
      next.splice(index < 0 ? next.length : index, 0, guide);
      return next;
    }, field);
    return { wireId: editId, waypointId: guideId };
  };

  // Undo, redo and deletes can remove selected items; drop them so no panel edits a ghost.
  const liveParts = useMemo(() => new Set(parts.map((part) => part.uid)), [parts]);
  const liveWires = useMemo(() => new Set(wires.map((wire) => wire.id)), [wires]);
  if ([...selectedParts].some((id) => !liveParts.has(id))) setSelectedParts(new Set([...selectedParts].filter((id) => liveParts.has(id))));
  if ([...selectedWires].some((id) => !liveWires.has(id))) setSelectedWires(new Set([...selectedWires].filter((id) => liveWires.has(id))));
  if (pendingFrom && !liveParts.has(pendingFrom.uid)) setPendingFrom(null);

  // Only shown while no part or wire is selected, so the panels never compete.
  const selectedAnnotation = selectedParts.size === 0 && selectedWires.size === 0
    ? annotations.find((item) => item.id === selectedAnnotationId) : undefined;
  const addAnnotation = (kind: AnnotationKind) => {
    const svg = svgRef.current;
    const width = svg?.clientWidth ?? 1000;
    const height = svg?.clientHeight ?? 700;
    const defaults = ANNOTATION_DEFAULTS[kind];
    const center = { x: (width / 2 - view.x) / view.k, y: (height / 2 - view.y) / view.k };
    const annotation: Annotation = { ...defaults, id: uid(), x: Math.round(center.x - defaults.w / 2), y: Math.round(center.y - defaults.h / 2) };
    setAnnotations((current) => [...current, annotation]);
    setSelectedParts(new Set());
    setSelectedWires(new Set());
    setSelectedAnnotationId(annotation.id);
  };
  const deleteAnnotation = (id: string) => {
    setAnnotations((current) => current.filter((item) => item.id !== id));
    setSelectedAnnotationId(null);
  };

  const changeWireWaypointTerminal = (wireId: string, waypointId: string, terminal: WireTerminalType) => {
    applyWaypointsToWireGroup(wireId, (waypoints) => waypoints.map((waypoint) =>
      waypoint.id === waypointId ? { ...waypoint, terminal } : waypoint,
    ));
  };

  const onPortClick = (end: WireEnd) => {
    setPendingInlineWireId(null);
    if (!pendingFrom) {
      setPendingFrom(end);
      return;
    }
    if (pendingFrom.uid === end.uid && pendingFrom.portId === end.portId) {
      setPendingFrom(null);
      return;
    }
    if (pendingFrom.uid === end.uid) {
      setPendingFrom(end); // 同一元件上换起点
      return;
    }
    const issue = connectionIssue(pendingFrom, end, parts, partDefs);
    if (issue) { setNotice(issue); return; }
    if (wireGaugeRule({a:pendingFrom,b:end},parts,partDefs).id === 'pneumatic' && wires.some(w => [w.a,w.b].some(p => (p.uid === end.uid && p.portId === end.portId) || (p.uid === pendingFrom.uid && p.portId === pendingFrom.portId)))) { setNotice('气口已连接，请添加三通或分气块进行分支。'); return; }
    setNotice('');
    setWires((current) => connectWireEnds(current, pendingFrom, end, parts, partDefs, WIRE_COLORS[0].c));
    setPendingFrom(null);
  };

  const recolorSelected = (color: string) => setWires((current) => current.map((wire) =>
    selectedWires.has(wire.id) && (!cables.has(wire.id) || cables.get(wire.id)![0].id === wire.id) ? { ...wire, color } : wire));

  const setPartFuse = (uid2: string, channel: number, rating?: FuseRating) => {
    setParts((current) => current.map((part) => {
      const def = partDefs.get(part.partId);
      if (part.uid !== uid2 || !def?.fuseChannels || !Number.isInteger(channel) || channel < 0 || channel >= def.fuseChannels
        || (rating !== undefined && !allowedFuseRatings(def, channel).includes(rating))) return part;
      const fuses = { ...(part.fuses ?? {}) };
      if (rating) fuses[channel] = rating;
      else delete fuses[channel];
      return { ...part, fuses };
    }));
  };

  const fuseItems = (uid2: string, channel: number): ToolMenuItem[] => {
    const part = parts.find((item) => item.uid === uid2);
    const def = part && partDefs.get(part.partId);
    if (!part || !def) return [];
    const current = part.fuses?.[channel];
    return [
      ...allowedFuseRatings(def, channel).map((rating) => ({ label: `${rating} A`, swatch: FUSE_COLOR[rating], hint: current === rating ? '当前' : undefined,
        onSelect: () => setPartFuse(uid2, channel, rating) })),
      { label: '空槽', divider: true, hint: current === undefined ? '当前' : undefined, onSelect: () => setPartFuse(uid2, channel) },
    ];
  };

  /* ---------- 示例 ---------- */

  /** Bundled examples open as separate projects and never overwrite the current one. */
  const loadExample = async (file: string, name: string) => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}examples/${file}`);
      if (!response.ok) throw new Error('示例下载失败');
      await openSourceFile(new File([await response.text()], `${name}.frcwire`), true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '示例加载失败');
    }
  };
  const loadDemo = () => loadExample('frc-control-system.frcwire', 'FRC 控制系统示例');

  // Demo always opens a separate project; cleanup also prevents StrictMode double loading.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('demo') !== '1') return;
    const timer = window.setTimeout(() => {
      loadDemo();
      const url = new URL(window.location.href);
      url.searchParams.delete('demo');
      window.history.replaceState(window.history.state, '', url);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- 视图 ---------- */

  const moveParts = (dx: number, dy: number, uids: string[]) => updateActiveProject((project) => {
    const moved = new Set(project.parts.filter((part) => uids.includes(part.uid) && !part.locked).map((part) => part.uid));
    return {
      ...project,
      parts: followMountedMufflers(project.parts, project.parts.map((part) => moved.has(part.uid) ? { ...part, x: part.x + dx, y: part.y + dy } : part), partDefs),
      wires: followMovedParts(project.wires, project.parts, partDefs, moved, dx, dy),
    };
  });
  const selectAll = () => {
    setSelectedParts(new Set(parts.map((part) => part.uid)));
    setSelectedWires(new Set(wires.map((wire) => wire.id)));
    setSelectedAnnotationId(null);
  };

  /** Zoom about the canvas centre, clamped to the canvas zoom range. */
  const zoomTo = (k: number) => {
    const svg = svgRef.current;
    const cx = (svg?.clientWidth ?? 1000) / 2;
    const cy = (svg?.clientHeight ?? 700) / 2;
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, k));
    setView((current) => ({ k: next, x: cx - (cx - current.x) / current.k * next, y: cy - (cy - current.y) / current.k * next }));
  };
  const zoomBy = (factor: number) => zoomTo(view.k * factor);

  const fitView = (targetParts: PlacedPart[] = parts) => {
    if (!svgRef.current || (targetParts.length === 0 && !backgroundImage && annotations.length === 0)) return;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    if (backgroundImage) {
      minX = backgroundImage.x;
      minY = backgroundImage.y;
      maxX = backgroundImage.x + backgroundImage.width;
      maxY = backgroundImage.y + backgroundImage.height;
    }
    targetParts.forEach((p) => {
      const def = partDefs.get(p.partId);
      if (!def) return;
      const { w, h } = partSize(def, p);
      const r = (p.rot * Math.PI) / 180;
      const cos = Math.abs(Math.cos(r));
      const sin = Math.abs(Math.sin(r));
      const bw = w * cos + h * sin;
      const bh = w * sin + h * cos;
      const cx = p.x + w / 2;
      const cy = p.y + h / 2;
      minX = Math.min(minX, cx - bw / 2);
      minY = Math.min(minY, cy - bh / 2);
      maxX = Math.max(maxX, cx + bw / 2);
      maxY = Math.max(maxY, cy + bh / 2 + 24);
    });
    if (targetParts === parts) {
      const bounds = svgRef.current.querySelector('g')?.getBBox();
      if (bounds && bounds.width > 0 && bounds.height > 0) {
        minX = Math.min(minX, bounds.x);
        minY = Math.min(minY, bounds.y);
        maxX = Math.max(maxX, bounds.x + bounds.width);
        maxY = Math.max(maxY, bounds.y + bounds.height);
      }
    }
    const rect = svgRef.current.getBoundingClientRect();
    // The undo / view / export controls float over the top edge; keep the drawing below them.
    const pad = { side: 40, top: 64, bottom: 32 };
    const kx = (rect.width - pad.side * 2) / (maxX - minX);
    const ky = (rect.height - pad.top - pad.bottom) / (maxY - minY);
    const k = Math.min(2, Math.max(0.15, Math.min(kx, ky)));
    setView({
      k,
      x: rect.width / 2 - ((minX + maxX) / 2) * k,
      y: pad.top + (rect.height - pad.top - pad.bottom) / 2 - ((minY + maxY) / 2) * k,
    });
  };

  useEffect(() => {
    if (!fitAfterOpenRef.current) return;
    fitAfterOpenRef.current = false;
    // Wait one frame so the new page's SVG content exists for getBBox.
    const frame = window.requestAnimationFrame(() => fitView());
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEngineeringProjectId, activeProjectId]);

  // A selection hidden by the inspector is revealed by the smallest pan, and only once the pointer is up.
  useEffect(() => {
    if (selectedParts.size === 0) return;
    let frame = 0;
    const reveal = () => {
      frame = window.requestAnimationFrame(() => {
        const area = canvasAreaRef.current?.getBoundingClientRect();
        const box = canvasAreaRef.current?.querySelector('[data-selection-outline]')?.getBoundingClientRect();
        if (!area || !box) return;
        const panel = document.querySelector('[data-inspector]')?.getBoundingClientRect();
        const covered = panel && panel.top > area.top + 8 && box.right > panel.left && box.left < panel.right ? box.bottom + 16 - panel.top : 0;
        if (covered > 0) setView((current) => ({ ...current, y: current.y - Math.min(covered, Math.max(0, box.top - area.top - 64)) }));
        const over = box.right + 24 - area.right;
        if (over > 0) setView((current) => ({ ...current, x: current.x - Math.min(over, Math.max(0, box.left - area.left - 24)) }));
      });
    };
    window.addEventListener('pointerup', reveal, { once: true });
    return () => { window.removeEventListener('pointerup', reveal); window.cancelAnimationFrame(frame); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedParts]);

  // The drawing stays where it is on screen while panels open, close or resize the canvas.
  useEffect(() => {
    const element = canvasAreaRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    let last = element.getBoundingClientRect();
    const observer = new ResizeObserver(() => {
      const next = element.getBoundingClientRect();
      const dx = last.left - next.left;
      const dy = last.top - next.top;
      last = next;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      setView((current) => ({ ...current, x: current.x + dx, y: current.y + dy }));
    });
    observer.observe(element);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEngineeringProjectId, activeProjectId]);

  /* ---------- 导出 PNG ---------- */

  const exportPNG = async () => {
    const svg = svgRef.current;
    if (!svg || (parts.length === 0 && !backgroundImage && annotations.length === 0)) {
      setNotice('画布上还没有底盘图或器件');
      return;
    }
    // 计算内容包围盒（世界坐标）
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    if (backgroundImage) {
      minX = backgroundImage.x;
      minY = backgroundImage.y;
      maxX = backgroundImage.x + backgroundImage.width;
      maxY = backgroundImage.y + backgroundImage.height;
    }
    parts.forEach((p) => {
      const def = partDefs.get(p.partId);
      if (!def) return;
      const { w, h } = partSize(def, p);
      const r = (p.rot * Math.PI) / 180;
      const cos = Math.abs(Math.cos(r));
      const sin = Math.abs(Math.sin(r));
      const bw = w * cos + h * sin;
      const bh = w * sin + h * cos;
      const cx = p.x + w / 2;
      const cy = p.y + h / 2;
      minX = Math.min(minX, cx - bw / 2);
      minY = Math.min(minY, cy - bh / 2);
      maxX = Math.max(maxX, cx + bw / 2);
      maxY = Math.max(maxY, cy + bh / 2 + 26);
    });
    const bounds = svg.querySelector('g')?.getBBox();
    if (bounds && bounds.width > 0 && bounds.height > 0) {
      minX = Math.min(minX, bounds.x);
      minY = Math.min(minY, bounds.y);
      maxX = Math.max(maxX, bounds.x + bounds.width);
      maxY = Math.max(maxY, bounds.y + bounds.height);
    }
    const pad = 40;
    minX -= pad;
    minY -= pad;
    maxX += pad;
    maxY += pad;

    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('[data-export-ignore]').forEach((element) => element.remove());
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // An SVG drawn through <img> cannot reach the page's fonts; embed the drawing font.
    const fontCss = await embeddedDrawingFontCss();
    if (fontCss) {
      const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      style.textContent = fontCss;
      clone.insertBefore(style, clone.firstChild);
    }
    // 内联图片为 dataURL，避免污染 canvas
    const images = Array.from(clone.querySelectorAll('image'));
    let imageFailed = false;
    await Promise.all(
      images.map(async (im) => {
        const href = im.getAttribute('href');
        if (!href || href.startsWith('data:')) return;
        try {
          const resp = await fetch(href);
          if (!resp.ok) throw new Error('图片加载失败');
          const blob = await resp.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result as string);
            fr.onerror = () => reject(fr.error);
            fr.readAsDataURL(blob);
          });
          im.setAttribute('href', dataUrl);
        } catch {
          imageFailed = true;
        }
      }),
    );
    if (imageFailed) {
      setNotice('导出未完成：部分器件图片加载失败，请待图片加载完成后重试。');
      return;
    }
    // viewBox 取屏幕坐标系中对应的世界包围盒
    const vbX = minX * view.k + view.x;
    const vbY = minY * view.k + view.y;
    const vbW = (maxX - minX) * view.k;
    const vbH = (maxY - minY) * view.k;
    const scale = Math.min(3, 2400 / vbW);
    clone.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`);
    clone.setAttribute('width', String(Math.round(vbW * scale)));
    clone.setAttribute('height', String(Math.round(vbH * scale)));

    const xml = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vbW * scale);
      canvas.height = Math.round(vbH * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = posterMode ? '#ffffff' : '#f8fafc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = sourceFilename(`${activeEngineeringProject.name} - ${activeProject.name}`).replace(/\.frcwire$/, '.png');
      a.click();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setNotice('导出失败，请重试');
    };
    img.src = url;
  };

  /* ---------- 快捷键 ---------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || history.interacting) return;
      const target = e.target as HTMLElement;
      if (showCustom || showBomSettings || !(target instanceof Element) || target.closest('[role="dialog"], [role="menu"], textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="range"], [type="checkbox"])')) return;
      const modifier = e.ctrlKey || e.metaKey;
      // Drop-downs and sliders in the panels keep focus after use; deleting and undoing must still work from there.
      if (target.closest('select, input') && e.key !== 'Delete' && e.key !== 'Backspace' && !modifier) return;
      if (modifier && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if (modifier && e.key.toLowerCase() === 'y') {
        e.preventDefault(); redo();
      } else if (modifier && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveSourceFile();
      } else if (modifier && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        sourceInputRef.current?.click();
      } else if (modifier && e.key.toLowerCase() === 'c') {
        if (selectedParts.size > 0 || selectedWires.size > 0) {
          e.preventDefault();
          copySelection();
        }
      } else if (modifier && e.key.toLowerCase() === 'v') {
        if (clipboard) {
          e.preventDefault();
          pasteSelection();
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedAnnotation) deleteAnnotation(selectedAnnotation.id);
        else deleteSelection();
      } else if (e.key === 'Escape') {
        if (placing) setPlacing(null);
        else if (pendingInlineWireId) setPendingInlineWireId(null);
        else if (pendingFrom) setPendingFrom(null);
        else {
          setSelectedParts(new Set());
          setSelectedWires(new Set());
          setSelectedAnnotationId(null);
        }
      } else if (!modifier && (e.key === 'r' || e.key === 'R')) {
        rotateSelected();
      } else if (modifier && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        selectAll();
      } else if (modifier && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        zoomBy(1.25);
      } else if (modifier && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        zoomBy(1 / 1.25);
      } else if (modifier && e.key === '0') {
        e.preventDefault();
        fitView();
      } else if (modifier && e.key === '1') {
        e.preventDefault();
        zoomTo(1);
      } else if (!modifier && (e.key === 'f' || e.key === 'F')) {
        fitView();
      } else if (!modifier && (e.key === 'l' || e.key === 'L')) {
        if (selectedParts.size > 0) toggleLockSelected();
      } else if (!modifier && (e.key === 'p' || e.key === 'P')) {
        togglePosterMode();
      } else if (!modifier && e.key.startsWith('Arrow') && e.target === svgRef.current && !selCount && !selectedAnnotation && parts.length > 0) {
        // The canvas is one tab stop: arrows walk the parts, Tab then enters the selected part's ports and wires.
        e.preventDefault();
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        walkRef.current = (walkRef.current + step + parts.length) % parts.length;
        setSelectedParts(new Set([parts[walkRef.current].uid]));
      } else if (!modifier && e.key.startsWith('Arrow') && (selectedParts.size > 0 || selectedAnnotation)) {
        // Nudge by 1 mm, or 10 mm with Shift; one undo step per key press.
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (selectedAnnotation) {
          setAnnotations((current) => current.map((item) => item.id === selectedAnnotation.id ? { ...item, x: item.x + dx, y: item.y + dy } : item));
        } else moveParts(dx, dy, [...selectedParts]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ---------- 渲染 ---------- */

  const selectConnection = (id: string) => {
    setSelectedParts(new Set());
    setSelectedAnnotationId(null);
    setPendingInlineWireId(null);
    setBackgroundEditing(false);
    setSelectedWires(new Set(cables.get(id)?.map((wire) => wire.id) ?? [id]));
  };
  // Only actions that apply to everything selected: rotate and lock are part-only.
  const partsOnly = selectedParts.size > 0 && selectedWires.size === 0;
  const selectionActions: SelectionAction[] = [
    ...(partsOnly ? [
      { key: 'rotate', title: '旋转 (R)', icon: <RotateCw aria-hidden="true" />, disabled: !canRotateSelected, onSelect: rotateSelected },
      { key: 'lock', title: shouldLockSelected ? '锁定 (L)' : '解锁 (L)', icon: shouldLockSelected ? <Lock aria-hidden="true" /> : <Unlock aria-hidden="true" />, onSelect: toggleLockSelected },
    ] : []),
    ...(canRestoreSelectedWiring ? [{ key: 'reroute', title: '重新布线', icon: <Route aria-hidden="true" />, onSelect: restoreSelectedWiring }] : []),
    { key: 'delete', title: `删除 (${keyLabel('Delete')})`, icon: <Trash2 aria-hidden="true" />, danger: true, disabled: deletableSelectionCount === 0, onSelect: deleteSelection },
  ];

  const removeInlineConnector = (wireId: string, connectorId: string) =>
    setWires((current) => updateInlineConnector(current, wireId, connectorId, undefined, parts, partDefs));

  const openCanvasMenu = (event: { clientX: number; clientY: number }) => {
    if (placing) { setPlacing(null); return; }
    // The canvas captures the pointer, so look up what is under it instead of trusting event.target.
    const target = document.elementFromPoint(event.clientX, event.clientY);
    if (!target || !svgRef.current?.contains(target)) return;
    const wireId = target.closest('[data-wire-id]')?.getAttribute('data-wire-id');
    const partUid = target.closest('[data-part-uid]')?.getAttribute('data-part-uid');
    const guide = target.closest<SVGElement>('[data-waypoint-id]')?.dataset;
    const connector = target.closest<SVGElement>('[data-inline-connector-id]')?.dataset;
    if (guide || connector) {
      // Points on a wire get their own short menu; the wire stays selected.
      setPendingFrom(null);
      if (connector && !selectedWires.has(connector.inlineWireId!)) selectConnection(connector.inlineWireId!);
      setMenu({ x: event.clientX, y: event.clientY, kind: 'canvas',
        ...(guide ? { guide: { wireId: guide.wireId!, id: guide.waypointId!, locked: guide.locked === 'true' } }
          : { connector: { wireId: connector!.inlineWireId!, id: connector!.inlineConnectorId! } }) });
      return;
    }
    setPendingFrom(null);
    if (wireId && !selectedWires.has(wireId)) selectConnection(wireId);
    else if (partUid && !selectedParts.has(partUid)) {
      setSelectedParts(new Set([partUid]));
      setSelectedWires(new Set());
      setSelectedAnnotationId(null);
    } else if (!wireId && !partUid) {
      setSelectedParts(new Set());
      setSelectedWires(new Set());
    }
    setMenu({ x: event.clientX, y: event.clientY, kind: 'canvas' });
  };
  const pointMenu = menu?.kind === 'canvas' ? menu : undefined;
  const canvasItems: ToolMenuItem[] = pointMenu?.guide ? [
    { label: pointMenu.guide.locked ? '解锁固定点' : '锁定固定点', onSelect: () => applyWaypointsToWireGroup(pointMenu.guide!.wireId,
      (points) => points.map((point) => point.id === pointMenu.guide!.id ? { ...point, locked: !point.locked } : point)) },
    { label: '删除固定点', divider: true, danger: true, onSelect: () => changeWireWaypoint(pointMenu.guide!.wireId, pointMenu.guide!.id) },
  ] : pointMenu?.connector ? [
    { label: '删除接点', danger: true, onSelect: () => removeInlineConnector(pointMenu.connector!.wireId, pointMenu.connector!.id) },
  ] : selCount > 0 ? [
    { label: '复制', hint: keyLabel('Ctrl+C'), onSelect: copySelection },
    ...(selectedWire && selectedParts.size === 0 && pointMenu ? [{ label: '加固定点', onSelect: () => {
      const rect = svgRef.current!.getBoundingClientRect();
      addWireGuide(selectedWire.id, { x: (pointMenu.x - rect.left - view.x) / view.k, y: (pointMenu.y - rect.top - view.y) / view.k });
    } }] : []),
    ...(partsOnly ? [
      { label: '旋转 90°', hint: 'R', disabled: !canRotateSelected, onSelect: rotateSelected },
      { label: shouldLockSelected ? '锁定' : '解锁', hint: 'L', onSelect: toggleLockSelected },
    ] : []),
    ...(canRestoreSelectedWiring ? [{ label: '重新布线', onSelect: restoreSelectedWiring }] : []),
    { label: '删除', hint: keyLabel('Delete'), divider: true, danger: true, disabled: deletableSelectionCount === 0, onSelect: deleteSelection },
  ] : [
    { label: '粘贴', hint: keyLabel('Ctrl+V'), disabled: !clipboard, onSelect: pasteSelection },
    { label: '全选', hint: keyLabel('Ctrl+A'), disabled: parts.length === 0, onSelect: selectAll },
    { label: '适应视图', hint: 'F', disabled: parts.length === 0, onSelect: () => fitView() },
  ];
  const bypass = breakerBypass(wires, parts);
  const placingDef = placing ? partDefs.get(placing) : undefined;
  const placingSize = placingDef && partSize(placingDef);

  return (
    <div className="wiresheet relative flex h-dvh w-screen overflow-hidden bg-[#f4f4f5] md:gap-2 md:p-2">
        <input
          ref={sourceInputRef}
          type="file"
          accept=".frcwire,application/json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void openSourceFile(file);
            event.currentTarget.value = '';
          }}
        />
        <input
          ref={backgroundInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) importBackgroundImage(file);
            event.currentTarget.value = '';
          }}
        />
      {libraryOpen && <button className="absolute inset-0 z-40 bg-slate-950/15 md:hidden" onClick={() => setLibraryOpen(false)} aria-label="关闭侧栏" />}
      {libraryOpen && <div className="absolute inset-y-0 left-0 z-[45] flex bg-[#f4f4f5] p-2 md:static md:z-auto md:p-0">
        <Sidebar
          projectName={activeEngineeringProject.name}
          renameField={renamingEngineeringProjectId ? <input autoFocus value={engineeringProjectNameDraft} onChange={(event) => setEngineeringProjectNameDraft(event.target.value)}
            onFocus={(event) => event.currentTarget.select()} onBlur={() => commitEngineeringProjectRename(activeEngineeringProjectId)}
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); else if (event.key === 'Escape') { cancelEngineeringProjectRenameRef.current = true; setRenamingEngineeringProjectId(null); } }}
            aria-label="工程名称" className="field-input mt-0 h-8 w-full" /> : undefined}
          projectItems={[
            ...engineeringProjects.map((project) => ({ label: project.name, hint: project.id === activeEngineeringProjectId ? '当前' : `${project.pages.length} 页`, onSelect: () => switchEngineeringProject(project.id) })),
            { label: '新建工程', divider: true, onSelect: addEngineeringProject },
            { label: '重命名工程', onSelect: renameActiveEngineeringProject },
            { label: '关闭工程', disabled: engineeringProjects.length <= 1, onSelect: closeActiveEngineeringProject },
          ]}
          fileItems={[
            { label: '导入工程', hint: keyLabel('Ctrl+O'), onSelect: () => sourceInputRef.current?.click() },
            { label: '导出工程', hint: keyLabel('Ctrl+S'), onSelect: saveSourceFile },
            { label: backgroundImage ? '更换底盘图' : '导入底盘图', divider: true, onSelect: () => backgroundInputRef.current?.click() },
            { label: '移除底盘图', disabled: !backgroundImage, onSelect: () => { setBackgroundImage(undefined); setBackgroundPanelOpen(false); setBackgroundEditing(false); } },
            { label: '导入自定义器件', onSelect: () => setShowCustom(true) },
            { label: '电路控制系统示例', divider: true, hint: '新工程', onSelect: loadDemo },
            { label: '气动系统示例', hint: '新工程', onSelect: () => { void loadExample('frc-pneumatics.frcwire', 'FRC 气动示例'); } },
            { label: 'BOM 导出设置', divider: true, onSelect: () => setShowBomSettings(true) },
            { label: '清空当前页面', divider: true, danger: true,
              disabled: parts.length === 0 && wires.length === 0 && !backgroundImage && annotations.length === 0, onSelect: clearAll },
          ]}
          onCollapse={() => setLibraryOpen(false)}
        >
          <LibraryPanel
            defs={[...BUILTIN_PARTS, ...customParts]}
            usedPartIds={new Set([...engineeringProjects.flatMap((project) => project.pages.flatMap((page) => page.parts.map((part) => part.partId))), ...(clipboard?.parts.map((part) => part.partId) ?? [])])}
            onAdd={(partId, auto) => {
              if (auto) addPart(partId); else startPlacing(partId);
              if (window.innerWidth < 768) setLibraryOpen(false);
            }}
            onDeleteCustom={deleteCustomPart}
          />
        </Sidebar>
      </div>}

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-white md:rounded-xl md:border md:border-black/5 md:shadow-sm">
        <div ref={canvasAreaRef} className={`relative min-h-0 flex-1 ${placing ? '[&_svg]:!cursor-none' : ''}`} onContextMenu={(event) => {
            event.preventDefault();
            // Browsers disagree on whether this fires on press or release; right clicks are handled on release below.
            if (IS_MAC && event.ctrlKey) openCanvasMenu(event);
          }}
          onPointerUpCapture={(event) => {
            // A right-button drag pans the canvas; only a click opens the menu.
            if (event.button === 2 && Math.hypot(event.clientX - pointerRef.current.x, event.clientY - pointerRef.current.y) <= 4) openCanvasMenu(event);
          }}
          onPointerDownCapture={(event) => {
            pointerRef.current = { x: event.clientX, y: event.clientY };
            if (!placing || event.button !== 0 || !svgRef.current?.contains(event.target as Node)) return;
            event.stopPropagation();
            const rect = svgRef.current.getBoundingClientRect();
            addPart(placing, { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k });
            // Shift keeps the part on the pointer to place several in a row.
            if (!event.shiftKey) setPlacing(null);
          }}
          onPointerMove={(event) => {
            if (!placing) return;
            const rect = event.currentTarget.getBoundingClientRect();
            setGhost({ x: event.clientX - rect.left, y: event.clientY - rect.top });
          }}
          onPointerLeave={() => setGhost(null)}
          onDragOver={(event) => {
          if (event.dataTransfer.types.includes('application/x-wiresheet-part')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }
        }} onDrop={(event) => {
          const partId = event.dataTransfer.getData('application/x-wiresheet-part');
          const rect = svgRef.current?.getBoundingClientRect();
          if (!rect || !partDefs.has(partId)) return;
          event.preventDefault();
          addPart(partId, { x: (event.clientX - rect.left - view.x) / view.k, y: (event.clientY - rect.top - view.y) / view.k });
          if (window.innerWidth < 768) setLibraryOpen(false);
        }}>
          <WiringCanvas
            onInteractionStart={history.begin}
            onInteractionEnd={history.end}
            keyboardShortcutsDisabled={showCustom || showBomSettings}
            backgroundImage={backgroundImage}
            backgroundEditing={backgroundEditing && backgroundPanelOpen}
            onBackgroundChange={setBackgroundImage}
            tool={tool}
            showGrid={showGrid}
            parts={parts}
            wires={wires}
            partDefs={partDefs}
            selectedParts={selectedParts}
            selectedWires={selectedWires}
            pendingFrom={pendingFrom}
            pendingInlineWireId={selectedWire?.id === pendingInlineWireId ? pendingInlineWireId : null}
            inlineKind={inlineKind}
            view={view}
            svgRef={svgRef}
            onViewChange={setView}
            onMoveSelectedBy={moveParts}
            onPartsDropped={(uids) => setParts((current) => screwOnDropped(current, partDefs, uids))}
            onPartClick={(uid2, additive) => {
              setPendingInlineWireId(null);
              if (!additive) setSelectedWires(new Set());
              setSelectedParts((prev) => {
                if (!additive) return new Set([uid2]);
                const next = new Set(prev);
                if (next.has(uid2)) next.delete(uid2);
                else next.add(uid2);
                return next;
              });
            }}
            onMarqueeSelect={({ partUids, wireIds }, additive) => {
              setPendingInlineWireId(null);
              if (wireIds.length > 0) {
                setSelectedParts(new Set());
                setSelectedWires((prev) => (additive ? new Set([...prev, ...wireIds]) : new Set(wireIds)));
                return;
              }
              setSelectedWires(new Set());
              setSelectedParts((prev) => (additive ? new Set([...prev, ...partUids]) : new Set(partUids)));
            }}
            onWireClick={(id, additive) => {
              setPendingInlineWireId(null);
              if (!additive) setSelectedParts(new Set());
              setSelectedWires((prev) => {
                const ids = cables.get(id)?.map((wire) => wire.id) ?? [id];
                if (!additive) return new Set(ids);
                const next = new Set(prev);
                if (ids.every((id) => next.has(id))) ids.forEach((id) => next.delete(id));
                else ids.forEach((id) => next.add(id));
                return next;
              });
            }}
            onWireControlChange={(id, control) => {
              setWires((current) => {
                const target = current.find((wire) => wire.id === id);
                const cableIds = new Set((pairedWireGroups(current, parts, partDefs).get(id) ?? []).map((wire) => wire.id));
                return current.map((wire) =>
                  wire.id === id || cableIds.has(wire.id) || Boolean(target?.bundleId && wire.bundleId === target.bundleId)
                    ? { ...wire, control }
                    : wire,
                );
              });
            }}
            onInlineConnectorChange={(wireId, connectorId, position, kind) => setWires((current) => updateInlineConnector(current, wireId, connectorId, position, parts, partDefs, kind))}
            onInlineConnectorRemove={removeInlineConnector}
            onInlinePlacementComplete={() => setPendingInlineWireId(null)}
            onBundleEndpointsChange={(id, bundleEndpoints) => {
              setWires((current) => {
                const target = current.find((wire) => wire.id === id);
                if (bundleEndpoints) {
                  const { entry, exit } = bundleEndpoints;
                  const dx = exit.x - entry.x;
                  const dy = exit.y - entry.y;
                  const nx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) || 1 : 0;
                  const ny = nx ? 0 : Math.sign(dy) || 1;
                  bundleEndpoints = { entry: { ...entry, nx: -nx, ny: -ny }, exit: { ...exit, nx, ny } };
                }
                return current.map((wire) => wire.id === id || Boolean(target?.bundleId && wire.bundleId === target.bundleId)
                  ? { ...wire, bundleEndpoints, control: undefined } : wire);
              });
            }}
            onWireWaypointChange={changeWireWaypoint}
            onWireCorners={setWireCorners}
            onAddWireGuide={addWireGuide}
            onPortClick={onPortClick}
            onNotice={setNotice}
            onFuseClick={(uid2, channel) => setMenu({ ...pointerRef.current, kind: 'fuse', uid: uid2, channel })}
            onBackgroundClick={() => {
              if (pendingInlineWireId) setPendingInlineWireId(null);
              else if (pendingFrom) setPendingFrom(null);
              else {
                setSelectedParts(new Set());
                setSelectedWires(new Set());
                setSelectedAnnotationId(null);
              }
            }}
            onPartLabelOffset={(uid, offset) => setParts((current) => current.map((part) => part.uid === uid ? { ...part, labelOffset: offset } : part))}
            annotations={annotations}
            selectedAnnotationId={selectedAnnotation?.id ?? null}
            onAnnotationSelect={(id) => {
              setSelectedParts(new Set());
              setSelectedWires(new Set());
              setSelectedAnnotationId(id);
            }}
            onAnnotationChange={(id, patch) => setAnnotations((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))}
            posterMode={posterMode}
            showPartLabels={showPartLabels}
          />
          {backgroundPanelOpen && backgroundImage && <BackgroundPanel background={backgroundImage} editing={backgroundEditing}
            onEditingChange={(editing) => { setBackgroundEditing(editing); setTool('select'); }} onChange={setBackgroundImage}
            onInteractionStart={history.begin} onInteractionEnd={history.end}
            onReplace={() => backgroundInputRef.current?.click()} onRemove={() => { setBackgroundImage(undefined); setBackgroundPanelOpen(false); setBackgroundEditing(false); }}
            onClose={() => { setBackgroundPanelOpen(false); setBackgroundEditing(false); }} />}
          {showShortcuts && (
            <div className="absolute bottom-3 right-3 z-10 max-h-[calc(100%-24px)] w-80 max-w-[calc(100%-24px)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600 shadow-lg" role="dialog" aria-label="快捷键">
              <div className="mb-2 text-[13px] font-semibold text-slate-800">快捷键与操作</div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {SHORTCUTS.map(([keys, action]) => [keyLabel(keys), action]).map(([keys, action]) => (
                  <div key={keys} className="contents">
                    <dt className="whitespace-nowrap"><kbd className="rounded border border-slate-200 bg-slate-50 px-1 text-xs text-slate-700">{keys}</kbd></dt>
                    <dd>{action}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {!libraryOpen && <button type="button" onClick={() => setLibraryOpen(true)} title="打开侧栏" aria-label="打开侧栏"
            className="absolute left-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-black/5 bg-white/90 text-slate-600 shadow-sm backdrop-blur hover:text-slate-900">
            <PanelLeft className="h-4 w-4" aria-hidden="true" />
          </button>}
          <div className="editor-toolbar absolute right-2 top-2 z-10 flex items-center gap-1.5" data-export-ignore="true">
            <div className="flex h-9 items-center gap-0.5 rounded-lg border border-black/5 bg-white/90 px-0.5 shadow-sm backdrop-blur" role="group" aria-label="历史与视图">
              <ToolBtn icon onClick={undo} disabled={!history.canUndo} title={`撤销 (${keyLabel('Ctrl+Z')})`}><Undo2 aria-hidden="true" /></ToolBtn>
              <ToolBtn icon onClick={redo} disabled={!history.canRedo} title={`重做 (${keyLabel('Ctrl+Shift+Z')})`}><Redo2 aria-hidden="true" /></ToolBtn>
              <ToolMenu label="视图" title="视图" icon={<Settings2 aria-hidden="true" />} items={[
                { label: posterMode ? '退出出图模式' : '出图模式', hint: 'P', onSelect: togglePosterMode },
                { label: showPartLabels ? '隐藏器件标签' : '显示器件标签', onSelect: () => togglePartLabels() },
                { label: showGrid ? '隐藏网格' : '显示网格', onSelect: () => setShowGrid(!showGrid) },
                { label: backgroundPanelOpen ? '完成调整底盘图' : '调整底盘图', divider: true, disabled: !backgroundImage, onSelect: () => {
                  setBackgroundPanelOpen(!backgroundPanelOpen);
                  setBackgroundEditing(!backgroundPanelOpen);
                  setTool('select');
                } },
              ]} />
            </div>
            <ToolMenu label="导出" title="导出" showLabel icon={<Download className="h-4 w-4" aria-hidden="true" />}
              trigger="flex h-9 items-center gap-1.5 rounded-lg bg-accent-700 px-3 text-[13px] font-medium text-white shadow-sm hover:bg-accent-800"
              items={[
                { label: '导出 PNG', disabled: parts.length === 0 && !backgroundImage && annotations.length === 0, onSelect: exportPNG },
                { label: bomExportBusy ? 'BOM 导出中…' : '导出 BOM (Excel)', disabled: bomExportBusy || !bomHasContent, onSelect: () => { void exportBOM(); } },
              ]} />
          </div>
          {placing && placingDef && placingSize && ghost && (
            <div className="pointer-events-none absolute z-10 opacity-60" style={{ left: ghost.x - placingSize.w * view.k / 2, top: ghost.y - placingSize.h * view.k / 2 }}>
              <PartArtwork def={placingDef} width={placingSize.w * view.k} height={placingSize.h * view.k} stretchToFit />
            </div>
          )}
          {placing && <div role="status" className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-[13px] text-white shadow-sm">点击画布放置，Esc 取消</div>}
          {!placing && bypass && (
            <button type="button" role="alert" onClick={() => selectConnection(cables.get(bypass.id)?.[0].id ?? bypass.id)} title="选中这根导线"
              className="absolute left-1/2 top-14 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg border border-red-200 bg-white px-3 py-1.5 text-[13px] font-medium text-red-700 shadow-sm hover:bg-red-50 lg:top-3">
              电池未经 120A 主断路器
            </button>
          )}
          {parts.length === 0 && annotations.length === 0 && !backgroundImage && !pendingFrom && !placing && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" data-export-ignore="true">
              <div className="pointer-events-auto text-center">
                <p className="text-[15px] font-medium text-slate-800">先放器件，再从端口拉出导线</p>
                <p className="mt-2 text-[13px] text-slate-600">
                  <button type="button" className="font-medium text-slate-900 underline underline-offset-4" onClick={() => { void loadDemo(); }}>打开控制系统示例</button>
                  <span className="mx-2">或</span>
                  <button type="button" className="font-medium text-slate-900 underline underline-offset-4" onClick={() => sourceInputRef.current?.click()}>导入工程</button>
                </p>
              </div>
            </div>
          )}
          {/* Notices float over the canvas bottom edge so they never resize the drawing. */}
          {notice && !persistence.error && (
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
              <div role={noticeTone === 'warning' ? 'alert' : 'status'}
                className={`pointer-events-auto flex max-w-xl items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] shadow-sm ${
                  noticeTone === 'info' ? 'bg-slate-900 text-white' : 'border border-black/10 bg-white text-slate-900'}`}>
                <span>{noticeTone === 'warning' ? '⚠ ' : ''}{notice}</span>
                {recovery !== undefined && <button className="underline" onClick={() => downloadRecovery(recovery)}>导出原始存档</button>}
                <button aria-label="关闭提示" onClick={() => setNotice('')}
                  className={`-mr-1 flex h-5 w-5 items-center justify-center rounded ${noticeTone === 'info' ? 'hover:bg-white/15' : 'hover:bg-slate-100'}`}>×</button>
              </div>
            </div>
          )}
          {menu && <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)}
            label={menu.kind === 'fuse' ? `CH ${menu.channel} 保险丝` : '画布操作'} items={menu.kind === 'fuse' ? fuseItems(menu.uid, menu.channel) : canvasItems} />}
          {!pendingFrom && !placing && <SelectionToolbar containerRef={canvasAreaRef} count={selCount} actions={selectionActions}
            extra={selectedWires.size > 0 && selectedParts.size === 0 ? <ToolMenu label="导线颜色" title="导线颜色"
              icon={<span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15" style={{ background: selectedWire?.color ?? '#94a3b8' }} />}
              items={WIRE_COLORS.map(({ c, n }) => ({ label: `${n}色`, swatch: c, onSelect: () => recolorSelected(c) }))} /> : undefined} />}
        </div>

      {persistence.error && <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-slate-200 bg-white px-3 py-1.5 text-[13px] text-red-600" role="alert">
        <span className="flex-1">{persistence.error}</span>
        <button className="underline" onClick={saveSourceFile}>导出工程备份</button>
        {backend && <button className="underline" onClick={persistence.retry}>重试保存</button>}
        {recovery !== undefined && <button className="underline" onClick={() => downloadRecovery(recovery)}>导出原始存档</button>}
      </div>}

      {/* 画布卡片底栏：页签 · 绘制工具 · 状态与缩放 */}
      <div className="workspace-nav flex h-11 shrink-0 items-center gap-2 border-t border-slate-100 px-2 text-xs text-slate-500">
        <div className="flex min-w-0 flex-1 items-center">
        <div className="toolbar-scroll flex h-full min-w-0 items-center gap-1 overflow-x-auto" role="group" aria-label="页面">
        {projects.map((project) => renamingProjectId === project.id ? (
          <div
            key={project.id}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-accent-500 bg-white px-1.5 text-[13px] ring-2 ring-accent-600/10"
          >
            <input
              autoFocus
              value={projectNameDraft}
              onChange={(event) => setProjectNameDraft(event.target.value)}
              onFocus={(event) => event.currentTarget.select()}
              onBlur={() => commitProjectRename(project.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.currentTarget.blur();
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  cancelProjectRenameRef.current = true;
                  setRenamingProjectId(null);
                }
              }}
              aria-label="页面名称"
              className="h-5 w-32 rounded border-0 bg-transparent px-1 font-semibold text-accent-800 outline-none"
            />
            <span className="rounded bg-slate-100 px-1 text-[11px] font-normal text-slate-500">{project.parts.length}</span>
          </div>
        ) : (
          <button
            key={project.id}
            onClick={() => switchProject(project.id)}
            onDoubleClick={() => {
              if (project.id === activeProjectId) renameActiveProject();
            }}
            aria-pressed={project.id === activeProjectId}
            title={`${project.name}：${project.parts.length} 个器件、${project.wires.length} 根导线；双击当前页面标签可重命名`}
            className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors ${
              project.id === activeProjectId
                ? 'border-accent-200 bg-accent-50 font-semibold text-accent-800'
                : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <span className="max-w-36 truncate">{project.name}</span>
            <span className="rounded bg-slate-100 px-1 text-[11px] font-normal text-slate-500">{project.parts.length}</span>
          </button>
        ))}
          <button type="button" onClick={addProject} title="在当前工程中新建空白页面" aria-label="新建页面"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <ToolMenu label="页面" title="页面操作" icon={<Ellipsis className="h-4 w-4" aria-hidden="true" />} items={[
            { label: '重命名页面', onSelect: renameActiveProject },
            { label: '复制页面', onSelect: duplicateActiveProject },
            { label: '删除页面', disabled: projects.length <= 1, danger: true, onSelect: deleteActiveProject },
          ]} />
        </div>
        </div>
        <div className="editor-toolbar flex shrink-0 items-center gap-0.5" role="group" aria-label="绘制">
          <ToolBtn icon onClick={() => setTool('select')} active={tool === 'select'} title="选择 (V)"><MousePointer2 aria-hidden="true" /></ToolBtn>
          <ToolBtn icon onClick={() => setTool('pan')} active={tool === 'pan'} title="平移（按住空格拖动）"><Hand aria-hidden="true" /></ToolBtn>
          <ToolMenu label="标注" title="添加分区框、说明或标题栏" icon={<Type aria-hidden="true" />} items={[
            { label: '分区框', onSelect: () => addAnnotation('section') },
            { label: '说明文字', onSelect: () => addAnnotation('note') },
            { label: '标题栏与图例', onSelect: () => addAnnotation('title'),
              disabled: annotations.some((item) => item.kind === 'title'), hint: '每页一个' },
          ]} />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {pendingInlineWireId && selectedWire?.id === pendingInlineWireId && <span className="truncate whitespace-nowrap text-accent-700">放置{INLINE_CONNECTOR_STYLES[inlineKind].label}</span>}
          <span className={`hidden shrink-0 whitespace-nowrap xl:inline ${persistence.error ? 'text-red-600' : 'text-slate-500'}`} role="status">{persistence.status}</span>
          <div className="zoom-controls editor-toolbar flex shrink-0 items-center gap-0.5" role="group" aria-label="缩放">
            <div className="hidden items-center gap-0.5 xl:flex">
              <ToolBtn icon onClick={() => zoomBy(1 / 1.25)} disabled={view.k <= ZOOM_MIN} title={`缩小 (${keyLabel('Ctrl+-')})`}><Minus aria-hidden="true" /></ToolBtn>
              <ToolBtn onClick={() => zoomTo(1)} title={`缩放到 100% (${keyLabel('Ctrl+1')})`}><span className="min-w-9 tabular-nums">{Math.round(view.k * 100)}%</span></ToolBtn>
              <ToolBtn icon onClick={() => zoomBy(1.25)} disabled={view.k >= ZOOM_MAX} title={`放大 (${keyLabel('Ctrl+=')})`}><Plus aria-hidden="true" /></ToolBtn>
            </div>
            <ToolBtn icon onClick={() => fitView()} disabled={parts.length === 0 && annotations.length === 0 && !backgroundImage} title={`适应视图，显示全部内容 (${keyLabel('Ctrl+0')})`}><Maximize aria-hidden="true" /></ToolBtn>
            <ToolBtn icon onClick={() => setShowShortcuts((open) => !open)} active={showShortcuts} title="快捷键"><Keyboard aria-hidden="true" /></ToolBtn>
          </div>
        </div>
      </div>
      </main>

        {selectedWires.size > 1 && !selectedWire && (
          <WireBundlePanel
            pathMode={selectedWireItems[0]?.pathMode}
            cornerRadius={selectedWireItems[0]?.cornerRadius}
            onGeometryChange={changes => setWires(current => current.map(w => selectedWires.has(w.id) || Boolean(w.bundleId && selectedBundleIds.has(w.bundleId)) ? {...w,...changes} : w))}
            wireCount={selectedWires.size}
            value={selectedWireRoutingStyle}
            onChange={applyWireRoutingStyle}
            onClose={() => { setSelectedWires(new Set()); setPendingInlineWireId(null); }}
          />
        )}
        {selectedWire && selectedWireRule && (
          <WirePropertiesPanel
            pressureSide={pneumaticPressureSides(parts, wires, partDefs).get(selectedWire.id)}
            wire={selectedWire}
            parts={parts}
            partDefs={partDefs}
            rule={selectedWireRule}
            onChange={(changes) => setWires((current) => current.map((wire) => {
              if (wire.id !== selectedWire.id && !cables.get(selectedWire.id)?.some((item) => item.id === wire.id)) {
                if (selectedWire.bundleId && wire.bundleId === selectedWire.bundleId && ('pathMode' in changes || 'cornerRadius' in changes)) {
                  return { ...wire, ...('pathMode' in changes ? { pathMode: changes.pathMode } : {}), ...('cornerRadius' in changes ? { cornerRadius: changes.cornerRadius } : {}) };
                }
                return wire;
              }
              if (wire.a.uid === selectedWire.a.uid) return { ...wire, ...changes };
              const { terminalA, terminalB, ...shared } = changes;
              return { ...wire, ...shared,
                ...('terminalA' in changes ? { terminalB: terminalA } : {}),
                ...('terminalB' in changes ? { terminalA: terminalB } : {}),
              };
            }))}
            onRoutingStyleChange={applyWireRoutingStyle}
            inlineKinds={(['terminal2x2', 'solder'] as const).filter((kind) => canInsertInlineConnector(selectedWire, parts, partDefs, cables, kind))}
            inlinePlacing={pendingInlineWireId === selectedWire.id ? inlineKind : undefined}
            onPlaceInline={(kind) => {
              setPendingFrom(null);
              setPendingInlineWireId(pendingInlineWireId === selectedWire.id && inlineKind === kind ? null : selectedWire.id);
              setInlineKind(kind);
            }}
            onWaypointTerminalChange={(waypointId, terminal) => changeWireWaypointTerminal(selectedWire.id, waypointId, terminal)}
            onClose={() => { setSelectedWires(new Set()); setPendingInlineWireId(null); }}
          />
        )}
        {selectedAnnotation && (
          <AnnotationPanel annotation={selectedAnnotation}
            onChange={(patch) => setAnnotations((current) => current.map((item) => item.id === selectedAnnotation.id ? { ...item, ...patch } : item))}
            onDelete={() => deleteAnnotation(selectedAnnotation.id)}
            onClose={() => setSelectedAnnotationId(null)} />
        )}
        {!selectedWire && selectedPart && selectedPartDef && (
          <PropertiesPanel
            part={selectedPart}
            def={selectedPartDef}
            parts={parts}
            wires={wires}
            partDefs={partDefs}
            pendingFrom={pendingFrom}
            onPortClick={onPortClick}
            onPartChange={(changes) => {
              const nextDef = changes.partId ? partDefs.get(changes.partId) : undefined;
              if (nextDef) {
                // Model swaps keep connections on ports the new model still has, e.g. cylinder A/B.
                const ports = new Set(nextDef.ports.map((port) => port.id));
                const stale = (end: WireEnd) => end.uid === selectedPart.uid && !ports.has(end.portId);
                setWires((current) => current.filter((wire) => !stale(wire.a) && !stale(wire.b)));
              }
              setParts((current) => followMountedMufflers(current, current.map((part) => part.uid === selectedPart.uid ? { ...part, ...changes } : part), partDefs));
            }}
            onFuseChange={(channel, rating) => setPartFuse(selectedPart.uid, channel, rating)}
            onClose={() => setSelectedParts(new Set())}
          />
        )}
      {showBomSettings && (
        <BomExportSettings key={activeProjectId} options={bomOptions} background={backgroundImage} pageName={activeProject.name}
          busy={bomExportBusy} hasContent={bomHasContent} onChange={setBomOptions}
          onCalibrate={(widthMm) => updateActiveProject((project) => calibrateBomPage(project, widthMm, partDefs))}
          onExport={() => { void exportBOM(); }} onClose={() => setShowBomSettings(false)} />
      )}
      {showCustom && (
        <CustomBoardModal
          onClose={() => setShowCustom(false)}
          onSave={(def) => setCustomParts((cs) => [...cs, def])}
        />
      )}
    </div>
  );
}

const SHORTCUTS: Array<[string, string]> = [
  ['点击 / 拖拽端口', '开始连线，拖到蓝圈端口松开即连接'],
  ['Shift / Ctrl 点击', '加选或取消选择'],
  ['空白处拖动', '框选；按住 Shift 追加'],
  ['Ctrl+A', '全选当前页面'],
  ['Ctrl+Z / Ctrl+Shift+Z', '撤销 / 重做'],
  ['Ctrl+C / Ctrl+V', '复制 / 粘贴'],
  ['Ctrl+O / Ctrl+S', '导入工程 / 导出工程'],
  ['Delete', IS_MAC ? '删除选中的导线或器件（键盘上的 delete 键）' : '删除选中的导线或器件'],
  [IS_MAC ? '双指点按' : '右键', '打开操作菜单'],
  ['方向键', '微移 1 mm（Shift 10 mm）'],
  ['R / L', '旋转 90° / 锁定'],
  ['双指捏合 · Ctrl+滚动', '以光标为中心缩放'],
  ['滚动 · 空格拖动', '平移画布'],
  ['Ctrl+= / -', '放大 / 缩小'],
  ['Ctrl+0 · F', '适应视图'],
  ['Ctrl+1', '缩放到 100%'],
  ['P', '切换出图模式'],
  ['Esc', '取消连线 / 取消选择'],
  ['触屏 · 单指拖空白处', '平移画布'],
  ['触屏 · 长按后拖动', '框选'],
  ['触屏 · 双指捏合', '缩放与平移'],
  ['触屏 · 双击空白处', '放大'],
];

function ToolBtn({
  children,
  onClick,
  disabled,
  title,
  active,
  icon,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  active?: boolean;
  icon?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={`flex h-8 shrink-0 items-center justify-center gap-1.5 text-[13px] font-medium rounded-md transition-colors disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap ${icon ? 'w-8' : 'px-2'} ${
        active ? 'bg-accent-50 text-accent-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  );
}
