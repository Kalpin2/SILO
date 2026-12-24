import { Camera, FileText } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { FIT_PREFERENCES } from '../../data/bodyPresets';
import type { SizeStandardRegion } from '../../data/sizeStandards';
import { getStandardSizeChart } from '../../data/sizeStandards';
import type {
  FitPreference,
  GarmentSizeChart,
  SizeLabel,
  SizeMeasurementRow,
  UserProfile,
  WardrobeItem,
} from '../../db/schema';
import { db } from '../../db/schema';
import { evaluateFitAdvisor } from '../../engine/fitAdvisor';
import {
  parseMarketplaceSizeChart,
  scanSizeChartImage,
} from '../../engine/sizeChartParser';

export interface SizeAdvisorPanelProps {
  item: WardrobeItem;
  profile: UserProfile;
  onChartUpdated?: (nextChart: GarmentSizeChart) => void;
}

const PREF_ORDER: ReadonlyArray<FitPreference> = ['close', 'regular', 'relaxed'];

export function SizeAdvisorPanel({
  item,
  profile,
  onChartUpdated,
}: SizeAdvisorPanelProps) {
  const ocrInputRef = useRef<HTMLInputElement | null>(null);
  const [fitPreference, setFitPreference] = useState<FitPreference>(profile.fitPreference);
  const [chart, setChart] = useState<GarmentSizeChart>(
    () =>
      item.sizeChart ??
      getStandardSizeChart(profile.gender, item.layerSlot, 'standard_asia'),
  );
  const [selectedSize, setSelectedSize] = useState<SizeLabel | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);

  const advisorResult = useMemo(
    () =>
      evaluateFitAdvisor(
        {
          gender: profile.gender,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          bodyZones: profile.bodyZones,
          bodyShape: profile.bodyShape,
          bodyBuild: profile.bodyBuild,
          tweaks: profile.tweaks,
          fitPreference,
        },
        chart,
        item.layerSlot,
      ),
    [profile, fitPreference, chart, item.layerSlot],
  );

  const activeSize: SizeLabel =
    selectedSize && advisorResult.evaluations.some((ev) => ev.size === selectedSize)
      ? selectedSize
      : advisorResult.recommendedSize;

  const activeEval =
    advisorResult.evaluations.find((ev) => ev.size === activeSize) ??
    advisorResult.evaluations[0];

  const persistChart = async (nextChart: GarmentSizeChart) => {
    setChart(nextChart);
    setSelectedSize(null);
    await db.items.update(item.id, { sizeChart: nextChart });
    onChartUpdated?.(nextChart);
  };

  const handleSelectStandard = async (region: SizeStandardRegion) => {
    setParseFeedback(null);
    const nextChart = getStandardSizeChart(profile.gender, item.layerSlot, region);
    await persistChart(nextChart);
  };

  const handleParseText = async () => {
    const parsed = parseMarketplaceSizeChart(pasteText);
    if (parsed.rows.length === 0) {
      setParseFeedback(
        'Belum ditemukan ukuran valid (contoh: M: LD 52 PB 70 / L: LD 108 PB 72).',
      );
      return;
    }
    setParseFeedback(`Berhasil membaca ${parsed.rows.length} ukuran dari teks marketplace.`);
    await persistChart(parsed);
  };

  const handleOcrFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setOcrProgress(5);
    setParseFeedback(null);
    try {
      const { chart: ocrChart, rawText } = await scanSizeChartImage(file, (pct) => {
        setOcrProgress(pct);
      });
      setPasteText(rawText.trim());
      if (ocrChart.rows.length === 0) {
        setParseFeedback('OCR selesai, tetapi tabel ukuran belum terbaca. Anda bisa edit manual di bawah.');
      } else {
        setParseFeedback(`OCR berhasil membaca ${ocrChart.rows.length} ukuran.`);
        await persistChart(ocrChart);
      }
    } catch (error) {
      setParseFeedback(error instanceof Error ? error.message : 'Gagal menjalankan OCR');
    } finally {
      setOcrProgress(null);
    }
  };

  const handleCellEdit = async (
    size: SizeLabel,
    field: 'chestCm' | 'waistCm' | 'hipCm' | 'lengthCm',
    rawValue: string,
  ) => {
    const num = Number(rawValue);
    const nextRows: Array<SizeMeasurementRow> = chart.rows.map((row) => {
      if (row.size !== size) {
        return row;
      }
      const updated: SizeMeasurementRow = { ...row };
      if (rawValue.trim() === '' || !Number.isFinite(num) || num <= 0) {
        delete updated[field];
      } else {
        updated[field] = num;
      }
      return updated;
    });
    await persistChart({ source: 'manual', rows: nextRows });
  };

  const isEstimated = chart.source === 'standard_asia' || chart.source === 'standard_eu';

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-mono-spec block text-[10px] text-[var(--text-muted)]">
              REKOMENDASI UKURAN {isEstimated ? '· ESTIMASI UMUM' : '· DATA PRODUK'}
            </span>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-4xl text-[var(--text-primary)]">
                Size {activeEval?.size ?? advisorResult.recommendedSize}
              </span>
              <span className="font-mono-spec text-xs font-medium text-[var(--accent-owned)]">
                {activeEval?.fitMatchPercent ?? 0}% FIT MATCH
              </span>
            </div>
          </div>
          <span className="font-mono-spec text-[10px] text-[var(--text-secondary)]">
            EST. TUBUH: LD {advisorResult.bodyCm.chestCm} · LP {advisorResult.bodyCm.waistCm} · HIP{' '}
            {advisorResult.bodyCm.hipCm} CM
          </span>
        </div>

        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          {activeEval?.summaryNote ?? 'Pilih ukuran untuk melihat estimasi fit.'}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {advisorResult.evaluations.map((ev) => {
            const isSelected = ev.size === activeSize;
            const isRecommended = ev.size === advisorResult.recommendedSize;
            return (
              <button
                key={ev.size}
                type="button"
                onClick={() => {
                  setSelectedSize(ev.size);
                }}
                className={`relative min-h-[44px] min-w-[46px] rounded-[var(--radius-sharp)] border px-3 font-mono-spec text-xs transition-colors ${
                  isSelected
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {isRecommended && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 left-0 h-[2px] bg-[var(--accent-owned)]"
                  />
                )}
                {ev.size}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-3">
          {(activeEval?.zones ?? []).map((zone) => (
            <div key={zone.zone} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {zone.label} ({zone.garmentCm} cm)
                </span>
                <span
                  className={`font-mono-spec text-[10px] ${
                    zone.status === 'ideal'
                      ? 'text-[var(--accent-owned)]'
                      : 'text-[var(--accent-warn)]'
                  }`}
                >
                  {zone.status.toUpperCase()} ({zone.deltaCm >= 0 ? `+${zone.deltaCm}` : zone.deltaCm} cm)
                </span>
              </div>
              <div className="relative h-1.5 w-full bg-[var(--border-hairline)]">
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-[33%] w-[34%] bg-[var(--accent-owned)]/30"
                />
                <div
                  className="absolute top-1/2 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--text-primary)] transition-[left] duration-150 ease-[var(--ease-editorial)]"
                  style={{ left: `${zone.meterPercent}%` }}
                />
              </div>
              <div className="flex justify-between font-mono-spec text-[9px] text-[var(--text-muted)]">
                <span>SNUG</span>
                <span>IDEAL</span>
                <span>ROOMY</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">PREFERENSI FIT</span>
          <div className="inline-flex gap-1">
            {PREF_ORDER.map((pref) => (
              <button
                key={pref}
                type="button"
                onClick={() => {
                  setFitPreference(pref);
                }}
                className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-2.5 font-mono-spec text-[10px] ${
                  fitPreference === pref
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
                }`}
              >
                {FIT_PREFERENCES[pref].shortLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 border border-[var(--border-hairline)] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-spec text-[10px] text-[var(--text-muted)]">
            SUMBER SIZE CHART
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                void handleSelectStandard('standard_asia');
              }}
              className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-2.5 text-[11px] font-medium ${
                chart.source === 'standard_asia'
                  ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
              }`}
            >
              Standar Asia
            </button>
            <button
              type="button"
              onClick={() => {
                void handleSelectStandard('standard_eu');
              }}
              className={`min-h-[36px] rounded-[var(--radius-sharp)] border px-2.5 text-[11px] font-medium ${
                chart.source === 'standard_eu'
                  ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-white text-[var(--text-secondary)]'
              }`}
            >
              Standar US/EU
            </button>
            <button
              type="button"
              disabled={ocrProgress !== null}
              onClick={() => {
                ocrInputRef.current?.click();
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-primary)]"
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{ocrProgress !== null ? `OCR ${ocrProgress}%` : 'Scan Foto'}</span>
            </button>
            <input
              ref={ocrInputRef}
              type="file"
              accept="image/*"
              onChange={(event) => {
                void handleOcrFile(event);
              }}
              className="sr-only"
            />
          </div>
        </div>

        <div className="space-y-2">
          <textarea
            rows={2}
            value={pasteText}
            onChange={(event) => {
              setPasteText(event.target.value);
            }}
            placeholder="Tempel deskripsi Shopee/Tokopedia (misal: M: LD 52 PB 70 / L: LD 108 PB 72, harga Rp 189.000, toleransi 1-2cm)"
            className="w-full rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--text-muted)]">
              {parseFeedback ?? 'Half-width (LD 52) otomatis dinormalisasi ke lingkar penuh (104 cm).'}
            </span>
            <button
              type="button"
              onClick={() => {
                void handleParseText();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-sharp)] border border-[var(--border-strong)] bg-[var(--text-primary)] px-3.5 text-xs font-medium text-white"
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Parse Teks</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-[var(--border-hairline)] pt-3">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] font-mono-spec text-[10px] text-[var(--text-muted)]">
                <th className="py-1.5 pr-2">SIZE</th>
                <th className="py-1.5 pr-2">LD (CM)</th>
                <th className="py-1.5 pr-2">LP (CM)</th>
                <th className="py-1.5 pr-2">HIP (CM)</th>
                <th className="py-1.5">PB (CM)</th>
              </tr>
            </thead>
            <tbody>
              {chart.rows.map((row) => (
                <tr key={row.size} className="border-b border-[var(--border-hairline)]/60">
                  <td className="py-1.5 pr-2 font-mono-spec font-medium">{row.size}</td>
                  {(['chestCm', 'waistCm', 'hipCm', 'lengthCm'] as const).map((field) => (
                    <td key={field} className="py-1 pr-2">
                      <input
                        type="number"
                        aria-label={`${row.size} ${field}`}
                        value={row[field] ?? ''}
                        onChange={(event) => {
                          void handleCellEdit(row.size, field, event.target.value);
                        }}
                        className="w-16 rounded-[var(--radius-sharp)] border border-[var(--border-hairline)] px-1.5 py-1 text-xs"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
