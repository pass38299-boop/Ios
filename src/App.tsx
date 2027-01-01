import { useCallback, useEffect, useState } from 'react';
import {
  Grid2x2,
  Layers,
  Maximize2,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { FullScreenLauncher } from './components/FullScreenLauncher';
import { IconEditorModal } from './components/IconEditorModal';
import { PhonePreview } from './components/PhonePreview';
import { StudioControls } from './components/StudioControls';
import { ANIMATION_PROFILES, DEFAULT_STATE, REDMI_9_PRIME_SPECS } from './data/presets';
import type {
  LauncherAppItem,
  LauncherState,
  StudioTab,
  WidgetConfig,
} from './types/launcher';
import {
  FALLBACK_STATUS,
  fetchNativeStatus,
  isNativeAndroidApp,
  loadInstalledAndroidApps,
  requestShizukuPermission,
  type NativeInstalledApp,
  type NativeShizukuStatus,
} from './utils/nativeBridge';
import { buildShizukuScript, downloadTextFile } from './utils/shizukuScript';

const STORAGE_KEY = 'liquios_redmi9prime_state_v1';

function loadInitialState(): LauncherState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<LauncherState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      shizuku: {
        ...DEFAULT_STATE.shizuku,
        ...(parsed.shizuku ?? {}),
      },
      widgets:
        Array.isArray(parsed.widgets) && parsed.widgets.length > 0
          ? parsed.widgets
          : DEFAULT_STATE.widgets,
      apps:
        Array.isArray(parsed.apps) && parsed.apps.length > 0
          ? parsed.apps
          : DEFAULT_STATE.apps,
      lockScreen: {
        ...DEFAULT_STATE.lockScreen,
        ...(parsed.lockScreen ?? {}),
      },
      customCommands: Array.isArray(parsed.customCommands)
        ? parsed.customCommands
        : DEFAULT_STATE.customCommands,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<LauncherState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<StudioTab>('icons');
  const [activePage, setActivePage] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [isLocked, setIsLocked] = useState(() => {
    const initial = loadInitialState();
    return initial.lockScreen.enabled && initial.lockScreen.lockOnLoad;
  });
  const [fullScreenMode, setFullScreenMode] = useState<boolean>(() =>
    isNativeAndroidApp()
  );
  const [nativeStatus, setNativeStatus] = useState<NativeShizukuStatus>(
    FALLBACK_STATUS
  );
  const [installedApps, setInstalledApps] = useState<NativeInstalledApp[]>([]);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const refreshNative = useCallback(async () => {
    const status = await fetchNativeStatus();
    setNativeStatus(status);
    if (status.isNative) {
      if (!sessionStorage.getItem('liquios_native_booted')) {
        sessionStorage.setItem('liquios_native_booted', '1');
        setFullScreenMode(true);
      }
      try {
        const apps = await loadInstalledAndroidApps();
        if (apps.length > 0) setInstalledApps(apps);
      } catch {
        // Keep current apps list if query is temporarily unavailable
      }
    }
  }, []);

  useEffect(() => {
    void refreshNative();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshNative();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [refreshNative]);

  const handleRequestShizuku = useCallback(async () => {
    const res = await requestShizukuPermission();
    if (res.granted) {
      showToast('Shizuku permission granted');
    } else if (res.reason === 'not_running') {
      showToast('Start Shizuku via Wireless Debugging first');
    } else if (res.reason === 'not_installed') {
      showToast('Install Shizuku app on your phone first');
    } else if (res.reason === 'web_preview') {
      showToast('Install the APK to prompt real Shizuku permission');
    } else {
      showToast('Shizuku permission denied');
    }
    await refreshNative();
  }, [refreshNative, showToast]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const previewIsDark =
    state.previewDarkOverride === 'sync'
      ? state.darkMode
      : state.previewDarkOverride === 'dark';

  const patchState = (patch: Partial<LauncherState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const patchShizuku = (patch: Partial<LauncherState['shizuku']>) => {
    setState((prev) => ({
      ...prev,
      shizuku: { ...prev.shizuku, ...patch },
    }));
  };

  const patchLockScreen = (patch: Partial<LauncherState['lockScreen']>) => {
    setState((prev) => ({
      ...prev,
      lockScreen: { ...prev.lockScreen, ...patch },
    }));
  };

  const handleAddCustomCommand = (cmd: string) => {
    setState((prev) =>
      prev.customCommands.includes(cmd)
        ? prev
        : { ...prev, customCommands: [...prev.customCommands, cmd] }
    );
  };

  const handleClearCustomCommands = () => {
    setState((prev) => ({ ...prev, customCommands: [] }));
    showToast('Cleared custom commands');
  };

  const updateWidget = (id: string, patch: Partial<WidgetConfig>) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
    if (typeof patch.page === 'number') {
      setActivePage(patch.page);
    }
  };

  const updateApp = (appId: string, patch: Partial<LauncherAppItem>) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((app) =>
        app.id === appId ? { ...app, ...patch } : app
      ),
    }));
  };

  const handleMoveAppPage = (appId: string, targetPage: number) => {
    updateApp(appId, { page: targetPage });
    showToast(`Moved icon to Page ${targetPage + 1}`);
  };

  const handleCycleAnimProfile = () => {
    const idx = ANIMATION_PROFILES.findIndex(
      (a) => a.id === state.animationProfile
    );
    const next = ANIMATION_PROFILES[(idx + 1) % ANIMATION_PROFILES.length];
    patchState({ animationProfile: next.id });
    patchShizuku({ animationScale: next.adbScale });
    showToast(`Animation: ${next.name}`);
  };

  const handleExportScript = () => {
    const script = buildShizukuScript(state);
    downloadTextFile('liquios-shizuku-redmi9prime.sh', script);
    showToast('Downloaded Shizuku script');
  };

  const handleTogglePreviewDark = () => {
    patchState({ previewDarkOverride: previewIsDark ? 'light' : 'dark' });
  };

  const handleResetAll = () => {
    setState(DEFAULT_STATE);
    setActivePage(0);
    setEditMode(false);
    setIsLocked(false);
    setEditingAppId(null);
    showToast('Reset to LiquiOS defaults');
  };

  const editingApp = editingAppId
    ? state.apps.find((a) => a.id === editingAppId) ?? null
    : null;

  const navItems: { id: StudioTab; label: string }[] = [
    { id: 'icons', label: 'Icons' },
    { id: 'widgets', label: 'Widgets' },
    { id: 'appearance', label: 'Theme' },
    { id: 'shizuku', label: 'Shizuku' },
  ];

  const mobileTabs: { id: StudioTab; label: string; icon: typeof Layers }[] = [
    { id: 'icons', label: 'Icons', icon: Layers },
    { id: 'widgets', label: 'Widgets', icon: Grid2x2 },
    { id: 'appearance', label: 'Theme', icon: Palette },
    { id: 'shizuku', label: 'Shizuku', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090b10] dark:text-slate-100 transition-colors duration-200 pb-20 lg:pb-12">
      {/* Top Bar Contract: Brand — 4 nav links — 1 primary action */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/88 dark:bg-[#090b10]/88 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('icons');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            LiquiOS
          </a>

          <nav
            aria-label="Primary studio sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                  activeTab === item.id
                    ? 'border-sky-600 text-slate-900 dark:text-white'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleExportScript}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Download .sh
          </button>
        </div>
      </header>

      <main
        id="studio"
        className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10"
      >
        {/* Editorial Intro Row + Workspace Mode Switch */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
              <span>{REDMI_9_PRIME_SPECS.model}</span>
              <span aria-hidden="true">·</span>
              <span>Shizuku Non-Root</span>
              <span aria-hidden="true">·</span>
              <span>iOS 27 Liquid Glass</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white mt-2 text-balance">
              Liquid glass launcher studio, tuned for Helio G80.
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 mt-2.5 leading-relaxed max-w-xl">
              Mask icons, customize widget grids, balance blur for smooth 60 Hz performance, and export a ready-to-run Shizuku script with no root required.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => setFullScreenMode(true)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 size={14} />
              <span>Full-Screen Launcher</span>
            </button>
            <button
              type="button"
              onClick={() => patchState({ darkMode: !state.darkMode })}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {state.darkMode ? <Sun size={14} /> : <Moon size={14} />}
              <span>{state.darkMode ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        </div>

        {/* Main Studio Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] xl:grid-cols-[420px_1fr] gap-8 xl:gap-12 pt-8 items-start">
          {/* Left Stage: Sticky Interactive Redmi 9 Prime Preview */}
          <div className="lg:sticky lg:top-24 flex justify-center">
            <PhonePreview
              state={state}
              previewIsDark={previewIsDark}
              isLocked={isLocked}
              onLock={() => {
                if (!state.lockScreen.enabled) {
                  patchLockScreen({ enabled: true });
                }
                setIsLocked(true);
              }}
              onUnlock={() => {
                setIsLocked(false);
                showToast('Phone unlocked');
              }}
              activePage={activePage}
              setActivePage={setActivePage}
              editMode={editMode}
              setEditMode={setEditMode}
              onSelectApp={(app) => setEditingAppId(app.id)}
              onMoveAppPage={handleMoveAppPage}
              onToggleHideApp={(id) => {
                updateApp(id, { hidden: true });
                showToast('Hidden from home screen');
              }}
              onTogglePreviewDark={handleTogglePreviewDark}
              onCycleAnimProfile={handleCycleAnimProfile}
              onOpenShizukuTab={() => setActiveTab('shizuku')}
            />
          </div>

          {/* Right Panel: Controls & Shizuku Script Builder */}
          <div className="min-w-0">
            <StudioControls
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              state={state}
              previewIsDark={previewIsDark}
              nativeStatus={nativeStatus}
              onRequestShizuku={handleRequestShizuku}
              onRefreshNativeStatus={refreshNative}
              onOpenFullScreen={() => setFullScreenMode(true)}
              onPatch={patchState}
              onPatchShizuku={patchShizuku}
              onPatchLockScreen={patchLockScreen}
              onLockPreview={() => {
                setIsLocked(true);
                showToast('Phone locked — tap screen to unlock');
              }}
              onAddCustomCommand={handleAddCustomCommand}
              onClearCustomCommands={handleClearCustomCommands}
              onUpdateWidget={updateWidget}
              onSelectApp={(app) => setEditingAppId(app.id)}
              onRestoreApp={(id) => {
                updateApp(id, { hidden: false });
                showToast('Restored app icon');
              }}
              onImportState={(imported) => {
                setState({
                  ...DEFAULT_STATE,
                  ...imported,
                  shizuku: {
                    ...DEFAULT_STATE.shizuku,
                    ...(imported.shizuku ?? {}),
                  },
                  lockScreen: {
                    ...DEFAULT_STATE.lockScreen,
                    ...(imported.lockScreen ?? {}),
                  },
                  customCommands: Array.isArray(imported.customCommands)
                    ? imported.customCommands
                    : [],
                });
                showToast('Imported preset backup');
              }}
              onResetAll={handleResetAll}
            />

            {/* Quiet Redmi 9 Prime Tuning Note Footer */}
            <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Processor</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5">
                  {REDMI_9_PRIME_SPECS.chipset}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Panel</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {REDMI_9_PRIME_SPECS.display}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Refresh</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {REDMI_9_PRIME_SPECS.refreshRate}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stock Density</div>
                <div className="font-medium text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {REDMI_9_PRIME_SPECS.defaultDpi} dpi
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (kept compact for thumb reach) */}
      <nav
        aria-label="Mobile section navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/92 dark:bg-[#090b10]/92 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center px-1"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.75} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Per-App Icon Customization Modal */}
      {editingApp && (
        <IconEditorModal
          app={editingApp}
          state={state}
          previewIsDark={previewIsDark}
          onUpdate={updateApp}
          onClose={() => setEditingAppId(null)}
        />
      )}

      {/* Full-Screen Real iOS 27 Liquid Glass Launcher Mode */}
      {fullScreenMode && (
        <FullScreenLauncher
          state={state}
          previewIsDark={previewIsDark}
          nativeStatus={nativeStatus}
          installedApps={installedApps}
          isLocked={isLocked}
          onLock={() => {
            if (!state.lockScreen.enabled) {
              patchLockScreen({ enabled: true });
            }
            setIsLocked(true);
          }}
          onUnlock={() => {
            setIsLocked(false);
            showToast('Phone unlocked');
          }}
          onRequestShizuku={handleRequestShizuku}
          onOpenCustomizer={(tab) => {
            if (tab) setActiveTab(tab);
            setFullScreenMode(false);
          }}
          onToggleDark={handleTogglePreviewDark}
          onCycleAnimProfile={handleCycleAnimProfile}
        />
      )}

      {/* Subtle Action Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-sheet-up fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
