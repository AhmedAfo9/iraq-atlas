import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Factory,
  Landmark,
  MapPin,
  Ship,
  Sprout,
  Utensils,
} from 'lucide-react';
import {
  IRAQ_GOVERNORATE_LIST,
  IRAQ_TOTAL_AREA_KM2,
  IRAQ_TOTAL_POPULATION,
  SPECIALTY_CATEGORY_META,
} from '../data/iraqData';
import {
  DOMINANT_SPECIALTY_META,
  formatArabicNumber,
  formatCompactPopulation,
  getGovernorateDensity,
} from '../utils/mapLogic';
import type {
  District,
  Governorate,
  GovernorateId,
  SheetSnap,
  SpecialtyCategoryKey,
  SubDistrict,
} from '../types/iraq';

interface BottomSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  governorate: Governorate | null;
  district: District | null;
  subDistrict: SubDistrict | null;
  highlightedSpecialty: SpecialtyCategoryKey | null;
  onSelectGovernorate: (govId: GovernorateId) => void;
  onSelectDistrict: (districtId: string) => void;
  onSelectSubDistrict: (subDistrictId: string) => void;
  onStepBack: (level: 'iraq' | 'governorate' | 'district') => void;
}

function SpecialtyIcon({ category }: { category: SpecialtyCategoryKey }) {
  switch (category) {
    case 'cuisine':
      return <Utensils className="h-4 w-4 text-amber-400" aria-hidden="true" />;
    case 'agriculture':
      return <Sprout className="h-4 w-4 text-emerald-400" aria-hidden="true" />;
    case 'industry':
      return <Factory className="h-4 w-4 text-orange-400" aria-hidden="true" />;
    case 'trade':
      return <Ship className="h-4 w-4 text-[#3FB7A2]" aria-hidden="true" />;
    case 'nature':
      return <Landmark className="h-4 w-4 text-sky-400" aria-hidden="true" />;
  }
}

function VisitorGuide({ governorate }: { governorate: Governorate }) {
  const sections = [
    {
      title: 'ما تشتهر به المحافظة',
      accent: '#78B9C7',
      icon: <Landmark className="h-4 w-4" aria-hidden="true" />,
      items: governorate.specialties.nature,
    },
    {
      title: 'ماذا يتذوق الزائر؟',
      accent: '#F0C878',
      icon: <Utensils className="h-4 w-4" aria-hidden="true" />,
      items: governorate.specialties.cuisine,
    },
    {
      title: 'مصادر الرزق والاقتصاد المحلي',
      accent: '#6BAA78',
      icon: <Sprout className="h-4 w-4" aria-hidden="true" />,
      items: [
        ...governorate.specialties.agriculture,
        ...governorate.specialties.industry,
        ...governorate.specialties.trade,
      ],
    },
  ];

  return (
    <div className="rounded-2xl border border-[#D9A441]/25 bg-gradient-to-br from-[#263A32] to-[#202B26] p-3.5 shadow-[0_12px_35px_rgba(0,0,0,0.16)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-[#8BD2C2]">دليل العراق للزائر</p>
          <h2 className="mt-1 text-base font-extrabold text-[#F0C878]">لماذا تزور {governorate.name}؟</h2>
        </div>
        <span className="rounded-xl border border-[#D9A441]/30 bg-[#3B3020]/60 px-2 py-1 text-[10px] font-bold text-[#F0C878]">
          نظرة عامة
        </span>
      </div>

      <div className="space-y-2.5">
        {sections.map((section) => (
          <div key={section.title} className="rounded-xl border border-slate-700/60 bg-[#17211D]/45 p-3">
            <div className="mb-2 flex items-center gap-2" style={{ color: section.accent }}>
              {section.icon}
              <h3 className="text-xs font-extrabold">{section.title}</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {section.items.slice(0, 5).map((item) => (
                <span key={item} className="rounded-lg border border-slate-700/70 bg-[#2E4037]/80 px-2 py-1 text-[11px] leading-relaxed text-slate-200">
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
        تتدرج التفاصيل من المحافظة إلى القضاء ثم الناحية. يُنصح الزائر بالتحقق من أوقات الزيارة والطرق والخدمات محليًا قبل الرحلة.
      </p>
    </div>
  );
}

export function BottomSheet({
  snap,
  onSnapChange,
  governorate,
  district,
  subDistrict,
  highlightedSpecialty,
  onSelectGovernorate,
  onSelectDistrict,
  onSelectSubDistrict,
  onStepBack,
}: BottomSheetProps) {
  const [isDragging, setIsDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef(0);
  const dragFrameRef = useRef<number | null>(null);
  const dragStartYRef = useRef(0);
  const dragStartSnapRef = useRef<SheetSnap>(snap);

  const getBaseTranslateCss = (s: SheetSnap): string => {
    if (s === 'full') return '0px';
    if (s === 'half') return '41.5%';
    return 'calc(100% - 82px)';
  };

  const scheduleDragTransform = (offset: number) => {
    dragOffsetRef.current = offset;
    if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
    dragFrameRef.current = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (panel) {
        panel.style.transform = `translate3d(0, calc(${getBaseTranslateCss(dragStartSnapRef.current)} + ${dragOffsetRef.current}px), 0)`;
      }
      dragFrameRef.current = null;
    });
  };

  useEffect(() => () => {
    if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
  }, []);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not hijack clicks on buttons inside header
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartYRef.current = e.clientY;
    dragStartSnapRef.current = snap;
    setIsDragging(true);
    scheduleDragTransform(0);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const delta = e.clientY - dragStartYRef.current;
    scheduleDragTransform(delta);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const delta = dragOffsetRef.current;
    scheduleDragTransform(0);

    const startSnap = dragStartSnapRef.current;
    if (Math.abs(delta) < 34) return;

    if (delta < 0) {
      // Dragged up
      if (startSnap === 'collapsed') {
        onSnapChange(delta < -190 ? 'full' : 'half');
      } else if (startSnap === 'half') {
        onSnapChange('full');
      }
    } else {
      // Dragged down
      if (startSnap === 'full') {
        onSnapChange(delta > 210 ? 'collapsed' : 'half');
      } else if (startSnap === 'half') {
        onSnapChange('collapsed');
      }
    }
  };

  const cycleSnapUp = () => {
    if (snap === 'collapsed') onSnapChange('half');
    else if (snap === 'half') onSnapChange('full');
    else onSnapChange('half');
  };

  const cycleSnapDown = () => {
    if (snap === 'full') onSnapChange('half');
    else onSnapChange('collapsed');
  };

  const baseTranslate = getBaseTranslateCss(snap);

  // Compute header title & summary metadata for collapsed / header strip
  const headerTitle = subDistrict
    ? subDistrict.name
    : district
      ? district.name
      : governorate
        ? `محافظة ${governorate.name}`
        : 'جمهورية العراق';

  const headerMeta = subDistrict && district && governorate
    ? `${district.name} · ${formatCompactPopulation(subDistrict.population)}`
    : district && governorate
      ? `محافظة ${governorate.name} · ${formatCompactPopulation(district.population)}`
      : governorate
        ? `${governorate.region} · ${formatCompactPopulation(governorate.population)} · ${formatArabicNumber(governorate.areaKm2)} كم²`
        : `18 محافظة · ${formatCompactPopulation(IRAQ_TOTAL_POPULATION)} · ${formatArabicNumber(IRAQ_TOTAL_AREA_KM2)} كم²`;

  const sortedGovsByPop = useMemo(
    () => [...IRAQ_GOVERNORATE_LIST].sort((a, b) => b.population - a.population),
    []
  );

  return (
    <section
      aria-label="تفاصيل المنطقة المختارة"
      data-testid="bottom-sheet"
      data-snap={snap}
      className="bottom-sheet-safe pointer-events-none fixed inset-x-0 z-30 flex justify-center px-0 sm:px-3"
    >
      <div
        ref={panelRef}
        className={`bottom-sheet-panel pointer-events-auto flex h-[82dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.75rem] border border-[#D9A441]/25 bg-[#202B26]/96 shadow-[0_-18px_55px_rgba(0,0,0,0.36),inset_0_-1px_0_rgba(240,200,120,0.24)] ring-1 ring-[#17211D]/70 ${
          isDragging
            ? ''
            : 'transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]'
        }`}
        style={{
          transform: `translate3d(0, ${baseTranslate}, 0)`,
        }}
      >
        {/* Header: only the small handle captures resize gestures. */}
        <div className="shrink-0 border-b border-slate-800/80 px-4 pt-2.5 pb-3">
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="mx-auto mb-2.5 h-2.5 w-16 cursor-grab touch-none rounded-full bg-[#D9A441]/55 py-0.5 active:cursor-grabbing"
            aria-label="اسحب لتغيير حجم لوحة المعلومات"
            role="separator"
          />

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {governorate && (
                  <button
                    type="button"
                    onClick={() =>
                      onStepBack(
                        subDistrict
                          ? 'district'
                          : district
                            ? 'governorate'
                            : 'iraq'
                      )
                    }
                    aria-label="الرجوع للمستوى السابق"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#364A40] text-[#3FB7A2] transition-colors hover:border-[#3FB7A2]/60"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <div className="min-w-0">
                  <h1 className="truncate text-base font-extrabold text-slate-50 sm:text-lg">
                    {headerTitle}
                  </h1>
                  <p className="truncate text-xs text-slate-400 tabular-nums">
                    {headerMeta}
                  </p>
                </div>
              </div>
            </div>

            {/* Accessible Snap Controls */}
            <div className="flex shrink-0 items-center gap-1">
              {snap !== 'full' && (
                <button
                  type="button"
                  onClick={cycleSnapUp}
                  aria-label={snap === 'collapsed' ? 'فتح لوحة التفاصيل' : 'توسيع ملء الشاشة'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3FB7A2]/25 bg-[#364A40] text-[#3FB7A2] transition-colors hover:border-[#3FB7A2]/60"
                >
                  <ChevronUp className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              {snap !== 'collapsed' && (
                <button
                  type="button"
                  onClick={cycleSnapDown}
                  aria-label={snap === 'full' ? 'إرجاع لنصف الشاشة' : 'طي لوحة التفاصيل'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#364A40] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <ChevronDown className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="sheet-scroll flex-1 overflow-y-auto px-4 pt-3.5 pb-[calc(env(safe-area-inset-bottom,24px)+64px)]">
          {/* LEVEL 0: IRAQ OVERVIEW */}
          {!governorate && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-800/90 bg-[#2E4037] p-3">
                  <p className="text-[11px] text-slate-400">عدد المحافظات</p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#D9A441] tabular-nums">
                    18
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800/90 bg-[#2E4037] p-3">
                  <p className="text-[11px] text-slate-400">إجمالي السكان</p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#3FB7A2] tabular-nums">
                    {(IRAQ_TOTAL_POPULATION / 1_000_000).toFixed(1)}M
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800/90 bg-[#2E4037] p-3">
                  <p className="text-[11px] text-slate-400">المساحة الكلية</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-100 tabular-nums sm:text-base">
                    {formatArabicNumber(IRAQ_TOTAL_AREA_KM2)} كم²
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-100">
                    محافظات العراق (اضغط للاستكشاف)
                  </h2>
                  <span className="text-xs text-slate-400">مرتبة حسب السكان</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {sortedGovsByPop.map((gov) => {
                    const specMeta = DOMINANT_SPECIALTY_META[gov.dominantSpecialty];
                    return (
                      <button
                        key={gov.id}
                        type="button"
                        onClick={() => onSelectGovernorate(gov.id)}
                        className="flex min-h-[58px] items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#2E4037]/90 px-3.5 py-2.5 text-right transition-all hover:border-[#3FB7A2]/50 hover:bg-[#3A5045] active:scale-[0.99]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-100">
                            {gov.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-400 tabular-nums">
                            {formatCompactPopulation(gov.population)} ·{' '}
                            <span style={{ color: specMeta.color }}>
                              {specMeta.label}
                            </span>
                          </p>
                        </div>
                        <ChevronLeft
                          className="h-4 w-4 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* LEVEL 1: GOVERNORATE DETAILS + DISTRICTS + 5 REGIONAL SPECIALTIES */}
          {governorate && !district && (
            <div className="space-y-6">
              <div>
                <p className="text-sm leading-relaxed text-slate-300">
                  {governorate.tagline}
                </p>

                {/* Metrics Strip */}
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-[#D9A441]/25 bg-[#3B3020]/80 p-3">
                    <p className="text-[11px] text-slate-400">السكان (تقدير)</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#D9A441] tabular-nums sm:text-base">
                      {formatArabicNumber(governorate.population)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3FB7A2]/20 bg-[#203C38]/70 p-3">
                    <p className="text-[11px] text-slate-400">المساحة</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#3FB7A2] tabular-nums sm:text-base">
                      {formatArabicNumber(governorate.areaKm2)} كم²
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-[#2E4037] p-3">
                    <p className="text-[11px] text-slate-400">الكثافة</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-100 tabular-nums sm:text-base">
                      {formatArabicNumber(getGovernorateDensity(governorate))}/كم²
                    </p>
                  </div>
                </div>

                {/* Clean Unboxed Regional Metadata Line */}
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  <span>المركز: {governorate.capital}</span>
                  <span aria-hidden="true">·</span>
                  <span>الإقليم الجغرافي: {governorate.region}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className="font-semibold"
                    style={{
                      color: DOMINANT_SPECIALTY_META[governorate.dominantSpecialty].color,
                    }}
                  >
                    {DOMINANT_SPECIALTY_META[governorate.dominantSpecialty].label}
                  </span>
                </div>

                <div className="mt-4">
                  <VisitorGuide governorate={governorate} />
                </div>
              </div>

              {/* Interactive Districts (Aqdiyah) List */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#3FB7A2]">
                    الأقضية ({governorate.aqdiyah.length})
                  </h2>
                  <span className="text-xs text-slate-400">
                    اضغط لاستعراض النواحي
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {governorate.aqdiyah.map((dist) => (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => onSelectDistrict(dist.id)}
                      className="group flex flex-col justify-between rounded-xl border border-[#3FB7A2]/22 bg-[#2E4037] p-3.5 text-right transition-all hover:border-[#D9A441]/65 hover:bg-[#3A5045] active:scale-[0.99]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-100 group-hover:text-[#D9A441]">
                            {dist.name}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                            {dist.summary}
                          </p>
                        </div>
                        <ChevronLeft
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#3FB7A2] transition-transform group-hover:-translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs tabular-nums">
                        <span className="font-bold text-[#D9A441]">
                          {formatArabicNumber(dist.population)} نسمة
                        </span>
                        <span className="text-slate-400">
                          {dist.nawahi.length} نواحي
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5 Categorized Regional Specialties */}
              <div>
                <h2 className="mb-3 text-sm font-extrabold text-slate-100">
                  التخصصات الإقليمية لمحافظة {governorate.name}
                </h2>
                <div className="space-y-3">
                  {SPECIALTY_CATEGORY_META.map((cat) => {
                    const isFocused = highlightedSpecialty === cat.key;
                    const items = governorate.specialties[cat.key];
                    return (
                      <div
                        key={cat.key}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          isFocused
                            ? 'border-[#D9A441]/65 bg-[#1B1910]/85'
                            : 'border-slate-800/90 bg-[#2E4037]/90'
                        }`}
                      >
                        <div className="mb-2 flex items-center gap-2">
                          <SpecialtyIcon category={cat.key} />
                          <h3
                            className="text-xs font-extrabold sm:text-sm"
                            style={{ color: cat.accent }}
                          >
                            {cat.label}
                          </h3>
                        </div>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
                          {items.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: cat.accent }}
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* LEVEL 2: DISTRICT VIEW -> SUB-DISTRICTS (NAWAHI) */}
          {governorate && district && !subDistrict && (
            <div className="space-y-5">
              <div>
                <p className="text-sm leading-relaxed text-slate-300">
                  {district.summary}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#D9A441]/25 bg-[#3B3020]/80 p-3">
                    <p className="text-[11px] text-slate-400">سكان القضاء</p>
                    <p className="mt-0.5 text-base font-extrabold text-[#D9A441] tabular-nums">
                      {formatArabicNumber(district.population)} نسمة
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3FB7A2]/20 bg-[#203C38]/70 p-3">
                    <p className="text-[11px] text-slate-400">النسبة من المحافظة</p>
                    <p className="mt-0.5 text-base font-extrabold text-[#3FB7A2] tabular-nums">
                      {Math.round((district.population / governorate.population) * 100)}%
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-[#3FB7A2]/20 bg-[#203C38]/55 p-3">
                  <h2 className="mb-1.5 text-xs font-extrabold text-[#8BD2C2]">خلاصة الزائر في {district.name}</h2>
                  <p className="text-xs leading-relaxed text-slate-300">{district.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {district.nawahi
                      .flatMap((sub) => sub.highlights)
                      .filter((item, index, all) => all.indexOf(item) === index)
                      .slice(0, 6)
                      .map((item) => (
                        <span key={item} className="rounded-md bg-[#2E4037] px-2 py-1 text-[10px] text-slate-300">
                          {item}
                        </span>
                      ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#3FB7A2]">
                    النواحي التابعة لـ {district.name} ({district.nawahi.length})
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {district.nawahi.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onSelectSubDistrict(sub.id)}
                      className="group w-full rounded-xl border border-[#3FB7A2]/20 bg-[#2E4037] p-3.5 text-right transition-all hover:border-[#D9A441]/65 hover:bg-[#3A5045] active:scale-[0.99]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <MapPin
                              className="h-4 w-4 shrink-0 text-[#3FB7A2]"
                              aria-hidden="true"
                            />
                            <h3 className="text-sm font-bold text-slate-100 group-hover:text-[#D9A441]">
                              {sub.name}
                            </h3>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {sub.summary}
                          </p>
                        </div>
                        <ChevronLeft
                          className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-[#D9A441]"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-xs">
                        <span className="font-bold text-[#D9A441] tabular-nums">
                          {formatArabicNumber(sub.population)} نسمة
                        </span>
                        <span className="truncate text-slate-400">
                          {sub.highlights.join(' · ')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* LEVEL 3: SUB-DISTRICT LOCAL DETAILS */}
          {governorate && district && subDistrict && (
            <div className="space-y-5">
              <div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {subDistrict.summary}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#D9A441]/25 bg-[#3B3020]/80 p-3">
                    <p className="text-[11px] text-slate-400">سكان الناحية</p>
                    <p className="mt-0.5 text-base font-extrabold text-[#D9A441] tabular-nums">
                      {formatArabicNumber(subDistrict.population)} نسمة
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#3FB7A2]/20 bg-[#203C38]/70 p-3">
                    <p className="text-[11px] text-slate-400">النسبة من {district.name}</p>
                    <p className="mt-0.5 text-base font-extrabold text-[#3FB7A2] tabular-nums">
                      {Math.round((subDistrict.population / district.population) * 100)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#2E4037] p-4">
                <h2 className="mb-2.5 text-sm font-extrabold text-[#3FB7A2]">
                  أبرز المعالم والأنشطة المحلية في {subDistrict.name}
                </h2>
                <ul className="space-y-2 text-sm text-slate-200">
                  {subDistrict.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9A441]"
                        aria-hidden="true"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onStepBack('district')}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-[#364A40] px-4 py-2 text-xs font-bold text-slate-200 transition-colors hover:border-[#3FB7A2]/60 hover:text-[#3FB7A2]"
                >
                  كل نواحي {district.name}
                </button>
                <button
                  type="button"
                  onClick={() => onStepBack('governorate')}
                  className="min-h-[44px] flex-1 rounded-xl border border-[#D9A441]/40 bg-[#3B3020] px-4 py-2 text-xs font-bold text-[#D9A441] transition-colors hover:border-[#D9A441]"
                >
                  تخصصات محافظة {governorate.name}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
