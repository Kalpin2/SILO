import { assert, integer, property, string } from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseMarketplaceSizeChart } from '../sizeChartParser';

describe('sizeChartParser invariants', () => {
  it('never throws or emits NaN/out-of-bounds values on arbitrary UTF-8 strings', async () => {
    await assert(
      property(string({ maxLength: 300 }), (raw) => {
        const parsed = parseMarketplaceSizeChart(raw);
        expect(parsed.source).toBe('parsed_text');
        for (const row of parsed.rows) {
          if (row.chestCm !== undefined) {
            expect(Number.isFinite(row.chestCm)).toBe(true);
            expect(row.chestCm).toBeGreaterThanOrEqual(70);
            expect(row.chestCm).toBeLessThanOrEqual(170);
          }
          if (row.waistCm !== undefined) {
            expect(Number.isFinite(row.waistCm)).toBe(true);
            expect(row.waistCm).toBeGreaterThanOrEqual(50);
            expect(row.waistCm).toBeLessThanOrEqual(150);
          }
          if (row.hipCm !== undefined) {
            expect(Number.isFinite(row.hipCm)).toBe(true);
            expect(row.hipCm).toBeGreaterThanOrEqual(70);
            expect(row.hipCm).toBeLessThanOrEqual(175);
          }
          if (row.lengthCm !== undefined) {
            expect(Number.isFinite(row.lengthCm)).toBe(true);
            expect(row.lengthCm).toBeGreaterThanOrEqual(35);
            expect(row.lengthCm).toBeLessThanOrEqual(140);
          }
        }
      }),
      { numRuns: 150 },
    );
  });

  it('normalizes half-width chest equally to full circumference and strips Rp prices & tolerance', async () => {
    await assert(
      property(
        integer({ min: 38, max: 72 }),
        integer({ min: 55, max: 85 }),
        integer({ min: 50, max: 999 }),
        (halfChest, lengthCm, priceThousands) => {
          const halfInput = `M: Lebar Dada ${halfChest}cm PB ${lengthCm}cm, harga Rp ${priceThousands}.000, toleransi 1-2cm`;
          const fullInput = `M: Lingkar Dada ${halfChest * 2}cm PB ${lengthCm}cm`;

          const parsedHalf = parseMarketplaceSizeChart(halfInput);
          const parsedFull = parseMarketplaceSizeChart(fullInput);

          expect(parsedHalf.rows.length).toBe(1);
          expect(parsedFull.rows.length).toBe(1);
          expect(parsedHalf.rows[0]?.chestCm).toBe(halfChest * 2);
          expect(parsedHalf.rows[0]?.chestCm).toBe(parsedFull.rows[0]?.chestCm);
          expect(parsedHalf.rows[0]?.lengthCm).toBe(lengthCm);
        },
      ),
      { numRuns: 120 },
    );
  });

  it('parses messy Shopee descriptions with ranges, half-width LD, prices and tolerance accurately', () => {
    const sample =
      'M: LD 52 PB 70 / L: LD 108 PB 72 / XL: LD 112-116 LP 88-92 PB 74, harga Rp 189.000, toleransi 1-2cm';
    const parsed = parseMarketplaceSizeChart(sample);

    expect(parsed.rows).toEqual([
      { size: 'M', chestCm: 104, lengthCm: 70 },
      { size: 'L', chestCm: 108, lengthCm: 72 },
      { size: 'XL', chestCm: 114, waistCm: 90, lengthCm: 74 },
    ]);

    const rangeMidpoint = parseMarketplaceSizeChart('M: LD 98-104 LP 36 PB 68');
    expect(rangeMidpoint.rows).toEqual([
      { size: 'M', chestCm: 101, waistCm: 72, lengthCm: 68 },
    ]);

    const halfEqFullA = parseMarketplaceSizeChart('L: Lebar Dada 54');
    const halfEqFullB = parseMarketplaceSizeChart('L: Lingkar Dada 108');
    expect(halfEqFullA.rows[0]?.chestCm).toBe(108);
    expect(halfEqFullA.rows[0]?.chestCm).toBe(halfEqFullB.rows[0]?.chestCm);
  });
});
