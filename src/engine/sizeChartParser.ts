import type { GarmentSizeChart, SizeLabel, SizeMeasurementRow } from '../db/schema';

const SIZE_ORDER: ReadonlyArray<SizeLabel> = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const PHYSICAL_BOUNDS = {
  chest: { min: 70, max: 170 },
  waist: { min: 50, max: 150 },
  hip: { min: 70, max: 175 },
  length: { min: 35, max: 140 },
} as const;

function sanitizeMarketplaceText(raw: string): string {
  return raw
    .replaceAll(/\b(?:rp\.?|idr)\s*\d[\d.,]*\s*(?:k|rb|ribu)?\b/gi, ' ')
    .replaceAll(/\b\d{1,3}(?:[.,]\d{3})+\b/g, ' ')
    .replaceAll(/\b\d+\s*(?:k|rb|ribu)\b/gi, ' ')
    .replaceAll(
      /\b(?:toleransi|selisih|error|beda)\s*(?:ukuran|size)?\s*[:+-]?\s*\d+(?:[.,]\d+)?\s*(?:-|–|—|s\/d|sd|to|sampai)?\s*\d*(?:[.,]\d+)?\s*(?:cm)?\b/gi,
      ' ',
    )
    .replaceAll(/±\s*\d+(?:[.,]\d+)?\s*(?:cm)?/gi, ' ');
}

function parseNumberOrRange(num1: string, num2: string | undefined): number | null {
  const a = Number(num1.replace(',', '.'));
  if (!Number.isFinite(a) || a <= 0) {
    return null;
  }
  if (num2 !== undefined && num2.length > 0) {
    const b = Number(num2.replace(',', '.'));
    if (Number.isFinite(b) && b > 0) {
      return Math.round(((a + b) / 2) * 10) / 10;
    }
  }
  return Math.round(a * 10) / 10;
}

function normalizeChest(value: number, explicitHalfWidth: boolean): number | undefined {
  let normalized = value;
  if (explicitHalfWidth && normalized <= 85) {
    normalized *= 2;
  } else if (normalized >= 38 && normalized <= 72) {
    normalized *= 2;
  }
  normalized = Math.round(normalized * 10) / 10;
  if (normalized < PHYSICAL_BOUNDS.chest.min || normalized > PHYSICAL_BOUNDS.chest.max) {
    return undefined;
  }
  return normalized;
}

function normalizeWaist(value: number, explicitHalfWidth: boolean): number | undefined {
  let normalized = value;
  if (explicitHalfWidth && normalized <= 75) {
    normalized *= 2;
  } else if (normalized >= 26 && normalized <= 52) {
    normalized *= 2;
  }
  normalized = Math.round(normalized * 10) / 10;
  if (normalized < PHYSICAL_BOUNDS.waist.min || normalized > PHYSICAL_BOUNDS.waist.max) {
    return undefined;
  }
  return normalized;
}

function normalizeHip(value: number, explicitHalfWidth: boolean): number | undefined {
  let normalized = value;
  if (explicitHalfWidth && normalized <= 85) {
    normalized *= 2;
  } else if (normalized >= 36 && normalized <= 68) {
    normalized *= 2;
  }
  normalized = Math.round(normalized * 10) / 10;
  if (normalized < PHYSICAL_BOUNDS.hip.min || normalized > PHYSICAL_BOUNDS.hip.max) {
    return undefined;
  }
  return normalized;
}

function normalizeLength(value: number): number | undefined {
  const normalized = Math.round(value * 10) / 10;
  if (normalized < PHYSICAL_BOUNDS.length.min || normalized > PHYSICAL_BOUNDS.length.max) {
    return undefined;
  }
  return normalized;
}

function normalizeSizeToken(token: string): SizeLabel | null {
  const upper = token.toUpperCase();
  if (upper === '2XL' || upper === 'XXL') {
    return 'XXL';
  }
  if (upper === 'XS' || upper === 'S' || upper === 'M' || upper === 'L' || upper === 'XL') {
    return upper;
  }
  return null;
}

function extractMetricsFromSegment(segment: string): Omit<SizeMeasurementRow, 'size'> {
  const result: Omit<SizeMeasurementRow, 'size'> = {};

  const chestPattern =
    /\b(lebar\s*dada|p2p|pit\s*to\s*pit|lingkar\s*dada|ld|chest|bust|dada)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)(?:\s*(?:-|–|—|s\/d|sd|to)\s*(\d{2,3}(?:[.,]\d+)?))?\s*(?:cm)?\b/gi;
  for (const match of segment.matchAll(chestPattern)) {
    const label = (match[1] ?? '').toLowerCase();
    const raw = parseNumberOrRange(match[2] ?? '', match[3]);
    if (raw === null) {
      continue;
    }
    const isHalf = label.includes('lebar') || label.includes('p2p') || label.includes('pit');
    const val = normalizeChest(raw, isHalf);
    if (val !== undefined) {
      result.chestCm = val;
      break;
    }
  }

  const waistPattern =
    /\b(lebar\s*pinggang|lingkar\s*pinggang|lp|pinggang|waist)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)(?:\s*(?:-|–|—|s\/d|sd|to)\s*(\d{2,3}(?:[.,]\d+)?))?\s*(?:cm)?\b/gi;
  for (const match of segment.matchAll(waistPattern)) {
    const label = (match[1] ?? '').toLowerCase();
    const raw = parseNumberOrRange(match[2] ?? '', match[3]);
    if (raw === null) {
      continue;
    }
    const isHalf = label.includes('lebar');
    const val = normalizeWaist(raw, isHalf);
    if (val !== undefined) {
      result.waistCm = val;
      break;
    }
  }

  const hipPattern =
    /\b(lebar\s*pinggul|lingkar\s*pinggul|pinggul|hips?)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)(?:\s*(?:-|–|—|s\/d|sd|to)\s*(\d{2,3}(?:[.,]\d+)?))?\s*(?:cm)?\b/gi;
  for (const match of segment.matchAll(hipPattern)) {
    const label = (match[1] ?? '').toLowerCase();
    const raw = parseNumberOrRange(match[2] ?? '', match[3]);
    if (raw === null) {
      continue;
    }
    const isHalf = label.includes('lebar');
    const val = normalizeHip(raw, isHalf);
    if (val !== undefined) {
      result.hipCm = val;
      break;
    }
  }

  const lengthPattern =
    /\b(panjang\s*(?:baju|celana|badan)?|pb|pc|p\.?\s*baju|length|pjg|p)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)(?:\s*(?:-|–|—|s\/d|sd|to)\s*(\d{2,3}(?:[.,]\d+)?))?\s*(?:cm)?\b/gi;
  for (const match of segment.matchAll(lengthPattern)) {
    const raw = parseNumberOrRange(match[2] ?? '', match[3]);
    if (raw === null) {
      continue;
    }
    const val = normalizeLength(raw);
    if (val !== undefined) {
      result.lengthCm = val;
      break;
    }
  }

  return result;
}

export function parseMarketplaceSizeChart(rawText: string): GarmentSizeChart {
  const cleaned = sanitizeMarketplaceText(rawText);
  const sizeTokenRegex =
    /(?:^|[\n/|;,])[\s*•-]*(?:size|ukuran)?\s*(XXL|2XL|XL|XS|S|M|L)\b\s*[:=-]?/gi;

  const matches = [...cleaned.matchAll(sizeTokenRegex)];
  const rowMap = new Map<SizeLabel, SizeMeasurementRow>();

  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i];
    if (!current || current.index === undefined) {
      continue;
    }
    const size = normalizeSizeToken(current[1] ?? '');
    if (!size) {
      continue;
    }
    const segStart = current.index + current[0].length;
    const nextMatch = matches[i + 1];
    const segEnd = nextMatch?.index ?? cleaned.length;
    const segment = cleaned.slice(segStart, segEnd);

    const metrics = extractMetricsFromSegment(segment);
    if (
      metrics.chestCm === undefined &&
      metrics.waistCm === undefined &&
      metrics.hipCm === undefined &&
      metrics.lengthCm === undefined
    ) {
      continue;
    }

    const existing = rowMap.get(size) ?? { size };
    if (metrics.chestCm !== undefined) {
      existing.chestCm = metrics.chestCm;
    }
    if (metrics.waistCm !== undefined) {
      existing.waistCm = metrics.waistCm;
    }
    if (metrics.hipCm !== undefined) {
      existing.hipCm = metrics.hipCm;
    }
    if (metrics.lengthCm !== undefined) {
      existing.lengthCm = metrics.lengthCm;
    }
    rowMap.set(size, existing);
  }

  const rows: Array<SizeMeasurementRow> = [];
  for (const size of SIZE_ORDER) {
    const row = rowMap.get(size);
    if (row) {
      rows.push(row);
    }
  }

  return {
    source: 'parsed_text',
    rows,
  };
}

export async function scanSizeChartImage(
  imageBlob: Blob,
  onProgress?: (percent: number) => void,
): Promise<{ chart: GarmentSizeChart; rawText: string }> {
  onProgress?.(10);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (info: { progress?: number }) => {
      if (typeof info.progress === 'number') {
        onProgress?.(Math.min(95, 15 + Math.round(info.progress * 80)));
      }
    },
  });

  try {
    const recognition = await worker.recognize(imageBlob);
    const rawText = recognition.data.text ?? '';
    const parsed = parseMarketplaceSizeChart(rawText);
    onProgress?.(100);
    return {
      rawText,
      chart: {
        source: 'ocr',
        rows: parsed.rows,
      },
    };
  } finally {
    await worker.terminate();
  }
}
