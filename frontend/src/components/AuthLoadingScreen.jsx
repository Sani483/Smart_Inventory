import { LoaderCircle } from 'lucide-react';

function AuthLoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-200">
      <div className="flex items-center gap-3" role="status" aria-live="polite">
        <LoaderCircle aria-hidden="true" className="animate-spin text-cyan-300" size={22} />
        <span className="text-sm">Validating your session...</span>
      </div>
    </main>
  );
}

export default AuthLoadingScreen;
