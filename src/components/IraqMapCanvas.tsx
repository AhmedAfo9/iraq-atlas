import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Minus, Plus } from 'lucide-react';
import { IRAQ_DATA } from '../data/iraqData';
import {
  GOVERNORATE_GEOMETRIES,
  GOVERNORATE_GEOMETRY_LIST,
  IRAQ_RIVERS,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
} from '../data/iraqGeo';
import {
  clampCameraTransform,
  computeFocusTransform,
  getColorModeLegend,
  getGovernorateVisualStyle,
  type CameraTransform,
} from '../utils/mapLogic';
import type { ColorMode, GovernorateId, SheetSnap } from '../types/iraq';

interface IraqMapCanvasProps {
  selectedGovId: GovernorateId | null;
  colorMode: ColorMode;
  sheetSnap: SheetSnap;
  onSelectGovernorate: (govId: GovernorateId) => void;
  onClearSelection: () => void;
}

interface ActivePointer {
  x: number;
  y: number;
}

export function IraqMapCanvas({
  selectedGovId,
  colorMode,
  sheetSnap,
  onSelectGovernorate,
  onClearSelection,
}: IraqMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const transformLayerRef = useRef<HTMLDivElement | null>(null);
  const cameraRenderFrameRef = useRef<number | null>(null);
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  const [isInteracting, setIsInteracting] = useState(false);

  const computeTargetCamera = useCallback(
    (govId: GovernorateId | null, snap: SheetSnap, w: number, h: number) => {
      const topInsetPx = 152;
      const bottomInsetPx =
        snap === 'full' ? h * 0.52 : snap === 'half' ? h * 0.48 : 98;
      const bounds = govId ? GOVERNORATE_GEOMETRIES[govId].bounds : null;
      return computeFocusTransform(bounds, w, h, {
        topInsetPx,
        bottomInsetPx,
      });
    },
    []
  );

  const [camera, setCamera] = useState<CameraTransform>(() =>
    computeTargetCamera(null, 'collapsed', 390, 844)
  );
  const cameraRef = useRef<CameraTransform>(camera);
  cameraRef.current = camera;

  const getBaseSvgScale = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) {
      return Math.min(viewport.width / MAP_VIEWBOX_WIDTH, viewport.height / MAP_VIEWBOX_HEIGHT);
    }
    return Math.min(rect.width / MAP_VIEWBOX_WIDTH, rect.height / MAP_VIEWBOX_HEIGHT);
  }, [viewport.height, viewport.width]);

  const renderCameraDirectly = useCallback((next: CameraTransform) => {
    cameraRef.current = next;
    if (cameraRenderFrameRef.current !== null) {
      cancelAnimationFrame(cameraRenderFrameRef.current);
    }
    cameraRenderFrameRef.current = requestAnimationFrame(() => {
      const layer = transformLayerRef.current;
      if (layer) {
        const baseScale = getBaseSvgScale();
        layer.style.transform = `translate3d(${next.x * baseScale}px, ${next.y * baseScale}px, 0) scale(${next.scale})`;
      }
      cameraRenderFrameRef.current = null;
    });
  }, [getBaseSvgScale]);

  useEffect(() => () => {
    if (cameraRenderFrameRef.current !== null) {
      cancelAnimationFrame(cameraRenderFrameRef.current);
    }
  }, []);

  // Track viewport size cleanly
  useEffect(() => {
    const updateSize = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Re-center camera smoothly when selection, snap state, or viewport changes
  useEffect(() => {
    setIsInteracting(false);
    const next = computeTargetCamera(selectedGovId, sheetSnap, viewport.width, viewport.height);
    cameraRef.current = next;
    setCamera(next);
  }, [selectedGovId, sheetSnap, viewport.width, viewport.height, computeTargetCamera]);

  // Convert client CSS coordinates to SVG viewBox units
  const clientToSvgPoint = useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: MAP_VIEWBOX_WIDTH / 2, y: MAP_VIEWBOX_HEIGHT / 2 };
    const scale = Math.min(
      rect.width / MAP_VIEWBOX_WIDTH,
      rect.height / MAP_VIEWBOX_HEIGHT
    );
    const offsetX = (rect.width - MAP_VIEWBOX_WIDTH * scale) / 2;
    const offsetY = (rect.height - MAP_VIEWBOX_HEIGHT * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }, []);

  // Multi-touch pinch + single-pointer pan refs
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const gestureStartRef = useRef<{
    camera: CameraTransform;
    startPoint: { x: number; y: number };
    pinchDist: number;
    pinchMidSvg: { x: number; y: number };
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      gestureStartRef.current = {
        camera: cameraRef.current,
        startPoint: { x: e.clientX, y: e.clientY },
        pinchDist: 0,
        pinchMidSvg: { x: 0, y: 0 },
        moved: false,
      };
    } else if (pts.length === 2) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      setIsInteracting(true);
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      gestureStartRef.current = {
        camera: cameraRef.current,
        startPoint: { x: midX, y: midY },
        pinchDist: Math.hypot(dx, dy) || 1,
        pinchMidSvg: clientToSvgPoint(midX, midY),
        moved: true,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId) || !gestureStartRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = Array.from(pointersRef.current.values());
    const start = gestureStartRef.current;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pxPerSvgUnit = Math.min(
      rect.width / MAP_VIEWBOX_WIDTH,
      rect.height / MAP_VIEWBOX_HEIGHT
    );

    if (pts.length === 1) {
      const dxPx = pts[0].x - start.startPoint.x;
      const dyPx = pts[0].y - start.startPoint.y;
      if (!start.moved && Math.hypot(dxPx, dyPx) < 7) return;

      if (!start.moved) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
      }
      start.moved = true;
      setIsInteracting(true);
      const next = clampCameraTransform({
        x: start.camera.x + dxPx / pxPerSvgUnit,
        y: start.camera.y + dyPx / pxPerSvgUnit,
        scale: start.camera.scale,
      });
      renderCameraDirectly(next);
    } else if (pts.length >= 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const factor = dist / Math.max(start.pinchDist, 1);
      const nextScale = Math.min(4.8, Math.max(0.75, start.camera.scale * factor));
      const worldX = (start.pinchMidSvg.x - start.camera.x) / start.camera.scale;
      const worldY = (start.pinchMidSvg.y - start.camera.y) / start.camera.scale;
      const currentMidSvg = clientToSvgPoint(midX, midY);

      const next = clampCameraTransform({
        scale: nextScale,
        x: currentMidSvg.x - worldX * nextScale,
        y: currentMidSvg.y - worldY * nextScale,
      });
      renderCameraDirectly(next);
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (gestureStartRef.current?.moved) {
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);
    }
    if (pointersRef.current.size === 0) {
      gestureStartRef.current = null;
      setCamera(cameraRef.current);
      setIsInteracting(false);
    } else if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      gestureStartRef.current = {
        camera: cameraRef.current,
        startPoint: { x: remaining.x, y: remaining.y },
        pinchDist: 0,
        pinchMidSvg: { x: 0, y: 0 },
        moved: true,
      };
    }
  };

  // Smooth desktop wheel zoom anchored to pointer position
  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    const prev = cameraRef.current;
    const nextScale = Math.min(4.8, Math.max(0.75, prev.scale * factor));
    const svgPt = clientToSvgPoint(e.clientX, e.clientY);
    const worldX = (svgPt.x - prev.x) / prev.scale;
    const worldY = (svgPt.y - prev.y) / prev.scale;

    setIsInteracting(false);
    setCamera(
      clampCameraTransform({
        scale: nextScale,
        x: svgPt.x - worldX * nextScale,
        y: svgPt.y - worldY * nextScale,
      })
    );
  };

  const handleZoomStep = (multiplier: number) => {
    setIsInteracting(false);
    const prev = cameraRef.current;
    const centerSvgX = MAP_VIEWBOX_WIDTH / 2;
    const centerSvgY = MAP_VIEWBOX_HEIGHT * 0.44;
    const nextScale = Math.min(4.8, Math.max(0.75, prev.scale * multiplier));
    const worldX = (centerSvgX - prev.x) / prev.scale;
    const worldY = (centerSvgY - prev.y) / prev.scale;
    setCamera(
      clampCameraTransform({
        scale: nextScale,
        x: centerSvgX - worldX * nextScale,
        y: centerSvgY - worldY * nextScale,
      })
    );
  };

  const handleResetView = () => {
    setIsInteracting(false);
    if (selectedGovId) {
      onClearSelection();
    } else {
      setCamera(
        computeTargetCamera(null, sheetSnap, viewport.width, viewport.height)
      );
    }
  };

  // Paint unselected polygons first, selected polygon last so its gold aura sits cleanly on top
  const orderedGeometries = useMemo(() => {
    if (!selectedGovId) return GOVERNORATE_GEOMETRY_LIST;
    return [
      ...GOVERNORATE_GEOMETRY_LIST.filter((g) => g.id !== selectedGovId),
      GOVERNORATE_GEOMETRIES[selectedGovId],
    ];
  }, [selectedGovId]);

  const legendSwatches = useMemo(() => getColorModeLegend(colorMode), [colorMode]);
  const hasSelection = selectedGovId !== null;

  return (
    <div
      ref={containerRef}
      data-testid="iraq-map-container"
      className="cyber-grid-bg relative h-[100dvh] w-full overflow-hidden"
    >
      <div
        ref={transformLayerRef}
        className={`map-transform-layer ${isInteracting ? '' : 'map-camera-smooth'}`}
        style={{
          transform: `translate3d(${camera.x * Math.min(viewport.width / MAP_VIEWBOX_WIDTH, viewport.height / MAP_VIEWBOX_HEIGHT)}px, ${camera.y * Math.min(viewport.width / MAP_VIEWBOX_WIDTH, viewport.height / MAP_VIEWBOX_HEIGHT)}px, 0) scale(${camera.scale})`,
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="خريطة العراق التفاعلية للمحافظات الثمانية عشر"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onWheel={handleWheel}
          onClick={(e) => {
            if (suppressNextClickRef.current) return;
            if (e.target === e.currentTarget && selectedGovId) {
              onClearSelection();
            }
          }}
          className="map-canvas-surface h-full w-full select-none"
        >
        <defs>
          <radialGradient id="iraq-ambient-glow" cx="50%" cy="48%" r="52%">
            <stop offset="0%" stopColor="#3FB7A2" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#3FB7A2" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#17211D" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="river-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#3FB7A2" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        <g shapeRendering={isInteracting ? 'optimizeSpeed' : undefined}>
          {/* Ambient glow halo behind Iraq */}
          <ellipse
            cx="420"
            cy="420"
            rx="340"
            ry="345"
            fill="url(#iraq-ambient-glow)"
            pointerEvents="none"
          />

          {/* 18 Governorate Polygons */}
          {orderedGeometries.map((geo) => {
            const gov = IRAQ_DATA[geo.id];
            const isSelected = geo.id === selectedGovId;
            const style = getGovernorateVisualStyle(
              gov,
              colorMode,
              isSelected,
              hasSelection
            );

            return (
              <g
                key={geo.id}
                role="button"
                tabIndex={0}
                aria-label={`محافظة ${gov.name}`}
                aria-pressed={isSelected}
                data-gov-id={geo.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (suppressNextClickRef.current) return;
                  onSelectGovernorate(geo.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectGovernorate(geo.id);
                  }
                }}
                className="outline-none"
              >
                <path
                  d={geo.path}
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  fillOpacity={style.opacity}
                  strokeOpacity={isSelected ? 1 : hasSelection ? 0.45 : 0.85}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  filter={undefined}
                  className={`gov-polygon ${
                    isSelected ? 'gov-polygon-selected' : ''
                  }`}
                />
              </g>
            );
          })}

          {/* Tigris, Euphrates, and Shatt al-Arab subtle river overlay */}
          <g
            pointerEvents="none"
            opacity={hasSelection ? 0.32 : 0.72}
            fill="none"
            stroke="url(#river-gradient)"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={IRAQ_RIVERS.tigris} strokeWidth={1.9} />
            <path d={IRAQ_RIVERS.euphrates} strokeWidth={1.9} />
            <path d={IRAQ_RIVERS.shattAlArab} strokeWidth={2.5} />
          </g>

          {/* Crisp Arabic Labels rendered above borders and rivers */}
          <g pointerEvents="none">
            {orderedGeometries.map((geo) => {
              const gov = IRAQ_DATA[geo.id];
              const isSelected = geo.id === selectedGovId;
              return (
                <text
                  key={`label-${geo.id}`}
                  x={geo.labelX}
                  y={geo.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={isSelected ? geo.labelSize + 1.5 : geo.labelSize}
                  fontWeight={isSelected ? 800 : 700}
                  fill={isSelected ? '#D9A441' : '#E2E8F0'}
                  opacity={hasSelection && !isSelected ? 0.35 : 0.96}
                  className="gov-label"
                >
                  {gov.name}
                </text>
              );
            })}
          </g>
        </g>
        </svg>
      </div>

      {/* Color-Mode Legend Strip (shown whenever density or specialty mode is active) */}
      {legendSwatches.length > 0 && sheetSnap !== 'full' && (
        <div
          aria-label="دليل ألوان الخريطة"
          className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center pl-16 pr-3 transition-all duration-300 ${
            sheetSnap === 'half' ? 'bottom-[calc(49dvh+10px)]' : 'bottom-[104px]'
          }`}
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-slate-700/70 bg-[#202B26]/95 px-3 py-1.5 text-[11px] text-slate-200">
            {legendSwatches.map((swatch) => (
              <span key={swatch.label} className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: swatch.color }}
                  aria-hidden="true"
                />
                <span>{swatch.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Floating Compact Map Controls (Zoom In, Zoom Out, Reset) */}
      {sheetSnap !== 'full' && (
        <div
          className={`fixed left-3 z-20 flex flex-col gap-1.5 transition-all duration-300 ${
            sheetSnap === 'half' ? 'bottom-[calc(49dvh+12px)]' : 'bottom-[104px]'
          }`}
        >
          <button
            type="button"
            onClick={() => handleZoomStep(1.3)}
            aria-label="تكبير الخريطة"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3FB7A2]/25 bg-[#202B26]/85 text-[#3FB7A2] shadow-lg transition-colors hover:border-[#3FB7A2]/60 hover:bg-[#101C34] active:scale-95"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(0.76)}
            aria-label="تصغير الخريطة"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3FB7A2]/25 bg-[#202B26]/85 text-[#3FB7A2] shadow-lg transition-colors hover:border-[#3FB7A2]/60 hover:bg-[#101C34] active:scale-95"
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="إعادة توسيط خريطة العراق"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D9A441]/30 bg-[#202B26]/85 text-[#D9A441] shadow-lg transition-colors hover:border-[#D9A441]/70 hover:bg-[#3B3020] active:scale-95"
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
