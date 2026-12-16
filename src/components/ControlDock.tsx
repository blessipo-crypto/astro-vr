import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Glasses,
  HelpCircle,
  Layers,
  ListTree,
  MapPin,
  Mic,
  MicOff,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Stars,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AstroChart,
  ChartMode,
  CITY_PRESETS,
  ComparisonAspectInfo,
  GeocodedPlace,
  HOUSE_SYSTEMS,
  HouseSystem,
  NatalProfile,
  PlanetId,
  searchPlacesByQuery,
} from '../astro/astroEngine';
import { ZodiacTradition } from '../astro/chineseAstrology';
import {
  COMMON_TIMEZONES,
  profileBirthUtc,
  profileTimeZone,
  utcOffsetLabel,
} from '../astro/timezone';
import {
  AspectFilter,
  CameraPreset,
  SceneDisplayFocus,
  SkyAnimationsConfig,
} from '../vr/AstrologyScene';
import {
  STARFIELD_BACKDROP_STYLES,
  StarfieldBackdropStyle,
  ZODIAC_SIGN_STYLES,
  ZODIAC_WHEEL_STYLES,
  ZodiacSignStyle,
  ZodiacWheelStyle,
} from '../vr/textures';
import { ZodiacSignArtSvg } from './ZodiacSignArtSvg';
import {
  WHEEL_2D_STYLES,
  Wheel2DOrientation,
  Wheel2DStyle,
} from './Chart2DCanvas';
import { InteractiveHelpTab } from './InteractiveHelpTab';
import { VoiceDictationButton } from './VoiceDictationButton';
import { isSpeechRecognitionSupported } from '../vr/voiceEngine';
import {
  BODY_FONT_OPTIONS,
  GLYPH_FONT_OPTIONS,
  TITLE_FONT_OPTIONS,
  TypographyPreferences,
} from '../vr/typography';

export type DockTab = 'natal' | 'derived' | 'aspects' | 'settings' | 'help';

export type ComparativePairKind =
  | 'natal-vs-sr'
  | 'sr-vs-sr'
  | 'natal-vs-natal'
  | 'natal-vs-transit';

interface ControlDockProps {
  mode: ChartMode;
  onModeChange: (m: ChartMode) => void;
  tradition: ZodiacTradition;
  onTraditionChange: (t: ZodiacTradition) => void;
  baseChart: AstroChart;
  outerChart: AstroChart | null;
  comparisonAspects: ComparisonAspectInfo[];
  collapsed: boolean;
  onToggleCollapse: () => void;

  // Natal profile state & CRUD
  profiles: NatalProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  draftProfile: NatalProfile;
  onDraftProfileChange: (patch: Partial<NatalProfile>) => void;
  onSaveProfile: () => void;
  onCreateNewProfile: () => void;
  onDeleteProfile: (id: string) => void;

  // Secondary profile & Comparative options
  partnerProfileId: string;
  onPartnerProfileChange: (id: string) => void;
  comparativePair: ComparativePairKind;
  onComparativePairChange: (kind: ComparativePairKind) => void;
  comparativeYearA: number;
  onComparativeYearAChange: (year: number) => void;
  comparativeYearB: number;
  onComparativeYearBChange: (year: number) => void;

  // Derived / Transits / Solar Return / Lunar Return / Progressions dates
  transitDateInput: string;
  onTransitDateChange: (val: string) => void;
  onResetTransitNow: () => void;
  solarReturnYear: number;
  onSolarReturnYearChange: (year: number) => void;
  solarReturnCityId: string;
  onSolarReturnCityChange: (id: string) => void;
  solarReturnCustomLoc: { name: string; latitude: number; longitude: number } | null;
  onSolarReturnCustomLocChange: (loc: { name: string; latitude: number; longitude: number } | null) => void;
  birthLocationCityName?: string;
  onUseBirthLocationForSR?: () => void;
  solarReturnExactDate: Date | null;
  lunarReturnExactDate: Date | null;

  // Time animation & aspect filtering
  timeSpeedDaysPerSec: number;
  onTimeSpeedChange: (speed: number) => void;
  srAnimSpeed: number;
  onSrAnimSpeedChange: (speed: number) => void;
  aspectFilter: AspectFilter;
  onAspectFilterChange: (f: AspectFilter) => void;
  onHighlightAspect: (aspectId: string | null) => void;

  // 3D Layers & Camera
  wheelStyle: ZodiacWheelStyle;
  onWheelStyleChange: (s: ZodiacWheelStyle) => void;
  signStyle: ZodiacSignStyle;
  onSignStyleChange: (s: ZodiacSignStyle) => void;
  starfieldStyle: StarfieldBackdropStyle;
  onStarfieldStyleChange: (s: StarfieldBackdropStyle) => void;
  displayFocus: SceneDisplayFocus;
  onDisplayFocusChange: (f: SceneDisplayFocus) => void;
  showHouses: boolean;
  onToggleHouses: () => void;
  showConstellations: boolean;
  onToggleConstellations: () => void;
  showVRPlaque: boolean;
  onToggleVRPlaque: () => void;
  desktopMR: boolean;
  onToggleDesktopMR: () => void;
  mrScale: number;
  onMrScaleChange: (s: number) => void;
  cameraPreset: CameraPreset;
  onCameraPresetChange: (preset: CameraPreset) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  skyAnimations: SkyAnimationsConfig;
  onSkyAnimationsChange: (next: SkyAnimationsConfig) => void;
  viewDimension: '3d' | '2d';
  onViewDimensionChange: (v: '3d' | '2d') => void;
  wheel2DStyle: Wheel2DStyle;
  onWheel2DStyleChange: (s: Wheel2DStyle) => void;
  wheel2DOrientation: Wheel2DOrientation;
  onWheel2DOrientationChange: (o: Wheel2DOrientation) => void;
  selectedPlanetId: PlanetId | null;
  onSelectPlanet: (id: PlanetId, layer: 'base' | 'outer') => void;
  onOpenFullSummary: () => void;
  onOpenAscendantCalculator: () => void;
  onOpenQuestGuide: () => void;
  onOpenSharePrint: () => void;
  onOpenAudioIntro: () => void;
  onQuitApp: () => void;
  voiceEnabled: boolean;
  voiceListening: boolean;
  voiceFeedbackEnabled: boolean;
  voiceSearchButtonsEnabled: boolean;
  onToggleVoiceMode: () => void;
  onToggleVoiceFeedback: () => void;
  onToggleVoiceSearchButtons: () => void;
  onRunVoiceCommandText: (text: string) => void;
  typography: TypographyPreferences;
  onTypographyChange: (next: TypographyPreferences) => void;
  requestedTab?: { tab: DockTab; nonce: number } | null;
}

const MODE_LABELS: Array<{ id: ChartMode; label: string }> = [
  { id: 'natal', label: 'Thème Natal' },
  { id: 'solarReturn', label: 'Rév. Solaire' },
  { id: 'planetaryReturn', label: 'Rév. Planétaire' },
  { id: 'comparative', label: 'Comparatifs' },
  { id: 'transits', label: 'Transits' },
  { id: 'lunarReturn', label: 'Rév. Lunaire' },
  { id: 'progressions', label: 'Progressions' },
  { id: 'solarArc', label: 'Arc Solaire' },
  { id: 'relocated', label: 'Relocalisé' },
  { id: 'synastry', label: 'Synastrie' },
  { id: 'composite', label: 'Composite' },
  { id: 'live', label: 'En direct' },
];

const MONTHS_SHORT_FR = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
  'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc',
];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);
const YEARS_1900_2100 = Array.from({ length: 201 }, (_, i) => 1900 + i);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseLocalDateTimeParts(val: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(val);
  if (m) {
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      hour: Number(m[4]),
      minute: Number(m[5]),
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
  };
}

function formatLocalDateTimeParts(p: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  return `${String(p.year).padStart(4, '0')}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

interface QuestDateTimeControlProps {
  idPrefix: string;
  value: string;
  onChange: (val: string) => void;
  onResetNow?: () => void;
  accent?: 'gold' | 'cyan';
}

const QuestDateTimeControl: React.FC<QuestDateTimeControlProps> = ({
  idPrefix,
  value,
  onChange,
  onResetNow,
  accent = 'cyan',
}) => {
  const parts = parseLocalDateTimeParts(value);
  const maxDays = new Date(parts.year, parts.month, 0).getDate();
  const focusCls =
    accent === 'gold'
      ? 'focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 hover:border-amber-300/35'
      : 'focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 hover:border-amber-300/35';

  const commitParts = (patch: Partial<typeof parts>) => {
    const y = Math.min(2100, Math.max(1900, patch.year ?? parts.year));
    const mo = Math.min(12, Math.max(1, patch.month ?? parts.month));
    const dim = new Date(y, mo, 0).getDate();
    const d = Math.min(dim, Math.max(1, patch.day ?? parts.day));
    const h = Math.min(23, Math.max(0, patch.hour ?? parts.hour));
    const min = Math.min(59, Math.max(0, patch.minute ?? parts.minute));
    onChange(formatLocalDateTimeParts({ year: y, month: mo, day: d, hour: h, minute: min }));
  };

  const stepMinutes = (deltaMinutes: number) => {
    const dt = new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    dt.setMinutes(dt.getMinutes() + deltaMinutes);
    onChange(
      formatLocalDateTimeParts({
        year: Math.min(2100, Math.max(1900, dt.getFullYear())),
        month: dt.getMonth() + 1,
        day: dt.getDate(),
        hour: dt.getHours(),
        minute: dt.getMinutes(),
      })
    );
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <select
          id={`${idPrefix}-day`}
          aria-label="Jour"
          value={Math.min(parts.day, maxDays)}
          onChange={(e) => commitParts({ day: Number(e.target.value) })}
          className={`rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white outline-none transition-all cursor-pointer ${focusCls}`}
        >
          {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {pad2(d)}
            </option>
          ))}
        </select>

        <select
          id={`${idPrefix}-month`}
          aria-label="Mois"
          value={parts.month}
          onChange={(e) => commitParts({ month: Number(e.target.value) })}
          className={`rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 text-xs text-white outline-none transition-all cursor-pointer ${focusCls}`}
        >
          {MONTHS_SHORT_FR.map((label, idx) => (
            <option key={label} value={idx + 1}>
              {label}
            </option>
          ))}
        </select>

        <select
          id={`${idPrefix}-year`}
          aria-label="Année"
          value={parts.year}
          onChange={(e) => commitParts({ year: Number(e.target.value) })}
          className={`rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white outline-none transition-all cursor-pointer ${focusCls}`}
        >
          {YEARS_1900_2100.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <span className="text-slate-400 text-xs px-0.5">à</span>

        <select
          id={`${idPrefix}-hour`}
          aria-label="Heure"
          value={parts.hour}
          onChange={(e) => commitParts({ hour: Number(e.target.value) })}
          className={`rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white outline-none transition-all cursor-pointer ${focusCls}`}
        >
          {HOURS_24.map((h) => (
            <option key={h} value={h}>
              {pad2(h)}h
            </option>
          ))}
        </select>

        <select
          id={`${idPrefix}-minute`}
          aria-label="Minute"
          value={parts.minute}
          onChange={(e) => commitParts({ minute: Number(e.target.value) })}
          className={`rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white outline-none transition-all cursor-pointer ${focusCls}`}
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m}>
              {pad2(m)}
            </option>
          ))}
        </select>

        {onResetNow && (
          <button
            type="button"
            onClick={onResetNow}
            title="Revenir à l'instant présent"
            className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-amber-200 hover:border-amber-300/40 hover:text-white transition-all duration-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {[
          { label: '-1j', mins: -1440 },
          { label: '-1h', mins: -60 },
          { label: '-15m', mins: -15 },
          { label: '+15m', mins: 15 },
          { label: '+1h', mins: 60 },
          { label: '+1j', mins: 1440 },
        ].map((step) => (
          <button
            key={step.label}
            type="button"
            onClick={() => stepMinutes(step.mins)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 font-mono-tabular text-[11px] text-slate-200 hover:border-amber-300/35 hover:text-white transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            {step.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export const ControlDock: React.FC<ControlDockProps> = ({
  mode,
  onModeChange,
  tradition,
  onTraditionChange,
  baseChart,
  outerChart,
  comparisonAspects,
  collapsed,
  onToggleCollapse,
  profiles,
  activeProfileId,
  onSelectProfile,
  draftProfile,
  onDraftProfileChange,
  onSaveProfile,
  onCreateNewProfile,
  onDeleteProfile,
  partnerProfileId,
  onPartnerProfileChange,
  comparativePair,
  onComparativePairChange,
  comparativeYearA,
  onComparativeYearAChange,
  comparativeYearB,
  onComparativeYearBChange,
  transitDateInput,
  onTransitDateChange,
  onResetTransitNow,
  solarReturnYear,
  onSolarReturnYearChange,
  solarReturnCityId,
  onSolarReturnCityChange,
  solarReturnCustomLoc,
  onSolarReturnCustomLocChange,
  birthLocationCityName,
  onUseBirthLocationForSR,
  solarReturnExactDate,
  lunarReturnExactDate,
  timeSpeedDaysPerSec,
  onTimeSpeedChange,
  srAnimSpeed,
  onSrAnimSpeedChange,
  aspectFilter,
  onAspectFilterChange,
  onHighlightAspect,
  wheelStyle,
  onWheelStyleChange,
  signStyle,
  onSignStyleChange,
  starfieldStyle,
  onStarfieldStyleChange,
  displayFocus,
  onDisplayFocusChange,
  showHouses,
  onToggleHouses,
  showConstellations,
  onToggleConstellations,
  showVRPlaque,
  onToggleVRPlaque,
  desktopMR,
  onToggleDesktopMR,
  mrScale,
  onMrScaleChange,
  cameraPreset,
  onCameraPresetChange,
  audioEnabled,
  onToggleAudio,
  skyAnimations,
  onSkyAnimationsChange,
  viewDimension,
  onViewDimensionChange,
  wheel2DStyle,
  onWheel2DStyleChange,
  wheel2DOrientation,
  onWheel2DOrientationChange,
  selectedPlanetId,
  onSelectPlanet,
  onOpenFullSummary,
  onOpenAscendantCalculator,
  onOpenQuestGuide,
  onOpenSharePrint,
  onOpenAudioIntro,
  onQuitApp,
  voiceEnabled,
  voiceListening,
  voiceFeedbackEnabled,
  voiceSearchButtonsEnabled,
  onToggleVoiceMode,
  onToggleVoiceFeedback,
  onToggleVoiceSearchButtons,
  onRunVoiceCommandText,
  typography,
  onTypographyChange,
  requestedTab,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('natal');
  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab]);
  const [useCustomCoords, setUseCustomCoords] = useState<boolean>(
    Boolean(draftProfile.customCityName && draftProfile.customLat !== undefined)
  );
  const [natalPlaceQuery, setNatalPlaceQuery] = useState<string>('');
  const [natalCandidates, setNatalCandidates] = useState<GeocodedPlace[]>([]);
  const [srPlaceQuery, setSrPlaceQuery] = useState<string>('');
  const [srCandidates, setSrCandidates] = useState<GeocodedPlace[]>([]);
  const [srManualOpen, setSrManualOpen] = useState<boolean>(false);
  const [srManualName, setSrManualName] = useState<string>('');
  const [srManualLat, setSrManualLat] = useState<string>('48.8566');
  const [srManualLon, setSrManualLon] = useState<string>('2.3522');
  const [placeLookupBusy, setPlaceLookupBusy] = useState<boolean>(false);
  const [placeLookupError, setPlaceLookupError] = useState<string | null>(null);

  const birthParts = (() => {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(draftProfile.birthDateIso);
    if (!m) {
      const now = new Date();
      return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
      };
    }
    return {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      time: `${m[4]}:${m[5]}`,
    };
  })();

  const updateBirthIso = (patch: Partial<{ year: number; month: number; day: number; time: string }>) => {
    const y = Math.min(2100, Math.max(1900, patch.year ?? birthParts.year));
    const mo = Math.min(12, Math.max(1, patch.month ?? birthParts.month));
    const maxDays = new Date(y, mo, 0).getDate();
    const d = Math.min(maxDays, Math.max(1, patch.day ?? birthParts.day));
    const t = patch.time ?? birthParts.time;
    const pad = (n: number) => String(n).padStart(2, '0');
    onDraftProfileChange({
      birthDateIso: `${String(y).padStart(4, '0')}-${pad(mo)}-${pad(d)}T${t}`,
    });
  };

  const applyNatalCandidate = (found: GeocodedPlace) => {
    onDraftProfileChange({
      customCityName: found.name,
      customLat: found.latitude,
      customLon: found.longitude,
    });
    setUseCustomCoords(true);
  };

  const handleNatalPlaceSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? natalPlaceQuery).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setNatalPlaceQuery(q);
    setPlaceLookupBusy(true);
    setPlaceLookupError(null);
    setNatalCandidates([]);
    const results = await searchPlacesByQuery(q);
    setPlaceLookupBusy(false);
    if (results.length === 0) {
      setPlaceLookupError('Lieu ou code postal introuvable. Saisissez Lat/Lon manuellement.');
      return;
    }
    applyNatalCandidate(results[0]);
    if (results.length > 1) {
      setNatalCandidates(results);
    }
  };

  const handleSrPlaceSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? srPlaceQuery).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setSrPlaceQuery(q);
    setPlaceLookupBusy(true);
    setPlaceLookupError(null);
    setSrCandidates([]);
    const results = await searchPlacesByQuery(q);
    setPlaceLookupBusy(false);
    if (results.length === 0) {
      setPlaceLookupError('Lieu ou code postal anniversaire introuvable.');
      return;
    }
    onSolarReturnCustomLocChange(results[0]);
    if (results.length > 1) {
      setSrCandidates(results);
    }
  };

  const handleApplySrManualCoords = () => {
    const lat = Number(srManualLat.replace(',', '.'));
    const lon = Number(srManualLon.replace(',', '.'));
    if (!Number.isFinite(lat) || lat < -89.9 || lat > 89.9) {
      setPlaceLookupError('Latitude anniversaire invalide (-89.9 à 89.9).');
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setPlaceLookupError('Longitude anniversaire invalide (-180 à 180).');
      return;
    }
    setPlaceLookupError(null);
    onSolarReturnCustomLocChange({
      name: srManualName.trim() || `GPS ${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
    });
    setSrManualOpen(false);
  };

  const MONTHS_FR = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];

  const fmtDateTimeFr = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(d)
      : '—';

  const currentYear = new Date().getFullYear();
  const srYears = Array.from({ length: 13 }, (_, i) => currentYear - 5 + i);

  return (
    <div
      className={`no-print pointer-events-none fixed bottom-4 left-1/2 z-20 w-[min(1080px,95vw)] -translate-x-1/2 transition-transform duration-300 ease-out ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="pointer-events-auto flex items-center gap-2 rounded-t-2xl border border-b-0 border-white/15 bg-[#090a14]/88 bg-gradient-to-b from-white/[0.06] to-white/[0.02] backdrop-blur-xl px-5 py-1.5 text-xs font-medium text-amber-200 hover:border-amber-300/35 hover:text-amber-100 transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-amber-300/80" />
              <span>Contrôles (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-amber-300/80" />
              <span>Masquer les contrôles</span>
            </>
          )}
        </button>
      </div>

      <div className="pointer-events-auto rounded-3xl border border-white/10 bg-[#090a14]/88 bg-gradient-to-b from-white/[0.05] to-white/[0.015] backdrop-blur-xl p-4 shadow-2xl shadow-black/50">
        {/* Mode Switcher Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1 overflow-x-auto cosmic-scroll">
            {MODE_LABELS.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onModeChange(item.id);
                    if (
                      item.id === 'transits' ||
                      item.id === 'solarReturn' ||
                      item.id === 'lunarReturn' ||
                      item.id === 'progressions' ||
                      item.id === 'synastry' ||
                      item.id === 'composite' ||
                      item.id === 'comparative'
                    ) {
                      setActiveTab('derived');
                    } else if (item.id === 'natal') {
                      setActiveTab('natal');
                    }
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border border-amber-300/45 bg-amber-400/15 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.2)]'
                      : 'border border-transparent text-slate-300 hover:bg-white/[0.04] hover:border-amber-300/25 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(mode === 'transits' ||
              mode === 'live' ||
              mode === 'progressions' ||
              mode === 'lunarReturn' ||
              mode === 'solarReturn' ||
              (mode === 'comparative' && comparativePair !== 'natal-vs-natal')) && (() => {
              const isSrCycle =
                mode === 'solarReturn' ||
                (mode === 'comparative' &&
                  (comparativePair === 'natal-vs-sr' || comparativePair === 'sr-vs-sr'));
              const isPlaying = isSrCycle ? srAnimSpeed > 0 : timeSpeedDaysPerSec > 0;
              return (
                <button
                  type="button"
                  onClick={() => {
                    if (isSrCycle) {
                      onSrAnimSpeedChange(isPlaying ? 0 : 1);
                    } else if (mode === 'live') {
                      if (!isPlaying) onResetTransitNow();
                      onTimeSpeedChange(isPlaying ? 0 : 1 / 86400);
                    } else if (mode === 'lunarReturn') {
                      onTimeSpeedChange(isPlaying ? 0 : 30);
                    } else {
                      onTimeSpeedChange(isPlaying ? 0 : 1);
                    }
                  }}
                  title={isPlaying ? 'Mettre en pause l’animation' : 'Animer en temps réel'}
                  className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                    isPlaying
                      ? 'border-sky-300/60 bg-sky-400 text-slate-950 font-semibold shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                      : 'border-white/15 bg-white/[0.04] text-sky-200 hover:border-amber-300/35'
                  }`}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Animer'}</span>
                </button>
              );
            })()}

            <div
              role="group"
              aria-label="Mode d’affichage 2D ou 3D"
              className="flex items-center rounded-full border border-white/10 bg-white/[0.03] p-0.5"
            >
              <button
                type="button"
                onClick={() => onViewDimensionChange('2d')}
                title="Afficher la roue astrologique en 2D sur PC"
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewDimension === '2d'
                    ? 'bg-sky-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                2D PC
              </button>
              <button
                type="button"
                onClick={() => onViewDimensionChange('3d')}
                title="Afficher l’observatoire 3D / VR"
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewDimension === '3d'
                    ? 'bg-gradient-to-r from-amber-500/90 via-amber-400/90 to-yellow-500/90 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                3D · VR
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenAscendantCalculator}
              title="Calculer uniquement l'Ascendant (date, heure, lieu, créneau du signe)"
              className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-sky-200 hover:border-amber-300/35 hover:text-white transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300/80" />
              <span>Ascendant seul</span>
            </button>

            <button
              type="button"
              onClick={onOpenFullSummary}
              className="flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-amber-200 hover:border-amber-300/60 hover:bg-amber-400/15 hover:text-amber-100 transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ListTree className="w-3.5 h-3.5 text-amber-300/80" />
              <span>{outerChart ? 'Interprétation & Comparatif' : 'Interprétation & Bilan'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs + Planet Quick-Jump */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('natal')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'natal'
                  ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold shadow-[0_0_15px_rgba(245,158,11,0.28)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Thème Natal</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('derived')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'derived'
                  ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold shadow-[0_0_15px_rgba(245,158,11,0.28)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Rév. Solaire & Comparatifs</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('aspects')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'aspects'
                  ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold shadow-[0_0_15px_rgba(245,158,11,0.28)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Aspects ({outerChart ? comparisonAspects.length : baseChart.aspects.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold shadow-[0_0_15px_rgba(245,158,11,0.28)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Réglages</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('help')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'help'
                  ? 'bg-sky-400 text-slate-950 font-semibold shadow-[0_0_14px_rgba(56,189,248,0.3)]'
                  : 'text-sky-200 hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Aide</span>
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto cosmic-scroll">
            {baseChart.planets.map((p) => {
              const active = selectedPlanetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPlanet(p.id, 'base')}
                  title={`${p.name} — ${p.formattedDeg} ${p.sign.name}`}
                  className={`rounded-full px-2 py-1 text-sm transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/50'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-amber-100'
                  }`}
                >
                  {p.symbol}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Thème Natal */}
        {activeTab === 'natal' && (
          <div className="mt-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  aria-label="Profil natal enregistré"
                  value={activeProfileId}
                  onChange={(e) => onSelectProfile(e.target.value)}
                  className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {profiles.map((pr, idx) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name.trim() || `Thème ${idx + 1}`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onCreateNewProfile}
                  className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 hover:border-amber-300/35 hover:text-white transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-300/80" />
                  <span>Nouveau thème</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAscendantCalculator}
                  className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-sky-200 hover:border-amber-300/35 hover:text-white transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5 text-amber-300/80" />
                  <span>Calculer l’Ascendant seul</span>
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(activeProfileId)}
                    title="Supprimer ce profil"
                    className="rounded-full border border-white/10 bg-white/[0.04] p-1.5 text-slate-400 hover:border-rose-400/50 hover:text-rose-300 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUseCustomCoords((v) => !v)}
                  className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-200 hover:border-amber-300/30 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  {useCustomCoords ? 'Villes prédéfinies' : 'Lat / Lon manuelles'}
                </button>
                <button
                  type="button"
                  onClick={onSaveProfile}
                  className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500/80 via-amber-400/80 to-yellow-500/80 px-5 py-1.5 text-xs font-semibold tracking-wide text-slate-950 shadow-[0_0_22px_rgba(245,158,11,0.3)] hover:shadow-[0_0_32px_rgba(245,158,11,0.5)] hover:scale-[1.02] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Enregistrer</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-12 items-end">
              <div className="col-span-2 md:col-span-2">
                <label htmlFor="natal-name" className="block text-[11px] text-slate-300 mb-1">
                  Prénom
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="natal-name"
                    type="text"
                    placeholder="Saisir un prénom..."
                    value={draftProfile.name}
                    onChange={(e) => onDraftProfileChange({ name: e.target.value })}
                    className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                  />
                  {voiceSearchButtonsEnabled && (
                    <VoiceDictationButton
                      size="xs"
                      accent="gold"
                      title="Dicter le prénom"
                      onTranscript={(spoken) => onDraftProfileChange({ name: spoken })}
                    />
                  )}
                </div>
              </div>

              <div className="col-span-1 md:col-span-1">
                <label htmlFor="natal-day" className="block text-[11px] text-slate-300 mb-1">
                  Jour
                </label>
                <select
                  id="natal-day"
                  value={birthParts.day}
                  onChange={(e) => updateBirthIso({ day: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {String(d).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label htmlFor="natal-month" className="block text-[11px] text-slate-300 mb-1">
                  Mois de naissance
                </label>
                <select
                  id="natal-month"
                  value={birthParts.month}
                  onChange={(e) => updateBirthIso({ month: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {MONTHS_FR.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label htmlFor="natal-year" className="block text-[11px] text-slate-300 mb-1">
                  Année de naissance
                </label>
                <select
                  id="natal-year"
                  value={birthParts.year}
                  onChange={(e) => updateBirthIso({ year: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {YEARS_1900_2100.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 md:col-span-3">
                <label htmlFor="natal-hour" className="block text-[11px] text-slate-300 mb-1">
                  Heure de naissance
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Reculer d'une heure"
                    onClick={() => {
                      const [hh, mm] = birthParts.time.split(':').map(Number);
                      const dt = new Date(birthParts.year, birthParts.month - 1, birthParts.day, hh || 0, mm || 0);
                      dt.setHours(dt.getHours() - 1);
                      updateBirthIso({
                        year: dt.getFullYear(),
                        month: dt.getMonth() + 1,
                        day: dt.getDate(),
                        time: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
                      });
                    }}
                    className="rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-slate-200 hover:border-amber-300/35 hover:text-white transition-all cursor-pointer shrink-0"
                  >
                    -1h
                  </button>
                  <select
                    id="natal-hour"
                    aria-label="Heure de naissance"
                    value={Number(birthParts.time.split(':')[0] || 0)}
                    onChange={(e) => {
                      const mm = birthParts.time.split(':')[1] || '00';
                      updateBirthIso({ time: `${pad2(Number(e.target.value))}:${mm}` });
                    }}
                    className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-1.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                  >
                    {HOURS_24.map((h) => (
                      <option key={h} value={h}>
                        {pad2(h)}h
                      </option>
                    ))}
                  </select>
                  <select
                    id="natal-minute"
                    aria-label="Minute de naissance"
                    value={Number(birthParts.time.split(':')[1] || 0)}
                    onChange={(e) => {
                      const hh = birthParts.time.split(':')[0] || '00';
                      updateBirthIso({ time: `${hh}:${pad2(Number(e.target.value))}` });
                    }}
                    className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-1.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                  >
                    {MINUTES_60.map((m) => (
                      <option key={m} value={m}>
                        {pad2(m)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="Avancer d'une heure"
                    onClick={() => {
                      const [hh, mm] = birthParts.time.split(':').map(Number);
                      const dt = new Date(birthParts.year, birthParts.month - 1, birthParts.day, hh || 0, mm || 0);
                      dt.setHours(dt.getHours() + 1);
                      updateBirthIso({
                        year: dt.getFullYear(),
                        month: dt.getMonth() + 1,
                        day: dt.getDate(),
                        time: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
                      });
                    }}
                    className="rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-slate-200 hover:border-amber-300/35 hover:text-white transition-all cursor-pointer shrink-0"
                  >
                    +1h
                  </button>
                </div>
              </div>

              <div className="col-span-2 md:col-span-3">
                <label htmlFor="natal-timezone" className="block text-[11px] text-slate-300 mb-1">
                  Fuseau du lieu de naissance
                </label>
                <select
                  id="natal-timezone"
                  value={profileTimeZone(
                    draftProfile,
                    CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                  )}
                  onChange={(e) => onDraftProfileChange({ birthTimeZone: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.id} value={tz.id}>
                      {tz.label}
                    </option>
                  ))}
                  {!COMMON_TIMEZONES.some(
                    (tz) =>
                      tz.id ===
                      profileTimeZone(
                        draftProfile,
                        CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                      )
                  ) && (
                    <option
                      value={profileTimeZone(
                        draftProfile,
                        CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                      )}
                    >
                      {profileTimeZone(
                        draftProfile,
                        CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                      )}
                    </option>
                  )}
                </select>
                <p className="mt-1 text-[10px] leading-snug text-slate-400">
                  Heure locale convertie en UTC (
                  {utcOffsetLabel(
                    profileBirthUtc(
                      draftProfile,
                      CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                    ),
                    profileTimeZone(
                      draftProfile,
                      CITY_PRESETS.find((c) => c.id === draftProfile.cityId)
                    )
                  )}
                  ) avec les règles historiques d'heure d'été.
                </p>
              </div>

              <div className="col-span-2 md:col-span-2">
                <label htmlFor="natal-houses" className="block text-[11px] text-slate-300 mb-1">
                  Maisons
                </label>
                <select
                  id="natal-houses"
                  value={draftProfile.houseSystem}
                  onChange={(e) =>
                    onDraftProfileChange({ houseSystem: e.target.value as HouseSystem })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                >
                  {HOUSE_SYSTEMS.map((hs) => (
                    <option key={hs.id} value={hs.id}>
                      {hs.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-12 items-end">
              {!useCustomCoords ? (
                <div className="md:col-span-6">
                  <label htmlFor="natal-city" className="block text-[11px] text-slate-300 mb-1">
                    Ville ou Pays de naissance
                  </label>
                  <select
                    id="natal-city"
                    value={draftProfile.cityId}
                    onChange={(e) =>
                      onDraftProfileChange({
                        cityId: e.target.value,
                        customCityName: undefined,
                        customLat: undefined,
                        customLon: undefined,
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                  >
                    <optgroup label="France (Villes & Préfectures)">
                      {CITY_PRESETS.filter((c) => c.country === 'France').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.department ? `${c.department} · ` : ''}France)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Francophonie & Monde">
                      {CITY_PRESETS.filter((c) => c.country !== 'France').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.country})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              ) : (
                <>
                  <div className="md:col-span-4">
                    <label htmlFor="natal-custom-city" className="block text-[11px] text-slate-300 mb-1">
                      Ville / Commune personnalisée
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id="natal-custom-city"
                        type="text"
                        placeholder="Ex: Bordeaux, Saint-Malo..."
                        value={draftProfile.customCityName ?? ''}
                        onChange={(e) => onDraftProfileChange({ customCityName: e.target.value })}
                        className="flex-1 min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                      />
                      {voiceSearchButtonsEnabled && (
                        <VoiceDictationButton
                          size="xs"
                          accent="gold"
                          title="Dicter et chercher une commune"
                          onTranscript={(spoken) => void handleNatalPlaceSearch(spoken)}
                          onErrorMessage={(msg) => setPlaceLookupError(msg)}
                        />
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-1">
                    <label htmlFor="natal-lat" className="block text-[11px] text-slate-300 mb-1">
                      Lat
                    </label>
                    <input
                      id="natal-lat"
                      type="number"
                      step="0.01"
                      value={draftProfile.customLat ?? 48.86}
                      onChange={(e) =>
                        onDraftProfileChange({ customLat: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label htmlFor="natal-lon" className="block text-[11px] text-slate-300 mb-1">
                      Lon
                    </label>
                    <input
                      id="natal-lon"
                      type="number"
                      step="0.01"
                      value={draftProfile.customLon ?? 2.35}
                      onChange={(e) =>
                        onDraftProfileChange({ customLon: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-6">
                <label htmlFor="natal-place-search" className="block text-[11px] text-slate-300 mb-1">
                  Toutes communes de France (nom, code postal, dép.) ou Monde
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="natal-place-search"
                    type="text"
                    placeholder="Ex: 75008, Saint-Malo, Valence 26, Dakar..."
                    value={natalPlaceQuery}
                    onChange={(e) => setNatalPlaceQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleNatalPlaceSearch();
                    }}
                    className="flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                  />
                  {voiceSearchButtonsEnabled && (
                    <VoiceDictationButton
                      accent="gold"
                      title="Dicter une ville, commune ou code postal"
                      onTranscript={(spoken) => void handleNatalPlaceSearch(spoken)}
                      onErrorMessage={(msg) => setPlaceLookupError(msg)}
                    />
                  )}
                  <button
                    type="button"
                    disabled={placeLookupBusy}
                    onClick={() => void handleNatalPlaceSearch()}
                    className="rounded-full border border-amber-300/35 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-amber-200 hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {placeLookupBusy ? '...' : 'Chercher'}
                  </button>
                </div>
                {natalCandidates.length > 1 && (
                  <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                    <span className="text-[10px] text-slate-400">Communes trouvées :</span>
                    {natalCandidates.slice(0, 8).map((cand) => (
                      <button
                        key={`${cand.name}-${cand.latitude}-${cand.longitude}`}
                        type="button"
                        onClick={() => applyNatalCandidate(cand)}
                        className={`rounded-full border px-2 py-0.5 text-[10px] transition-all cursor-pointer ${
                          draftProfile.customCityName === cand.name
                            ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                            : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-amber-300/35'
                        }`}
                      >
                        {cand.name}
                      </button>
                    ))}
                  </div>
                )}
                {placeLookupError && (
                  <div className="text-[10px] text-rose-300 mt-0.5">{placeLookupError}</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Révolution Solaire, Comparatifs & Transits */}
        {activeTab === 'derived' && (
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            {mode === 'comparative' && (
              <div className="flex flex-wrap items-end gap-3 w-full">
                <div>
                  <label htmlFor="comp-pair" className="block text-[11px] text-slate-300 mb-1">
                    Type de comparatif (Double Roue 3D)
                  </label>
                  <select
                    id="comp-pair"
                    value={comparativePair}
                    onChange={(e) => onComparativePairChange(e.target.value as ComparativePairKind)}
                    className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                  >
                    <option value="sr-vs-sr">Rév. Solaire Année A vs Année B</option>
                    <option value="natal-vs-sr">Thème Natal vs Rév. Solaire</option>
                    <option value="natal-vs-natal">Thème Natal A vs Thème Natal B</option>
                    <option value="natal-vs-transit">Thème Natal vs Ciel / Transit</option>
                  </select>
                </div>

                {comparativePair === 'sr-vs-sr' && (
                  <>
                    <div>
                      <label htmlFor="comp-yr-a" className="block text-[11px] text-slate-300 mb-1">
                        RS Base (Or)
                      </label>
                      <select
                        id="comp-yr-a"
                        value={comparativeYearA}
                        onChange={(e) => onComparativeYearAChange(Number(e.target.value))}
                        className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                      >
                        {srYears.map((y) => (
                          <option key={`a-${y}`} value={y}>
                            RS {y}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="comp-yr-b" className="block text-[11px] text-slate-300 mb-1">
                        RS Comparée (Cyan)
                      </label>
                      <select
                        id="comp-yr-b"
                        value={comparativeYearB}
                        onChange={(e) => onComparativeYearBChange(Number(e.target.value))}
                        className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                      >
                        {srYears.map((y) => (
                          <option key={`b-${y}`} value={y}>
                            RS {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {comparativePair === 'natal-vs-sr' && (
                  <div>
                    <label htmlFor="comp-sr-yr" className="block text-[11px] text-slate-300 mb-1">
                      Année RS comparée
                    </label>
                    <select
                      id="comp-sr-yr"
                      value={solarReturnYear}
                      onChange={(e) => onSolarReturnYearChange(Number(e.target.value))}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                    >
                      {srYears.map((y) => (
                        <option key={y} value={y}>
                          RS {y}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {comparativePair === 'natal-vs-natal' && (
                  <div>
                    <label htmlFor="comp-partner" className="block text-[11px] text-slate-300 mb-1">
                      Thème comparé (Cyan)
                    </label>
                    <select
                      id="comp-partner"
                      value={partnerProfileId}
                      onChange={(e) => onPartnerProfileChange(e.target.value)}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                    >
                      {profiles.map((pr, idx) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.name.trim() || `Thème ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {(comparativePair === 'sr-vs-sr' || comparativePair === 'natal-vs-sr') && (
                  <div>
                    <div className="text-[11px] text-slate-300 mb-1">Animer RS</div>
                    <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                      {[
                        { speed: 0, label: 'Pause' },
                        { speed: 1, label: '1 an/2s' },
                        { speed: 2, label: '1 an/s' },
                      ].map((opt) => (
                        <button
                          key={opt.speed}
                          type="button"
                          onClick={() => onSrAnimSpeedChange(opt.speed)}
                          className={`rounded-xl px-2.5 py-1 font-mono-tabular text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            srAnimSpeed === opt.speed
                              ? 'bg-sky-400 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {comparativePair === 'natal-vs-transit' && (
                  <>
                    <div>
                      <div className="text-[11px] text-slate-300 mb-1">
                        Date & Heure de transit
                      </div>
                      <QuestDateTimeControl
                        idPrefix="comp-tr"
                        value={transitDateInput}
                        onChange={onTransitDateChange}
                        accent="cyan"
                      />
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-300 mb-1">Animer transit</div>
                      <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                        {[
                          { speed: 0, label: 'Pause' },
                          { speed: 1 / 86400, label: 'Temps réel' },
                          { speed: 1, label: '1 j/s' },
                          { speed: 7, label: '7 j/s' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => onTimeSpeedChange(opt.speed)}
                            className={`rounded-xl px-2.5 py-1 font-mono-tabular text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                              Math.abs(timeSpeedDaysPerSec - opt.speed) < 1e-7
                                ? 'bg-sky-400 text-slate-950 font-semibold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={onOpenFullSummary}
                  className="rounded-full bg-gradient-to-r from-amber-500/80 via-amber-400/80 to-yellow-500/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.28)] hover:shadow-[0_0_30px_rgba(245,158,11,0.48)] hover:scale-[1.02] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ouvrir le tableau comparatif
                </button>
              </div>
            )}

            {(mode === 'transits' ||
              mode === 'live' ||
              mode === 'progressions' ||
              mode === 'lunarReturn' ||
              mode === 'natal') && (
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <div className="text-[11px] text-slate-300 mb-1">
                    {mode === 'progressions'
                      ? 'Date cible de progression'
                      : mode === 'lunarReturn'
                        ? 'Mois de référence (Rév. Lunaire)'
                        : 'Date & Heure du ciel / transit'}
                  </div>
                  <QuestDateTimeControl
                    idPrefix="transit"
                    value={transitDateInput}
                    onChange={onTransitDateChange}
                    onResetNow={onResetTransitNow}
                    accent="cyan"
                  />
                </div>

                {mode === 'lunarReturn' && (
                  <div className="text-xs text-sky-200 font-mono-tabular pb-1.5">
                    Retour lunaire exact : {fmtDateTimeFr(lunarReturnExactDate)}
                  </div>
                )}

                {(mode === 'transits' ||
                  mode === 'live' ||
                  mode === 'progressions' ||
                  mode === 'lunarReturn') && (
                  <div>
                    <div className="text-[11px] text-slate-300 mb-1">
                      {mode === 'lunarReturn'
                        ? 'Animation des Révolutions Lunaires'
                        : 'Animation temps réel & transits'}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          onTimeSpeedChange(
                            timeSpeedDaysPerSec === 0
                              ? mode === 'live'
                                ? 1 / 86400
                                : mode === 'lunarReturn'
                                  ? 30
                                  : 1
                              : 0
                          )
                        }
                        aria-label={timeSpeedDaysPerSec === 0 ? 'Animer' : 'Pause'}
                        className="rounded-xl px-2 py-1 text-xs text-sky-300 hover:bg-white/[0.06] cursor-pointer"
                      >
                        {timeSpeedDaysPerSec === 0 ? (
                          <Play className="w-3.5 h-3.5" />
                        ) : (
                          <Pause className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {[
                        { speed: 0, label: 'Pause' },
                        { speed: 1 / 86400, label: 'Temps réel' },
                        { speed: 1 / 24, label: '1 h/s' },
                        { speed: 1, label: '1 j/s' },
                        { speed: 7, label: '7 j/s' },
                        { speed: 30, label: '1 m/s' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            if (opt.speed === 1 / 86400 && mode === 'live') {
                              onResetTransitNow();
                            }
                            onTimeSpeedChange(opt.speed);
                          }}
                          className={`rounded-xl px-2.5 py-1 font-mono-tabular text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            Math.abs(timeSpeedDaysPerSec - opt.speed) < 1e-7
                              ? 'bg-sky-400 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {mode === 'solarReturn' && (
              <div className="flex flex-wrap items-end gap-3 w-full justify-between">
                <div className="flex flex-wrap items-end gap-2.5">
                  <div>
                    <label htmlFor="sr-year" className="block text-[11px] text-slate-300 mb-1">
                      Année de Révolution Solaire
                    </label>
                    <select
                      id="sr-year"
                      value={solarReturnYear}
                      onChange={(e) => onSolarReturnYearChange(Number(e.target.value))}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono-tabular text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                    >
                      {srYears.map((y) => (
                        <option key={y} value={y}>
                          Révolution {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sr-city" className="block text-[11px] text-slate-300 mb-1">
                      Lieu de résidence au moment de l’anniversaire
                    </label>
                    <select
                      id="sr-city"
                      value={solarReturnCustomLoc ? '__custom__' : solarReturnCityId}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') return;
                        onSolarReturnCustomLocChange(null);
                        onSolarReturnCityChange(e.target.value);
                      }}
                      className="rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                    >
                      {solarReturnCustomLoc && (
                        <option value="__custom__">{solarReturnCustomLoc.name}</option>
                      )}
                      <optgroup label="France (Villes & Préfectures)">
                        {CITY_PRESETS.filter((c) => c.country === 'France').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.department ? `${c.department} · ` : ''}France)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Francophonie & Monde">
                        {CITY_PRESETS.filter((c) => c.country !== 'France').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.country})
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sr-place-search" className="block text-[11px] text-slate-300 mb-1">
                      Commune FR (nom, CP, dép.) ou Monde
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id="sr-place-search"
                        type="text"
                        placeholder="Ex: 06000, Saint-Malo, Lisbonne..."
                        value={srPlaceQuery}
                        onChange={(e) => setSrPlaceQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSrPlaceSearch();
                        }}
                        className="w-40 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all"
                      />
                      {voiceSearchButtonsEnabled && (
                        <VoiceDictationButton
                          size="xs"
                          accent="cyan"
                          title="Dicter une ville anniversaire"
                          onTranscript={(spoken) => void handleSrPlaceSearch(spoken)}
                          onErrorMessage={(msg) => setPlaceLookupError(msg)}
                        />
                      )}
                      <button
                        type="button"
                        disabled={placeLookupBusy}
                        onClick={() => void handleSrPlaceSearch()}
                        className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-amber-200 hover:border-amber-300/40 transition-all cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                    {srCandidates.length > 1 && (
                      <div className="mt-1 flex items-center gap-1 flex-wrap">
                        {srCandidates.slice(0, 6).map((cand) => (
                          <button
                            key={`${cand.name}-${cand.latitude}-${cand.longitude}`}
                            type="button"
                            onClick={() => onSolarReturnCustomLocChange(cand)}
                            className={`rounded-full border px-2 py-0.5 text-[10px] transition-all cursor-pointer ${
                              solarReturnCustomLoc?.name === cand.name
                                ? 'border-amber-300/50 bg-amber-400/20 text-amber-100'
                                : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-amber-300/35'
                            }`}
                          >
                            {cand.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      {onUseBirthLocationForSR && (
                        <button
                          type="button"
                          onClick={onUseBirthLocationForSR}
                          className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-slate-200 hover:border-amber-300/40 hover:text-amber-100 transition-all cursor-pointer"
                        >
                          Même ville que naissance{birthLocationCityName ? ` (${birthLocationCityName.split(' (')[0]})` : ''}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSrManualOpen((v) => !v)}
                        className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-sky-200 hover:border-sky-300/45 transition-all cursor-pointer"
                      >
                        <MapPin className="w-2.5 h-2.5" />
                        <span>{srManualOpen ? 'Masquer GPS' : 'GPS précis'}</span>
                      </button>
                    </div>
                    {srManualOpen && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
                        <input
                          type="text"
                          placeholder="Lieu anniversaire"
                          value={srManualName}
                          onChange={(e) => setSrManualName(e.target.value)}
                          className="w-32 rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1 text-[11px] text-white outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Lat (48.85)"
                          value={srManualLat}
                          onChange={(e) => setSrManualLat(e.target.value)}
                          className="w-24 rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1 font-mono-tabular text-[11px] text-white outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Lon (2.35)"
                          value={srManualLon}
                          onChange={(e) => setSrManualLon(e.target.value)}
                          className="w-24 rounded-xl border border-white/15 bg-white/[0.04] px-2 py-1 font-mono-tabular text-[11px] text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleApplySrManualCoords}
                          className="rounded-full border border-amber-300/45 bg-amber-400/20 px-2.5 py-1 text-[10px] font-medium text-amber-100 hover:bg-amber-400/30 cursor-pointer"
                        >
                          Appliquer
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-300 mb-1">Animer les révolutions</div>
                    <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                      <button
                        type="button"
                        onClick={() => onSrAnimSpeedChange(srAnimSpeed === 0 ? 1 : 0)}
                        aria-label={srAnimSpeed === 0 ? 'Animer révolutions' : 'Pause révolutions'}
                        className="rounded-xl px-2 py-1 text-xs text-sky-300 hover:bg-white/[0.06] cursor-pointer"
                      >
                        {srAnimSpeed === 0 ? (
                          <Play className="w-3.5 h-3.5" />
                        ) : (
                          <Pause className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {[
                        { speed: 0, label: 'Pause' },
                        { speed: 1, label: '1 an/2s' },
                        { speed: 2, label: '1 an/s' },
                      ].map((opt) => (
                        <button
                          key={opt.speed}
                          type="button"
                          onClick={() => onSrAnimSpeedChange(opt.speed)}
                          className={`rounded-xl px-2.5 py-1 font-mono-tabular text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            srAnimSpeed === opt.speed
                              ? 'bg-sky-400 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-sky-200 font-mono-tabular pb-1">
                    {fmtDateTimeFr(solarReturnExactDate)}
                    {outerChart
                      ? ` · ASC RS ${outerChart.ascSign.symbol} ${outerChart.ascSign.name}`
                      : ''}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenFullSummary}
                  className="rounded-full bg-gradient-to-r from-amber-500/80 via-amber-400/80 to-yellow-500/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.28)] hover:shadow-[0_0_30px_rgba(245,158,11,0.48)] hover:scale-[1.02] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Interprétation RS
                </button>
              </div>
            )}

            {(mode === 'synastry' || mode === 'composite') && (
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="partner-profile" className="block text-[11px] text-slate-300 mb-1">
                    Second thème comparé (Partenaire B)
                  </label>
                  <select
                    id="partner-profile"
                    value={partnerProfileId}
                    onChange={(e) => onPartnerProfileChange(e.target.value)}
                    className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-white focus:border-amber-300/60 focus:ring-1 focus:ring-amber-300/40 outline-none transition-all cursor-pointer"
                  >
                    {profiles.map((pr, idx) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name.trim() || `Thème ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-xs text-slate-300 pb-1.5">
                  {profiles.length < 2
                    ? 'Créez un second thème via « + Nouveau thème » dans l’onglet Thème Natal pour comparer deux personnes.'
                    : mode === 'synastry'
                      ? 'Double roue 3D : Profil A (Or) comparé au Profil B (Cyan).'
                      : 'Thème unique calculé par mi-points écliptiques exacts entre A et B.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Aspects Explorer */}
        {activeTab === 'aspects' && (
          <div className="mt-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                {(
                  [
                    ['all', 'Tous'],
                    ...(outerChart ? ([['comparison', 'Comparés (Ext → Base)']] as const) : []),
                    ['natal', 'Internes'],
                    ['harmonious', 'Harmoniques'],
                    ['tense', 'Tensions'],
                    ['none', 'Masquer'],
                  ] as Array<[AspectFilter, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onAspectFilterChange(key)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      aspectFilter === key
                        ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-400">
                Cliquez un aspect pour illuminer son faisceau dans la sphère 3D
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto cosmic-scroll pb-1">
              {(outerChart ? comparisonAspects : baseChart.aspects).slice(0, 14).map((asp) => {
                const isComp = 'outerSymbol' in asp;
                const label = isComp
                  ? `${asp.outerSymbol} ${asp.symbol} ${asp.natalSymbol}`
                  : `${asp.planetASymbol} ${asp.symbol} ${asp.planetBSymbol}`;
                return (
                  <button
                    key={asp.id}
                    type="button"
                    title={asp.interpretation}
                    onClick={() => onHighlightAspect(asp.id)}
                    className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs hover:border-amber-300/35 hover:bg-white/[0.06] transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span style={{ color: asp.cssColor }} className="font-semibold">
                      {label}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {asp.orb.toFixed(1)}°
                    </span>
                  </button>
                );
              })}
              {(outerChart ? comparisonAspects : baseChart.aspects).length === 0 && (
                <span className="text-xs text-slate-400">Aucun aspect majeur dans cet orbe.</span>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: Réglages unifiés (Affichage 2D/3D, Roues, Animations célestes, Tradition, Caméra & Quest 3) */}
        {activeTab === 'settings' && (
          <div className="mt-3 max-h-[46vh] overflow-y-auto cosmic-scroll pr-1 space-y-3">
            {/* 1. Affichage PC 2D ou 3D / VR + Roues 2D */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-3.5 space-y-2.5 hover:border-amber-300/30 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
                    <Stars className="w-3.5 h-3.5 text-amber-300/80" />
                    <span>Affichage : 2D (PC) ou 3D / VR</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Basculez entre la carte astrologique 2D haute lisibilité et la sphère 3D immersive.
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
                  <button
                    type="button"
                    onClick={() => onViewDimensionChange('2d')}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-300 cursor-pointer whitespace-nowrap ${
                      viewDimension === '2d'
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    2D seulement (PC)
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewDimensionChange('3d')}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-300 cursor-pointer whitespace-nowrap ${
                      viewDimension === '3d'
                        ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    3D · VR
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-amber-200">
                    Choix de la roue 2D ({WHEEL_2D_STYLES.length} styles)
                  </span>
                  <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-0.5">
                    {(
                      [
                        ['ascendant', 'ASC à gauche'],
                        ['aries0', '0° Bélier'],
                        ['mcTop', 'MC en haut'],
                      ] as const
                    ).map(([oriKey, oriLabel]) => (
                      <button
                        key={oriKey}
                        type="button"
                        onClick={() => onWheel2DOrientationChange(oriKey)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                          wheel2DOrientation === oriKey
                            ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {oriLabel}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {WHEEL_2D_STYLES.map((st) => {
                    const active = wheel2DStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          onWheel2DStyleChange(st.id);
                          if (viewDimension !== '2d') {
                            onViewDimensionChange('2d');
                          }
                        }}
                        title={st.description}
                        className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                          active
                            ? 'border-sky-300/50 bg-sky-400/15 text-amber-100'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full border shrink-0"
                          style={{
                            backgroundColor: st.swatchPrimary,
                            borderColor: st.swatchAccent,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold truncate">{st.shortLabel}</div>
                          <div className="text-[10px] text-slate-400 truncate">{st.label}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Animations célestes dans le ciel (PC 2D, 3D & VR) */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl px-3.5 py-3 hover:border-amber-300/30 transition-all duration-300">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300/80" />
                  <span>Animations dans le ciel (PC 2D, 3D & VR)</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  Activer ou désactiver individuellement chaque animation discrète du fond céleste.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['shootingStars', 'Étoiles filantes'],
                    ['nebulae', 'Nébuleuses'],
                    ['aurora', 'Aurores boréales'],
                  ] as const
                ).map(([key, label]) => {
                  const active = skyAnimations[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        onSkyAnimationsChange({
                          ...skyAnimations,
                          [key]: !active,
                        })
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-sky-300/50 bg-sky-400/20 text-sky-100'
                          : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-amber-300/30 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                {(() => {
                  const anyEnabled =
                    skyAnimations.shootingStars ||
                    skyAnimations.nebulae ||
                    skyAnimations.aurora;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onSkyAnimationsChange({
                          shootingStars: !anyEnabled,
                          nebulae: !anyEnabled,
                          aurora: !anyEnabled,
                        })
                      }
                      className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-amber-200 hover:border-amber-300/40 hover:text-white transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {anyEnabled ? 'Tout désactiver' : 'Tout activer'}
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* 2b. Commande & Saisie Vocale (En option) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-3.5 space-y-2 hover:border-amber-300/30 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-200">
                    <Mic className="w-3.5 h-3.5 text-amber-300/80" />
                    <span>Commande vocale & Dictée de recherche (En option)</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {isSpeechRecognitionSupported()
                      ? 'Pilotez toute l’application à la voix et dictez directement dans tous les champs de recherche.'
                      : 'Votre navigateur actuel ne propose pas la reconnaissance vocale Web Speech (disponible sur Chrome, Edge, Android & Quest Browser).'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleVoiceMode}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      voiceEnabled
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                        : 'border-sky-300/40 bg-white/[0.04] text-sky-200 hover:border-amber-300/40'
                    }`}
                  >
                    {voiceListening ? <Mic className="w-3.5 h-3.5 animate-pulse" /> : voiceEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    <span>{voiceEnabled ? 'Écoute vocale : ON' : 'Activer commande vocale'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleVoiceSearchButtons}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      voiceSearchButtonsEnabled
                        ? 'border-sky-300/50 bg-sky-400/20 text-sky-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    {voiceSearchButtonsEnabled ? 'Micro recherches : ON' : 'Micro recherches : OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleVoiceFeedback}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      voiceFeedbackEnabled
                        ? 'border-amber-300/50 bg-amber-400/20 text-amber-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    {voiceFeedbackEnabled ? 'Réponse vocale : ON' : 'Réponse vocale : OFF'}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                <span>Exemples cliquables :</span>
                {[
                  'Thème natal de Marie née le 15 mai 1988 à 14h30 à Lyon',
                  'Transits',
                  'Montre Vénus',
                  'Vue 2D',
                  'Centre 360',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => onRunVoiceCommandText(sample)}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-slate-300 hover:border-amber-300/35 hover:text-white transition-all cursor-pointer"
                  >
                    « {sample} »
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Tradition, Style des signes, Roue 3D & Fond étoilé */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-3.5 space-y-3 hover:border-amber-300/30 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-100">
                  Tradition & Apparence du thème
                </span>
                <div
                  role="group"
                  aria-label="Tradition zodiacale"
                  className="flex items-center rounded-full border border-white/10 bg-white/[0.03] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onTraditionChange('western')}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                      tradition === 'western'
                        ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Occidental
                  </button>
                  <button
                    type="button"
                    onClick={() => onTraditionChange('chinese')}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                      tradition === 'chinese'
                        ? 'bg-gradient-to-r from-rose-500/90 to-amber-500/85 text-white font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Chinois 龍
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Signes Zodiaquaux (2D & 3D)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ZODIAC_SIGN_STYLES.map((st, idx) => {
                      const active = signStyle === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onSignStyleChange(st.id)}
                          title={st.description}
                          className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded-full border shrink-0"
                            style={{
                              backgroundColor: st.swatchPrimary,
                              borderColor: st.swatchAccent,
                            }}
                          >
                            <ZodiacSignArtSvg
                              signIndex={[4, 0, 6, 8][idx % 4]}
                              element={(['Feu', 'Feu', 'Air', 'Feu'] as const)[idx % 4]}
                              style={st.id}
                              size={22}
                              primaryColor={st.swatchAccent}
                              accentColor={st.swatchAccent}
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{st.shortLabel}</div>
                            <div className="text-[10px] text-slate-400 truncate">{st.label}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Roue Zodiacale 3D / VR
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ZODIAC_WHEEL_STYLES.map((st) => {
                      const active = wheelStyle === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onWheelStyleChange(st.id)}
                          title={st.description}
                          className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-amber-300/50 bg-amber-400/15 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-4 h-4 rounded-full border shrink-0"
                            style={{
                              backgroundColor: st.swatchPrimary,
                              borderColor: st.swatchAccent,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{st.shortLabel}</div>
                            <div className="text-[10px] text-slate-400 truncate">{st.label}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Fonds Étoilés 3D & Voie Lactée
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STARFIELD_BACKDROP_STYLES.map((st) => {
                      const active = starfieldStyle === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onStarfieldStyleChange(st.id)}
                          title={st.description}
                          className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-sky-300/50 bg-sky-400/15 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-4 h-4 rounded-full border shrink-0"
                            style={{
                              backgroundColor: st.swatchPrimary,
                              borderColor: st.swatchAccent,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{st.shortLabel}</div>
                            <div className="text-[10px] text-slate-400 truncate">{st.label}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 3b. Typographie : Glyphes (sans émoji), Titres célestes & Corps lisible */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-3.5 space-y-2.5 hover:border-amber-300/30 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-amber-100">
                    Polices & Glyphes astrologiques
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Affichage monochrome sans émoji coloré · Titres célestes · Lecture haute netteté
                  </div>
                </div>
                <div className="font-glyph text-sm tracking-wider text-amber-200 bg-white/[0.04] border border-white/10 rounded-full px-3 py-1">
                  ♈︎ ♉︎ ♊︎ ♋︎ ♌︎ ♍︎ ♎︎ ♏︎ ♐︎ ♑︎ ♒︎ ♓︎ · ☉ ☽ ☿ ♀︎ ♂︎ ♃ ♄ · ☌ ⚹︎ □ △ ☍
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Titres & Noms des signes
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TITLE_FONT_OPTIONS.map((opt) => {
                      const active = typography.titleFont === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.description}
                          onClick={() =>
                            onTypographyChange({ ...typography, titleFont: opt.id })
                          }
                          className={`rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-amber-300/55 bg-amber-400/20 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ fontFamily: opt.stack }}
                          >
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {opt.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Corps du texte & Roue
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BODY_FONT_OPTIONS.map((opt) => {
                      const active = typography.bodyFont === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.description}
                          onClick={() =>
                            onTypographyChange({ ...typography, bodyFont: opt.id })
                          }
                          className={`rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-sky-300/50 bg-sky-400/20 text-sky-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ fontFamily: opt.stack }}
                          >
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {opt.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                    Symboles (Glyphes sans émoji)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {GLYPH_FONT_OPTIONS.map((opt) => {
                      const active = typography.glyphFont === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.description}
                          onClick={() =>
                            onTypographyChange({ ...typography, glyphFont: opt.id })
                          }
                          className={`rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300 cursor-pointer ${
                            active
                              ? 'border-amber-300/55 bg-amber-400/20 text-amber-100'
                              : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {opt.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Caméra 3D, Calques, Réalité Mixte, Audio & Quest 3 */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-3.5 space-y-2.5 hover:border-amber-300/30 transition-all duration-300">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-300 mb-1.5">Points de vue 3D / VR</div>
                  <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                    {(
                      [
                        ['overview', 'Vue Observatoire'],
                        ['center', 'Centre 360°'],
                        ['ecliptic', 'Plan Zénithal'],
                        ['horizon', 'Horizon'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onCameraPresetChange(id)}
                        className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          cameraPreset === id
                            ? 'bg-gradient-to-r from-amber-500/85 via-amber-400/85 to-yellow-500/85 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-300 mb-1.5">Isoler un élément 3D</div>
                  <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                    {(
                      [
                        ['all', 'Tout'],
                        ['planetsOnly', 'Planètes seules'],
                        ['aspectsOnly', 'Aspects seuls'],
                        ['housesOnly', 'Zodiaque & Maisons'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onDisplayFocusChange(id)}
                        className={`rounded-xl px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          displayFocus === id ? 'bg-sky-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={onToggleHouses}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    showHouses
                      ? 'border-amber-300/45 bg-amber-400/15 text-amber-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-amber-300/30'
                  }`}
                >
                  Maisons
                </button>
                <button
                  type="button"
                  onClick={onToggleConstellations}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    showConstellations
                      ? 'border-amber-300/45 bg-amber-400/15 text-amber-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-amber-300/30'
                  }`}
                >
                  Voûte étoilée
                </button>
                <button
                  type="button"
                  onClick={onToggleVRPlaque}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    showVRPlaque
                      ? 'border-amber-300/45 bg-amber-400/15 text-amber-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-amber-300/30'
                  }`}
                >
                  Pupitre VR 3D
                </button>
                <button
                  type="button"
                  onClick={onToggleDesktopMR}
                  title="Active la transparence holographique (Passthrough / Caméra) sans sol opaque"
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    desktopMR
                      ? 'border-sky-300/50 bg-sky-400/20 text-sky-200'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-300/30 hover:text-white'
                  }`}
                >
                  Aperçu Hologramme MR
                </button>
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
                  {[
                    { scale: 0.14, label: 'RM Table' },
                    { scale: 0.28, label: 'RM Salon' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onMrScaleChange(opt.scale)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        Math.abs(mrScale - opt.scale) < 0.02
                          ? 'bg-sky-400 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onToggleAudio}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    audioEnabled
                      ? 'border-sky-300/45 bg-sky-400/15 text-sky-200'
                      : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-amber-300/30 hover:text-white'
                  }`}
                >
                  {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>Audio</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenQuestGuide}
                  className="flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Glasses className="w-3.5 h-3.5 text-amber-300/80" />
                  <span>Quest 3 / Sideload APK</span>
                </button>
                <button
                  type="button"
                  onClick={onQuitApp}
                  className="flex items-center gap-1.5 rounded-full border border-rose-500/45 bg-rose-950/35 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 hover:border-rose-400 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5 text-rose-300" />
                  <span>Quitter l’app</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Aide interactive disponible à tout moment */}
        {activeTab === 'help' && (
          <InteractiveHelpTab
            actions={{
              onSwitchTab: (tab) => setActiveTab(tab),
              onFocusNatalName: () => {
                const el = document.getElementById('natal-name');
                el?.focus();
              },
              onSetMode: (nextMode) => onModeChange(nextMode),
              onSetViewDimension: (dim) => onViewDimensionChange(dim),
              onEnableAllSkyAnimations: () =>
                onSkyAnimationsChange({
                  shootingStars: true,
                  nebulae: true,
                  aurora: true,
                }),
              onOpenAscendantCalculator,
              onOpenFullSummary,
              onOpenQuestGuide,
              onOpenSharePrint,
              onOpenAudioIntro,
              viewDimension,
            }}
            showVoiceDictation={voiceSearchButtonsEnabled}
          />
        )}
      </div>
    </div>
  );
};
