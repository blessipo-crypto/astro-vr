import React from 'react';
import {
  BookMarked,
  Compass,
  Database,
  Film,
  GraduationCap,
  HelpCircle,
  Home,
  Lock,
  Orbit,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';

export type CosmicTabId =
  | 'home'
  | 'wheel'
  | 'datasheet'
  | 'auxiliary'
  | 'library'
  | 'tutorial'
  | 'help'
  | 'intro'
  | 'admin';

export interface FloatingPillNavProps {
  activeTab: CosmicTabId;
  onSelectTab: (tab: CosmicTabId) => void;
  onOpenConfig: () => void;
  onOpenFullSummary: () => void;
  viewDimension: '2d' | '3d';
  onToggleViewDimension: (dim: '2d' | '3d') => void;
  protectionLocked?: boolean;
  isAdminUnlocked?: boolean;
  configLocked?: boolean;
}

const PILL_ITEMS: Array<{
  id: CosmicTabId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home / Synthèse', shortLabel: 'Home', icon: Home },
  { id: 'wheel', label: 'Roue & Spacetime', shortLabel: 'Roue', icon: Orbit },
  { id: 'datasheet', label: 'DataSheet (Étoiles/Astéroïdes)', shortLabel: 'DataSheet', icon: Database },
  { id: 'auxiliary', label: 'Synastrie / Auxiliaires', shortLabel: 'Auxiliaires', icon: Users },
  { id: 'library', label: 'Bibliothèque des Astres', shortLabel: 'Bibliothèque', icon: BookMarked },
  { id: 'tutorial', label: 'Didacticiel', shortLabel: 'Didacticiel', icon: GraduationCap },
  { id: 'help', label: 'Aide / Fonctions', shortLabel: 'Aide', icon: HelpCircle },
  { id: 'intro', label: 'Revoir l’animation', shortLabel: 'Intro', icon: Film },
  { id: 'admin', label: 'Admin / Sécurité', shortLabel: 'Admin', icon: ShieldCheck },
];

export const FloatingPillNav: React.FC<FloatingPillNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenConfig,
  onOpenFullSummary,
  viewDimension,
  onToggleViewDimension,
  protectionLocked = false,
  isAdminUnlocked = false,
  configLocked = false,
}) => {
  return (
    <nav
      aria-label="Navigation principale Cosmic Insights"
      className="no-print fixed bottom-3 left-1/2 z-30 -translate-x-1/2 max-w-[96vw]"
    >
      <div className="bottom-nav flex items-center gap-1 rounded-full border border-white/12 bg-[#0c0f1a]/68 backdrop-blur-2xl p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)] overflow-x-auto cosmic-scroll">
        {PILL_ITEMS.map((item) => {
          const Icon =
            item.id === 'admin' && protectionLocked && !isAdminUnlocked ? Lock : item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 text-xs transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                  : item.id === 'admin' && isAdminUnlocked
                    ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-100 font-medium hover:bg-emerald-500/20'
                    : 'border-transparent text-slate-200 font-medium hover:bg-white/[0.06] hover:text-[#f3efe6]'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 ${
                  active
                    ? 'text-[#0b0e19]'
                    : item.id === 'admin' && isAdminUnlocked
                      ? 'text-emerald-300'
                      : 'text-[#f2d98c]/80'
                }`}
              />
              <span className="hidden 2xl:inline">{item.label}</span>
              <span className="2xl:hidden">{item.shortLabel}</span>
            </button>
          );
        })}

        <div className="h-5 w-px bg-white/12 mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onToggleViewDimension(viewDimension === '3d' ? '2d' : '3d')}
          title={viewDimension === '3d' ? 'Passer en Roue SVG 2D haute précision' : 'Basculer vers l’observatoire 3D / VR'}
          className={`flex items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
            viewDimension === '3d' && activeTab === 'wheel'
              ? 'border-[#f2d98c]/50 bg-[#f2d98c]/12 text-[#f3efe6]'
              : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
          }`}
        >
          <Compass className="h-3.5 w-3.5 text-[#f2d98c]/85" />
          <span>{viewDimension === '3d' ? '3D' : '2D'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenFullSummary}
          title="Ouvrir le Bilan & Interprétation Complète"
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f2d98c]/85" />
          <span className="hidden sm:inline">Bilan</span>
        </button>

        <button
          type="button"
          onClick={onOpenConfig}
          title={
            configLocked
              ? 'Configuration verrouillée par l’administrateur'
              : 'Configuration avancée : 33 Maisons, 21 Aspects, Déclinaisons & Dignités'
          }
          className={`flex items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
            configLocked
              ? 'border-rose-400/40 bg-rose-500/10 text-rose-100 hover:border-rose-300/60'
              : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
          }`}
        >
          {configLocked ? (
            <Lock className="h-3.5 w-3.5 text-rose-300" />
          ) : (
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#f2d98c]/85" />
          )}
          <span className="hidden sm:inline">Config</span>
        </button>
      </div>
    </nav>
  );
};
