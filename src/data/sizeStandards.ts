import type { GarmentSizeChart, Gender, LayerSlot, SizeMeasurementRow } from '../db/schema';

export type SizeStandardRegion = 'standard_asia' | 'standard_eu';
export type MeasurableSlot = 'inner' | 'mid' | 'outer' | 'bottom';

const ASIA_MALE_TOPS: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', chestCm: 94, waistCm: 88, lengthCm: 64 },
  { size: 'S', chestCm: 98, waistCm: 92, lengthCm: 66 },
  { size: 'M', chestCm: 104, waistCm: 98, lengthCm: 69 },
  { size: 'L', chestCm: 110, waistCm: 104, lengthCm: 72 },
  { size: 'XL', chestCm: 116, waistCm: 110, lengthCm: 74 },
  { size: 'XXL', chestCm: 122, waistCm: 116, lengthCm: 76 },
];

const ASIA_MALE_OUTER: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', chestCm: 102, waistCm: 98, lengthCm: 64 },
  { size: 'S', chestCm: 108, waistCm: 104, lengthCm: 66 },
  { size: 'M', chestCm: 114, waistCm: 110, lengthCm: 69 },
  { size: 'L', chestCm: 120, waistCm: 116, lengthCm: 72 },
  { size: 'XL', chestCm: 126, waistCm: 122, lengthCm: 74 },
  { size: 'XXL', chestCm: 132, waistCm: 128, lengthCm: 76 },
];

const ASIA_MALE_BOTTOM: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', waistCm: 70, hipCm: 92, lengthCm: 96 },
  { size: 'S', waistCm: 74, hipCm: 96, lengthCm: 98 },
  { size: 'M', waistCm: 80, hipCm: 102, lengthCm: 100 },
  { size: 'L', waistCm: 86, hipCm: 108, lengthCm: 102 },
  { size: 'XL', waistCm: 92, hipCm: 114, lengthCm: 104 },
  { size: 'XXL', waistCm: 98, hipCm: 120, lengthCm: 106 },
];

const ASIA_FEMALE_TOPS: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', chestCm: 84, waistCm: 74, lengthCm: 56 },
  { size: 'S', chestCm: 90, waistCm: 80, lengthCm: 58 },
  { size: 'M', chestCm: 96, waistCm: 86, lengthCm: 61 },
  { size: 'L', chestCm: 102, waistCm: 92, lengthCm: 63 },
  { size: 'XL', chestCm: 108, waistCm: 98, lengthCm: 65 },
  { size: 'XXL', chestCm: 114, waistCm: 104, lengthCm: 67 },
];

const ASIA_FEMALE_OUTER: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', chestCm: 92, waistCm: 86, lengthCm: 58 },
  { size: 'S', chestCm: 98, waistCm: 92, lengthCm: 60 },
  { size: 'M', chestCm: 104, waistCm: 98, lengthCm: 63 },
  { size: 'L', chestCm: 110, waistCm: 104, lengthCm: 65 },
  { size: 'XL', chestCm: 116, waistCm: 110, lengthCm: 67 },
  { size: 'XXL', chestCm: 122, waistCm: 116, lengthCm: 69 },
];

const ASIA_FEMALE_BOTTOM: ReadonlyArray<SizeMeasurementRow> = [
  { size: 'XS', waistCm: 62, hipCm: 88, lengthCm: 92 },
  { size: 'S', waistCm: 66, hipCm: 92, lengthCm: 94 },
  { size: 'M', waistCm: 72, hipCm: 98, lengthCm: 96 },
  { size: 'L', waistCm: 78, hipCm: 104, lengthCm: 98 },
  { size: 'XL', waistCm: 84, hipCm: 110, lengthCm: 100 },
  { size: 'XXL', waistCm: 90, hipCm: 116, lengthCm: 102 },
];

function shiftRows(
  rows: ReadonlyArray<SizeMeasurementRow>,
  deltaCm: number,
): Array<SizeMeasurementRow> {
  return rows.map((row) => {
    const next: SizeMeasurementRow = { size: row.size };
    if (row.chestCm !== undefined) {
      next.chestCm = row.chestCm + deltaCm;
    }
    if (row.waistCm !== undefined) {
      next.waistCm = row.waistCm + deltaCm;
    }
    if (row.hipCm !== undefined) {
      next.hipCm = row.hipCm + deltaCm;
    }
    if (row.lengthCm !== undefined) {
      next.lengthCm = row.lengthCm + Math.round(deltaCm * 0.5);
    }
    return next;
  });
}

export function getStandardSizeChart(
  gender: Gender,
  slot: LayerSlot,
  region: SizeStandardRegion = 'standard_asia',
): GarmentSizeChart {
  const euDelta = region === 'standard_eu' ? 4 : 0;

  if (slot === 'bottom') {
    const base = gender === 'male' ? ASIA_MALE_BOTTOM : ASIA_FEMALE_BOTTOM;
    return { source: region, rows: shiftRows(base, euDelta) };
  }

  if (slot === 'outer') {
    const base = gender === 'male' ? ASIA_MALE_OUTER : ASIA_FEMALE_OUTER;
    return { source: region, rows: shiftRows(base, euDelta) };
  }

  const base = gender === 'male' ? ASIA_MALE_TOPS : ASIA_FEMALE_TOPS;
  const midDelta = slot === 'mid' ? 4 : 0;
  return { source: region, rows: shiftRows(base, euDelta + midDelta) };
}
