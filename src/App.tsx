import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomSheet } from './components/BottomSheet';
import { IraqMapCanvas } from './components/IraqMapCanvas';
import { TopBar } from './components/TopBar';
import {
  getResolvedSelection,
  selectDistrictNav,
  selectGovernorateNav,
  selectSubDistrictNav,
  stepBackNav,
} from './utils/mapLogic';
import type {
  ColorMode,
  GovernorateId,
  NavigationState,
  SearchResultItem,
  SheetSnap,
  SpecialtyCategoryKey,
} from './types/iraq';

export default function App() {
  const [nav, setNav] = useState<NavigationState>({
    govId: null,
    districtId: null,
    subDistrictId: null,
  });
  const [colorMode, setColorMode] = useState<ColorMode>('default');
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('collapsed');
  const [highlightedSpecialty, setHighlightedSpecialty] =
    useState<SpecialtyCategoryKey | null>(null);

  // Strict native-app locks: disable browser pinch-to-zoom, double-tap zoom, text selection, copying, and context menu
  useEffect(() => {
    const isInputElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const preventDefault = (e: Event) => {
      e.preventDefault();
    };

    const handleSelectStart = (e: Event) => {
      if (!isInputElement(e.target)) {
        e.preventDefault();
      }
    };

    const handleCopyCut = (e: ClipboardEvent) => {
      if (!isInputElement(e.target)) {
        e.preventDefault();
      }
    };

    const handleMultiTouchZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    let lastTouchEnd = 0;
    const handleTouchEnd = (e: TouchEvent) => {
      if (isInputElement(e.target)) return;
      const now = Date.now();
      if (now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };

    const handleKeyZoom = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')
      ) {
        e.preventDefault();
      }
    };

    const handleWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('copy', handleCopyCut);
    document.addEventListener('cut', handleCopyCut);
    document.addEventListener('dragstart', preventDefault);
    document.addEventListener('dblclick', preventDefault);
    document.addEventListener('gesturestart', preventDefault, { passive: false });
    document.addEventListener('gesturechange', preventDefault, { passive: false });
    document.addEventListener('gestureend', preventDefault, { passive: false });
    document.addEventListener('touchstart', handleMultiTouchZoom, { passive: false });
    document.addEventListener('touchmove', handleMultiTouchZoom, { passive: false });
    document.addEventListener('touchend', handleTouchEnd, { passive: false });
    document.addEventListener('keydown', handleKeyZoom, { passive: false });
    document.addEventListener('wheel', handleWheelZoom, { passive: false });

    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('copy', handleCopyCut);
      document.removeEventListener('cut', handleCopyCut);
      document.removeEventListener('dragstart', preventDefault);
      document.removeEventListener('dblclick', preventDefault);
      document.removeEventListener('gesturestart', preventDefault);
      document.removeEventListener('gesturechange', preventDefault);
      document.removeEventListener('gestureend', preventDefault);
      document.removeEventListener('touchstart', handleMultiTouchZoom);
      document.removeEventListener('touchmove', handleMultiTouchZoom);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('keydown', handleKeyZoom);
      document.removeEventListener('wheel', handleWheelZoom);
    };
  }, []);

  const { governorate, district, subDistrict } = useMemo(
    () => getResolvedSelection(nav),
    [nav]
  );

  const handleSelectGovernorate = useCallback((govId: GovernorateId) => {
    setNav(selectGovernorateNav(govId));
    setHighlightedSpecialty(null);
    setSheetSnap('half');
  }, []);

  const handleSelectDistrict = useCallback(
    (districtId: string) => {
      if (!nav.govId) return;
      setNav(selectDistrictNav(nav.govId, districtId));
      setHighlightedSpecialty(null);
      setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev));
    },
    [nav.govId]
  );

  const handleSelectSubDistrict = useCallback(
    (subDistrictId: string) => {
      if (!nav.govId || !nav.districtId) return;
      setNav(selectSubDistrictNav(nav.govId, nav.districtId, subDistrictId));
      setSheetSnap((prev) => (prev === 'collapsed' ? 'half' : prev));
    },
    [nav.govId, nav.districtId]
  );

  const handleStepBack = useCallback(
    (level: 'iraq' | 'governorate' | 'district') => {
      setNav((prev) => stepBackNav(prev, level));
      setHighlightedSpecialty(null);
      if (level === 'iraq') {
        setSheetSnap('collapsed');
      } else {
        setSheetSnap('half');
      }
    },
    []
  );

  const handleClearSelection = useCallback(() => {
    setNav({ govId: null, districtId: null, subDistrictId: null });
    setHighlightedSpecialty(null);
    setSheetSnap('collapsed');
  }, []);

  const handleSelectSearchResult = useCallback((item: SearchResultItem) => {
    if (item.subDistrictId && item.districtId) {
      setNav(
        selectSubDistrictNav(item.govId, item.districtId, item.subDistrictId)
      );
      setHighlightedSpecialty(null);
      setSheetSnap('half');
    } else if (item.districtId) {
      setNav(selectDistrictNav(item.govId, item.districtId));
      setHighlightedSpecialty(null);
      setSheetSnap('half');
    } else {
      setNav(selectGovernorateNav(item.govId));
      setHighlightedSpecialty(item.matchedSpecialty ?? null);
      setSheetSnap(item.matchedSpecialty ? 'full' : 'half');
    }
  }, []);

  return (
    <main className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#17211D] text-slate-100">
      <TopBar
        colorMode={colorMode}
        onColorModeChange={setColorMode}
        governorate={governorate}
        district={district}
        subDistrict={subDistrict}
        onBreadcrumbStep={handleStepBack}
        onSelectSearchResult={handleSelectSearchResult}
      />

      <IraqMapCanvas
        selectedGovId={nav.govId}
        colorMode={colorMode}
        sheetSnap={sheetSnap}
        onSelectGovernorate={handleSelectGovernorate}
        onClearSelection={handleClearSelection}
      />

      <BottomSheet
        snap={sheetSnap}
        onSnapChange={setSheetSnap}
        governorate={governorate}
        district={district}
        subDistrict={subDistrict}
        highlightedSpecialty={highlightedSpecialty}
        onSelectGovernorate={handleSelectGovernorate}
        onSelectDistrict={handleSelectDistrict}
        onSelectSubDistrict={handleSelectSubDistrict}
        onStepBack={handleStepBack}
      />
    </main>
  );
}
