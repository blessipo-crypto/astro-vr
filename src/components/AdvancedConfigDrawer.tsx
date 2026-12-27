import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Layers,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ALL_21_ASPECT_DEFINITIONS,
  AspectType,
  AstroChart,
  DEFAULT_MAJOR_ASPECT_TYPES,
  HOUSE_SYSTEMS,
  HouseSystem,
} from '../astro/astroEngine';
import { TermSystem } from '../astro/dignities';
import {
  WHEEL_2D_STYLES,
  Wheel2DOrientation,
  Wheel2DStyle,
} from './Chart2DCanvas';
import { ZODIAC_SIGN_STYLES, ZodiacSignStyle } from '../vr/textures';
import {
  getFrenchVoicePreferences,
  isSpeechSynthesisSupported,
  listFrenchVoices,
  setFrenchVoicePreferences,
  speakSingleFrenchUtterance,
  stopFrenchSpeech,
} from '../vr/audio';
import {
  BODY_FONT_OPTIONS,
  GLYPH_FONT_OPTIONS,
  TITLE_FONT_OPTIONS,
  TypographyPreferences,
} from '../vr/typography';

export interface DignityRingsConfig {
  showDecans: boolean;
  showTerms: boolean;
  termSystem: TermSystem;
  showDodecatemoria: boolean;
  showCentralSun: boolean;
}

export interface AdvancedConfigDrawerProps {
  open: boolean;
  onClose: () => void;
  baseChart: AstroChart;
  houseSystem: HouseSystem;
  onHouseSystemChange: (hs: HouseSystem) => void;
  enabledAspectTypes: AspectType[];
  onEnabledAspectTypesChange: (types: AspectType[]) => void;
  dignityConfig: DignityRingsConfig;
  onDignityConfigChange: (patch: Partial<DignityRingsConfig>) => void;
  wheel2DStyle: Wheel2DStyle;
  onWheel2DStyleChange: (s: Wheel2DStyle) => void;
  wheel2DOrientation: Wheel2DOrientation;
  onWheel2DOrientationChange: (o: Wheel2DOrientation) => void;
  signStyle: ZodiacSignStyle;
  onSignStyleChange: (s: ZodiacSignStyle) => void;
  typography: TypographyPreferences;
  onTypographyChange: (t: TypographyPreferences) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

type ConfigTab = 'houses' | 'aspects' | 'declinations' | 'styles';

export const AdvancedConfigDrawer: React.FC<AdvancedConfigDrawerProps> = ({
  open,
  onClose,
  baseChart,
  houseSystem,
  onHouseSystemChange,
  enabledAspectTypes,
  onEnabledAspectTypesChange,
  dignityConfig,
  onDignityConfigChange,
  wheel2DStyle,
  onWheel2DStyleChange,
  wheel2DOrientation,
  onWheel2DOrientationChange,
  signStyle,
  onSignStyleChange,
  typography,
  onTypographyChange,
  audioEnabled,
  onToggleAudio,
}) => {
  const [tab, setTab] = useState<ConfigTab>('houses');
  const [houseSearch, setHouseSearch] = useState('');
  const [frenchVoices, setFrenchVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicePrefs, setVoicePrefs] = useState(() => getFrenchVoicePreferences());
  const [siwisStored, setSiwisStored] = useState<boolean | null>(null);
  const [siwisProgress, setSiwisProgress] = useState<number | null>(null);
  const [siwisError, setSiwisError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void import('../vr/piperVoice')
      .then(({ isSiwisStored }) => isSiwisStored())
      .then((stored) => {
        if (!cancelled) setSiwisStored(stored);
      })
      .catch(() => {
        if (!cancelled) setSiwisStored(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleDownloadSiwis = async () => {
    setSiwisError(null);
    setSiwisProgress(0);
    try {
      const { downloadSiwis } = await import('../vr/piperVoice');
      await downloadSiwis((percent) => setSiwisProgress(percent));
      setSiwisStored(true);
      setFrenchVoicePreferences({ engine: 'piper' });
      setVoicePrefs((prev) => ({ ...prev, engine: 'piper' }));
    } catch {
      setSiwisError('Téléchargement impossible. Vérifiez la connexion internet puis réessayez.');
    } finally {
      setSiwisProgress(null);
    }
  };

  const handleRemoveSiwis = async () => {
    try {
      const { removeSiwis } = await import('../vr/piperVoice');
      await removeSiwis();
      setSiwisStored(false);
      setFrenchVoicePreferences({ engine: 'system' });
      setVoicePrefs((prev) => ({ ...prev, engine: 'system' }));
    } catch {
      setSiwisError('Suppression impossible pour le moment.');
    }
  };

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;
    const refresh = () => setFrenchVoices(listFrenchVoices());
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
  }, [open]);

  const updateVoicePrefs = (patch: Partial<typeof voicePrefs>) => {
    setFrenchVoicePreferences(patch);
    setVoicePrefs((prev) => ({ ...prev, ...patch }));
  };

  const filteredHouses = useMemo(() => {
    const q = houseSearch.trim().toLowerCase();
    if (!q) return HOUSE_SYSTEMS;
    return HOUSE_SYSTEMS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q)
    );
  }, [houseSearch]);

  if (!open) return null;

  const toggleAspectType = (t: AspectType) => {
    if (enabledAspectTypes.includes(t)) {
      if (enabledAspectTypes.length === 1) return;
      onEnabledAspectTypesChange(enabledAspectTypes.filter((x) => x !== t));
    } else {
      onEnabledAspectTypesChange([...enabledAspectTypes, t]);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#080911]/72 backdrop-blur-md">
      <div className="relative h-full w-full max-w-2xl border-l border-white/12 bg-[#0c0f1a]/86 backdrop-blur-2xl shadow-[0_18px_48px_rgba(0,0,0,0.65)] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#f3efe6]">
              Configuration Astrologique de Précision
            </h2>
            <p className="text-xs text-slate-300">
              33 Systèmes de Maisons · 21 Aspects · Déclinaisons · Anneaux de Dignités
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la configuration"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-300 hover:border-[#f2d98c]/45 hover:text-[#f3efe6] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-6 py-3 shrink-0">
          {[
            { id: 'houses' as const, label: '33 Maisons' },
            { id: 'aspects' as const, label: `21 Aspects (${enabledAspectTypes.length})` },
            { id: 'declinations' as const, label: `Déclinaisons (${baseChart.declinationAspects.length})` },
            { id: 'styles' as const, label: 'Roue & Audio' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-8 inline-flex items-center justify-center rounded-full border px-3.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                  : 'border-white/15 bg-white/[0.03] text-slate-200 font-medium hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto cosmic-scroll p-6 space-y-5">
          {tab === 'houses' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-300/70" />
                <input
                  type="text"
                  value={houseSearch}
                  onChange={(e) => setHouseSearch(e.target.value)}
                  placeholder="Rechercher parmi les 33 systèmes (Placidus, Koch, Whole Sign, Campanus...)"
                  className="w-full rounded-2xl border border-white/15 bg-white/[0.04] pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-400 focus:border-amber-300/60 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredHouses.map((hs) => {
                  const active = houseSystem === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => onHouseSystemChange(hs.id)}
                      className={`text-left rounded-2xl border p-3.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#f2d98c]/55 bg-[#f2d98c]/12'
                          : 'border-white/10 bg-white/[0.025] hover:border-[#f2d98c]/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-[#f3efe6]">{hs.name}</span>
                        {active && <Check className="h-3.5 w-3.5 text-[#f2d98c] shrink-0" />}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-sky-200/90">
                        {hs.category}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                        {hs.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Live House Cusps Table */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4">
                <div className="font-serif text-sm font-semibold text-[#f3efe6] mb-3">
                  Cuspides Calculées ({HOUSE_SYSTEMS.find((x) => x.id === houseSystem)?.name})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-tabular text-xs">
                  {baseChart.houses.map((h) => (
                    <div
                      key={h.house}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19] px-2.5 py-1.5"
                    >
                      <span className="text-amber-300 font-semibold">M.{h.roman}</span>
                      <span className="text-slate-200">
                        {h.formattedDeg} {h.sign.symbol}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'aspects' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEnabledAspectTypesChange(DEFAULT_MAJOR_ASPECT_TYPES)}
                  className="h-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
                >
                  5 Majeurs (Classique)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onEnabledAspectTypesChange([
                      ...DEFAULT_MAJOR_ASPECT_TYPES,
                      'quincunx',
                      'semisextile',
                      'semisquare',
                      'sesquiquadrate',
                    ])
                  }
                  className="h-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
                >
                  Majeurs + Mineurs (9)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onEnabledAspectTypesChange(ALL_21_ASPECT_DEFINITIONS.map((a) => a.type))
                  }
                  className="h-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
                >
                  Tous les 21 Aspects (Harmoniques inclus)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_21_ASPECT_DEFINITIONS.map((asp) => {
                  const enabled = enabledAspectTypes.includes(asp.type);
                  return (
                    <button
                      key={asp.type}
                      type="button"
                      onClick={() => toggleAspectType(asp.type)}
                      className={`flex items-start gap-3 text-left rounded-2xl border p-3 transition-colors cursor-pointer ${
                        enabled
                          ? 'border-[#f2d98c]/40 bg-white/[0.05]'
                          : 'border-white/10 bg-white/[0.02] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 font-glyph text-sm font-bold shrink-0"
                        style={{ color: asp.cssColor, backgroundColor: `${asp.cssColor}18` }}
                      >
                        {asp.symbol}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#f3efe6]">
                            {asp.label} · {asp.angle}°
                          </span>
                          <span className="font-mono-tabular text-[10.5px] text-slate-300">
                            ±{asp.maxOrb}°
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                          {asp.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'declinations' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4">
                <div className="font-serif text-sm font-semibold text-[#f3efe6] mb-3">
                  Déclinaisons Planétaires (δ Équatoriale & Hors Limites OOB &gt; 23°26′)
                </div>
                <div className="space-y-1.5">
                  {baseChart.planets.map((p) => {
                    const signDir = p.declinationDeg >= 0 ? 'N' : 'S';
                    const absDecl = Math.abs(p.declinationDeg);
                    const pct = Math.min(100, Math.round((absDecl / 28) * 100));
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-[130px]">
                          <span className="font-glyph text-sm text-[#f2d98c]">{p.symbol}</span>
                          <span className="text-slate-100 font-medium">{p.name}</span>
                          {p.isOutOfBounds && (
                            <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-rose-200">
                              OOB
                            </span>
                          )}
                        </div>
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden max-w-[180px]">
                          <div
                            className={`h-full rounded-full ${
                              p.declinationDeg >= 0 ? 'bg-[#f2d98c]' : 'bg-sky-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular font-semibold text-[#f3efe6] min-w-[70px] text-right">
                          {absDecl.toFixed(2)}° {signDir}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4">
                <div className="font-serif text-sm font-semibold text-[#f3efe6] mb-3">
                  Parallèles (∥) & Contre-parallèles (∦) Actifs (Orbe ≤ 1,2°)
                </div>
                {baseChart.declinationAspects.length === 0 ? (
                  <p className="text-xs text-slate-300">
                    Aucun parallèle ou contre-parallèle serré détecté dans cette carte.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {baseChart.declinationAspects.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3 py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-100">
                            {d.planetASymbol} {d.planetAName} {d.symbol} {d.planetBSymbol} {d.planetBName}
                          </div>
                          <div className="text-[11px] text-slate-300">
                            {d.label} ({d.declA.toFixed(1)}° / {d.declB.toFixed(1)}°)
                          </div>
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-[#f2d98c]">
                          {d.orb}°
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'styles' && (
            <div className="space-y-5">
              {/* Dignity Rings (Decans, Terms, Twelfth Parts) */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4 space-y-3">
                <div className="flex items-center gap-2 font-serif text-sm font-semibold text-[#f3efe6]">
                  <Sparkles className="h-4 w-4 text-[#f2d98c]" />
                  <span>Anneaux de Dignités & Esthétique de la Roue SVG</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3.5 py-2.5 text-xs cursor-pointer">
                    <span className="text-slate-200">Anneau des Décans (36 × 10°)</span>
                    <input
                      type="checkbox"
                      checked={dignityConfig.showDecans}
                      onChange={(e) => onDignityConfigChange({ showDecans: e.target.checked })}
                      className="accent-[#f2d98c]"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3.5 py-2.5 text-xs cursor-pointer">
                    <span className="text-slate-200">Anneau des Termes (60 bornes)</span>
                    <input
                      type="checkbox"
                      checked={dignityConfig.showTerms}
                      onChange={(e) => onDignityConfigChange({ showTerms: e.target.checked })}
                      className="accent-[#f2d98c]"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3.5 py-2.5 text-xs cursor-pointer">
                    <span className="text-slate-200">Dodécatémories (12e parts · 2,5°)</span>
                    <input
                      type="checkbox"
                      checked={dignityConfig.showDodecatemoria}
                      onChange={(e) =>
                        onDignityConfigChange({ showDodecatemoria: e.target.checked })
                      }
                      className="accent-[#f2d98c]"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0e19]/80 px-3.5 py-2.5 text-xs cursor-pointer">
                    <span className="text-slate-200">Soleil Central Rayonnant</span>
                    <input
                      type="checkbox"
                      checked={dignityConfig.showCentralSun}
                      onChange={(e) =>
                        onDignityConfigChange({ showCentralSun: e.target.checked })
                      }
                      className="accent-[#f2d98c]"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-slate-300">Système de Termes :</span>
                  {(['egyptian', 'ptolemaic'] as const).map((ts) => (
                    <button
                      key={ts}
                      type="button"
                      onClick={() => onDignityConfigChange({ termSystem: ts })}
                      className={`h-7 inline-flex items-center justify-center rounded-full border px-3 text-xs cursor-pointer transition-colors ${
                        dignityConfig.termSystem === ts
                          ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                          : 'border-white/15 bg-white/[0.03] text-slate-200 font-medium hover:border-[#f2d98c]/45'
                      }`}
                    >
                      {ts === 'egyptian' ? 'Égyptiens' : 'Ptolémaïques'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Wheel Style & Orientation */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4 space-y-3">
                <div className="flex items-center gap-2 font-serif text-sm font-semibold text-[#f3efe6]">
                  <Compass className="h-4 w-4 text-[#f2d98c]" />
                  <span>Style de Roue SVG & Orientation</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WHEEL_2D_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onWheel2DStyleChange(st.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs transition-colors cursor-pointer ${
                        wheel2DStyle === st.id
                          ? 'border-[#f2d98c]/60 bg-[#f2d98c]/15 text-[#f3efe6]'
                          : 'border-white/10 bg-[#0b0e19]/80 text-slate-200 hover:border-[#f2d98c]/35'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border shrink-0"
                        style={{ backgroundColor: st.swatchPrimary, borderColor: st.swatchAccent }}
                      />
                      <span className="truncate">{st.shortLabel}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">
                      Orientation de la roue
                    </label>
                    <select
                      value={wheel2DOrientation}
                      onChange={(e) =>
                        onWheel2DOrientationChange(e.target.value as Wheel2DOrientation)
                      }
                      className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-3 text-xs text-white"
                    >
                      <option value="ascendant">Ascendant à gauche (Classique)</option>
                      <option value="aries0">0° Bélier à gauche (Naturel)</option>
                      <option value="mcTop">Milieu du Ciel en haut</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">
                      Style des signes zodiacaux
                    </label>
                    <select
                      value={signStyle}
                      onChange={(e) => onSignStyleChange(e.target.value as ZodiacSignStyle)}
                      className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-3 text-xs text-white"
                    >
                      {ZODIAC_SIGN_STYLES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Typography & Audio */}
              <div className="rounded-2xl border border-white/12 bg-white/[0.025] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-serif text-sm font-semibold text-[#f3efe6]">
                    <Layers className="h-4 w-4 text-[#f2d98c]" />
                    <span>Typographie & Ambiance Sonore</span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAudio}
                    className={`h-7 inline-flex items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium cursor-pointer transition-colors ${
                      audioEnabled
                        ? 'border-[#f2d98c]/55 bg-[#f2d98c]/15 text-[#f3efe6]'
                        : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45'
                    }`}
                  >
                    {audioEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#f2d98c]" /> : <VolumeX className="h-3.5 w-3.5" />}
                    <span>{audioEnabled ? 'Musique ON' : 'Musique OFF'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Titres</label>
                    <select
                      value={typography.titleFont}
                      onChange={(e) =>
                        onTypographyChange({ ...typography, titleFont: e.target.value as TypographyPreferences['titleFont'] })
                      }
                      className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-2.5 text-xs text-white"
                    >
                      {TITLE_FONT_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Corps de texte</label>
                    <select
                      value={typography.bodyFont}
                      onChange={(e) =>
                        onTypographyChange({ ...typography, bodyFont: e.target.value as TypographyPreferences['bodyFont'] })
                      }
                      className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-2.5 text-xs text-white"
                    >
                      {BODY_FONT_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Glyphes</label>
                    <select
                      value={typography.glyphFont}
                      onChange={(e) =>
                        onTypographyChange({ ...typography, glyphFont: e.target.value as TypographyPreferences['glyphFont'] })
                      }
                      className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-2.5 text-xs text-white"
                    >
                      {GLYPH_FONT_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-3 space-y-2.5">
                  <div className="font-serif text-sm font-semibold text-[#f3efe6]">
                    Voix d'Uranie
                  </div>
                  <div className="rounded-xl border border-[#f2d98c]/25 bg-[#f2d98c]/[0.04] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#f3efe6]">
                          Siwis, voix neuronale naturelle
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {siwisStored
                            ? 'Installée sur cet appareil, fonctionne hors-ligne.'
                            : 'Téléchargement unique d’environ 90 Mo, ensuite 100 % locale et hors-ligne.'}
                        </div>
                      </div>
                      {siwisStored ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateVoicePrefs({ engine: 'piper' })}
                            className={`h-8 inline-flex items-center justify-center rounded-full border px-3 text-xs cursor-pointer transition-colors ${
                              voicePrefs.engine === 'piper'
                                ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                                : 'border-white/15 bg-white/[0.03] text-slate-200 font-medium hover:border-[#f2d98c]/45'
                            }`}
                          >
                            {voicePrefs.engine === 'piper' ? 'Siwis active' : 'Utiliser Siwis'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveSiwis()}
                            className="h-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-3 text-xs font-medium text-slate-200 hover:border-rose-400/45 hover:text-rose-100 cursor-pointer transition-colors"
                          >
                            Supprimer
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={siwisProgress !== null}
                          onClick={() => void handleDownloadSiwis()}
                          className="h-8 inline-flex items-center justify-center rounded-full border border-[#f2d98c] bg-[#f2d98c] px-3.5 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a8] cursor-pointer disabled:opacity-60 transition-colors"
                        >
                          {siwisProgress !== null
                            ? `Téléchargement… ${siwisProgress} %`
                            : 'Télécharger Siwis'}
                        </button>
                      )}
                    </div>
                    {siwisProgress !== null && (
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#f2d98c] transition-all"
                          style={{ width: `${siwisProgress}%` }}
                        />
                      </div>
                    )}
                    {siwisError && <p className="text-[11px] text-red-300">{siwisError}</p>}
                    {siwisStored && voicePrefs.engine === 'piper' && (
                      <button
                        type="button"
                        onClick={() => updateVoicePrefs({ engine: 'system' })}
                        className="text-[11px] font-medium text-slate-200 underline hover:text-[#f3efe6] cursor-pointer"
                      >
                        Revenir à la voix du système
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-[220px] flex-1">
                      <label className="block text-[11px] text-slate-300 mb-1">Voix française</label>
                      <select
                        value={voicePrefs.voiceURI ?? ''}
                        onChange={(e) => updateVoicePrefs({ voiceURI: e.target.value || null })}
                        className="h-8 w-full rounded-xl border border-white/15 bg-[#0b0e19] px-2.5 text-xs text-white"
                      >
                        <option value="">Automatique (la plus naturelle)</option>
                        {frenchVoices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name} ({v.lang})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakSingleFrenchUtterance(
                          'Bonjour Philippe. Je suis Uranie. Prenons le temps de regarder votre ciel, en douceur.'
                        )
                      }
                      className="h-8 inline-flex items-center justify-center rounded-full border border-[#f2d98c] bg-[#f2d98c] px-3.5 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a8] cursor-pointer transition-colors"
                    >
                      Écouter
                    </button>
                    <button
                      type="button"
                      onClick={() => stopFrenchSpeech()}
                      className="h-8 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-3.5 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:text-[#f3efe6] cursor-pointer transition-colors"
                    >
                      Stop
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1">
                        Débit : {voicePrefs.rate.toFixed(2)} (plus bas = plus doux)
                      </label>
                      <input
                        type="range"
                        min={0.75}
                        max={1.1}
                        step={0.01}
                        value={voicePrefs.rate}
                        onChange={(e) => updateVoicePrefs({ rate: Number(e.target.value) })}
                        className="w-full accent-[#f2d98c]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-300 mb-1">
                        Hauteur : {voicePrefs.pitch.toFixed(2)} (plus bas = plus grave)
                      </label>
                      <input
                        type="range"
                        min={0.8}
                        max={1.15}
                        step={0.01}
                        value={voicePrefs.pitch}
                        onChange={(e) => updateVoicePrefs({ pitch: Number(e.target.value) })}
                        className="w-full accent-[#f2d98c]"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    La liste ci-dessus contient les voix du système. Les voix « Natural » de Windows
                    sont réservées au Narrateur : Siwis est l'alternative naturelle intégrée à Uranie.
                    Le curseur de hauteur ne s'applique qu'aux voix du système.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
