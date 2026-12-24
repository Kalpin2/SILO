import {
  BODY_BUILDS,
  BODY_SHAPE_PRESETS,
  inferBodyShapeFromZones,
  VERTICAL_PROPORTIONS,
} from '../data/bodyPresets';
import type {
  BodyBuild,
  BodyShape,
  Gender,
  LayerSlot,
  UserProfile,
  VerticalProportion,
} from '../db/schema';

export { inferBodyShapeFromZones };

export const AVATAR_VIEWBOX_WIDTH = 400;
export const AVATAR_VIEWBOX_HEIGHT = 760;
export const AVATAR_CENTER_X = 200;

export interface Point2D {
  x: number;
  y: number;
}

export interface SnapBox {
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export interface ArmClearanceMetrics {
  elbowInnerX: number;
  wristInnerX: number;
  elbowOuterX: number;
  wristOuterX: number;
  armThickness: number;
}

export interface BodyGeometry {
  viewBoxWidth: number;
  viewBoxHeight: number;
  centerX: number;
  headCenter: Point2D;
  headRx: number;
  headRy: number;
  neckY: number;
  neckHalfW: number;
  shoulderY: number;
  shoulderHalfW: number;
  chestY: number;
  chestHalfW: number;
  waistY: number;
  waistHalfW: number;
  hipY: number;
  hipHalfW: number;
  crotchY: number;
  thighHalfW: number;
  kneeY: number;
  kneeHalfW: number;
  ankleY: number;
  ankleHalfW: number;
  footBottomY: number;
  rulerTopY: number;
  rulerBottomY: number;
  armMetrics: ArmClearanceMetrics;
  headPath: string;
  neckPath: string;
  torsoPath: string;
  leftLegPath: string;
  rightLegPath: string;
  leftArmPath: string;
  rightArmPath: string;
  snapBoxes: Record<LayerSlot, SnapBox>;
}

export interface BodyGeometryInput {
  gender: Gender;
  heightCm: number;
  weightKg: number;
  bodyShape: BodyShape;
  verticalProportion: VerticalProportion;
  bodyBuild: BodyBuild;
  tweaks: UserProfile['tweaks'];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function r1(value: number): number {
  return Math.round(value * 10) / 10;
}

function makeSnapBox(
  cx: number,
  topY: number,
  width: number,
  height: number,
): SnapBox {
  const safeW = clamp(width, 20, AVATAR_VIEWBOX_WIDTH - 4);
  const safeH = clamp(height, 20, AVATAR_VIEWBOX_HEIGHT - 4);
  const x = clamp(cx - safeW / 2, 2, AVATAR_VIEWBOX_WIDTH - safeW - 2);
  const y = clamp(topY, 2, AVATAR_VIEWBOX_HEIGHT - safeH - 2);
  return {
    x: r1(x),
    y: r1(y),
    width: r1(safeW),
    height: r1(safeH),
    anchorX: r1(x + safeW / 2),
    anchorY: r1(y + safeH * 0.42),
  };
}

export function computeBodyGeometry(input: BodyGeometryInput): BodyGeometry {
  const cx = AVATAR_CENTER_X;
  const heightCm = clamp(Number.isFinite(input.heightCm) ? input.heightCm : 170, 140, 210);
  const weightKg = clamp(Number.isFinite(input.weightKg) ? input.weightKg : 62, 35, 140);

  const shape = BODY_SHAPE_PRESETS[input.bodyShape];
  const vertical = VERTICAL_PROPORTIONS[input.verticalProportion];
  const build = BODY_BUILDS[input.bodyBuild];

  const tweakShoulder = clamp(input.tweaks.shoulderWidth, -1, 1);
  const tweakWaist = clamp(input.tweaks.waistWidth, -1, 1);
  const tweakHip = clamp(input.tweaks.hipWidth, -1, 1);
  const tweakLimb = clamp(input.tweaks.limbThickness, -1, 1);
  const tweakHead = clamp(input.tweaks.headScale, -1, 1);

  const heightMeters = heightCm / 100;
  const bmi = clamp(weightKg / (heightMeters * heightMeters), 14, 42);
  const bmiFactor = clamp(0.8 + ((bmi - 16) / 26) * 0.46, 0.78, 1.28);

  const heightNorm = (heightCm - 140) / 70;
  const figureHeight = 560 + heightNorm * 102;
  const footBottomY = 724;
  const figureTopY = footBottomY - figureHeight;

  const headHeight = clamp(figureHeight * 0.128 * (1 + tweakHead * 0.13), 56, 92);
  const headRy = headHeight * 0.5;
  const headRx = headRy * (input.gender === 'male' ? 0.78 : 0.74);
  const headCenterY = figureTopY + headRy;

  const neckGap = clamp(figureHeight * 0.028, 14, 22);
  const neckY = headCenterY + headRy + neckGap;
  const shoulderY = neckY + clamp(figureHeight * 0.032, 16, 26);

  const ankleY = footBottomY - 22;
  const bodySpan = ankleY - shoulderY;
  const torsoSpan = bodySpan * (vertical.torsoRatio * 0.94);

  const chestY = shoulderY + torsoSpan * 0.27;
  const waistY = shoulderY + torsoSpan * 0.6;
  const hipY = shoulderY + torsoSpan * 0.84;
  const crotchY = shoulderY + torsoSpan;
  const kneeY = crotchY + (ankleY - crotchY) * 0.48;

  const baseShoulder = input.gender === 'male' ? 58 : 49;
  const baseChest = input.gender === 'male' ? 52 : 46;
  const baseWaist = input.gender === 'male' ? 43 : 36;
  const baseHip = input.gender === 'male' ? 48 : 52;

  const widthMult = bmiFactor * build.widthScale;

  const shoulderHalfW = clamp(
    baseShoulder * widthMult * shape.shoulderRatio * (1 + tweakShoulder * 0.15),
    34,
    82,
  );
  const chestHalfW = clamp(
    baseChest * widthMult * shape.chestRatio * (1 + tweakShoulder * 0.08),
    30,
    78,
  );
  const waistHalfW = clamp(
    baseWaist * widthMult * shape.waistRatio * (1 + tweakWaist * 0.16),
    22,
    74,
  );
  const hipHalfW = clamp(
    baseHip * widthMult * shape.hipRatio * (1 + tweakHip * 0.16),
    30,
    80,
  );
  const neckHalfW = clamp(
    headRx * (input.gender === 'male' ? 0.5 : 0.44) * (0.92 + bmiFactor * 0.08),
    11,
    Math.min(22, shoulderHalfW - 12),
  );

  const limbMult = bmiFactor * build.limbScale * (1 + tweakLimb * 0.16);
  const thighHalfW = clamp((hipHalfW * 0.47) * (0.94 + tweakLimb * 0.08), 14, hipHalfW * 0.49);
  const kneeHalfW = clamp((input.gender === 'male' ? 16 : 14.5) * limbMult, 10, thighHalfW - 1);
  const ankleHalfW = clamp((input.gender === 'male' ? 10.5 : 9.2) * limbMult, 7, kneeHalfW - 1);

  const armThickness = clamp(
    (input.gender === 'male' ? 13.5 : 11.2) * limbMult,
    8.5,
    22,
  );

  const maxTorsoHalfW = Math.max(shoulderHalfW, chestHalfW, waistHalfW, hipHalfW);
  const elbowY = waistY - 4;
  const wristY = hipY + 26;
  const handBottomY = Math.min(kneeY - 24, wristY + 28);

  const shoulderArmOuterX = Math.min(182, shoulderHalfW + armThickness * 1.1);
  const elbowInnerOffset = Math.max(chestHalfW, waistHalfW) + 8;
  const wristInnerOffset = Math.max(waistHalfW, hipHalfW) + 12;

  const elbowOuterOffset = Math.min(186, Math.max(shoulderArmOuterX + 2, elbowInnerOffset + armThickness * 1.25));
  const wristOuterOffset = Math.min(190, Math.max(elbowOuterOffset + 2, wristInnerOffset + armThickness * 1.05));
  const safeElbowInner = Math.min(elbowInnerOffset, elbowOuterOffset - Math.max(7, armThickness * 0.72));
  const safeWristInner = Math.min(wristInnerOffset, wristOuterOffset - Math.max(6, armThickness * 0.65));

  const torsoOuterAtElbow = Math.max(chestHalfW, waistHalfW);
  const finalElbowInner = Math.max(torsoOuterAtElbow + 4, safeElbowInner);
  const finalElbowOuter = Math.min(192, Math.max(finalElbowInner + 7, elbowOuterOffset));

  const torsoOuterAtWrist = Math.max(waistHalfW, hipHalfW);
  const finalWristInner = Math.max(torsoOuterAtWrist + 6, safeWristInner);
  const finalWristOuter = Math.min(194, Math.max(finalWristInner + 6, wristOuterOffset));

  const headPath = [
    `M ${r1(cx)} ${r1(headCenterY - headRy)}`,
    `C ${r1(cx + headRx * 1.04)} ${r1(headCenterY - headRy)} ${r1(cx + headRx)} ${r1(headCenterY + headRy * 0.85)} ${r1(cx)} ${r1(headCenterY + headRy)}`,
    `C ${r1(cx - headRx)} ${r1(headCenterY + headRy * 0.85)} ${r1(cx - headRx * 1.04)} ${r1(headCenterY - headRy)} ${r1(cx)} ${r1(headCenterY - headRy)} Z`,
  ].join(' ');

  const neckTopY = headCenterY + headRy - 6;
  const neckBottomY = shoulderY + 10;
  const neckPath = [
    `M ${r1(cx - neckHalfW)} ${r1(neckTopY)}`,
    `L ${r1(cx + neckHalfW)} ${r1(neckTopY)}`,
    `Q ${r1(cx + neckHalfW * 1.12)} ${r1(neckY)} ${r1(cx + neckHalfW * 1.38)} ${r1(neckBottomY)}`,
    `L ${r1(cx - neckHalfW * 1.38)} ${r1(neckBottomY)}`,
    `Q ${r1(cx - neckHalfW * 1.12)} ${r1(neckY)} ${r1(cx - neckHalfW)} ${r1(neckTopY)} Z`,
  ].join(' ');

  const torsoPath = [
    `M ${r1(cx - neckHalfW * 1.25)} ${r1(neckY + 4)}`,
    `Q ${r1(cx - shoulderHalfW * 0.62)} ${r1(shoulderY - 4)} ${r1(cx - shoulderHalfW)} ${r1(shoulderY + 6)}`,
    `C ${r1(cx - shoulderHalfW * 1.02)} ${r1(chestY - 8)} ${r1(cx - chestHalfW * 1.03)} ${r1(chestY + 8)} ${r1(cx - waistHalfW)} ${r1(waistY)}`,
    `C ${r1(cx - waistHalfW * 0.98)} ${r1((waistY + hipY) * 0.52)} ${r1(cx - hipHalfW * 1.04)} ${r1(hipY - 8)} ${r1(cx - hipHalfW)} ${r1(hipY + 8)}`,
    `Q ${r1(cx - hipHalfW * 0.92)} ${r1(crotchY + 4)} ${r1(cx - 4)} ${r1(crotchY + 2)}`,
    `L ${r1(cx + 4)} ${r1(crotchY + 2)}`,
    `Q ${r1(cx + hipHalfW * 0.92)} ${r1(crotchY + 4)} ${r1(cx + hipHalfW)} ${r1(hipY + 8)}`,
    `C ${r1(cx + hipHalfW * 1.04)} ${r1(hipY - 8)} ${r1(cx + waistHalfW * 0.98)} ${r1((waistY + hipY) * 0.52)} ${r1(cx + waistHalfW)} ${r1(waistY)}`,
    `C ${r1(cx + chestHalfW * 1.03)} ${r1(chestY + 8)} ${r1(cx + shoulderHalfW * 1.02)} ${r1(chestY - 8)} ${r1(cx + shoulderHalfW)} ${r1(shoulderY + 6)}`,
    `Q ${r1(cx + shoulderHalfW * 0.62)} ${r1(shoulderY - 4)} ${r1(cx + neckHalfW * 1.25)} ${r1(neckY + 4)} Z`,
  ].join(' ');

  const legGap = 5;
  const buildLegPath = (dir: -1 | 1): string => {
    const outerHipX = cx + dir * hipHalfW * 0.96;
    const innerTopX = cx + dir * legGap;
    const kneeCenterX = cx + dir * Math.max(thighHalfW * 0.9, 20);
    const ankleCenterX = cx + dir * Math.max(thighHalfW * 0.86, 19);

    const outerKneeX = kneeCenterX + dir * kneeHalfW;
    const innerKneeX = kneeCenterX - dir * kneeHalfW;
    const outerAnkleX = ankleCenterX + dir * ankleHalfW;
    const innerAnkleX = ankleCenterX - dir * ankleHalfW;
    const footOuterX = ankleCenterX + dir * (ankleHalfW + 8);
    const footInnerX = ankleCenterX - dir * (ankleHalfW + 1);

    return [
      `M ${r1(innerTopX)} ${r1(crotchY - 6)}`,
      `L ${r1(outerHipX)} ${r1(hipY + 2)}`,
      `C ${r1(outerHipX + dir * 2)} ${r1((hipY + kneeY) * 0.5)} ${r1(outerKneeX + dir * 2)} ${r1(kneeY - 18)} ${r1(outerKneeX)} ${r1(kneeY)}`,
      `C ${r1(outerKneeX + dir * 1.5)} ${r1((kneeY + ankleY) * 0.45)} ${r1(outerAnkleX + dir * 2)} ${r1(ankleY - 16)} ${r1(outerAnkleX)} ${r1(ankleY)}`,
      `Q ${r1(footOuterX)} ${r1(footBottomY - 4)} ${r1(footOuterX - dir * 3)} ${r1(footBottomY)}`,
      `L ${r1(footInnerX)} ${r1(footBottomY)}`,
      `Q ${r1(innerAnkleX - dir * 2)} ${r1(footBottomY - 6)} ${r1(innerAnkleX)} ${r1(ankleY)}`,
      `C ${r1(innerAnkleX - dir * 1)} ${r1((kneeY + ankleY) * 0.5)} ${r1(innerKneeX - dir * 1)} ${r1(kneeY + 14)} ${r1(innerKneeX)} ${r1(kneeY)}`,
      `C ${r1(innerKneeX - dir * 1)} ${r1((crotchY + kneeY) * 0.52)} ${r1(innerTopX)} ${r1(crotchY + 14)} ${r1(innerTopX)} ${r1(crotchY - 6)} Z`,
    ].join(' ');
  };

  const buildArmPath = (dir: -1 | 1): string => {
    const shTopX = cx + dir * (shoulderHalfW - 4);
    const shInnerX = cx + dir * (shoulderHalfW + 1);
    const shOuterX = cx + dir * Math.min(186, shoulderHalfW + armThickness * 1.12);
    const elInnerX = cx + dir * finalElbowInner;
    const elOuterX = cx + dir * finalElbowOuter;
    const wrInnerX = cx + dir * finalWristInner;
    const wrOuterX = cx + dir * finalWristOuter;
    const handTipX = cx + dir * ((finalWristInner + finalWristOuter) * 0.5);

    return [
      `M ${r1(shTopX)} ${r1(shoulderY + 2)}`,
      `Q ${r1(shOuterX)} ${r1(shoulderY + 4)} ${r1(shOuterX)} ${r1(shoulderY + 22)}`,
      `C ${r1(elOuterX + dir * 2)} ${r1((shoulderY + elbowY) * 0.55)} ${r1(elOuterX)} ${r1(elbowY - 10)} ${r1(elOuterX)} ${r1(elbowY)}`,
      `C ${r1(wrOuterX + dir * 1)} ${r1((elbowY + wristY) * 0.55)} ${r1(wrOuterX)} ${r1(wristY - 8)} ${r1(wrOuterX)} ${r1(wristY)}`,
      `Q ${r1(wrOuterX - dir * 1)} ${r1(handBottomY)} ${r1(handTipX)} ${r1(handBottomY)}`,
      `Q ${r1(wrInnerX)} ${r1(handBottomY - 4)} ${r1(wrInnerX)} ${r1(wristY)}`,
      `C ${r1(elInnerX)} ${r1((elbowY + wristY) * 0.55)} ${r1(elInnerX)} ${r1(elbowY + 6)} ${r1(elInnerX)} ${r1(elbowY)}`,
      `C ${r1(elInnerX)} ${r1((shoulderY + elbowY) * 0.5)} ${r1(shInnerX + dir * 3)} ${r1(chestY - 2)} ${r1(shInnerX)} ${r1(shoulderY + 22)} Z`,
    ].join(' ');
  };

  const fullTopSpan = hipY - shoulderY + 48;
  const bottomSpan = ankleY - waistY + 28;
  const innerW = Math.min(320, maxTorsoHalfW * 2.55);
  const midW = Math.min(340, Math.max(innerW + 10, maxTorsoHalfW * 2.85));
  const outerW = Math.min(360, Math.max(midW + 10, maxTorsoHalfW * 3.15));

  const snapBoxes: Record<LayerSlot, SnapBox> = {
    inner: makeSnapBox(cx, shoulderY - 10, innerW, fullTopSpan),
    mid: makeSnapBox(cx, shoulderY - 12, midW, fullTopSpan + 16),
    outer: makeSnapBox(cx, shoulderY - 14, outerW, fullTopSpan + 22),
    bottom: makeSnapBox(cx, waistY - 8, Math.max(hipHalfW * 2.75, 134), bottomSpan),
    footwear: makeSnapBox(cx, ankleY - 10, Math.max(hipHalfW * 2.2, 112), footBottomY - ankleY + 26),
    accessory: makeSnapBox(cx, neckY - 8, Math.max(84, shoulderHalfW * 1.45), chestY - neckY + 42),
  };

  return {
    viewBoxWidth: AVATAR_VIEWBOX_WIDTH,
    viewBoxHeight: AVATAR_VIEWBOX_HEIGHT,
    centerX: cx,
    headCenter: { x: cx, y: r1(headCenterY) },
    headRx: r1(headRx),
    headRy: r1(headRy),
    neckY: r1(neckY),
    neckHalfW: r1(neckHalfW),
    shoulderY: r1(shoulderY),
    shoulderHalfW: r1(shoulderHalfW),
    chestY: r1(chestY),
    chestHalfW: r1(chestHalfW),
    waistY: r1(waistY),
    waistHalfW: r1(waistHalfW),
    hipY: r1(hipY),
    hipHalfW: r1(hipHalfW),
    crotchY: r1(crotchY),
    thighHalfW: r1(thighHalfW),
    kneeY: r1(kneeY),
    kneeHalfW: r1(kneeHalfW),
    ankleY: r1(ankleY),
    ankleHalfW: r1(ankleHalfW),
    footBottomY: r1(footBottomY),
    rulerTopY: r1(figureTopY),
    rulerBottomY: r1(footBottomY),
    armMetrics: {
      elbowInnerX: r1(cx + finalElbowInner),
      wristInnerX: r1(cx + finalWristInner),
      elbowOuterX: r1(cx + finalElbowOuter),
      wristOuterX: r1(cx + finalWristOuter),
      armThickness: r1(armThickness),
    },
    headPath,
    neckPath,
    torsoPath,
    leftLegPath: buildLegPath(-1),
    rightLegPath: buildLegPath(1),
    leftArmPath: buildArmPath(-1),
    rightArmPath: buildArmPath(1),
    snapBoxes,
  };
}
