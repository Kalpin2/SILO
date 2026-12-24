import { PALETTE_CATALOG, STYLE_CATALOG } from '../../data/styleCatalog';

export interface StepStyleInterestsProps {
  favoriteStyles: ReadonlyArray<string>;
  favoritePalettes: ReadonlyArray<string>;
  onChangeStyles: (styles: Array<string>) => void;
  onChangePalettes: (palettes: Array<string>) => void;
}

export function StepStyleInterests({
  favoriteStyles,
  favoritePalettes,
  onChangeStyles,
  onChangePalettes,
}: StepStyleInterestsProps) {
  const toggleStyle = (id: string) => {
    if (favoriteStyles.includes(id)) {
      if (favoriteStyles.length <= 1) {
        return;
      }
      onChangeStyles(favoriteStyles.filter((item) => item !== id));
      return;
    }
    if (favoriteStyles.length >= 4) {
      onChangeStyles([...favoriteStyles.slice(1), id]);
      return;
    }
    onChangeStyles([...favoriteStyles, id]);
  };

  const togglePalette = (id: string) => {
    if (favoritePalettes.includes(id)) {
      if (favoritePalettes.length <= 1) {
        return;
      }
      onChangePalettes(favoritePalettes.filter((item) => item !== id));
      return;
    }
    onChangePalettes([...favoritePalettes, id]);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3 border border-[var(--border-hairline)] bg-white p-4 sm:p-5">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pilih 2–4 Gaya Favorit
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Dipakai langsung oleh mesin rekomendasi offline di tab FOR YOU.
            </p>
          </div>
          <span className="font-mono-spec shrink-0 whitespace-nowrap text-[var(--text-primary)]">
            {favoriteStyles.length} / 4
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {STYLE_CATALOG.map((style) => {
            const active = favoriteStyles.includes(style.id);
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  toggleStyle(style.id);
                }}
                className={`min-h-[56px] rounded-[var(--radius-sharp)] border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--text-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--text-secondary)]'
                }`}
              >
                <span className="block text-xs font-semibold">{style.label}</span>
                <span
                  className={`mt-0.5 block text-[11px] ${
                    active ? 'text-white/75' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {style.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 border border-[var(--border-hairline)] bg-white p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Palet Warna Favorit
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Pilih kombinasi warna yang paling sering Anda pakai.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PALETTE_CATALOG.map((palette) => {
            const active = favoritePalettes.includes(palette.id);
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => {
                  togglePalette(palette.id);
                }}
                className={`flex min-h-[60px] flex-col justify-between rounded-[var(--radius-sharp)] border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-white hover:border-[var(--text-secondary)]'
                }`}
              >
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {palette.label}
                </span>
                <div className="mt-2 flex gap-1">
                  {palette.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 flex-1 border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
