import {
  Bluetooth,
  CloudSun,
  Gauge,
  Moon,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sun,
  Wifi,
  Zap,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import type { LauncherState, WidgetConfig } from '../types/launcher';
import { ANIMATION_PROFILES } from '../data/presets';

interface LauncherWidgetCardProps {
  widget: WidgetConfig;
  state: LauncherState;
  previewIsDark: boolean;
  onToggleDark: () => void;
  onSelectAnim?: () => void;
  nowTime: Date;
}

const TRACKS = [
  { title: 'Glass Horizon', artist: 'K. Sato' },
  { title: 'Quiet Latitude', artist: 'M. Lind' },
  { title: 'Rain on Slate', artist: 'N. Verma' },
];

export function LauncherWidgetCard({
  widget,
  state,
  previewIsDark,
  onToggleDark,
  onSelectAnim,
  nowTime,
}: LauncherWidgetCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);

  const opacity = Math.max(0.18, Math.min(0.84, state.glassOpacity / 100));
  const rim = Math.max(0.12, Math.min(0.82, state.specularIntensity / 100));
  const blur = Math.max(0, state.glassBlur);

  const surfaceStyle: CSSProperties = {
    background: previewIsDark
      ? `linear-gradient(155deg, rgba(255,255,255,${0.09 + opacity * 0.16}) 0%, rgba(15,23,42,${0.32 + opacity * 0.25}) 100%)`
      : `linear-gradient(155deg, rgba(255,255,255,${0.48 + opacity * 0.34}) 0%, rgba(241,245,249,${0.3 + opacity * 0.24}) 100%)`,
    border: previewIsDark
      ? `1px solid rgba(255,255,255,${0.16 + rim * 0.22})`
      : `1px solid rgba(255,255,255,${0.55 + rim * 0.3})`,
    backdropFilter: `blur(${blur}px) saturate(160%)`,
    WebkitBackdropFilter: `blur(${blur}px) saturate(160%)`,
    boxShadow: previewIsDark
      ? '0 14px 30px -16px rgba(0,0,0,0.6)'
      : '0 12px 26px -16px rgba(15,23,42,0.22)',
    ['--rim-opacity' as string]: String(rim * 0.55),
    ['--spec-top' as string]: String(rim * 0.8),
  };

  const textPrimary = previewIsDark ? 'text-white' : 'text-slate-900';
  const textMuted = previewIsDark ? 'text-white/65' : 'text-slate-600';

  const hours = nowTime.getHours().toString().padStart(2, '0');
  const minutes = nowTime.getMinutes().toString().padStart(2, '0');
  const dateLabel = nowTime.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const colSpanClass = widget.size.startsWith('4') ? 'col-span-4' : 'col-span-2';
  const heightClass = widget.size.endsWith('2') ? 'min-h-[118px] h-full' : 'min-h-[68px] h-full';
  const animProfile =
    ANIMATION_PROFILES.find((a) => a.id === state.animationProfile) ??
    ANIMATION_PROFILES[0];

  if (widget.type === 'clock-glass') {
    return (
      <div
        style={surfaceStyle}
        className={`liquid-glass-surface rounded-[22px] p-4 flex flex-col justify-between ${colSpanClass} ${heightClass}`}
      >
        <div className="flex items-center justify-between text-[11px] font-medium">
          <span className={textMuted}>{dateLabel}</span>
          <span className={`${textMuted} tabular-nums`}>
            {state.gridLayout.replace('x', '×')} · {state.shizuku.dpiOverride}dpi
          </span>
        </div>
        <div className="flex items-end justify-between mt-1">
          <span
            className={`font-display text-[44px] leading-none font-semibold tracking-tight tabular-nums ${textPrimary}`}
          >
            {hours}:{minutes}
          </span>
          <div className={`text-right text-[10px] leading-tight ${textMuted}`}>
            <div>Redmi 9 Prime</div>
            <div className="tabular-nums">60 Hz · {state.shizuku.animationScale}×</div>
          </div>
        </div>
      </div>
    );
  }

  if (widget.type === 'weather') {
    return (
      <div
        style={surfaceStyle}
        className={`liquid-glass-surface rounded-[22px] p-3.5 flex flex-col justify-between ${colSpanClass} ${heightClass}`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-medium ${textMuted}`}>Weather</span>
          <CloudSun
            size={18}
            className={previewIsDark ? 'text-sky-300' : 'text-sky-600'}
          />
        </div>
        <div>
          <div
            className={`font-display text-[28px] leading-none font-semibold tabular-nums ${textPrimary}`}
          >
            24°
          </div>
          <div className={`text-[10px] mt-1 ${textMuted}`}>
            Partly cloudy · H 28° L 18°
          </div>
        </div>
      </div>
    );
  }

  if (widget.type === 'device-perf') {
    return (
      <button
        type="button"
        onClick={onSelectAnim}
        style={surfaceStyle}
        className={`liquid-glass-surface w-full text-left rounded-[22px] p-3.5 flex flex-col justify-between hover:scale-[1.015] active:scale-[0.98] transition-transform cursor-pointer ${colSpanClass} ${heightClass}`}
      >
        <div className="flex items-center justify-between w-full">
          <span className={`text-[11px] font-medium ${textMuted}`}>Helio G80</span>
          <Gauge
            size={16}
            className={previewIsDark ? 'text-emerald-300' : 'text-emerald-600'}
          />
        </div>
        <div>
          <div className={`font-display text-[15px] font-semibold leading-tight ${textPrimary}`}>
            {animProfile.name.replace('Redmi 9 Prime ', '')}
          </div>
          <div className={`text-[10px] mt-1 tabular-nums ${textMuted}`}>
            Blur {state.glassBlur}px · {state.shizuku.disableHeavySystemBlur ? 'Lite' : 'Full'}
          </div>
        </div>
      </button>
    );
  }

  if (widget.type === 'music') {
    const track = TRACKS[trackIndex];
    return (
      <div
        style={surfaceStyle}
        className={`liquid-glass-surface rounded-[22px] px-3.5 py-3 flex items-center justify-between gap-2 ${colSpanClass} ${heightClass}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${
              previewIsDark ? 'bg-white/15' : 'bg-slate-900/10'
            }`}
          >
            <Zap size={16} className={textPrimary} />
          </div>
          <div className="min-w-0">
            <div className={`text-xs font-semibold truncate ${textPrimary}`}>
              {track.title}
            </div>
            <div className={`text-[10px] truncate ${textMuted}`}>
              {track.artist}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTrackIndex((i) => (i - 1 + TRACKS.length) % TRACKS.length)}
            aria-label="Previous track"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              previewIsDark ? 'hover:bg-white/15 text-white' : 'hover:bg-slate-900/10 text-slate-900'
            }`}
          >
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              previewIsDark ? 'bg-white text-slate-950' : 'bg-slate-900 text-white'
            }`}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} className="translate-x-[1px]" />}
          </button>
          <button
            type="button"
            onClick={() => setTrackIndex((i) => (i + 1) % TRACKS.length)}
            aria-label="Next track"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              previewIsDark ? 'hover:bg-white/15 text-white' : 'hover:bg-slate-900/10 text-slate-900'
            }`}
          >
            <SkipForward size={13} />
          </button>
        </div>
      </div>
    );
  }

  if (widget.type === 'calendar') {
    return (
      <div
        style={surfaceStyle}
        className={`liquid-glass-surface rounded-[22px] p-3.5 flex flex-col justify-between ${colSpanClass} ${heightClass}`}
      >
        <span className={`text-[10px] font-semibold tracking-wide ${previewIsDark ? 'text-rose-300' : 'text-rose-600'}`}>
          {nowTime.toLocaleDateString('en-US', { weekday: 'short' })}
        </span>
        <div>
          <div className={`font-display text-2xl font-bold leading-none tabular-nums ${textPrimary}`}>
            {nowTime.getDate()}
          </div>
          <div className={`text-[10px] mt-1.5 leading-snug ${textMuted}`}>
            Icon backup · 18:30
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={surfaceStyle}
      className={`liquid-glass-surface rounded-[22px] px-3 py-2.5 grid grid-cols-3 gap-2 ${colSpanClass} ${heightClass}`}
    >
      <button
        type="button"
        onClick={() => setWifiOn((v) => !v)}
        className={`rounded-xl py-2 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
          wifiOn
            ? 'bg-sky-500 text-white'
            : previewIsDark
            ? 'bg-white/10 text-white/75'
            : 'bg-slate-900/8 text-slate-700'
        }`}
      >
        <Wifi size={14} />
        <span>Wi-Fi</span>
      </button>
      <button
        type="button"
        onClick={() => setBtOn((v) => !v)}
        className={`rounded-xl py-2 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
          btOn
            ? 'bg-sky-500 text-white'
            : previewIsDark
            ? 'bg-white/10 text-white/75'
            : 'bg-slate-900/8 text-slate-700'
        }`}
      >
        <Bluetooth size={14} />
        <span>BT</span>
      </button>
      <button
        type="button"
        onClick={onToggleDark}
        className={`rounded-xl py-2 flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
          previewIsDark
            ? 'bg-white/90 text-slate-900'
            : 'bg-slate-900 text-white'
        }`}
      >
        {previewIsDark ? <Moon size={14} /> : <Sun size={14} />}
        <span>{previewIsDark ? 'Dark' : 'Light'}</span>
      </button>
    </div>
  );
}
