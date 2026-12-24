import { SiloLogo } from './components/brand/SiloLogo';

export function App() {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
      <div className="text-center">
        <SiloLogo size="lg" />
        <p className="mt-3 font-mono-spec text-[var(--text-muted)]">
          DIGITAL WARDROBE ARCHIVE
        </p>
      </div>
    </main>
  );
}
