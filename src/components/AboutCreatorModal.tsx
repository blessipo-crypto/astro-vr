import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Edit3,
  ExternalLink,
  Glasses,
  Info,
  Mail,
  Monitor,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  ScanEye,
  Sparkles,
  Square,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  esotericIntroMusic,
  INTRO_NARRATION_CHAPTERS,
  isSpeechSynthesisSupported,
  MUSIC_STYLES,
  MusicStyleId,
  stopFrenchSpeech,
  speakSingleFrenchUtterance,
} from '../vr/audio';

const CREATOR_STORAGE_KEY = 'uranie_vr_creator_profile_v1';
const ALWAYS_SHOW_INTRO_KEY = 'uranie_vr_intro_always_v1';
const MUSIC_STYLE_STORAGE_KEY = 'uranie_vr_music_style_v1';

interface CreatorProfile {
  name: string;
  role: string;
  bio: string;
  dedication: string;
  projectUrl: string;
  contact: string;
}

const DEFAULT_CREATOR_PROFILE: CreatorProfile = {
  name: 'P. Lavagna (blessipo-crypto)',
  role: 'Créateur & Concepteur d’Uranie VR',
  bio: 'Passionné d’astrologie, d’astronomie et d’univers 3D immersifs, j’ai imaginé Uranie VR pour transformer la lecture du thème astral en un véritable observatoire céleste interactif sur Meta Quest et PC.',
  dedication: '',
  projectUrl: 'https://github.com/blessipo-crypto/astro-vr',
  contact: 'lavagna.p@gmail.com',
};

// Retire toute mention d'une personne ne souhaitant plus etre citee,
// y compris dans un profil createur enregistre par une ancienne version.
function sanitizeCreatorProfile(profile: CreatorProfile): CreatorProfile {
  const cleaned = { ...profile };
  (Object.keys(DEFAULT_CREATOR_PROFILE) as Array<keyof CreatorProfile>).forEach((key) => {
    if (new RegExp(['aud', 'rey'].join(''), 'i').test(cleaned[key])) {
      cleaned[key] = DEFAULT_CREATOR_PROFILE[key];
    }
  });
  if (/nous avons imaginé/i.test(cleaned.bio)) cleaned.bio = DEFAULT_CREATOR_PROFILE.bio;
  if (/créateurs/i.test(cleaned.role)) cleaned.role = DEFAULT_CREATOR_PROFILE.role;
  return cleaned;
}

interface AboutCreatorModalProps {
  open: boolean;
  onClose: () => void;
  webXRSupported: boolean;
  mrSupported: boolean;
  onEnterVR: () => void;
  onEnterMR: () => void;
  autoStartAudio?: boolean;
}

export const AboutCreatorModal: React.FC<AboutCreatorModalProps> = ({
  open,
  onClose,
  webXRSupported,
  mrSupported,
  onEnterVR,
  onEnterMR,
  autoStartAudio = false,
}) => {
  const [creator, setCreator] = useState<CreatorProfile>(() => {
    try {
      const raw = localStorage.getItem(CREATOR_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CreatorProfile>;
        return sanitizeCreatorProfile({ ...DEFAULT_CREATOR_PROFILE, ...parsed });
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CREATOR_PROFILE;
  });

  const [editingCreator, setEditingCreator] = useState<boolean>(false);
  const [draftCreator, setDraftCreator] = useState<CreatorProfile>(creator);
  const [alwaysShowOnStart, setAlwaysShowOnStart] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ALWAYS_SHOW_INTRO_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Guided Voice & Esoteric Music state
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [musicStyle, setMusicStyle] = useState<MusicStyleId>(() => {
    try {
      const saved = localStorage.getItem(MUSIC_STYLE_STORAGE_KEY) as MusicStyleId | null;
      if (saved && MUSIC_STYLES.some((s) => s.id === saved)) {
        esotericIntroMusic.setStyle(saved);
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'nocturne';
  });
  const [musicActive, setMusicActive] = useState<boolean>(false);
  const [needsUserClickForAudio, setNeedsUserClickForAudio] = useState<boolean>(false);
  const [contactCopied, setContactCopied] = useState<boolean>(false);

  const speechSupported = isSpeechSynthesisSupported();
  const tourActiveRef = useRef<boolean>(false);
  const runTokenRef = useRef<number>(0);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;

  useEffect(() => {
    setDraftCreator(creator);
  }, [creator, open]);

  // Preload browser speech voices when modal mounts
  useEffect(() => {
    if (!speechSupported) return;
    const warmUp = () => {
      window.speechSynthesis.getVoices();
    };
    warmUp();
    window.speechSynthesis.addEventListener?.('voiceschanged', warmUp);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', warmUp);
    };
  }, [speechSupported]);

  const stopAllAudio = useCallback(() => {
    tourActiveRef.current = false;
    runTokenRef.current += 1;
    stopFrenchSpeech();
    esotericIntroMusic.setDucked(false);
    esotericIntroMusic.stop();
    setTourPlaying(false);
    setMusicActive(false);
  }, []);

  const speakChapterAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= INTRO_NARRATION_CHAPTERS.length) {
        tourActiveRef.current = false;
        setTourPlaying(false);
        esotericIntroMusic.setDucked(false);
        return;
      }

      const token = ++runTokenRef.current;
      tourActiveRef.current = true;
      setTourPlaying(true);
      setActiveChapterIdx(index);

      if (!voiceEnabledRef.current || !speechSupported) {
        // Music-only chapter timer so visual progress advances smoothly even if voice is muted
        esotericIntroMusic.setDucked(false);
        window.setTimeout(() => {
          if (runTokenRef.current !== token || !tourActiveRef.current) return;
          speakChapterAt(index + 1);
        }, 7000);
        return;
      }

      try {
        const chapter = INTRO_NARRATION_CHAPTERS[index];
        const started = speakSingleFrenchUtterance(chapter.text, {
          onStart: () => {
            if (runTokenRef.current !== token) return;
            setNeedsUserClickForAudio(false);
            esotericIntroMusic.setDucked(true);
          },
          onEnd: () => {
            if (runTokenRef.current !== token || !tourActiveRef.current) return;
            if (index + 1 < INTRO_NARRATION_CHAPTERS.length) {
              window.setTimeout(() => {
                if (runTokenRef.current !== token || !tourActiveRef.current) return;
                speakChapterAt(index + 1);
              }, 450);
            } else {
              tourActiveRef.current = false;
              setTourPlaying(false);
              esotericIntroMusic.setDucked(false);
            }
          },
          onError: () => {
            if (runTokenRef.current !== token) return;
            setNeedsUserClickForAudio(true);
            tourActiveRef.current = false;
            setTourPlaying(false);
            esotericIntroMusic.setDucked(false);
          },
        });
        if (!started) throw new Error('Synthese vocale indisponible');
      } catch {
        setTourPlaying(false);
        tourActiveRef.current = false;
      }
    },
    [speechSupported]
  );

  const handleStartGuidedTour = useCallback(
    async (startIdx = 0) => {
      setNeedsUserClickForAudio(false);
      if (musicEnabled) {
        const ok = await esotericIntroMusic.start();
        setMusicActive(ok);
        if (!ok) {
          setNeedsUserClickForAudio(true);
        }
      }
      speakChapterAt(startIdx);
    },
    [musicEnabled, speakChapterAt]
  );

  const handlePauseGuidedTour = useCallback(() => {
    tourActiveRef.current = false;
    runTokenRef.current += 1;
    stopFrenchSpeech();
    esotericIntroMusic.setDucked(false);
    setTourPlaying(false);
  }, []);

  const handleToggleMusic = useCallback(async () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    if (!next) {
      esotericIntroMusic.stop();
      setMusicActive(false);
    } else {
      const ok = await esotericIntroMusic.start();
      setMusicActive(ok);
      esotericIntroMusic.setDucked(tourPlaying && voiceEnabled);
    }
  }, [musicEnabled, tourPlaying, voiceEnabled]);

  const handleToggleVoice = useCallback(() => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEnabledRef.current = next;
    if (!next) {
      runTokenRef.current += 1;
      stopFrenchSpeech();
      esotericIntroMusic.setDucked(false);
    } else if (tourPlaying) {
      speakChapterAt(activeChapterIdx);
    }
  }, [voiceEnabled, tourPlaying, activeChapterIdx, speakChapterAt]);

  // Auto-start when opened via explicit click (autoStartAudio) or clean stop on close
  useEffect(() => {
    if (!open) {
      stopAllAudio();
      return;
    }

    if (autoStartAudio) {
      void handleStartGuidedTour(0);
    } else if (musicEnabled) {
      // Attempt ambient music if browser already has user gesture; otherwise offer instant click button
      void esotericIntroMusic.start().then((ok) => {
        setMusicActive(ok);
        if (!ok) setNeedsUserClickForAudio(true);
      });
    }

    return () => {
      stopAllAudio();
    };
  }, [open, autoStartAudio, stopAllAudio]);

  if (!open) return null;

  const handleToggleAlwaysShow = (checked: boolean) => {
    setAlwaysShowOnStart(checked);
    try {
      localStorage.setItem(ALWAYS_SHOW_INTRO_KEY, checked ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };

  const handleSaveCreator = () => {
    setCreator(draftCreator);
    setEditingCreator(false);
    try {
      localStorage.setItem(CREATOR_STORAGE_KEY, JSON.stringify(draftCreator));
    } catch {
      // Ignore storage errors
    }
  };

  const handleResetCreator = () => {
    setCreator(DEFAULT_CREATOR_PROFILE);
    setDraftCreator(DEFAULT_CREATOR_PROFILE);
    setEditingCreator(false);
    try {
      localStorage.removeItem(CREATOR_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const currentChapter = INTRO_NARRATION_CHAPTERS[activeChapterIdx] ?? INTRO_NARRATION_CHAPTERS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07070C]/85 backdrop-blur-xl p-4 overflow-hidden">
      {/* Ambient Celestial Glow Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/4 h-[420px] w-[420px] rounded-full bg-purple-900/20 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-[420px] w-[420px] rounded-full bg-indigo-900/15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 h-[320px] w-[320px] rounded-full bg-amber-500/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-3xl rounded-3xl border border-white/12 bg-[#0c0f1a]/88 backdrop-blur-xl p-6 sm:p-7 text-[#f3efe6] shadow-2xl shadow-black/50 max-h-[90vh] overflow-y-auto cosmic-scroll">
        {/* En-tête */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Sparkles className="w-4 h-4 text-[#f2d98c]" />
              <span className="font-serif italic text-sm tracking-wide">
                Observatoire Astrologique 2D, 3D &amp; WebXR · Meta Quest &amp; PC
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#f3efe6] mt-1.5">
              Bienvenue dans Uranie VR
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              onClose();
            }}
            aria-label="Fermer la page de présentation"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-slate-200">
          {/* Lecteur Audio d'Introduction : Voix explicative + Musique ésotérique */}
          <div className="rounded-3xl border border-white/12 bg-[#0b0e19]/65 backdrop-blur-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#f3efe6]">
                  <Volume2 className="w-4 h-4 text-[#f2d98c]" />
                  <span>
                    Visite guidée vocale ·{' '}
                    {MUSIC_STYLES.find((s) => s.id === musicStyle)?.label ?? 'Nocturne Astral'} (432 Hz)
                  </span>
                </div>
                <p className="font-serif italic text-sm text-slate-300 mt-0.5">
                  Écoutez la présentation complète d’Uranie VR sur une ambiance céleste stéréo apaisante.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!tourPlaying ? (
                  <button
                    type="button"
                    onClick={() => void handleStartGuidedTour(activeChapterIdx)}
                    className="h-8 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#f2d98c] bg-[#f2d98c] px-4 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {needsUserClickForAudio
                        ? 'Lancer la voix & musique'
                        : activeChapterIdx > 0
                          ? 'Reprendre la visite'
                          : 'Écouter la présentation'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePauseGuidedTour}
                    className="h-8 inline-flex items-center justify-center gap-1.5 rounded-full border border-indigo-300/45 bg-indigo-500/20 px-4 text-xs font-semibold text-indigo-100 hover:border-[#f2d98c]/45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pause className="w-3.5 h-3.5 text-[#f2d98c]" />
                    <span>Pause voix</span>
                  </button>
                )}

                {(tourPlaying || musicActive) && (
                  <button
                    type="button"
                    onClick={stopAllAudio}
                    title="Arrêter voix et musique"
                    className="h-8 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 text-xs text-slate-200 hover:border-rose-400/50 hover:text-[#f3efe6] transition-colors cursor-pointer"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleVoice}
                  title="Activer ou couper la voix de narration"
                  className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    voiceEnabled && speechSupported
                      ? 'border-[#f2d98c]/40 bg-[#f2d98c]/10 text-[#f3efe6]'
                      : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-[#f3efe6]'
                  }`}
                >
                  {voiceEnabled && speechSupported ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#f2d98c]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>Voix</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleMusic()}
                  title="Activer ou couper la musique d’ambiance"
                  className={`h-8 inline-flex items-center justify-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    musicEnabled
                      ? 'border-[#f2d98c]/40 bg-[#f2d98c]/10 text-[#f3efe6]'
                      : 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30 hover:text-[#f3efe6]'
                  }`}
                >
                  <Music className="w-3.5 h-3.5 text-[#f2d98c]" />
                  <span>Musique {musicActive ? '· On' : ''}</span>
                </button>
              </div>
            </div>

            {/* Sélecteur d'ambiance musicale */}
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-300 mr-1">Ambiance :</span>
              {MUSIC_STYLES.map((st) => {
                const active = musicStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    title={st.description}
                    onClick={async () => {
                      setMusicStyle(st.id);
                      esotericIntroMusic.setStyle(st.id);
                      try {
                        localStorage.setItem(MUSIC_STYLE_STORAGE_KEY, st.id);
                      } catch {
                        // Ignore storage errors
                      }
                      if (!musicEnabled) setMusicEnabled(true);
                      if (!esotericIntroMusic.isPlaying()) {
                        const ok = await esotericIntroMusic.start();
                        setMusicActive(ok);
                      }
                    }}
                    className={`h-7 inline-flex items-center justify-center rounded-full border px-3 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#f2d98c] bg-[#f2d98c] text-[#0b0e19] font-semibold'
                        : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            {/* Chapitres cliquables */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {INTRO_NARRATION_CHAPTERS.map((chap, idx) => {
                const isCurrent = idx === activeChapterIdx;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => void handleStartGuidedTour(idx)}
                    className={`h-7 inline-flex items-center justify-center rounded-full border px-3 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isCurrent
                        ? tourPlaying
                          ? 'border-indigo-300/60 bg-indigo-500/20 text-[#f3efe6]'
                          : 'border-[#f2d98c]/55 bg-[#f2d98c]/15 text-[#f3efe6]'
                        : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6]'
                    }`}
                  >
                    {idx + 1}. {chap.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Texte / Sous-titre du chapitre en cours */}
            <div className="mt-3.5 rounded-2xl border border-white/10 bg-[#07070C]/60 px-4 py-3 text-xs text-slate-200 leading-relaxed">
              <span className="font-semibold text-[#f2d98c] mr-1.5">{currentChapter.title} :</span>
              <span>{currentChapter.text}</span>
            </div>
          </div>

          {/* Présentation du programme */}
          <div className="rounded-3xl border border-white/12 bg-[#0b0e19]/65 backdrop-blur-xl p-5">
            <div className="flex items-center gap-2 font-serif text-lg font-semibold text-[#f3efe6]">
              <Compass className="w-4 h-4 text-[#f2d98c] shrink-0" />
              <span>Toutes les possibilités du programme</span>
            </div>
            <p className="mt-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <strong className="text-[#f3efe6]">Uranie VR</strong> est un observatoire astrologique et astronomique immersif en temps réel. Tous les calculs planétaires s’exécutent localement et hors-ligne avec une précision astronomique : thème natal (par prénom, date, heure et lieu/code postal), calculateur d’<strong className="text-[#f3efe6]">Ascendant seul</strong>, transits en direct animés, révolutions solaires et lunaires, progressions secondaires, synastrie, thème composite, comparatifs double-roue ainsi que les correspondances zodiacales occidentales et chinoises.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                <div className="flex items-center gap-2 font-semibold text-[#f3efe6]">
                  <Glasses className="w-4 h-4 text-[#f2d98c]" />
                  <span>Expérience Meta Quest 3 (VR &amp; MR)</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-slate-200 leading-relaxed list-disc list-inside">
                  <li>VR 360° complète &amp; Réalité Mixte Passthrough couleur.</li>
                  <li>Pointez planètes et maisons à la manette et cliquez avec la gâchette.</li>
                  <li>Animations dans le ciel : étoiles filantes, nébuleuses et aurores boréales.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                <div className="flex items-center gap-2 font-semibold text-[#f3efe6]">
                  <Monitor className="w-4 h-4 text-[#f2d98c]" />
                  <span>Expérience PC (Vue 2D &amp; 3D + Aide)</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-slate-200 leading-relaxed list-disc list-inside">
                  <li>Mode <strong>2D PC</strong> haute lisibilité avec <strong>8 roues</strong> et 3 orientations, ou vue <strong>3D</strong>.</li>
                  <li>Onglet <strong>Réglages</strong> centralisé et onglet <strong>Aide interactive</strong> disponible à tout moment.</li>
                  <li>Export PDF complet, WhatsApp et partage par lien ou QR code.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Fiche Créateurs du programme */}
          <div className="rounded-3xl border border-white/12 bg-[#0b0e19]/65 backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 font-serif text-lg font-semibold text-[#f3efe6]">
                <User className="w-4 h-4 text-[#f2d98c] shrink-0" />
                <span>Créateurs du programme</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingCreator((v) => !v)}
                className="h-8 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-3.5 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#f2d98c]" />
                <span>{editingCreator ? 'Annuler' : 'Modifier la présentation'}</span>
              </button>
            </div>

            {!editingCreator ? (
              <div className="mt-3.5 space-y-3">
                <div>
                  <div className="font-serif text-2xl sm:text-3xl font-semibold text-[#f3efe6]">
                    {creator.name}
                  </div>
                  <div className="font-serif italic text-sm text-indigo-200 mt-0.5">{creator.role}</div>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {creator.bio}
                </p>
                {creator.dedication && (
                  <div className="rounded-2xl border border-white/10 bg-[#07070C]/60 px-4 py-3 font-serif text-sm sm:text-base italic text-[#f3efe6]/90 leading-relaxed">
                    « {creator.dedication} »
                  </div>
                )}
                <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-200">
                  {creator.contact && (
                    <div className="inline-flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${encodeURIComponent(creator.contact)}?subject=${encodeURIComponent('Uranie VR — Contact')}`}
                        target="_top"
                        className="h-7 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#f2d98c]/35 bg-[#f2d98c]/10 px-3 text-[#f3efe6] hover:border-[#f2d98c]/60 hover:bg-[#f2d98c]/18 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#f2d98c]" />
                        <span>{creator.contact}</span>
                      </a>
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(creator.contact)}&su=${encodeURIComponent('Uranie VR — Contact')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-7 inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-white/[0.03] px-3 text-[11px] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors"
                      >
                        <span>Gmail Web</span>
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(creator.contact);
                          } catch {
                            const ta = document.createElement('textarea');
                            ta.value = creator.contact;
                            ta.style.position = 'fixed';
                            ta.style.opacity = '0';
                            document.body.appendChild(ta);
                            ta.select();
                            document.execCommand('copy');
                            document.body.removeChild(ta);
                          }
                          setContactCopied(true);
                          window.setTimeout(() => setContactCopied(false), 2000);
                        }}
                        className="h-7 inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-white/[0.03] px-3 text-[11px] text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
                      >
                        {contactCopied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3 text-[#f2d98c]" />}
                        <span>{contactCopied ? 'Copié' : 'Copier'}</span>
                      </button>
                    </div>
                  )}
                  {creator.projectUrl && (
                    <a
                      href={creator.projectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-indigo-200 hover:text-[#f2d98c] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#f2d98c]" />
                      <span>Code source &amp; mises à jour</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3.5 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="creator-name" className="block text-[11px] text-slate-300 mb-1">
                      Noms / Signatures des créateurs
                    </label>
                    <input
                      id="creator-name"
                      type="text"
                      value={draftCreator.name}
                      onChange={(e) => setDraftCreator((p) => ({ ...p, name: e.target.value }))}
                      className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="creator-role" className="block text-[11px] text-slate-300 mb-1">
                      Titre / Rôle
                    </label>
                    <input
                      id="creator-role"
                      type="text"
                      value={draftCreator.role}
                      onChange={(e) => setDraftCreator((p) => ({ ...p, role: e.target.value }))}
                      className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="creator-bio" className="block text-[11px] text-slate-300 mb-1">
                    Texte de présentation
                  </label>
                  <textarea
                    id="creator-bio"
                    rows={3}
                    value={draftCreator.bio}
                    onChange={(e) => setDraftCreator((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="creator-dedication" className="block text-[11px] text-slate-300 mb-1">
                    Remerciements / Dédicace
                  </label>
                  <textarea
                    id="creator-dedication"
                    rows={2}
                    value={draftCreator.dedication}
                    onChange={(e) => setDraftCreator((p) => ({ ...p, dedication: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="creator-contact" className="block text-[11px] text-slate-300 mb-1">
                      E-mail / Contact
                    </label>
                    <input
                      id="creator-contact"
                      type="text"
                      value={draftCreator.contact}
                      onChange={(e) => setDraftCreator((p) => ({ ...p, contact: e.target.value }))}
                      className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label htmlFor="creator-url" className="block text-[11px] text-slate-300 mb-1">
                      Lien du projet / site
                    </label>
                    <input
                      id="creator-url"
                      type="url"
                      value={draftCreator.projectUrl}
                      onChange={(e) =>
                        setDraftCreator((p) => ({ ...p, projectUrl: e.target.value }))
                      }
                      className="w-full bg-white/[0.04] border border-white/15 rounded-xl px-3 py-2 text-xs text-[#f3efe6] focus:border-[#f2d98c]/55 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetCreator}
                    className="h-9 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-4 text-xs text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Réinitialiser</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCreator}
                    className="h-9 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#f2d98c] bg-[#f2d98c] px-5 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a6] transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Enregistrer la fiche</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pied de page avec actions Quest & PC */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={alwaysShowOnStart}
              onChange={(e) => handleToggleAlwaysShow(e.target.checked)}
              className="accent-[#f2d98c]"
            />
            <span>Afficher cette présentation à chaque ouverture</span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            {mrSupported && (
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  onClose();
                  onEnterMR();
                }}
                className="h-9 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-4 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ScanEye className="w-4 h-4 text-[#f2d98c]" />
                <span>Réalité Mixte</span>
              </button>
            )}
            {webXRSupported && (
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  onClose();
                  onEnterVR();
                }}
                className="h-9 inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-4 text-xs font-medium text-slate-200 hover:border-[#f2d98c]/45 hover:bg-white/[0.06] hover:text-[#f3efe6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Glasses className="w-4 h-4 text-[#f2d98c]" />
                <span>Entrer en VR 360°</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                onClose();
              }}
              className="h-9 inline-flex items-center justify-center gap-2 rounded-full border border-[#f2d98c] bg-[#f2d98c] px-5 text-xs font-semibold text-[#0b0e19] hover:bg-[#f6e3a6] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Info className="w-4 h-4" />
              <span>Accéder à l’observatoire</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
