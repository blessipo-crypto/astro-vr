import React from 'react';
import {
  Compass,
  Film,
  Glasses,
  Info,
  Lock,
  Mic,
  MicOff,
  Power,
  ScanEye,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Stars,
} from 'lucide-react';
import { ChartMode, RETURN_CELESTIAL_POINTS } from '../astro/astroEngine';
import { APP_VERSION } from '../version';
import { PWAInstallButton } from './PWAInstallButton';

export interface ChartSelectorBarProps {
  mode: ChartMode;
  onModeChange: (mode: ChartMode) => void;
  planetaryReturnPointId: string;
  onPlanetaryReturnPointChange: (id: string) => void;
  nativeName: string;
  cityName: string;
  houseSystemName: string;
  onOpenConfig: () => void;
  onOpenAbout: () => void;
  onOpenSharePrint: () => void;
  onEnterMR: () => void;
  onEnterVR: () => void;
  onToggleVoiceMode: () => void;
  onRequestQuit: () => void;
  voiceModeEnabled: boolean;
  voiceListening: boolean;
  inVR: boolean;
  xrMode: string;
  desktopMR: boolean;
  webXRSupported: boolean;
  mrSupported: boolean;
  protectionActive?: boolean;
  isAdminUnlocked?: boolean;
  lockConfig?: boolean;
  lockModes?: boolean;
  lockExports?: boolean;
  lockQuit?: boolean;
  onOpenAdmin?: () => void;
  onOpenIntroReplay?: () => void;
  isIntroActive?: boolean;
}

const CHART_ENGINE_ITEMS: Array<{ id: ChartMode; label: string }> = [
  { id: 'natal', label: 'Thème Natal' },
  { id: 'transits', label: 'Transits' },
  { id: 'synastry', label: 'Synastrie' },
  { id: 'composite', label: 'Composite' },
  { id: 'planetaryReturn', label: 'Révolutions' },
  { id: 'progressions', label: 'Progressions' },
  { id: 'solarArc', label: 'Arc Solaire' },
  { id: 'relocated', label: 'Relocalisé' },
];

export const ChartSelectorBar: React.FC<ChartSelectorBarProps> = ({
  mode,
  onModeChange,
  planetaryReturnPointId,
  onPlanetaryReturnPointChange,
  nativeName,
  cityName,
  houseSystemName,
  onOpenConfig,
  onOpenAbout,
  onOpenSharePrint,
  onEnterMR,
  onEnterVR,
  onToggleVoiceMode,
  onRequestQuit,
  voiceModeEnabled,
  voiceListening,
  inVR,
  xrMode,
  desktopMR,
  webXRSupported,
  mrSupported,
  protectionActive = false,
  isAdminUnlocked = false,
  lockConfig = false,
  lockModes = false,
  lockExports = false,
  lockQuit = false,
  onOpenAdmin,
  onOpenIntroReplay,
  isIntroActive = false,
}) => {
  const isReturnMode =
    mode === 'solarReturn' || mode === 'lunarReturn' || mode === 'planetaryReturn';

  return (
    <header className="no-print fixed top-0 left-0 right-0 z-30 border-b border-white/10 bg-[#080911]/70 backdrop-blur-xl px-3 sm:px-5 py-2">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        {/* Left: Brand & Identity */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#f2d98c]/35 bg-[#f2d98c]/[0.07] text-[#f2d98c]">
              <Stars className="h-4 w-4" />
            </div>
            <div>
              <div className="font-serif text-sm sm:text-base font-medium tracking-wide text-[#f3efe6] whitespace-nowrap">
                Uranie · Cosmic Insights
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-300 whitespace-nowrap">
                <span className="text-[#f2d98c]/90 font-medium">{nativeName || 'Profil actif'}</span>
                <span className="text-slate-400">·</span>
                <span className="truncate max-w-[150px]">{cityName}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-200">{houseSystemName}</span>
              </div>
            </div>
          </div>

          <span
            title={`Version ${APP_VERSION}`}
            className="header-badge rounded-full border border-[#f2d98c]/30 bg-white/[0.03] px-2.5 text-[11px] font-medium text-[#f2d98c] whitespace-nowrap shrink-0"
          >
            v{APP_VERSION}
          </span>

          <button
            type="button"
            onClick={onOpenAbout}
            title="Présentation & Musique céleste"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-2.5 text-[11px] font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Info className="h-3.5 w-3.5 text-[#f2d98c]/85" />
            <span className="hidden md:inline">Atelier</span>
          </button>

          {onOpenIntroReplay && (
            <button
              type="button"
              onClick={onOpenIntroReplay}
              title="Revoir la séquence cinématique d’introduction (1m 40s)"
              className={`flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isIntroActive
                  ? 'border-[#f2d98c]/60 bg-[#f2d98c]/15 text-[#f3efe6]'
                  : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-[#f2d98c]/85" />
              <span className="hidden md:inline">Revoir l’intro</span>
            </button>
          )}
        </div>

        {/* Center: Primary Chart Engine Selector */}
        <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[#0c0f1a]/55 backdrop-blur-md p-1 overflow-x-auto cosmic-scroll max-w-full shrink min-w-0">
          {CHART_ENGINE_ITEMS.map((item) => {
            const active =
              item.id === 'planetaryReturn' ? isReturnMode : mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                title={lockModes && !active ? 'Changement de mode verrouillé par l’administrateur' : undefined}
                className={`rounded-full border px-3 text-[11px] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                    : lockModes
                      ? 'border-transparent text-slate-400/80 font-medium cursor-not-allowed'
                      : 'border-transparent text-slate-200 font-medium hover:bg-white/[0.06] hover:text-[#f3efe6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {isReturnMode && (
            <select
              aria-label="Choisir le point de révolution planétaire"
              disabled={lockModes}
              value={
                mode === 'solarReturn'
                  ? 'sun'
                  : mode === 'lunarReturn'
                    ? 'moon'
                    : planetaryReturnPointId
              }
              onChange={(e) => {
                const val = e.target.value;
                onPlanetaryReturnPointChange(val);
                if (val === 'sun') onModeChange('solarReturn');
                else if (val === 'moon') onModeChange('lunarReturn');
                else onModeChange('planetaryReturn');
              }}
              className="ml-1 rounded-full border border-[#f2d98c]/35 bg-[#0c101d]/90 px-2.5 text-[11px] font-medium text-[#f2d98c] outline-none cursor-pointer disabled:opacity-60"
            >
              {RETURN_CELESTIAL_POINTS.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.symbol} {pt.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Right: Quick Tools (Config, Voice, PDF/WhatsApp/Mail, Admin, MR/VR, Quit) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenConfig}
            title={
              lockConfig
                ? 'Configuration verrouillée par l’administrateur'
                : 'Configuration avancée : 33 Maisons, 21 Aspects, Déclinaisons & Dignités'
            }
            className={`flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              lockConfig
                ? 'border-rose-400/40 bg-rose-500/10 text-rose-100 hover:border-rose-300/60'
                : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
            }`}
          >
            {lockConfig ? (
              <Lock className="h-3.5 w-3.5 text-rose-300" />
            ) : (
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#f2d98c]/85" />
            )}
            <span className="hidden xl:inline">Maisons · Aspects</span>
          </button>

          <button
            type="button"
            onClick={onToggleVoiceMode}
            title="Commande vocale (en option)"
            className={`flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              voiceModeEnabled
                ? 'border-rose-400/55 bg-rose-500/15 text-rose-100 font-semibold'
                : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
            }`}
          >
            {voiceListening ? (
              <Mic className="h-3.5 w-3.5 animate-pulse text-rose-300" />
            ) : voiceModeEnabled ? (
              <Mic className="h-3.5 w-3.5 text-rose-300" />
            ) : (
              <MicOff className="h-3.5 w-3.5 text-[#f2d98c]/85" />
            )}
            <span className="hidden lg:inline">{voiceModeEnabled ? 'Voix ON' : 'Voix'}</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={onOpenSharePrint}
            title={
              lockExports
                ? 'Exports PDF, E-mail & WhatsApp verrouillés par l’administrateur'
                : 'Imprimer, exporter en PDF, envoyer par E-mail ou WhatsApp'
            }
            className={`flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              lockExports
                ? 'border-rose-400/40 bg-rose-500/10 text-rose-100 hover:border-rose-300/60'
                : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
            }`}
          >
            {lockExports ? (
              <Lock className="h-3.5 w-3.5 text-rose-300" />
            ) : (
              <Share2 className="h-3.5 w-3.5 text-[#f2d98c]/85" />
            )}
            <span className="hidden md:inline">PDF · E-mail</span>
          </button>

          {onOpenAdmin && (protectionActive || isAdminUnlocked) && (
            <button
              type="button"
              onClick={onOpenAdmin}
              title={
                isAdminUnlocked
                  ? 'Session Admin ouverte — cliquer pour gérer les verrous'
                  : 'Mode protégé actif — cliquer pour déverrouiller Admin'
              }
              className={`flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isAdminUnlocked
                  ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-100 hover:bg-emerald-500/20'
                  : 'border-[#f2d98c]/45 bg-[#f2d98c]/12 text-[#f3efe6] hover:bg-[#f2d98c]/20'
              }`}
            >
              {isAdminUnlocked ? (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#f2d98c]" />
              )}
              <span className="hidden lg:inline">
                {isAdminUnlocked ? 'Admin ouvert' : 'Protégé'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onEnterMR}
            title="Réalité Mixte"
            className={`hidden sm:flex items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              xrMode === 'mr' || desktopMR
                ? 'border-[#f2d98c]/55 bg-[#f2d98c]/15 text-[#f3efe6]'
                : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
            }`}
          >
            <ScanEye className="h-3.5 w-3.5 text-[#f2d98c]/85" />
            <span className="hidden xl:inline">{mrSupported ? 'RM' : 'MR'}</span>
          </button>

          <button
            type="button"
            onClick={onEnterVR}
            title="Observatoire 3D / WebXR VR"
            className="flex items-center gap-1.5 rounded-full border border-[#f2d98c] bg-[#f2d98c] px-3 text-[11px] font-semibold text-[#0b0e19] hover:bg-[#f6e3a8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Glasses className="h-3.5 w-3.5" />
            <span>{inVR ? 'Quitter VR' : webXRSupported ? 'VR' : 'VR 3D'}</span>
          </button>

          <button
            type="button"
            onClick={onRequestQuit}
            title={
              lockQuit
                ? 'Sortie verrouillée par l’administrateur'
                : 'Quitter Uranie VR'
            }
            className={`flex items-center gap-1 rounded-full border px-2.5 text-[11px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              lockQuit
                ? 'border-white/12 bg-white/[0.02] text-slate-400 hover:border-rose-300/35'
                : 'border-white/15 bg-white/[0.03] text-rose-200 hover:border-rose-400/50 hover:bg-rose-500/15'
            }`}
          >
            <Power className={`h-3.5 w-3.5 ${lockQuit ? 'text-slate-400' : 'text-rose-300'}`} />
          </button>
        </div>
      </div>
    </header>
  );
};
