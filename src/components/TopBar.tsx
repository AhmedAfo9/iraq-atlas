import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, MapPin, Search, Sparkles, X } from 'lucide-react';
import { COLOR_MODE_OPTIONS, searchIraq } from '../utils/mapLogic';
import type {
  ColorMode,
  District,
  Governorate,
  SearchResultItem,
  SubDistrict,
} from '../types/iraq';

interface TopBarProps {
  colorMode: ColorMode;
  onColorModeChange: (mode: ColorMode) => void;
  governorate: Governorate | null;
  district: District | null;
  subDistrict: SubDistrict | null;
  onBreadcrumbStep: (level: 'iraq' | 'governorate' | 'district') => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
}

const RESULT_TYPE_LABELS: Record<SearchResultItem['type'], string> = {
  governorate: 'محافظة',
  district: 'قضاء',
  subdistrict: 'ناحية',
  specialty: 'تخصص',
};

export function TopBar({
  colorMode,
  onColorModeChange,
  governorate,
  district,
  subDistrict,
  onBreadcrumbStep,
  onSelectSearchResult,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => searchIraq(query, 14), [query]);
  const showDropdown = isFocused && query.trim().length > 0;

  const handlePickResult = (item: SearchResultItem) => {
    onSelectSearchResult(item);
    setQuery('');
    setIsFocused(false);
    inputRef.current?.blur();
  };

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-center px-3 pt-[max(env(safe-area-inset-top),10px)]"
      aria-label="شريط البحث والتنقل والفلاتر"
    >
      <div className="pointer-events-auto w-full max-w-3xl rounded-[1.35rem] border border-[#D9A441]/25 bg-[#202B26]/95 px-3 py-3 shadow-[0_14px_44px_rgba(0,0,0,0.32)] sm:px-4">
        <div className="heritage-brand mb-2.5 flex items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="heritage-brand-seal text-xs font-extrabold" aria-hidden="true">١٨</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold leading-tight">أطلس العراق</p>
              <p className="truncate text-[10px] font-medium text-[#8BD2C2]">خرائط · سكان · حكايات المكان</p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full border border-[#D9A441]/25 bg-[#3B3020]/50 px-2.5 py-1 text-[10px] font-semibold text-[#F0C878] sm:inline-flex">
            الهوية العراقية
          </span>
        </div>
        {/* Row 1: Instant Search Bar */}
        <div className="relative">
          <div className="flex items-center gap-2 rounded-xl border border-slate-700/70 bg-[#2E4037]/90 px-3 transition-colors focus-within:border-[#3FB7A2]/70">
            <Search
              className="h-4 w-4 shrink-0 text-[#3FB7A2]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setIsFocused(false), 180);
              }}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن محافظة، قضاء، ناحية، أو تخصص (زراعة، نفط، تمور، أكلات)..."
              aria-label="ابحث في خريطة العراق"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="h-10 w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="مسح البحث"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Instant Search Dropdown */}
          {showDropdown && (
            <div
              role="listbox"
              aria-label="نتائج البحث الفوري"
              className="sheet-scroll absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[52dvh] overflow-y-auto rounded-xl border border-[#3FB7A2]/25 bg-[#202B26]/96 p-1.5 pb-[calc(env(safe-area-inset-bottom,24px)+64px)] shadow-[0_20px_50px_rgba(0,0,0,0.85)]"
            >
              {results.length === 0 ? (
                <div className="px-3 py-5 text-center text-sm text-slate-400">
                  لا توجد نتائج مطابقة لـ «{query.trim()}»
                </div>
              ) : (
                <ul className="divide-y divide-slate-800/70">
                  {results.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handlePickResult(item)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-right transition-colors hover:bg-[#3FB7A2]/10 active:bg-[#3FB7A2]/15"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#364A40] text-[#3FB7A2]">
                            {item.type === 'specialty' ? (
                              <Sparkles className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                            ) : (
                              <MapPin className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-100">
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-[#3FB7A2]">
                          {RESULT_TYPE_LABELS[item.type]}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Row 2: Dynamic Breadcrumb Bar */}
        <nav
          aria-label="مسار التنقل الإداري"
          className="no-scrollbar mt-2 flex items-center gap-1 overflow-x-auto text-xs"
        >
          <button
            type="button"
            onClick={() => onBreadcrumbStep('iraq')}
            className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 font-bold transition-colors ${
              !governorate
                ? 'text-[#D9A441]'
                : 'text-[#3FB7A2] hover:bg-[#3FB7A2]/10'
            }`}
          >
            العراق
          </button>

          {governorate && (
            <>
              <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onBreadcrumbStep('governorate')}
                className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 font-bold transition-colors ${
                  !district
                    ? 'text-[#D9A441]'
                    : 'text-slate-200 hover:bg-slate-800/80 hover:text-[#3FB7A2]'
                }`}
              >
                {governorate.name}
              </button>
            </>
          )}

          {district && (
            <>
              <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              <button
                type="button"
                onClick={() => onBreadcrumbStep('district')}
                className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 font-bold transition-colors ${
                  !subDistrict
                    ? 'text-[#D9A441]'
                    : 'text-slate-200 hover:bg-slate-800/80 hover:text-[#3FB7A2]'
                }`}
              >
                {district.name}
              </button>
            </>
          )}

          {subDistrict && (
            <>
              <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="shrink-0 whitespace-nowrap px-2 py-1 font-bold text-[#D9A441]">
                {subDistrict.name}
              </span>
            </>
          )}
        </nav>

        {/* Row 3: Scrollable Color-Mode Filter Controls */}
        <div
          role="tablist"
          aria-label="أنماط تلوين الخريطة"
          className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {COLOR_MODE_OPTIONS.map((option) => {
            const active = colorMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onColorModeChange(option.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border border-[#3FB7A2]/70 bg-[#3FB7A2]/16 text-[#3FB7A2] shadow-[0_0_14px_rgba(0,245,212,0.18)]'
                    : 'border border-slate-800 bg-[#2E4037]/80 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
