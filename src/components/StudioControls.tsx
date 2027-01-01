import {
  Check,
  Copy,
  Download,
  Eye,
  Grid2x2,
  Layers,
  Lock,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  ANIMATION_PROFILES,
  GRID_LAYOUTS,
  ICON_PACKS,
  MASK_SHAPES,
  QUICK_LOOK_PRESETS,
  REDMI_9_PRIME_SPECS,
  WALLPAPERS,
} from '../data/presets';
import type {
  LauncherAppItem,
  LauncherState,
  StudioTab,
  WidgetConfig,
  WidgetSize,
} from '../types/launcher';
import {
  buildOneLineAdb,
  buildRevertScript,
  buildShizukuScript,
  downloadTextFile,
} from '../utils/shizukuScript';
import {
  openAndroidSettings,
  openHomeLauncherPicker,
  openShizukuManager,
  type NativeShizukuStatus,
} from '../utils/nativeBridge';
import { AppGlyphTile } from './AppGlyphIcon';
import { FlashCommandRunner } from './FlashCommandRunner';

interface StudioControlsProps {
  activeTab: StudioTab;
  setActiveTab: (tab: StudioTab) => void;
  state: LauncherState;
  previewIsDark: boolean;
  nativeStatus: NativeShizukuStatus;
  onRequestShizuku: () => Promise<void>;
  onRefreshNativeStatus: () => Promise<void>;
  onOpenFullScreen: () => void;
  onPatch: (patch: Partial<LauncherState>) => void;
  onPatchShizuku: (patch: Partial<LauncherState['shizuku']>) => void;
  onPatchLockScreen: (patch: Partial<LauncherState['lockScreen']>) => void;
  onLockPreview: () => void;
  onAddCustomCommand: (cmd: string) => void;
  onClearCustomCommands: () => void;
  onUpdateWidget: (id: string, patch: Partial<WidgetConfig>) => void;
  onSelectApp: (app: LauncherAppItem) => void;
  onRestoreApp: (appId: string) => void;
  onImportState: (imported: LauncherState) => void;
  onResetAll: () => void;
}

const TABS: { id: StudioTab; label: string; icon: typeof Layers }[] = [
  { id: 'icons', label: 'Icons', icon: Layers },
  { id: 'widgets', label: 'Widgets', icon: Grid2x2 },
  { id: 'appearance', label: 'Theme', icon: Palette },
  { id: 'shizuku', label: 'Shizuku', icon: ShieldCheck },
];

export function StudioControls({
  activeTab,
  setActiveTab,
  state,
  previewIsDark,
  nativeStatus,
  onRequestShizuku,
  onRefreshNativeStatus,
  onOpenFullScreen,
  onPatch,
  onPatchShizuku,
  onPatchLockScreen,
  onLockPreview,
  onAddCustomCommand,
  onClearCustomCommands,
  onUpdateWidget,
  onSelectApp,
  onRestoreApp,
  onImportState,
  onResetAll,
}: StudioControlsProps) {
  const [copiedTarget, setCopiedTarget] = useState<'script' | 'adb' | 'revert' | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const shizukuScript = useMemo(() => buildShizukuScript(state), [state]);
  const oneLineAdb = useMemo(() => buildOneLineAdb(state), [state]);
  const revertScript = useMemo(() => buildRevertScript(), []);

  const hiddenApps = state.apps.filter((a) => a.hidden);

  const handleCopy = async (text: string, target: 'script' | 'adb' | 'revert') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    }
  };

  const handleExportPreset = () => {
    downloadTextFile(
      'liquios-redmi9prime-preset.json',
      JSON.stringify(state, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !parsed.iconPack || !parsed.shizuku) {
          setImportError('Invalid preset file. Please select a LiquiOS JSON backup.');
          return;
        }
        onImportState(parsed as LauncherState);
      } catch {
        setImportError('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Segmented Workspace Tab Switcher */}
      <div
        role="tablist"
        aria-label="Launcher customizer sections"
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Surface */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 p-6 space-y-7">
        {/* TAB 1: ICONS & MASK */}
        {activeTab === 'icons' && (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Icon Pack Style
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Choose an iOS 27 liquid glass surface applied across your launcher icons.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ICON_PACKS.map((pack) => {
                  const selected = state.iconPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => onPatch({ iconPack: pack.id })}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="shrink-0">
                        <AppGlyphTile
                          app={state.apps[0]}
                          iconPack={pack.id}
                          maskShape={state.maskShape}
                          cornerRadius={state.cornerRadius}
                          iconScale={100}
                          glassOpacity={state.glassOpacity}
                          glassBlur={Math.min(state.glassBlur, 12)}
                          specularIntensity={state.specularIntensity}
                          globalTintHue={state.globalTintHue}
                          previewIsDark={previewIsDark}
                          showBadge={false}
                          sizePx={42}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {pack.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {pack.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-4 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Icon Masking
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {state.maskShape} · {state.cornerRadius}% radius
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {MASK_SHAPES.map((shape) => (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() =>
                      onPatch({
                        maskShape: shape.id,
                        cornerRadius: shape.defaultRadius,
                      })
                    }
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      state.maskShape === shape.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {shape.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-1">
                <SliderField
                  label="Corner Radius"
                  value={state.cornerRadius}
                  unit="%"
                  min={8}
                  max={50}
                  onChange={(v) => onPatch({ cornerRadius: v })}
                />
                <SliderField
                  label="Icon Scale"
                  value={state.iconScale}
                  unit="%"
                  min={80}
                  max={114}
                  onChange={(v) => onPatch({ iconScale: v })}
                />
                <SliderField
                  label="Glass Blur Depth"
                  value={state.glassBlur}
                  unit="px"
                  min={0}
                  max={28}
                  onChange={(v) => onPatch({ glassBlur: v })}
                />
                <SliderField
                  label="Glass Opacity"
                  value={state.glassOpacity}
                  unit="%"
                  min={16}
                  max={88}
                  onChange={(v) => onPatch({ glassOpacity: v })}
                />
                <SliderField
                  label="Specular Rim Sheen"
                  value={state.specularIntensity}
                  unit="%"
                  min={10}
                  max={95}
                  onChange={(v) => onPatch({ specularIntensity: v })}
                />
                {state.iconPack === 'chromatic-tint' && (
                  <SliderField
                    label="Chromatic Tint Hue"
                    value={state.globalTintHue}
                    unit="°"
                    min={0}
                    max={360}
                    onChange={(v) => onPatch({ globalTintHue: v })}
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <ToggleRow
                  label="Show app labels"
                  checked={state.showLabels}
                  onChange={(v) => onPatch({ showLabels: v })}
                />
                <ToggleRow
                  label="Notification badges"
                  checked={state.showBadges}
                  onChange={(v) => onPatch({ showBadges: v })}
                />
              </div>
            </section>

            {/* Quick per-app edit list */}
            <section className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Per-App Overrides
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Tap any icon here or inside preview
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {state.apps.slice(0, 10).map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {app.label}
                  </button>
                ))}
              </div>

              {hiddenApps.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Hidden apps ({hiddenApps.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {hiddenApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => onRestoreApp(app.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye size={12} />
                        <span>Restore {app.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: WIDGETS & GRID */}
        {activeTab === 'widgets' && (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Home Screen Grid
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Tuned for the 6.53-inch 19.5:9 FHD+ panel on Redmi 9 Prime.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {GRID_LAYOUTS.map((grid) => {
                  const selected = state.gridLayout === grid.id;
                  return (
                    <button
                      key={grid.id}
                      type="button"
                      onClick={() => onPatch({ gridLayout: grid.id })}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="font-display text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                        {grid.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {grid.note}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Dock slots
                  </span>
                  {([4, 5] as const).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onPatch({ dockCount: count })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium tabular-nums cursor-pointer ${
                        state.dockCount === count
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
                <ToggleRow
                  label="Floating glass dock"
                  checked={state.dockShowGlassBar}
                  onChange={(v) => onPatch({ dockShowGlassBar: v })}
                />
              </div>
            </section>

            {/* Widget Grid Manager */}
            <section className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Widget Grid Manager
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {state.widgets.filter((w) => w.enabled).length} active
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {state.widgets.map((widget) => {
                  const sizes: WidgetSize[] =
                    widget.type === 'clock-glass'
                      ? ['4x2', '4x1']
                      : widget.type === 'music' || widget.type === 'quick-toggles'
                      ? ['4x1', '4x2']
                      : ['2x2', '4x1'];
                  return (
                    <div
                      key={widget.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {widget.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {widget.description}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateWidget(widget.id, {
                              page: widget.page === 0 ? 1 : 0,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          Page {widget.page + 1}
                        </button>
                        <select
                          value={widget.size}
                          onChange={(e) =>
                            onUpdateWidget(widget.id, {
                              size: e.target.value as WidgetSize,
                            })
                          }
                          aria-label={`${widget.title} size`}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        >
                          {sizes.map((s) => (
                            <option key={s} value={s}>
                              {s.replace('x', '×')}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateWidget(widget.id, { enabled: !widget.enabled })
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            widget.enabled
                              ? 'bg-sky-600 text-white hover:bg-sky-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {widget.enabled ? 'On' : 'Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Smooth Animation Profiles */}
            <section className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Animation Profile (60 Hz Tuning)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ANIMATION_PROFILES.map((profile) => {
                  const selected = state.animationProfile === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => {
                        onPatch({ animationProfile: profile.id });
                        onPatchShizuku({ animationScale: profile.adbScale });
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {profile.name}
                        </span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {profile.adbScale}×
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {profile.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* TAB 3: THEME & WALLPAPER */}
        {activeTab === 'appearance' && (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Quick Looks
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Switch curated glass, wallpaper, and performance presets in one tap.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {QUICK_LOOK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onPatch(preset.patch)}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-left hover:border-sky-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {preset.name}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {preset.summary}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* Wallpapers */}
            <section className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Liquid Glass Wallpapers
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  9:16 high-contrast optical glass
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {WALLPAPERS.map((wp) => {
                  const selected = state.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onPatch({ wallpaperId: wp.id })}
                      className={`group relative rounded-xl overflow-hidden text-left border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-sky-500 shadow-md'
                          : 'border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div
                        className="aspect-[9/14] w-full relative overflow-hidden"
                        style={{ background: wp.fallbackGradient }}
                      >
                        <img
                          src={wp.src}
                          alt={wp.name}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-2.5 pt-8">
                          <div className="text-xs font-semibold text-white leading-tight">
                            {wp.name}
                          </div>
                          <div className="text-[10px] text-white/75 capitalize mt-0.5">
                            {wp.mood}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-3">
                <SliderField
                  label="Wallpaper Dimming"
                  value={state.wallpaperDim}
                  unit="%"
                  min={0}
                  max={55}
                  onChange={(v) => onPatch({ wallpaperDim: v })}
                />
                <div className="flex items-end pb-1">
                  <ToggleRow
                    label="Pointer parallax drift"
                    checked={state.wallpaperParallax}
                    onChange={(v) => onPatch({ wallpaperParallax: v })}
                  />
                </div>
              </div>
            </section>

            {/* Dark Mode Support */}
            <section className="space-y-3 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Dark Mode Support
              </h3>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPatch({ darkMode: false })}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      !state.darkMode
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Sun size={14} />
                    <span>Studio Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPatch({ darkMode: true })}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      state.darkMode
                        ? 'bg-white text-slate-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Moon size={14} />
                    <span>Studio Dark</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {(['sync', 'light', 'dark'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onPatch({ previewDarkOverride: mode })}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                        state.previewDarkOverride === mode
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Phone: {mode}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* iOS Lock Screen & PIN Passcode */}
            <section className="space-y-4 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Lock Screen & PIN Passcode
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Configure the iOS liquid glass lock screen and numeric unlock code.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!state.lockScreen.enabled) {
                      onPatchLockScreen({ enabled: true });
                    }
                    onLockPreview();
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock size={13} />
                  <span>Test Lock Screen</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label
                    htmlFor="lock-pin-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Passcode PIN (4–6 digits)
                  </label>
                  <input
                    id="lock-pin-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={state.lockScreen.pin}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                      onPatchLockScreen({ pin: digits });
                    }}
                    placeholder="2700"
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono tracking-widest tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <ToggleRow
                    label="Enable PIN lock screen"
                    checked={state.lockScreen.enabled}
                    onChange={(v) => onPatchLockScreen({ enabled: v })}
                  />
                  <ToggleRow
                    label="Show glass notifications"
                    checked={state.lockScreen.showNotifications}
                    onChange={(v) => onPatchLockScreen({ showNotifications: v })}
                  />
                </div>
              </div>
              {state.lockScreen.pin.length < 4 && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Enter at least 4 digits — fallback passcode 2700 stays active until complete.
                </p>
              )}
            </section>
          </>
        )}

        {/* TAB 4: SHIZUKU (NO ROOT) */}
        {activeTab === 'shizuku' && (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Shizuku Setup (No Root)
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure elevated UI, animation, and DPI settings on {REDMI_9_PRIME_SPECS.model} ({REDMI_9_PRIME_SPECS.codename}) using Shizuku’s ADB bridge — no unlocked bootloader or root required.
                </p>
              </div>

              <div className="rounded-xl p-4 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {nativeStatus.isNative
                        ? `${nativeStatus.deviceModel} · Android ${nativeStatus.androidVersion}`
                        : 'Web Studio Preview'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {nativeStatus.isNative
                        ? `Shizuku: ${
                            nativeStatus.permissionGranted
                              ? 'Connected & Granted'
                              : nativeStatus.shizukuRunning
                              ? 'Running (Needs Permission)'
                              : nativeStatus.shizukuInstalled
                              ? 'Installed (Not Running)'
                              : 'Not Installed'
                          }`
                        : 'Real Shizuku permission popup & app launching activate inside the Android APK.'}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {nativeStatus.isNative && (
                      <>
                        <button
                          type="button"
                          onClick={() => void onRequestShizuku()}
                          className="px-3.5 py-2 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 cursor-pointer"
                        >
                          {nativeStatus.permissionGranted
                            ? 'Permission Granted'
                            : 'Grant Shizuku Permission'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void openShizukuManager()}
                          className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          Open Shizuku
                        </button>
                        <button
                          type="button"
                          onClick={() => void openHomeLauncherPicker()}
                          className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                        >
                          Set Default Home
                        </button>
                        <button
                          type="button"
                          onClick={() => void openAndroidSettings('developer')}
                          className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Dev Options
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRefreshNativeStatus()}
                          className="px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                        >
                          Refresh
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={onOpenFullScreen}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Open Full-Screen Launcher
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-slate-200/80 dark:border-slate-800 text-xs">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    1. Enable Debugging
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Developer Options → enable USB Debugging & USB Debugging (Security Settings) on MIUI.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    2. Start Shizuku
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Pair via Wireless Debugging inside Shizuku (Android 11+) or one-time ADB command.
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    3. Run Script
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    Execute the generated `.sh` file in `rish` (Termux) or `adb shell` to apply safely.
                  </p>
                </div>
              </div>
            </section>

            {/* Interactive Non-Root Toggles */}
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <SliderField
                  label="Display Density Override (Stock: 440)"
                  value={state.shizuku.dpiOverride}
                  unit=" dpi"
                  min={360}
                  max={440}
                  step={4}
                  onChange={(v) => onPatchShizuku({ dpiOverride: v })}
                />
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    System Animation Scale
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {([0.5, 0.75, 1.0] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onPatchShizuku({ animationScale: s })}
                        className={`py-1.5 rounded-md text-xs font-medium tabular-nums cursor-pointer ${
                          state.shizuku.animationScale === s
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {s}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <ToggleRow
                  label="Lite blur for 60Hz Helio G80"
                  checked={state.shizuku.disableHeavySystemBlur}
                  onChange={(v) => onPatchShizuku({ disableHeavySystemBlur: v })}
                />
                <ToggleRow
                  label="SkiaGL GPU composition"
                  checked={state.shizuku.forceGpuComposition}
                  onChange={(v) => onPatchShizuku({ forceGpuComposition: v })}
                />
                <ToggleRow
                  label="Pin launcher against RAM kill"
                  checked={state.shizuku.pinLauncherMemory}
                  onChange={(v) => onPatchShizuku({ pinLauncherMemory: v })}
                />
                <ToggleRow
                  label="Hide bottom gesture line"
                  checked={state.shizuku.gestureBarHidden}
                  onChange={(v) => onPatchShizuku({ gestureBarHidden: v })}
                />
                <ToggleRow
                  label="Lock 60 Hz display refresh"
                  checked={state.shizuku.refreshLock60Hz}
                  onChange={(v) => onPatchShizuku({ refreshLock60Hz: v })}
                />
                <ToggleRow
                  label="Write RRO icon mask flags"
                  checked={state.shizuku.iconOverlayMaskPackage}
                  onChange={(v) => onPatchShizuku({ iconOverlayMaskPackage: v })}
                />
                <ToggleRow
                  label="Set default home intent"
                  checked={state.shizuku.setDefaultLauncher}
                  onChange={(v) => onPatchShizuku({ setDefaultLauncher: v })}
                />
                <ToggleRow
                  label="Trim idle background apps"
                  checked={state.shizuku.trimMiuiBackgroundApps}
                  onChange={(v) => onPatchShizuku({ trimMiuiBackgroundApps: v })}
                />
              </div>
            </section>

            {/* In-App Flash Command Runner */}
            <FlashCommandRunner
              state={state}
              shizukuScript={shizukuScript}
              nativeStatus={nativeStatus}
              onRequestShizuku={onRequestShizuku}
              onPatch={onPatch}
              onPatchShizuku={onPatchShizuku}
              onAddCustomCommand={onAddCustomCommand}
              onClearCustomCommands={onClearCustomCommands}
            />

            {/* Generated Shizuku Shell Script */}
            <section className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Generated Shizuku Script
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleCopy(oneLineAdb, 'adb')}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedTarget === 'adb' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedTarget === 'adb' ? 'Copied ADB' : 'One-line ADB'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(shizukuScript, 'script')}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedTarget === 'script' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedTarget === 'script' ? 'Copied' : 'Copy Script'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile('liquios-shizuku-redmi9prime.sh', shizukuScript)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Download .sh</span>
                  </button>
                </div>
              </div>

              <pre className="studio-scroll rounded-xl bg-slate-950 text-slate-200 p-4 text-[11.5px] leading-relaxed font-mono overflow-x-auto max-h-[260px] border border-slate-800">
                <code>{shizukuScript}</code>
              </pre>

              {/* Revert + JSON Preset Backup */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => downloadTextFile('revert-redmi9prime.sh', revertScript)}
                    className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Download revert script
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={handleExportPreset}
                    className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    Export preset JSON
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={12} />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleImportFile(e.target.files?.[0])}
                  />
                </div>

                <button
                  type="button"
                  onClick={onResetAll}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={12} />
                  <span>Reset all</span>
                </button>
              </div>
              {importError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <label className="font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer select-none py-1">
      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
          checked ? 'bg-sky-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-150 mt-0.5 ${
            checked ? 'translate-x-[18px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  );
}
