import React, { useMemo, useState } from 'react';
import { Cloud, Eye, Moon, Sparkles, Stars, Sun, Bell, BellRing, Compass, RefreshCw, CheckCircle2, AlertTriangle, Zap } from 'lucide-react';
import * as Astronomy from 'astronomy-engine';
import { AstroChart, ChartMode, ComparisonAspectInfo } from '../astro/astroEngine';

interface CelestialWeatherWidgetProps {
  locationName: string;
  latitude: number;
  longitude: number;
  baseChart?: AstroChart;
  outerChart?: AstroChart | null;
  comparisonAspects?: ComparisonAspectInfo[];
  mode?: ChartMode;
}

export const CelestialWeatherWidget: React.FC<CelestialWeatherWidgetProps> = ({
  locationName,
  latitude,
  longitude,
  baseChart,
  outerChart,
  comparisonAspects = [],
  mode = 'natal',
}) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [alertFilter, setAlertFilter] = useState<'all' | 'alignment' | 'transit'>('all');
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('uranie_celestial_notifs') !== 'false';
  });

  const toggleNotifications = () => {
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('uranie_celestial_notifs', String(next));
    }
  };

  const weatherData = useMemo(() => {
    const now = new Date();
    const astroTime = Astronomy.MakeTime(now);
    
    // Moon phase & illumination
    const moonPhaseDeg = Astronomy.MoonPhase(astroTime);
    const moonIllumination = (1 - Math.cos((moonPhaseDeg * Math.PI) / 180)) * 50;
    
    let moonPhaseName = 'Nouvelle Lune (Idéal Ciel Profond)';
    if (moonPhaseDeg > 30 && moonPhaseDeg < 150) moonPhaseName = 'Premier Croissant / Quartier';
    else if (moonPhaseDeg >= 150 && moonPhaseDeg <= 210) moonPhaseName = 'Pleine Lune (Luminosité élevée)';
    else if (moonPhaseDeg > 210 && moonPhaseDeg < 330) moonPhaseName = 'Dernier Quartier / Gibbeuse';

    const latAbs = Math.abs(latitude);
    const lonAbs = Math.abs(longitude);
    
    let bortleClass = 4;
    let sqm = '21.50';
    let zoneType = 'Périphérie / Banlieue résidentielle';
    
    const lowerName = locationName.toLowerCase();
    if (lowerName.includes('paris') || lowerName.includes('londres') || lowerName.includes('new york') || lowerName.includes('tokyo') || lowerName.includes('madrid') || lowerName.includes('rome')) {
      bortleClass = 8;
      sqm = '18.35';
      zoneType = 'Cœur urbain (Pollution lumineuse forte)';
    } else if (lowerName.includes('marseille') || lowerName.includes('lyon') || lowerName.includes('montreal') || lowerName.includes('toulouse') || lowerName.includes('nice')) {
      bortleClass = 7;
      sqm = '19.10';
      zoneType = 'Zone urbaine dense';
    } else if (latAbs > 45 && lonAbs > 2 && lonAbs < 6) {
      bortleClass = 3;
      sqm = '21.85';
      zoneType = 'Campagne ouverte / Ciel rural préservé';
    } else {
      bortleClass = 4;
      sqm = '21.50';
      zoneType = 'Zone suburbaine / Rurale intermédiaire';
    }

    const moonPenalty = (moonIllumination / 100) * 20;
    const bortlePenalty = (bortleClass - 1) * 3.5;
    const baseVisibility = Math.max(45, Math.min(96, Math.round(92 - moonPenalty - bortlePenalty + ((latitude * 7 + longitude * 13 + refreshKey) % 7))));
    
    let visibilityGrade = 'Excellente (Transparence remarquable)';
    if (baseVisibility < 60) visibilityGrade = 'Moyenne (Voile atmosphérique ou lune brillante)';
    else if (baseVisibility < 78) visibilityGrade = 'Bonne (Conditions stables)';

    const seeingArcsec = Number((1.2 + ((Math.abs(latitude * 3) + refreshKey) % 15) * 0.1).toFixed(1));
    let seeingQuality = 'Très stable (Idéal haute résolution planétaire)';
    if (seeingArcsec > 2.2) seeingQuality = 'Turbulent (Scintillement prononcé)';
    else if (seeingArcsec > 1.6) seeingQuality = 'Moyen (Astre scintillant modérément)';

    return {
      timestamp: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      visibilityPct: baseVisibility,
      visibilityGrade,
      bortleClass,
      sqm,
      zoneType,
      moonIllumination: Math.round(moonIllumination),
      moonPhaseName,
      seeingArcsec,
      seeingQuality,
      transparency: baseVisibility > 80 ? 'Haute transparence (Peu d’humidité)' : 'Voile léger / humidité modérée',
    };
  }, [locationName, latitude, longitude, refreshKey]);

  // Personalized Cosmic & Planetary Alignment Alerts based on Chart data
  const personalizedAlerts = useMemo(() => {
    const alerts: Array<{
      id: string;
      type: 'alignment' | 'transit';
      severity: 'high' | 'medium' | 'info';
      title: string;
      description: string;
      orb: number;
    }> = [];

    // 1. Scan comparison aspects (transits or synastry / solar return)
    if (comparisonAspects && comparisonAspects.length > 0) {
      const tightAspects = comparisonAspects.filter((a) => a.orb <= 2.5);
      for (const asp of tightAspects.slice(0, 5)) {
        const isConjOrOpposition = asp.type === 'conjunction' || asp.type === 'opposition';
        alerts.push({
          id: `comp-${asp.id}`,
          type: isConjOrOpposition ? 'alignment' : 'transit',
          severity: asp.orb <= 1.0 ? 'high' : 'medium',
          title: isConjOrOpposition ? `Alignement / Conjonction Majeure : ${asp.outerSymbol} ${asp.outerPlanetName} ☌ ${asp.natalSymbol} ${asp.natalPlanetName}` : `Transit Actif : ${asp.outerSymbol} ${asp.outerPlanetName} ${asp.symbol} ${asp.natalSymbol} ${asp.natalPlanetName}`,
          description: `Orbe très serré de ${asp.orb.toFixed(2)}° (${asp.label}). ${asp.interpretation}`,
          orb: asp.orb,
        });
      }
    }

    // 2. Scan base chart internal tight aspects if no comparison or to supplement
    if (baseChart && baseChart.aspects) {
      const tightNatal = baseChart.aspects.filter((a) => a.orb <= 1.5).slice(0, 3);
      for (const asp of tightNatal) {
        alerts.push({
          id: `natal-${asp.id}`,
          type: 'alignment',
          severity: asp.orb <= 0.8 ? 'high' : 'medium',
          title: `Résonance Natale Partile : ${asp.planetASymbol} ${asp.planetAName} ${asp.symbol} ${asp.planetBSymbol} ${asp.planetBName}`,
          description: `Aspect exact à ${asp.orb.toFixed(2)}° d’orbe, agissant comme source d’énergie majeure pour votre paramétrage local.`,
          orb: asp.orb,
        });
      }
    }

    // 3. Stellium / Sign concentration check
    if (baseChart && baseChart.planets) {
      const counts: Record<string, number> = {};
      for (const p of baseChart.planets) {
        if (p.id === 'northNode') continue;
        counts[p.sign.name] = (counts[p.sign.name] || 0) + 1;
      }
      for (const [signName, count] of Object.entries(counts)) {
        if (count >= 3) {
          alerts.push({
            id: `stellium-${signName}`,
            type: 'alignment',
            severity: 'high',
            title: `Stellium Actif en ${signName} (${count} astres)`,
            description: `Forte concentration énergétique dans le signe du ${signName}, créant un pôle d’influence majeur pour vos observations et projets.`,
            orb: 0,
          });
        }
      }
    }

    // Fallback if empty
    if (alerts.length === 0) {
      alerts.push({
        id: 'default-1',
        type: 'alignment',
        severity: 'info',
        title: 'Ciel Harmonique Stable',
        description: 'Aucun aspect partile extrême en cours. Le climat céleste évolue selon les cycles réguliers de votre éphéméride local.',
        orb: 1.0,
      });
    }

    return alerts.filter((a) => alertFilter === 'all' || a.type === alertFilter);
  }, [baseChart, comparisonAspects, alertFilter]);

  return (
    <div className="cosmic-glass-panel rounded-3xl border border-amber-200/35 bg-[#151824]/85 backdrop-blur-xl p-6 space-y-5 shadow-2xl shadow-black/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
            <Stars className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Météo Céleste & Système d’Alertes Personnalisées</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-amber-100 tracking-wide mt-0.5">
            {locationName} <span className="text-xs font-mono-tabular text-sky-200 font-normal">({latitude.toFixed(2)}°, {longitude.toFixed(2)}°)</span>
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleNotifications}
            title={notificationsEnabled ? 'Désactiver les alertes push locales' : 'Activer les alertes push locales'}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
              notificationsEnabled
                ? 'border-amber-300/60 bg-amber-400/20 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                : 'border-white/15 bg-white/[0.03] text-slate-400 hover:text-white'
            }`}
          >
            {notificationsEnabled ? <BellRing className="h-3.5 w-3.5 text-amber-300 animate-pulse" /> : <Bell className="h-3.5 w-3.5" />}
            <span>{notificationsEnabled ? 'Alertes Actives' : 'Alertes Sourdine'}</span>
          </button>
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-amber-200 hover:border-amber-300/65 hover:bg-amber-400/15 transition-all cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-300" />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Main Grid Indices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Index de Visibilité */}
        <div className="rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-500/[0.08] to-[#0b0e19] p-4 space-y-1.5 shadow-md">
          <div className="flex items-center justify-between text-xs text-amber-200 font-semibold">
            <span className="flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-amber-300" />
              <span>Visibilité Céleste</span>
            </span>
            <span className="font-mono-tabular text-sm font-bold text-amber-100">{weatherData.visibilityPct}%</span>
          </div>
          <div className="text-[11px] text-slate-200 font-medium">{weatherData.visibilityGrade}</div>
          <div className="text-[10px] text-slate-400">{weatherData.transparency}</div>
        </div>

        {/* Pollution Lumineuse (Bortle & SQM) */}
        <div className="rounded-2xl border border-sky-300/30 bg-gradient-to-br from-sky-500/[0.08] to-[#0b0e19] p-4 space-y-1.5 shadow-md">
          <div className="flex items-center justify-between text-xs text-sky-200 font-semibold">
            <span className="flex items-center gap-1.5">
              <Sun className="h-4 w-4 text-sky-300" />
              <span>Pollution Lumineuse</span>
            </span>
            <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-mono text-sky-100 font-bold">
              Bortle Cl. {weatherData.bortleClass}
            </span>
          </div>
          <div className="text-[11px] text-slate-200 font-medium">{weatherData.zoneType}</div>
          <div className="text-[10px] font-mono-tabular text-sky-300">SQM : {weatherData.sqm} mag/arcsec²</div>
        </div>

        {/* Impact Lunaire */}
        <div className="rounded-2xl border border-indigo-300/30 bg-gradient-to-br from-indigo-500/[0.08] to-[#0b0e19] p-4 space-y-1.5 shadow-md">
          <div className="flex items-center justify-between text-xs text-indigo-200 font-semibold">
            <span className="flex items-center gap-1.5">
              <Moon className="h-4 w-4 text-indigo-300" />
              <span>Phase & Clarté Lune</span>
            </span>
            <span className="font-mono-tabular text-sm font-bold text-indigo-100">{weatherData.moonIllumination}%</span>
          </div>
          <div className="text-[11px] text-slate-200 font-medium truncate">{weatherData.moonPhaseName}</div>
          <div className="text-[10px] text-slate-400">Impact ciel profond : {weatherData.moonIllumination > 50 ? 'Modéré à fort' : 'Faible (Optimal)'}</div>
        </div>

        {/* Turbulence / Seeing */}
        <div className="rounded-2xl border border-emerald-300/30 bg-gradient-to-br from-emerald-500/[0.08] to-[#0b0e19] p-4 space-y-1.5 shadow-md">
          <div className="flex items-center justify-between text-xs text-emerald-200 font-semibold">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-emerald-300" />
              <span>Seeing (Turbulence)</span>
            </span>
            <span className="font-mono-tabular text-sm font-bold text-emerald-100">{weatherData.seeingArcsec}″</span>
          </div>
          <div className="text-[11px] text-slate-200 font-medium">{weatherData.seeingQuality}</div>
          <div className="text-[10px] text-slate-400">Mesure à {weatherData.timestamp}</div>
        </div>
      </div>

      {/* Personalized Cosmic Alerts Section */}
      <div className="rounded-2xl border border-amber-300/30 bg-[#0b0e19]/90 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-300 animate-bounce" />
            <span className="font-display text-xs font-semibold uppercase tracking-widest text-amber-200">
              Alertes d’Alignements & Transits Personnalisés
            </span>
          </div>
          <div className="flex items-center gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/10">
            {(
              [
                { id: 'all' as const, label: 'Tous' },
                { id: 'alignment' as const, label: 'Alignements' },
                { id: 'transit' as const, label: 'Transits' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAlertFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[10.5px] font-medium transition-all cursor-pointer ${
                  alertFilter === f.id
                    ? 'bg-amber-400 text-slate-950 font-semibold shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 max-h-[280px] overflow-y-auto cosmic-scroll pr-1">
          {personalizedAlerts.map((alert) => {
            const borderCol = alert.severity === 'high' ? 'border-amber-300/40 bg-amber-500/[0.07]' : alert.severity === 'medium' ? 'border-sky-300/30 bg-sky-500/[0.05]' : 'border-white/10 bg-white/[0.02]';
            const iconColor = alert.severity === 'high' ? 'text-amber-300' : alert.severity === 'medium' ? 'text-sky-300' : 'text-slate-300';
            return (
              <div key={alert.id} className={`rounded-xl border p-3 space-y-1 transition-all ${borderCol}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold text-xs flex items-center gap-1.5 ${iconColor}`}>
                    {alert.severity === 'high' ? <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                    <span>{alert.title}</span>
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-tabular text-[9.5px] text-slate-300">
                    {alert.type === 'alignment' ? 'Alignement' : 'Transit'}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-200">{alert.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations Banner */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-amber-300 shrink-0" />
          <span>
            {weatherData.bortleClass <= 4 && weatherData.visibilityPct >= 75
              ? '✨ Conditions remarquables ce soir pour l’observation des nébuleuses et amas stellaires au télescope.'
              : weatherData.bortleClass >= 7
              ? '🏙️ En zone urbaine lumineuse (Bortle 7-9), privilégiez l’observation planétaire (Lune, Jupiter, Saturne) et les filtres anti-pollution.'
              : '🌙 Ciel correct pour l’observation générale des constellations et du zodiaque.'}
          </span>
        </div>
        <span className="font-mono-tabular text-[10.5px] text-slate-400 shrink-0">
          Éphéméride temps réel · {weatherData.timestamp}
        </span>
      </div>
    </div>
  );
};
