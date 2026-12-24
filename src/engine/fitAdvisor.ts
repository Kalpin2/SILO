import { BODY_BUILDS, BODY_SHAPE_PRESETS, FIT_PREFERENCES } from '../data/bodyPresets';
import type {
  BodyBuild,
  BodyShape,
  BodyZones,
  FitPreference,
  GarmentSizeChart,
  Gender,
  LayerSlot,
  SizeLabel,
  SizeMeasurementRow,
  UserProfile,
  ZoneLevel,
} from '../db/schema';

export type FitZoneStatus = 'snug' | 'ideal' | 'roomy';

export interface EstimatedBodyCm {
  chestCm: number;
  waistCm: number;
  hipCm: number;
}

export interface ZoneFitResult {
  zone: 'chest' | 'waist' | 'hip';
  label: string;
  bodyCm: number;
  garmentCm: number;
  deltaCm: number;
  status: FitZoneStatus;
  meterPercent: number;
}

export interface SizeEvaluation {
  size: SizeLabel;
  fitMatchPercent: number;
  zones: Array<ZoneFitResult>;
  summaryNote: string;
}

export interface FitAdvisorResult {
  bodyCm: EstimatedBodyCm;
  recommendedSize: SizeLabel;
  evaluations: Array<SizeEvaluation>;
}

export interface FitAdvisorProfileInput {
  gender: Gender;
  heightCm: number;
  weightKg: number;
  bodyZones: BodyZones;
  bodyShape: BodyShape;
  bodyBuild: BodyBuild;
  tweaks: UserProfile['tweaks'];
  fitPreference: FitPreference;
}

const ZONE_DELTA_CM: Record<ZoneLevel, number> = {
  slimmer: -3.5,
  average: 0,
  fuller: 4.5,
};

const SLOT_BASE_EASE: Record<LayerSlot, { chest: number; waist: number; hip: number }> = {
  inner: { chest: 8, waist: 8, hip: 6 },
  mid: { chest: 12, waist: 11, hip: 8 },
  outer: { chest: 18, waist: 16, hip: 12 },
  bottom: { chest: 0, waist: 2, hip: 8 },
  footwear: { chest: 0, waist: 0, hip: 0 },
  accessory: { chest: 0, waist: 0, hip: 0 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function estimateUserBodyCm(
  profile: Omit<FitAdvisorProfileInput, 'fitPreference'>,
): EstimatedBodyCm {
  const heightCm = clamp(Number.isFinite(profile.heightCm) ? profile.heightCm : 170, 140, 210);
  const weightKg = clamp(Number.isFinite(profile.weightKg) ? profile.weightKg : 62, 35, 140);
  const bmi = clamp(weightKg / ((heightCm / 100) * (heightCm / 100)), 14, 42);

  const shape = BODY_SHAPE_PRESETS[profile.bodyShape];
  const build = BODY_BUILDS[profile.bodyBuild];

  const baseChest = profile.gender === 'male' ? 74 + bmi * 1.12 : 66 + bmi * 1.05;
  const baseWaist = profile.gender === 'male' ? 56 + bmi * 1.18 : 48 + bmi * 1.06;
  const baseHip = profile.gender === 'male' ? 74 + bmi * 0.96 : 72 + bmi * 1.14;

  const heightAdj = (heightCm - 168) * 0.14;
  const buildFactor = 0.88 + (build.widthScale - 0.88) * 0.6;

  const chestCm = clamp(
    Math.round(
      (baseChest + heightAdj) * shape.chestRatio * buildFactor +
        ZONE_DELTA_CM[profile.bodyZones.chest] +
        clamp(profile.tweaks.shoulderWidth, -1, 1) * 3,
    ),
    68,
    146,
  );

  const waistCm = clamp(
    Math.round(
      (baseWaist + heightAdj * 0.7) * shape.waistRatio * buildFactor +
        ZONE_DELTA_CM[profile.bodyZones.stomach] +
        clamp(profile.tweaks.waistWidth, -1, 1) * 4,
    ),
    52,
    136,
  );

  const hipCm = clamp(
    Math.round(
      (baseHip + heightAdj * 0.8) * shape.hipRatio * buildFactor +
        ZONE_DELTA_CM[profile.bodyZones.hips] +
        clamp(profile.tweaks.hipWidth, -1, 1) * 4,
    ),
    72,
    152,
  );

  return { chestCm, waistCm, hipCm };
}

function classifyZone(deltaCm: number): { status: FitZoneStatus; meterPercent: number } {
  const status: FitZoneStatus =
    deltaCm < -3 ? 'snug' : deltaCm > 6 ? 'roomy' : 'ideal';
  const meterPercent = Math.round(clamp(50 + deltaCm * 4.2, 6, 94));
  return { status, meterPercent };
}

function buildSummaryNote(zones: ReadonlyArray<ZoneFitResult>, pref: FitPreference): string {
  if (zones.length === 0) {
    return 'Data ukuran belum lengkap untuk estimasi zona.';
  }
  const snugZones: Array<string> = [];
  const roomyZones: Array<string> = [];
  for (const zone of zones) {
    if (zone.status === 'snug') {
      snugZones.push(zone.label);
    } else if (zone.status === 'roomy') {
      roomyZones.push(zone.label);
    }
  }
  const prefLabel = FIT_PREFERENCES[pref].shortLabel;

  if (snugZones.length === 0 && roomyZones.length === 0) {
    return `Pas ideal di seluruh zona untuk preferensi ${prefLabel}.`;
  }
  if (snugZones.length > 0) {
    return `Cenderung ketat di area ${snugZones.join(' & ')} untuk preferensi ${prefLabel}.`;
  }
  return `Cenderung longgar di area ${roomyZones.join(' & ')} untuk preferensi ${prefLabel}.`;
}

function evaluateRow(
  row: SizeMeasurementRow,
  bodyCm: EstimatedBodyCm,
  slot: LayerSlot,
  fitPreference: FitPreference,
): { evaluation: SizeEvaluation; loss: number } {
  const ease = SLOT_BASE_EASE[slot];
  const prefOffset = FIT_PREFERENCES[fitPreference].easeOffsetCm;
  const zones: Array<ZoneFitResult> = [];

  if (slot !== 'bottom' && row.chestCm !== undefined && Number.isFinite(row.chestCm)) {
    const target = bodyCm.chestCm + ease.chest + prefOffset;
    const deltaCm = Math.round((row.chestCm - target) * 10) / 10;
    const { status, meterPercent } = classifyZone(deltaCm);
    zones.push({
      zone: 'chest',
      label: 'Chest / Bust',
      bodyCm: bodyCm.chestCm,
      garmentCm: row.chestCm,
      deltaCm,
      status,
      meterPercent,
    });
  }

  if (row.waistCm !== undefined && Number.isFinite(row.waistCm)) {
    const target = bodyCm.waistCm + ease.waist + prefOffset;
    const deltaCm = Math.round((row.waistCm - target) * 10) / 10;
    const { status, meterPercent } = classifyZone(deltaCm);
    zones.push({
      zone: 'waist',
      label: 'Waist',
      bodyCm: bodyCm.waistCm,
      garmentCm: row.waistCm,
      deltaCm,
      status,
      meterPercent,
    });
  }

  if (row.hipCm !== undefined && Number.isFinite(row.hipCm)) {
    const target = bodyCm.hipCm + ease.hip + prefOffset;
    const deltaCm = Math.round((row.hipCm - target) * 10) / 10;
    const { status, meterPercent } = classifyZone(deltaCm);
    zones.push({
      zone: 'hip',
      label: 'Hips',
      bodyCm: bodyCm.hipCm,
      garmentCm: row.hipCm,
      deltaCm,
      status,
      meterPercent,
    });
  }

  if (zones.length === 0) {
    return {
      evaluation: {
        size: row.size,
        fitMatchPercent: 75,
        zones,
        summaryNote: buildSummaryNote(zones, fitPreference),
      },
      loss: 100,
    };
  }

  // INVARIANT(fitAdvisor.test.ts): quadratic zone loss guarantees monotonic size recommendation across close -> regular -> relaxed.
  let sumSq = 0;
  for (const z of zones) {
    sumSq += z.deltaCm * z.deltaCm;
  }
  const mse = sumSq / zones.length;
  const rms = Math.sqrt(mse);
  const fitMatchPercent = Math.round(clamp(100 - rms * 4.8, 0, 100));

  return {
    evaluation: {
      size: row.size,
      fitMatchPercent,
      zones,
      summaryNote: buildSummaryNote(zones, fitPreference),
    },
    loss: mse,
  };
}

export function evaluateFitAdvisor(
  profile: FitAdvisorProfileInput,
  chart: GarmentSizeChart,
  slot: LayerSlot,
): FitAdvisorResult {
  const bodyCm = estimateUserBodyCm(profile);
  const evaluations: Array<SizeEvaluation> = [];

  let bestSize: SizeLabel = chart.rows[0]?.size ?? 'M';
  let bestLoss = Number.POSITIVE_INFINITY;

  for (const row of chart.rows) {
    const { evaluation, loss } = evaluateRow(row, bodyCm, slot, profile.fitPreference);
    evaluations.push(evaluation);
    if (loss <= bestLoss) {
      bestLoss = loss;
      bestSize = row.size;
    }
  }

  return {
    bodyCm,
    recommendedSize: bestSize,
    evaluations,
  };
}
