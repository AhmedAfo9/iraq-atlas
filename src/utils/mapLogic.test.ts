import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IRAQ_DATA,
  IRAQ_GOVERNORATE_LIST,
  IRAQ_TOTAL_AREA_KM2,
  IRAQ_TOTAL_POPULATION,
} from '../data/iraqData';
import {
  GOVERNORATE_GEOMETRIES,
  GOVERNORATE_GEOMETRY_LIST,
  IRAQ_RIVERS,
} from '../data/iraqGeo';
import {
  computeFocusTransform,
  formatCompactPopulation,
  getColorModeLegend,
  getGovernorateDensity,
  getGovernorateVisualStyle,
  getResolvedSelection,
  normalizeArabic,
  searchIraq,
  selectDistrictNav,
  selectGovernorateNav,
  selectSubDistrictNav,
  stepBackNav,
} from './mapLogic';

test('all 18 governorates exist with complete geometry, districts, sub-districts, and 5 specialties', () => {
  assert.equal(IRAQ_GOVERNORATE_LIST.length, 18);
  assert.equal(GOVERNORATE_GEOMETRY_LIST.length, 18);
  assert.ok(IRAQ_TOTAL_POPULATION > 35_000_000);
  assert.ok(IRAQ_TOTAL_AREA_KM2 > 420_000);
  assert.ok(IRAQ_RIVERS.tigris.startsWith('M '));
  assert.ok(IRAQ_RIVERS.euphrates.startsWith('M '));

  for (const gov of IRAQ_GOVERNORATE_LIST) {
    const geo = GOVERNORATE_GEOMETRIES[gov.id];
    assert.ok(geo, `missing geometry for ${gov.id}`);
    assert.ok(geo.path.startsWith('M ') && geo.path.endsWith(' Z'));
    assert.ok(geo.bounds.width > 10 && geo.bounds.height > 10);
    assert.ok(gov.aqdiyah.length >= 3, `${gov.id} should have >= 3 districts`);

    for (const district of gov.aqdiyah) {
      assert.ok(district.population > 0);
      assert.ok(district.nawahi.length >= 2, `${district.id} should have >= 2 sub-districts`);
      for (const sub of district.nawahi) {
        assert.ok(sub.population > 0);
        assert.ok(sub.highlights.length >= 2);
      }
    }

    assert.ok(gov.specialties.cuisine.length >= 3);
    assert.ok(gov.specialties.agriculture.length >= 3);
    assert.ok(gov.specialties.industry.length >= 3);
    assert.ok(gov.specialties.trade.length >= 3);
    assert.ok(gov.specialties.nature.length >= 3);
  }
});

test('normalizeArabic handles hamza, taa marbuta, and alif maqsura', () => {
  assert.equal(normalizeArabic('الأنبار'), normalizeArabic('الانبار'));
  assert.equal(normalizeArabic('زراعة'), normalizeArabic('زراعه'));
  assert.equal(normalizeArabic('المثنى'), normalizeArabic('المثني'));
});

test('searchIraq finds governorates, districts, sub-districts, and regional specialties', () => {
  const baghdadResults = searchIraq('بغداد');
  assert.ok(baghdadResults.some((r) => r.type === 'governorate' && r.govId === 'baghdad'));

  const fawResults = searchIraq('الفاو');
  assert.ok(fawResults.some((r) => r.govId === 'basra' && r.type === 'district'));

  const oilResults = searchIraq('نفط');
  assert.ok(oilResults.length > 0);
  assert.ok(oilResults.some((r) => r.govId === 'basra' || r.govId === 'kirkuk'));

  const datesResults = searchIraq('تمور');
  assert.ok(datesResults.length > 0);

  const cuisineResults = searchIraq('أكلات');
  assert.ok(cuisineResults.length > 0);
  assert.ok(cuisineResults.some((r) => r.matchedSpecialty === 'cuisine'));

  assert.deepEqual(searchIraq('   '), []);
});

test('color modes and density calculations return valid visual styles and legends', () => {
  const baghdad = IRAQ_DATA.baghdad;
  const anbar = IRAQ_DATA.anbar;

  assert.ok(getGovernorateDensity(baghdad) > getGovernorateDensity(anbar) * 50);

  const selectedStyle = getGovernorateVisualStyle(baghdad, 'default', true, true);
  assert.equal(selectedStyle.stroke, '#D9A441');
  assert.equal(selectedStyle.opacity, 1);

  const dimmedStyle = getGovernorateVisualStyle(anbar, 'default', false, true);
  assert.ok(dimmedStyle.opacity < 0.5);

  const densityStyle = getGovernorateVisualStyle(baghdad, 'density', false, false);
  assert.equal(densityStyle.stroke, '#D9A441');

  assert.ok(getColorModeLegend('density').length >= 4);
  assert.ok(getColorModeLegend('specialty').length === 4);
  assert.equal(getColorModeLegend('default').length, 0);
});

test('computeFocusTransform centers selected governorate in upper viewport above half sheet', () => {
  const overview = computeFocusTransform(null, 390, 844, {
    topInsetPx: 145,
    bottomInsetPx: 92,
  });
  const baghdadFocus = computeFocusTransform(
    GOVERNORATE_GEOMETRIES.baghdad.bounds,
    390,
    844,
    {
      topInsetPx: 145,
      bottomInsetPx: 422,
    }
  );

  assert.ok(baghdadFocus.scale > overview.scale);
  assert.ok(baghdadFocus.scale <= 3.25);

  // Baghdad projected center in viewBox after transform should lie in the upper half
  const baghdadCenterY =
    GOVERNORATE_GEOMETRIES.baghdad.bounds.cy * baghdadFocus.scale + baghdadFocus.y;
  assert.ok(baghdadCenterY < 500, `Expected upper viewport framing, got ${baghdadCenterY}`);
});

test('3-level navigation drill-down and breadcrumb step-back work cleanly', () => {
  const govNav = selectGovernorateNav('basra');
  const distNav = selectDistrictNav('basra', 'basra-faw');
  const subNav = selectSubDistrictNav('basra', 'basra-faw', 'faw-center');

  const resolvedSub = getResolvedSelection(subNav);
  assert.equal(resolvedSub.governorate?.id, 'basra');
  assert.equal(resolvedSub.district?.id, 'basra-faw');
  assert.equal(resolvedSub.subDistrict?.id, 'faw-center');

  assert.deepEqual(stepBackNav(subNav, 'district'), distNav);
  assert.deepEqual(stepBackNav(subNav, 'governorate'), govNav);
  assert.deepEqual(stepBackNav(subNav, 'iraq'), {
    govId: null,
    districtId: null,
    subDistrictId: null,
  });

  assert.equal(formatCompactPopulation(9120000), '9.12 مليون نسمة');
  assert.equal(formatCompactPopulation(95000), '95 ألف نسمة');
});
