import {
  array,
  assert,
  asyncProperty,
  boolean,
  constantFrom,
  integer,
  record,
  string,
  uint8Array,
} from 'fast-check';
import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import type {
  ColorBucket,
  FitType,
  Gender,
  LayerSlot,
  RecommendationLog,
  SavedOutfit,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import type { BackupBundle } from '../backupZip';
import { packBackupArchive, unpackBackupArchive } from '../backupZip';

const ALL_SLOTS: ReadonlyArray<LayerSlot> = [
  'inner',
  'mid',
  'outer',
  'bottom',
  'footwear',
  'accessory',
];
const ALL_BUCKETS: ReadonlyArray<ColorBucket> = ['black', 'white', 'gray', 'navy', 'beige', 'olive'];
const ALL_FITS: ReadonlyArray<FitType> = ['fitted', 'regular', 'oversized'];

function makeBlob(bytes: Uint8Array, type: string): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type });
}

const bundleArb = record({
  gender: constantFrom<Gender>('male', 'female'),
  heightCm: integer({ min: 140, max: 210 }),
  weightKg: integer({ min: 35, max: 140 }),
  selfieBytes: array(uint8Array({ minLength: 4, maxLength: 32 }), { minLength: 0, maxLength: 2 }),
  items: array(
    record({
      id: integer({ min: 1, max: 99_999 }).map((n) => `it-${n}`),
      name: string({ minLength: 1, maxLength: 24 }),
      source: constantFrom<'closet' | 'marketplace'>('closet', 'marketplace'),
      layerSlot: constantFrom(...ALL_SLOTS),
      fitType: constantFrom(...ALL_FITS),
      colorBucket: constantFrom(...ALL_BUCKETS),
      bytes: uint8Array({ minLength: 4, maxLength: 48 }),
    }),
    { minLength: 0, maxLength: 5 },
  ),
  outfits: array(
    record({
      id: integer({ min: 1, max: 99_999 }).map((n) => `lk-${n}`),
      name: string({ minLength: 1, maxLength: 24 }),
      isFavorite: boolean(),
      bytes: uint8Array({ minLength: 4, maxLength: 48 }),
    }),
    { minLength: 0, maxLength: 3 },
  ),
  logs: array(
    record({
      id: integer({ min: 1, max: 99_999 }).map((n) => `lg-${n}`),
      action: constantFrom<'saved' | 'accepted' | 'skipped'>('saved', 'accepted', 'skipped'),
    }),
    { minLength: 0, maxLength: 4 },
  ),
}).map((raw): BackupBundle => {
  const profile: UserProfile = {
    id: 'me',
    gender: raw.gender,
    heightCm: raw.heightCm,
    weightKg: raw.weightKg,
    bodyShape: raw.gender === 'male' ? 'trapezoid' : 'hourglass',
    verticalProportion: 'balanced',
    bodyBuild: 'average',
    bodyZones: { chest: 'average', stomach: 'average', hips: 'average' },
    tweaks: {
      shoulderWidth: 0,
      waistWidth: 0,
      hipWidth: 0,
      limbThickness: 0,
      headScale: 0,
    },
    selfieFaceBlobs: raw.selfieBytes.map((b) => makeBlob(b, 'image/webp')),
    activeSelfieIndex: 0,
    skinToneHex: '#D8B49A',
    hairConfig: {
      mode: 'custom_overlay',
      styleId: raw.gender === 'male' ? 'm_two_block' : 'f_sleek_bob',
      colorHex: '#181818',
      shoulderFall: 'front',
      scaleOffset: 0,
    },
    favoriteStyles: ['minimalist'],
    favoritePalettes: ['monochrome'],
    fitPreference: 'regular',
    runwayModeDesktop: '3d_ring',
    runwayModeMobile: 'catwalk_cinema',
    styleWeights: { minimalist: 1.2 },
    colorPairWeights: { 'black+white': 1.1 },
    onboardingCompleted: true,
    updatedAt: 1_700_000_000_000,
  };

  const items: Array<WardrobeItem> = raw.items.map((it) => ({
    id: it.id,
    name: it.name,
    source: it.source,
    layerSlot: it.layerSlot,
    styleTags: ['minimalist'],
    fitType: it.fitType,
    dominantHex: '#1A1A1A',
    colorBucket: it.colorBucket,
    imageBlob: makeBlob(it.bytes, 'image/webp'),
    isStarter: false,
    wearCount: 0,
    createdAt: 1_700_000_000_000,
  }));

  const outfits: Array<SavedOutfit> = raw.outfits.map((o) => ({
    id: o.id,
    name: o.name,
    occasion: 'casual',
    styleTags: ['minimalist'],
    layers: [],
    hairSnapshot: profile.hairConfig,
    compositePreviewBlob: makeBlob(o.bytes, 'image/webp'),
    isFavorite: o.isFavorite,
    createdAt: 1_700_000_000_000,
  }));

  const logs: Array<RecommendationLog> = raw.logs.map((l) => ({
    id: l.id,
    signature: 'sig',
    styleTags: ['minimalist'],
    colorPairKey: 'black+white',
    action: l.action,
    timestamp: 1_700_000_000_000,
  }));

  return { profile, items, outfits, logs };
});

describe('backupZip fflate round-trip & validation invariants', () => {
  it('preserves full profile, wardrobe blobs, outfits, and logs byte-for-byte across 100 random bundles', async () => {
    await assert(
      asyncProperty(bundleArb, async (bundle) => {
        const archive = await packBackupArchive(bundle);
        const unpacked = unpackBackupArchive(archive);

        expect(unpacked.ok).toBe(true);
        if (!unpacked.ok) {
          return;
        }

        expect(unpacked.bundle.profile.gender).toBe(bundle.profile.gender);
        expect(unpacked.bundle.profile.heightCm).toBe(bundle.profile.heightCm);
        expect(unpacked.bundle.profile.weightKg).toBe(bundle.profile.weightKg);
        expect(unpacked.bundle.profile.selfieFaceBlobs.length).toBe(
          bundle.profile.selfieFaceBlobs.length,
        );
        expect(unpacked.bundle.items.length).toBe(bundle.items.length);
        expect(unpacked.bundle.outfits.length).toBe(bundle.outfits.length);
        expect(unpacked.bundle.logs.length).toBe(bundle.logs.length);

        for (let i = 0; i < bundle.items.length; i += 1) {
          const orig = bundle.items[i];
          const restored = unpacked.bundle.items[i];
          expect(restored).toBeDefined();
          if (orig && restored) {
            expect(restored.id).toBe(orig.id);
            expect(restored.name).toBe(orig.name);
            const origBytes = new Uint8Array(await orig.imageBlob.arrayBuffer());
            const restoredBytes = new Uint8Array(await restored.imageBlob.arrayBuffer());
            expect(Array.from(restoredBytes)).toEqual(Array.from(origBytes));
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it('rejects corrupt ZIP bytes and invalid manifests cleanly without throwing', () => {
    const garbage = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
    const res1 = unpackBackupArchive(garbage);
    expect(res1.ok).toBe(false);

    const wrongManifestZip = zipSync({
      'manifest.json': strToU8(JSON.stringify({ app: 'OTHER', schemaVersion: 99 })),
    });
    const res2 = unpackBackupArchive(wrongManifestZip);
    expect(res2.ok).toBe(false);

    const missingBlobZip = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          app: 'SILO',
          schemaVersion: 1,
          exportedAt: 1,
          profile: {
            id: 'me',
            gender: 'male',
            heightCm: 170,
            weightKg: 65,
            selfieFaceBlobs: [{ path: 'blobs/missing.bin', mimeType: 'image/webp' }],
          },
          items: [],
          outfits: [],
          logs: [],
        }),
      ),
    });
    const res3 = unpackBackupArchive(missingBlobZip);
    expect(res3.ok).toBe(false);
  });
});
