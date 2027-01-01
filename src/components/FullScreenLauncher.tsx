import {
  BatteryCharging,
  Bluetooth,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ANIMATION_PROFILES,
  GRID_LAYOUTS,
  WALLPAPERS,
  getShapeBorderRadius,
} from '../data/presets';
import type { LauncherState, StudioTab } from '../types/launcher';
import {
  fetchAndroidBattery,
  launchAndroidApp,
  openAndroidSettings,
  openHomeLauncherPicker,
  openShizukuManager,
  type NativeBatteryStatus,
  type NativeInstalledApp,
  type NativeShizukuStatus,
} from '../utils/nativeBridge';
import { AppGlyphTile } from './AppGlyphIcon';
import { LauncherWidgetCard } from './LauncherWidgets';
import { LockScreenOverlay } from './LockScreenOverlay';

interface FullScreenLauncherProps {
  state: LauncherState;
  previewIsDark: boolean;
  nativeStatus: NativeShizukuStatus;
  installedApps: NativeInstalledApp[];
  isLocked: boolean;
  onLock: () => void;
  onUnlock: () => void;
  onRequestShizuku: () => Promise<void>;
  onOpenCustomizer: (tab?: StudioTab) => void;
  onToggleDark: () => void;
  onCycleAnimProfile: () => void;
}

export function FullScreenLauncher({
  state,
  previewIsDark,
  nativeStatus,
  installedApps,
  isLocked,
  onLock,
  onUnlock,
  onRequestShizuku,
  onOpenCustomizer,
  onToggleDark,
  onCycleAnimProfile,
}: FullScreenLauncherProps) {
  const [nowTime, setNowTime] = useState(() => new Date());
  const [battery, setBattery] = useState<NativeBatteryStatus>({
    percent: -1,
    charging: false,
  });
  const [activePage, setActivePage] = useState(0);
  const [controlOpen, setControlOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unlockBurst, setUnlockBurst] = useState(0);
  const [unlockAnimating, setUnlockAnimating] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowTime(new Date()), 20000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!nativeStatus.isNative) return;
    void fetchAndroidBattery().then(setBattery);
    const id = window.setInterval(() => {
      void fetchAndroidBattery().then(setBattery);
    }, 30000);
    return () => window.clearInterval(id);
  }, [nativeStatus.isNative]);

  const wallpaper =
    WALLPAPERS.find((w) => w.id === state.wallpaperId) ?? WALLPAPERS[0];

  useEffect(() => {
    setImgFailed(false);
  }, [wallpaper.src]);

  const grid =
    GRID_LAYOUTS.find((g) => g.id === state.gridLayout) ?? GRID_LAYOUTS[1];

  const animProfile =
    ANIMATION_PROFILES.find((a) => a.id === state.animationProfile) ??
    ANIMATION_PROFILES[0];
  const unlockDurationMs = Math.max(
    240,
    Math.min(540, animProfile.durationMs + 180)
  );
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
    }, unlockDurationMs + staggerStepMs * 10 + 200);
  };

  // Use real installed Android apps when running inside the APK; fallback to demo icons on web
  const usingRealApps = nativeStatus.isNative && installedApps.length > 0;
  const pageSize = grid.cols * 4;

  const totalPages = useMemo(() => {
    if (!usingRealApps) return 2;
    return Math.max(1, Math.min(6, Math.ceil(installedApps.length / pageSize)));
  }, [usingRealApps, installedApps.length, pageSize]);

  useEffect(() => {
    if (activePage >= totalPages) setActivePage(Math.max(0, totalPages - 1));
  }, [activePage, totalPages]);

  const realPageApps = useMemo(() => {
    if (!usingRealApps) return [];
    const start = activePage * pageSize;
    return installedApps.slice(start, start + pageSize);
  }, [usingRealApps, installedApps, activePage, pageSize]);

  const demoPageApps = state.apps.filter(
    (app) => !app.isDock && !app.hidden && app.page === activePage
  );
  const demoDockApps = state.apps
    .filter((app) => app.isDock && !app.hidden)
    .slice(0, state.dockCount);

  const realDockApps = useMemo(() => {
    if (!usingRealApps) return [];
    const preferred = [
      'dialer',
      'telecom',
      'messaging',
      'mms',
      'chrome',
      'browser',
      'camera',
      'music',
      'spotify',
      'whatsapp',
    ];
    const picks: NativeInstalledApp[] = [];
    for (const key of preferred) {
      const found = installedApps.find(
        (a) =>
          a.packageName.toLowerCase().includes(key) &&
          !picks.some((p) => p.packageName === a.packageName)
      );
      if (found) picks.push(found);
      if (picks.length >= state.dockCount) break;
    }
    for (const app of installedApps) {
      if (picks.length >= state.dockCount) break;
      if (!picks.some((p) => p.packageName === app.packageName)) {
        picks.push(app);
      }
    }
    return picks;
  }, [usingRealApps, installedApps, state.dockCount]);

  const pageWidgets = state.widgets
    .filter((w) => w.enabled && w.page === Math.min(activePage, 1))
    .sort((a, b) => a.order - b.order);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (usingRealApps) {
      return q
        ? installedApps.filter(
            (a) =>
              a.label.toLowerCase().includes(q) ||
              a.packageName.toLowerCase().includes(q)
          )
        : installedApps.slice(0, 24);
    }
    return [];
  }, [usingRealApps, installedApps, searchQuery]);

  const rim = Math.max(0.16, Math.min(0.88, state.specularIntensity / 100));
  const opacity = Math.max(0.16, Math.min(0.86, state.glassOpacity / 100));
  const maskRadius = getShapeBorderRadius(state.maskShape, state.cornerRadius);

  const dockStyle: CSSProperties = state.dockShowGlassBar
    ? {
        background: previewIsDark
          ? `linear-gradient(180deg, rgba(255,255,255,${0.12 + opacity * 0.16}) 0%, rgba(15,23,42,${0.36 + opacity * 0.22}) 100%)`
          : `linear-gradient(180deg, rgba(255,255,255,${0.52 + opacity * 0.32}) 0%, rgba(241,245,249,${0.34 + opacity * 0.24}) 100%)`,
        border: previewIsDark
          ? `1px solid rgba(255,255,255,${0.18 + rim * 0.24})`
          : `1px solid rgba(255,255,255,${0.58 + rim * 0.28})`,
        backdropFilter: `blur(${Math.max(10, state.glassBlur + 2)}px) saturate(175%)`,
        WebkitBackdropFilter: `blur(${Math.max(10, state.glassBlur + 2)}px) saturate(175%)`,
      }
    : {};

  const timeStr = `${nowTime.getHours().toString().padStart(2, '0')}:${nowTime
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;

  const renderRealAppTile = (app: NativeInstalledApp, sizePx: number) => (
    <div
      className={`liquid-glass-surface flex items-center justify-center overflow-hidden ${
        state.maskShape === 'superellipse' ? 'mask-superellipse' : ''
      }`}
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius: maskRadius,
        background: previewIsDark
          ? `rgba(255,255,255,${0.1 + opacity * 0.14})`
          : `rgba(255,255,255,${0.4 + opacity * 0.3})`,
        border: `1px solid rgba(255,255,255,${0.22 + rim * 0.32})`,
        backdropFilter: `blur(${Math.max(4, state.glassBlur)}px) saturate(155%)`,
        WebkitBackdropFilter: `blur(${Math.max(4, state.glassBlur)}px) saturate(155%)`,
        boxShadow: '0 10px 22px -10px rgba(0,0,0,0.48)',
        transform: `scale(${state.iconScale / 100})`,
      }}
    >
      {app.iconDataUrl ? (
        <img
          src={app.iconDataUrl}
          alt={app.label}
          className={`w-[86%] h-[86%] object-contain ${
            state.iconPack === 'outline-glass' ||
            state.iconPack === 'chromatic-tint'
              ? 'brightness-110 contrast-110 saturate-50'
              : ''
          }`}
          style={{ borderRadius: maskRadius }}
        />
      ) : (
        <span className="text-sm font-semibold text-white">
          {app.label.slice(0, 1).toUpperCase()}
        </span>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden flex flex-col justify-between select-none"
      style={{ background: wallpaper.fallbackGradient }}
    >
      {/* Full-bleed wallpaper */}
      {!imgFailed && (
        <img
          key={`fs-wp-${unlockBurst}`}
          src={wallpaper.src}
          alt={wallpaper.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover scale-105 pointer-events-none ${
            unlockAnimating ? 'animate-unlock-wallpaper' : ''
          }`}
        />
      )}

      {/* Dimming scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: previewIsDark
            ? `rgba(4, 7, 13, ${state.wallpaperDim / 100})`
            : `rgba(248, 250, 252, ${Math.min(0.28, (state.wallpaperDim / 100) * 0.65)})`,
        }}
      />

      {/* Top safe-area status bar */}
      <div
        className={`relative z-30 flex items-center justify-between px-5 pt-[max(14px,env(safe-area-inset-top))] pb-2 text-xs font-semibold ${
          previewIsDark ? 'text-white' : 'text-slate-900'
        }`}
      >
        <span className="tabular-nums">{timeStr}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenCustomizer('icons')}
            className="px-2.5 py-1 rounded-full bg-black/28 backdrop-blur-md text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <Settings size={12} />
            <span>Studio</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setControlOpen((v) => !v);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/28 backdrop-blur-md text-white text-[11px] cursor-pointer"
            aria-label="Open Control Center"
          >
            <SlidersHorizontal size={12} />
            {battery.percent >= 0 && (
              <span className="tabular-nums flex items-center gap-0.5">
                {battery.charging && <BatteryCharging size={12} />}
                {battery.percent}%
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Real Shizuku permission prompt banner (shown ONLY on Android APK when not yet granted) */}
      {nativeStatus.isNative && !nativeStatus.permissionGranted && (
        <div className="relative z-30 mx-4 mb-2 rounded-2xl p-3 bg-slate-950/75 border border-white/20 backdrop-blur-xl text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert size={18} className="text-amber-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {!nativeStatus.shizukuInstalled
                  ? 'Shizuku not installed'
                  : !nativeStatus.shizukuRunning
                  ? 'Start Shizuku service'
                  : 'Shizuku permission required'}
              </div>
              <div className="text-[10.5px] text-white/75 truncate">
                {!nativeStatus.shizukuRunning
                  ? 'Open Shizuku and enable Wireless Debugging'
                  : 'Tap Grant to unlock real no-root tweaks'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!nativeStatus.shizukuRunning && nativeStatus.shizukuInstalled) {
                void openShizukuManager();
              } else {
                void onRequestShizuku();
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {!nativeStatus.shizukuRunning && nativeStatus.shizukuInstalled
              ? 'Open'
              : 'Grant'}
          </button>
        </div>
      )}

      {/* Home Screen Scrollable Area */}
      <div
        key={activePage}
        className="relative z-20 flex-1 px-4 pt-2 pb-2 flex flex-col gap-4 overflow-y-auto studio-scroll"
      >
        {/* Widgets (shown on Page 1 & 2) */}
        {activePage <= 1 && pageWidgets.length > 0 && (
          <div className="grid grid-cols-4 gap-3">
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
                  onToggleDark={onToggleDark}
                  onSelectAnim={onCycleAnimProfile}
                  nowTime={nowTime}
                />
              </div>
            ))}
          </div>
        )}

        {/* App Icon Grid */}
        <div
          className="grid gap-x-2 gap-y-4 pt-1"
          style={{
            gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
          }}
        >
          {usingRealApps
            ? realPageApps.map((app, idx) => (
                <button
                  key={`${app.packageName}-${unlockBurst}`}
                  type="button"
                  onClick={() => void launchAndroidApp(app.packageName)}
                  className={`flex flex-col items-center gap-1.5 active:scale-90 transition-transform cursor-pointer ${
                    unlockAnimating ? 'animate-unlock-icon' : ''
                  }`}
                  style={
                    unlockAnimating
                      ? {
                          ['--unlock-dur' as string]: `${unlockDurationMs}ms`,
                          animationDelay: `${Math.min(
                            280,
                            (idx + 2) * staggerStepMs
                          )}ms`,
                        }
                      : undefined
                  }
                >
                  {renderRealAppTile(app, state.gridLayout === '5x6' ? 50 : 58)}
                  {state.showLabels && (
                    <span
                      className={`text-[11px] font-medium leading-tight truncate max-w-full px-0.5 ${
                        previewIsDark
                          ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]'
                          : 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.65)]'
                      }`}
                    >
                      {app.label}
                    </span>
                  )}
                </button>
              ))
            : demoPageApps.map((app, idx) => (
                <button
                  key={`${app.id}-${unlockBurst}`}
                  type="button"
                  onClick={() => {
                    if (app.id === 'app-shizuku') {
                      onOpenCustomizer('shizuku');
                    } else {
                      onOpenCustomizer('icons');
                    }
                  }}
                  className={`flex flex-col items-center gap-1.5 active:scale-90 transition-transform cursor-pointer ${
                    unlockAnimating ? 'animate-unlock-icon' : ''
                  }`}
                  style={
                    unlockAnimating
                      ? {
                          ['--unlock-dur' as string]: `${unlockDurationMs}ms`,
                          animationDelay: `${Math.min(
                            260,
                            (idx + 2) * staggerStepMs
                          )}ms`,
                        }
                      : undefined
                  }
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
                    sizePx={58}
                  />
                  {state.showLabels && (
                    <span
                      className={`text-[11px] font-medium truncate max-w-full px-0.5 ${
                        previewIsDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {app.label}
                    </span>
                  )}
                </button>
              ))}
        </div>
      </div>

      {/* Page Indicator & Search Pill */}
      <div className="relative z-20 flex items-center justify-center gap-3 pb-2.5">
        <button
          type="button"
          onClick={() => setActivePage((p) => Math.max(0, p - 1))}
          disabled={activePage === 0}
          aria-label="Previous page"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white disabled:opacity-25 cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="px-3.5 py-1.5 rounded-full bg-black/28 backdrop-blur-md text-white/95 text-[11px] font-medium flex items-center gap-1.5 border border-white/15 cursor-pointer"
        >
          <Search size={12} />
          <span className="tabular-nums">
            Page {activePage + 1}/{totalPages}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={activePage >= totalPages - 1}
          aria-label="Next page"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white disabled:opacity-25 cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Floating Liquid Glass Dock */}
      <div
        key={`fs-dock-${unlockBurst}`}
        className={`relative z-20 px-4 pb-[max(14px,env(safe-area-inset-bottom))] ${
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
          className={`rounded-[28px] px-3 py-3 grid gap-2 justify-items-center ${
            state.dockShowGlassBar ? 'liquid-glass-surface' : ''
          }`}
        >
          <div
            className="grid gap-2 w-full justify-items-center"
            style={{
              gridTemplateColumns: `repeat(${
                usingRealApps ? realDockApps.length : demoDockApps.length
              }, minmax(0, 1fr))`,
            }}
          >
            {usingRealApps
              ? realDockApps.map((app) => (
                  <button
                    key={app.packageName}
                    type="button"
                    onClick={() => void launchAndroidApp(app.packageName)}
                    className="active:scale-90 transition-transform cursor-pointer"
                    aria-label={app.label}
                  >
                    {renderRealAppTile(app, state.dockCount === 5 ? 50 : 56)}
                  </button>
                ))
              : demoDockApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onOpenCustomizer('icons')}
                    className="active:scale-90 transition-transform cursor-pointer"
                    aria-label={app.label}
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
                      sizePx={state.dockCount === 5 ? 50 : 56}
                    />
                  </button>
                ))}
          </div>
        </div>
      </div>

      {/* Control Center Overlay */}
      {controlOpen && (
        <div className="animate-control-drop absolute inset-x-0 top-0 z-40 p-5 pt-[max(44px,env(safe-area-inset-top))] bg-slate-950/72 backdrop-blur-2xl rounded-b-[32px] text-white space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Control Center</span>
            <button
              type="button"
              onClick={() => setControlOpen(false)}
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Close Control Center"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl p-3 bg-white/12 border border-white/15 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void openAndroidSettings('wifi')}
                className="h-12 rounded-xl bg-sky-500 flex items-center justify-center cursor-pointer"
                aria-label="Wi-Fi Settings"
              >
                <Wifi size={18} />
              </button>
              <button
                type="button"
                onClick={() => void openAndroidSettings('bluetooth')}
                className="h-12 rounded-xl bg-sky-500 flex items-center justify-center cursor-pointer"
                aria-label="Bluetooth Settings"
              >
                <Bluetooth size={18} />
              </button>
            </div>
            <button
              type="button"
              onClick={onToggleDark}
              className="rounded-2xl p-3 bg-white/12 border border-white/15 flex items-center gap-3 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-white text-slate-900 flex items-center justify-center">
                {previewIsDark ? <Moon size={18} /> : <Sun size={18} />}
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold">
                  {previewIsDark ? 'Dark Mode' : 'Light Mode'}
                </div>
                <div className="text-[10px] text-white/70">Tap to switch</div>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setControlOpen(false);
                if (nativeStatus.isNative) {
                  void openHomeLauncherPicker();
                } else {
                  onOpenCustomizer('shizuku');
                }
              }}
              className="rounded-2xl p-3.5 bg-white/12 border border-white/15 text-xs font-medium text-left flex items-center justify-between cursor-pointer"
            >
              <span>Set Default Home</span>
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setControlOpen(false);
                onLock();
              }}
              className="rounded-2xl p-3.5 bg-white/12 border border-white/15 text-xs font-medium text-left flex items-center justify-between cursor-pointer"
            >
              <span>Lock Screen</span>
              <Lock size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setControlOpen(false);
              onOpenCustomizer('shizuku');
            }}
            className="w-full rounded-2xl p-3.5 bg-sky-600/90 text-xs font-semibold flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} />
              <span>
                {nativeStatus.permissionGranted
                  ? 'Shizuku Active — Open Flash Panel'
                  : 'Open Shizuku Setup & Flash Panel'}
              </span>
            </span>
            {nativeStatus.permissionGranted && <Check size={15} />}
          </button>
        </div>
      )}

      {/* Search Overlay */}
      {searchOpen && (
        <div className="animate-sheet-up absolute inset-0 z-40 p-5 pt-[max(44px,env(safe-area-inset-top))] bg-slate-950/78 backdrop-blur-2xl flex flex-col gap-4 text-white">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white/14 border border-white/20">
              <Search size={15} className="text-white/70 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search installed apps..."
                className="w-full bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery('');
              }}
              className="text-sm font-medium text-white/85 px-2 cursor-pointer"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-4 gap-3 overflow-y-auto studio-scroll">
            {usingRealApps
              ? searchResults.map((app) => (
                  <button
                    key={app.packageName}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      void launchAndroidApp(app.packageName);
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    {renderRealAppTile(app, 52)}
                    <span className="text-[11px] truncate max-w-full">
                      {app.label}
                    </span>
                  </button>
                ))
              : state.apps
                  .filter(
                    (a) =>
                      !a.hidden &&
                      a.label.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenCustomizer('icons');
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
                        sizePx={52}
                      />
                      <span className="text-[11px] truncate max-w-full">
                        {app.label}
                      </span>
                    </button>
                  ))}
          </div>
        </div>
      )}

      {/* Full-screen iOS 27 Lock Screen & PIN Keypad */}
      {isLocked && state.lockScreen.enabled && (
        <LockScreenOverlay
          config={state.lockScreen}
          nowTime={nowTime}
          glassBlur={state.glassBlur}
          previewIsDark={previewIsDark}
          onStartUnlock={triggerUnlockChoreography}
          onUnlock={onUnlock}
          onOpenShizuku={() => onOpenCustomizer('shizuku')}
        />
      )}
    </div>
  );
}
