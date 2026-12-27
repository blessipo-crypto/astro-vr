import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-2.5 text-[11px] font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#f2d98c]/85" />
        Installer l’app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-2.5 text-[11px] font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#f2d98c]/85" />
          Installer sur iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07070C]/75 backdrop-blur-xl p-4">
            <div className="w-full max-w-sm rounded-3xl border border-white/12 bg-[#0c0f1a]/86 backdrop-blur-2xl p-6 text-[#f3efe6] shadow-[0_18px_48px_rgba(0,0,0,0.65)]">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold text-[#f3efe6]">
                  Installer sur iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-300 hover:border-[#f2d98c]/45 hover:text-[#f3efe6] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                1. Touchez le bouton <strong>Partager</strong> dans la barre d’outils Safari.
                <br />
                2. Faites défiler et touchez <strong>Sur l’écran d’accueil</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 h-10 w-full inline-flex items-center justify-center rounded-full border border-[#f2d98c] bg-[#f2d98c] px-6 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a8] transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
