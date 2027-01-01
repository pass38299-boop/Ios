import {
  BatteryCharging,
  Bluetooth,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Moon,
  Search,
  Signal,
  SlidersHorizontal,
  Sun,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import {
  ANIMATION_PROFILES,
  GRID_LAYOUTS,
  WALLPAPERS,
  getShapeBorderRadius,
} from '../data/presets';
import type { LauncherAppItem, LauncherState } from '../types/launcher';
import { AppGlyphTile } from './AppGlyphIcon';
import { LauncherWidgetCard } from './LauncherWidgets';
import { LockScreenOverlay } from './LockScreenOverlay';

interface PhonePreviewProps {
  state: LauncherState;
  previewIsDark: boolean;
  isLocked: boolean;
  onLock: () => void;
  onUnlock: () => void;
  activePage: number;
  setActivePage: (page: number) => void;
  editMode: boolean;
  setEditMode: (val: boolean) => void;
  onSelectApp: (app: LauncherAppItem) => void;
  onMoveAppPage: (appId: string, targetPage: number) => void;
  onToggleHideApp: (appId: string) => void;
  onTogglePreviewDark: () => void;
  onCycleAnimProfile: () => void;
  onOpenShizukuTab: () => void;
}

export function PhonePreview({
  state,
  previewIsDark,
  isLocked,
  onLock,
  onUnlock,
  activePage,
  setActivePage,
  editMode,
  setEditMode,
  onSelectApp,
  onMoveAppPage,
  onToggleHideApp,
  onTogglePreviewDark,
  onCycleAnimProfile,
  onOpenShizukuTab,
}: PhonePreviewProps) {
  const [nowTime, setNowTime] = useState(() => new Date());
  const [controlOpen, setControlOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pageDir, setPageDir] = useState<'left' | 'right'>('right');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [imgFailed, setImgFailed] = useState(false);
  const [brightness, setBrightness] = useState(78);
  const [unlockBurst, setUnlockBurst] = useState(0);
  const [unlockAnimating, setUnlockAnimating] = useState(false);

  const animProfile =
    ANIMATION_PROFILES.find((a) => a.id === state.animationProfile) ??
    ANIMATION_PROFILES[0];
  const unlockDurationMs = Math.max(240, Math.min(540, animProfile.durationMs + 180));
  const staggerStepMs = Math.round(
    state.animationProfile === 'battery'
      ? 0
      : state.animationProfile === 'snappy'
      ? 16
      : 26
  );

  const triggerUnlockChoreography = () => {
    setUnlockBurst((b) => b + 1);
    setUnlockAnimating(true);
    window.setTimeout(() => {
      setUnlockAnimating(false);
    }, unlockDurationMs + staggerStepMs * 10 + 180);
  };

  useEffect(() => {
    const id = window.setInterval(() => setNowTime(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const wallpaper =
    WALLPAPERS.find((w) => w.id === state.wallpaperId) ?? WALLPAPERS[0];

  useEffect(() => {
    setImgFailed(false);
  }, [wallpaper.src]);

  const grid =
    GRID_LAYOUTS.find((g) => g.id === state.gridLayout) ?? GRID_LAYOUTS[1];

  const pageApps = state.apps.filter(
    (app) => !app.isDock && !app.hidden && app.page === activePage
  );
  const dockApps = state.apps
    .filter((app) => app.isDock && !app.hidden)
    .slice(0, state.dockCount);

  const pageWidgets = state.widgets
    .filter((w) => w.enabled && w.page === activePage)
    .sort((a, b) => a.order - b.order);

  const filteredSearchApps = searchQuery.trim()
    ? state.apps.filter(
        (a) =>
          !a.hidden &&
          (a.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            a.packageName.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : state.apps.filter((a) => !a.hidden).slice(0, 8);

  const switchPage = (next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    if (clamped === activePage) return;
    setPageDir(clamped > activePage ? 'right' : 'left');
    setActivePage(clamped);
  };

  const timeStr = `${nowTime.getHours().toString().padStart(2, '0')}:${nowTime
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;

  const iconSizePx =
    state.gridLayout === '5x6' ? 46 : state.gridLayout === '4x5' ? 56 : 52;

  const dockOpacity = Math.max(0.16, Math.min(0.84, state.glassOpacity / 100));
  const rim = Math.max(0.15, Math.min(0.85, state.specularIntensity / 100));

  const dockStyle: CSSProperties = state.dockShowGlassBar
    ? {
        background: previewIsDark
          ? `linear-gradient(180deg, rgba(255,255,255,${0.12 + dockOpacity * 0.16}) 0%, rgba(15,23,42,${0.34 + dockOpacity * 0.2}) 100%)`
          : `linear-gradient(180deg, rgba(255,255,255,${0.5 + dockOpacity * 0.34}) 0%, rgba(241,245,249,${0.34 + dockOpacity * 0.24}) 100%)`,
        border: previewIsDark
          ? `1px solid rgba(255,255,255,${0.16 + rim * 0.25})`
          : `1px solid rgba(255,255,255,${0.58 + rim * 0.3})`,
        backdropFilter: `blur(${Math.max(8, state.glassBlur + 2)}px) saturate(175%)`,
        WebkitBackdropFilter: `blur(${Math.max(8, state.glassBlur + 2)}px) saturate(175%)`,
        boxShadow: previewIsDark
          ? '0 18px 34px -16px rgba(0,0,0,0.72)'
          : '0 14px 28px -16px rgba(15,23,42,0.28)',
        ['--rim-opacity' as string]: String(rim * 0.55),
        ['--spec-top' as string]: String(rim * 0.8),
      }
    : {};

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Compact interactive preview toolbar */}
      <div className="flex items-center justify-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => {
            setControlOpen(false);
            setSearchOpen(false);
            setEditMode(!editMode);
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            editMode
              ? 'bg-sky-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {editMode ? 'Done Editing' : 'Edit Home'}
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchOpen(false);
            setControlOpen((v) => !v);
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            controlOpen
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>Control Center</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setControlOpen(false);
            setSearchOpen((v) => !v);
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            searchOpen
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Search size={13} />
          <span>Search</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setControlOpen(false);
            setSearchOpen(false);
            setEditMode(false);
            if (isLocked) {
              onUnlock();
            } else {
              onLock();
            }
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            isLocked
              ? 'bg-sky-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Lock size={13} />
          <span>{isLocked ? 'Unlock' : 'Lock'}</span>
        </button>
      </div>

      {/* Redmi 9 Prime Chassis (19.5:9 waterdrop display) */}
      <div
        className="relative w-full max-w-[356px] rounded-[46px] p-[11px] bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)] ring-1 ring-white/12 select-none"
        onMouseMove={(e) => {
          if (!state.wallpaperParallax) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const dx = ((e.clientX - rect.left) / rect.width - 0.5) * -10;
          const dy = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
          setParallax({ x: dx, y: dy });
        }}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        {/* Hardware side button hint */}
        <span
          aria-hidden="true"
          className="absolute -right-[2px] top-36 w-[3px] h-14 rounded-r bg-slate-700"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[2px] top-56 w-[3px] h-20 rounded-r bg-slate-700"
        />

        {/* Display Viewport */}
        <div
          className="relative w-full aspect-[9/19.5] rounded-[35px] overflow-hidden flex flex-col justify-between"
          style={{ background: wallpaper.fallbackGradient }}
        >
          {/* Wallpaper Image with safe fallback */}
          {!imgFailed && (
            <img
              key={`wp-${unlockBurst}`}
              src={wallpaper.src}
              alt={`${wallpaper.name} liquid glass wallpaper`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out scale-105 pointer-events-none ${
                unlockAnimating ? 'animate-unlock-wallpaper' : ''
              }`}
              style={{
                transform: state.wallpaperParallax
                  ? `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.06)`
                  : 'scale(1.02)',
              }}
            />
          )}

          {/* Adaptive Dimming / Legibility Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-colors duration-200"
            style={{
              background: previewIsDark
                ? `rgba(4, 7, 13, ${state.wallpaperDim / 100})`
                : `rgba(248, 250, 252, ${Math.min(0.28, (state.wallpaperDim / 100) * 0.65)})`,
            }}
          />

          {/* Simulated brightness overlay from Control Center */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-150"
            style={{ opacity: Math.max(0, (100 - brightness) * 0.0055) }}
          />

          {/* Status Bar + Waterdrop Notch (Redmi 9 Prime authentic detail) */}
          <div
            className={`relative z-30 flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] font-semibold ${
              previewIsDark ? 'text-white/95' : 'text-slate-900'
            }`}
          >
            <span className="tabular-nums tracking-tight">{timeStr}</span>

            {/* Waterdrop notch */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 top-0 w-[26px] h-[21px] rounded-b-[14px] bg-black flex items-center justify-center shadow-inner"
            >
              <span className="w-[7px] h-[7px] rounded-full bg-slate-900 ring-1 ring-slate-700/80" />
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setControlOpen((v) => !v);
              }}
              aria-label="Toggle Control Center"
              className="flex items-center gap-1.5 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <Signal size={12} />
              <Wifi size={12} />
              <BatteryCharging size={14} />
            </button>
          </div>

          {/* Main Home Screen Grid */}
          <div
            key={activePage}
            className={`relative z-20 flex-1 px-4 pt-2 pb-2 flex flex-col gap-3 overflow-y-auto studio-scroll ${
              pageDir === 'right' ? 'animate-page-right' : 'animate-page-left'
            }`}
          >
            {/* Widgets */}
            {pageWidgets.length > 0 && (
              <div className="grid grid-cols-4 gap-2.5">
                {pageWidgets.map((widget, wIdx) => (
                  <div
                    key={`${widget.id}-${unlockBurst}`}
                    className={`${
                      widget.size.startsWith('4') ? 'col-span-4' : 'col-span-2'
                    } ${unlockAnimating ? 'animate-unlock-widget' : ''}`}
                    style={
                      unlockAnimating
                        ? {
                            ['--unlock-dur' as string]: `${unlockDurationMs}ms`,
                            animationDelay: `${wIdx * staggerStepMs}ms`,
                          }
                        : undefined
                    }
                  >
                    <LauncherWidgetCard
                      widget={widget}
                      state={state}
                      previewIsDark={previewIsDark}
                      onToggleDark={onTogglePreviewDark}
                      onSelectAnim={onCycleAnimProfile}
                      nowTime={nowTime}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* App Icon Grid */}
            <div
              className="grid gap-x-2 gap-y-3.5 pt-1"
              style={{
                gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
              }}
            >
              {pageApps.map((app, idx) => (
                <div
                  key={`${app.id}-${unlockBurst}`}
                  className={`relative flex flex-col items-center gap-1.5 ${
                    editMode ? 'animate-wiggle' : ''
                  } ${unlockAnimating && !editMode ? 'animate-unlock-icon' : ''}`}
                  style={
                    unlockAnimating && !editMode
                      ? {
                          ['--unlock-dur' as string]: `${unlockDurationMs}ms`,
                          animationDelay: `${Math.min(260, (idx + 2) * staggerStepMs)}ms`,
                        }
                      : undefined
                  }
                >
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => onToggleHideApp(app.id)}
                      aria-label={`Hide ${app.label}`}
                      className="absolute -top-1.5 left-1 z-30 w-5 h-5 rounded-full bg-slate-900/85 text-white flex items-center justify-center border border-white/25 hover:bg-rose-600 transition-colors cursor-pointer"
                    >
                      <X size={11} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (app.id === 'app-shizuku' && !editMode) {
                        onOpenShizukuTab();
                        return;
                      }
                      onSelectApp(app);
                    }}
                    className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-2xl active:scale-90 transition-transform duration-150 cursor-pointer"
                    title={`Customize ${app.label}`}
                  >
                    <AppGlyphTile
                      app={app}
                      iconPack={state.iconPack}
                      maskShape={state.maskShape}
                      cornerRadius={state.cornerRadius}
                      iconScale={state.iconScale}
                      glassOpacity={state.glassOpacity}
                      glassBlur={state.glassBlur}
                      specularIntensity={state.specularIntensity}
                      globalTintHue={state.globalTintHue}
                      previewIsDark={previewIsDark}
                      showBadge={state.showBadges}
                      sizePx={iconSizePx}
                    />
                  </button>

                  {state.showLabels && (
                    <span
                      className={`text-[10.5px] font-medium leading-none truncate max-w-full px-0.5 ${
                        previewIsDark
                          ? 'text-white/92 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]'
                          : 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.6)]'
                      }`}
                    >
                      {app.label}
                    </span>
                  )}

                  {editMode && (
                    <button
                      type="button"
                      onClick={() =>
                        onMoveAppPage(app.id, activePage === 0 ? 1 : 0)
                      }
                      className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-black/55 text-white/90 hover:bg-sky-600 transition-colors cursor-pointer"
                    >
                      → P{activePage === 0 ? 2 : 1}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Page Indicator & Quick Pager */}
          <div className="relative z-20 flex items-center justify-center gap-3 pb-2.5">
            <button
              type="button"
              onClick={() => switchPage(activePage - 1)}
              disabled={activePage === 0}
              aria-label="Previous page"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-25 ${
                previewIsDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/20 backdrop-blur-md">
              {[0, 1].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => switchPage(idx)}
                  aria-label={`Home page ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    activePage === idx
                      ? 'w-4 bg-white'
                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => switchPage(activePage + 1)}
              disabled={activePage === 1}
              aria-label="Next page"
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-25 ${
                previewIsDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Liquid Glass Dock */}
          <div
            key={`dock-${unlockBurst}`}
            className={`relative z-20 px-3 pb-3 ${
              unlockAnimating ? 'animate-unlock-dock' : ''
            }`}
            style={
              unlockAnimating
                ? {
                    ['--unlock-dur' as string]: `${unlockDurationMs + 40}ms`,
                    animationDelay: `${staggerStepMs * 2}ms`,
                  }
                : undefined
            }
          >
            <div
              style={dockStyle}
              className={`rounded-[26px] px-3 py-2.5 grid gap-2 items-center ${
                state.dockShowGlassBar ? 'liquid-glass-surface' : ''
              }`}
            >
              <div
                className="grid gap-2 justify-items-center"
                style={{
                  gridTemplateColumns: `repeat(${dockApps.length}, minmax(0, 1fr))`,
                }}
              >
                {dockApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 active:scale-90 transition-transform duration-150 cursor-pointer"
                    style={{ borderRadius: getShapeBorderRadius(state.maskShape, state.cornerRadius) }}
                    title={`Customize ${app.label}`}
                  >
                    <AppGlyphTile
                      app={app}
                      iconPack={state.iconPack}
                      maskShape={state.maskShape}
                      cornerRadius={state.cornerRadius}
                      iconScale={Math.min(state.iconScale, 102)}
                      glassOpacity={state.glassOpacity}
                      glassBlur={state.glassBlur}
                      specularIntensity={state.specularIntensity}
                      globalTintHue={state.globalTintHue}
                      previewIsDark={previewIsDark}
                      showBadge={state.showBadges}
                      sizePx={state.dockCount === 5 ? 48 : 54}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Gesture pill indicator */}
            {!state.shizuku.gestureBarHidden && (
              <div className="flex justify-center pt-2">
                <span
                  aria-hidden="true"
                  className={`w-28 h-1 rounded-full ${
                    previewIsDark ? 'bg-white/75' : 'bg-slate-900/60'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Control Center Overlay */}
          {controlOpen && (
            <div className="animate-control-drop absolute inset-x-0 top-0 z-40 p-4 pt-10 bg-slate-950/55 backdrop-blur-xl min-h-[58%] flex flex-col justify-between text-white">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-tight">
                    Control Center
                  </span>
                  <button
                    type="button"
                    onClick={() => setControlOpen(false)}
                    className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center hover:bg-white/25 cursor-pointer"
                    aria-label="Close Control Center"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl p-3 bg-white/14 border border-white/15 grid grid-cols-2 gap-2">
                    <div className="h-10 rounded-xl bg-sky-500 flex items-center justify-center">
                      <Wifi size={16} />
                    </div>
                    <div className="h-10 rounded-xl bg-sky-500 flex items-center justify-center">
                      <Bluetooth size={16} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePreviewDark}
                    className="rounded-2xl p-3 bg-white/14 border border-white/15 flex items-center gap-2.5 hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-slate-900 flex items-center justify-center shrink-0">
                      {previewIsDark ? <Moon size={16} /> : <Sun size={16} />}
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-semibold">
                        {previewIsDark ? 'Dark' : 'Light'}
                      </div>
                      <div className="text-[10px] text-white/70">Theme</div>
                    </div>
                  </button>
                </div>

                <div className="rounded-2xl p-3 bg-white/14 border border-white/15 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-white/80">
                    <span>Display Brightness</span>
                    <span className="tabular-nums">{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="studio-slider w-full bg-white/25 accent-white"
                    aria-label="Simulated screen brightness"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setControlOpen(false);
                    onOpenShizukuTab();
                  }}
                  className="w-full rounded-2xl p-3 bg-white/14 border border-white/15 flex items-center justify-between text-xs font-medium hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <span>Shizuku Non-Root Tweaks</span>
                  <span className="text-[10px] text-sky-300 flex items-center gap-1">
                    <Check size={12} /> Ready
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setControlOpen(false);
                    onLock();
                  }}
                  className="w-full rounded-2xl p-3 bg-white/14 border border-white/15 flex items-center justify-between text-xs font-medium hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Lock size={13} />
                    <span>Lock Phone</span>
                  </span>
                  <span className="text-[10px] text-white/70 tabular-nums">
                    PIN {state.lockScreen.pin}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setControlOpen(false)}
                className="mx-auto mt-4 w-16 h-1 rounded-full bg-white/50 cursor-pointer"
                aria-label="Dismiss panel"
              />
            </div>
          )}

          {/* App Search Overlay */}
          {searchOpen && (
            <div className="animate-sheet-up absolute inset-0 z-40 p-4 pt-11 bg-slate-950/65 backdrop-blur-xl flex flex-col gap-3 text-white">
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white/15 border border-white/20">
                  <Search size={14} className="text-white/70 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search apps or packages..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-white/55 focus:outline-none"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="text-xs font-medium text-white/85 px-2 py-2 cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-4 gap-3 pt-2 overflow-y-auto studio-scroll">
                {filteredSearchApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      onSelectApp(app);
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <AppGlyphTile
                      app={app}
                      iconPack={state.iconPack}
                      maskShape={state.maskShape}
                      cornerRadius={state.cornerRadius}
                      iconScale={94}
                      glassOpacity={state.glassOpacity}
                      glassBlur={state.glassBlur}
                      specularIntensity={state.specularIntensity}
                      globalTintHue={state.globalTintHue}
                      previewIsDark
                      showBadge={false}
                      sizePx={48}
                    />
                    <span className="text-[10px] text-white/90 truncate max-w-full">
                      {app.label}
                    </span>
                  </button>
                ))}
              </div>
              {filteredSearchApps.length === 0 && (
                <p className="text-xs text-white/60 text-center py-8">
                  No matching apps in your launcher layout.
                </p>
              )}
            </div>
          )}
          {/* iOS 27 Liquid Glass Lock Screen & PIN Keypad */}
          {isLocked && state.lockScreen.enabled && (
            <LockScreenOverlay
              config={state.lockScreen}
              nowTime={nowTime}
              glassBlur={state.glassBlur}
              previewIsDark={previewIsDark}
              onStartUnlock={triggerUnlockChoreography}
              onUnlock={onUnlock}
              onOpenShizuku={onOpenShizukuTab}
            />
          )}
        </div>
      </div>

      {/* Quiet unboxed device caption */}
      <p className="text-xs text-slate-500 dark:text-slate-400 text-center tabular-nums">
        {isLocked
          ? `Locked · Tap screen to enter PIN (${state.lockScreen.pin})`
          : 'Redmi 9 Prime · 1080 × 2340 · 60 Hz · Interactive Preview'}
      </p>
    </div>
  );
}
