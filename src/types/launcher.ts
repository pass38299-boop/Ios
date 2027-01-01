export type StudioTab = 'icons' | 'widgets' | 'appearance' | 'shizuku';

export type IconPackId =
  | 'liquid-clear'
  | 'obsidian-glass'
  | 'frosted-pearl'
  | 'chromatic-tint'
  | 'outline-glass';

export type IconMaskShape =
  | 'squircle'
  | 'rounded'
  | 'circle'
  | 'superellipse'
  | 'teardrop';

export type GridLayoutId = '4x5' | '4x6' | '5x6';

export type AnimationProfileId =
  | 'silky'
  | 'redmi-balanced'
  | 'snappy'
  | 'battery';

export type WidgetType =
  | 'clock-glass'
  | 'weather'
  | 'device-perf'
  | 'music'
  | 'calendar'
  | 'quick-toggles';

export type WidgetSize = '2x1' | '2x2' | '4x1' | '4x2';

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  title: string;
  description: string;
  enabled: boolean;
  size: WidgetSize;
  page: number;
  order: number;
}

export type AppGlyphKey =
  | 'phone'
  | 'messages'
  | 'safari'
  | 'camera'
  | 'photos'
  | 'music'
  | 'maps'
  | 'clock'
  | 'weather'
  | 'calendar'
  | 'notes'
  | 'settings'
  | 'files'
  | 'mail'
  | 'calculator'
  | 'store'
  | 'wallet'
  | 'compass'
  | 'shield'
  | 'play';

export interface LauncherAppItem {
  id: string;
  packageName: string;
  label: string;
  glyph: AppGlyphKey;
  accentColor: string;
  page: number;
  isDock?: boolean;
  notificationCount?: number;
  customTint?: string;
  customMask?: IconMaskShape | 'inherit';
  hidden?: boolean;
}

export interface WallpaperOption {
  id: string;
  name: string;
  mood: 'light' | 'dark' | 'adaptive';
  src: string;
  description: string;
  fallbackGradient: string;
  accentSwatch: string;
}

export interface ShizukuConfig {
  targetPackage: string;
  setDefaultLauncher: boolean;
  animationScale: 0.5 | 0.75 | 1.0;
  dpiOverride: number;
  forceGpuComposition: boolean;
  disableHeavySystemBlur: boolean;
  pinLauncherMemory: boolean;
  trimMiuiBackgroundApps: boolean;
  gestureBarHidden: boolean;
  immersiveStatusTint: boolean;
  iconOverlayMaskPackage: boolean;
  refreshLock60Hz: boolean;
}

export interface LockScreenConfig {
  enabled: boolean;
  pin: string;
  showNotifications: boolean;
  lockOnLoad: boolean;
}

export interface LauncherState {
  darkMode: boolean;
  previewDarkOverride: 'sync' | 'light' | 'dark';
  wallpaperId: string;
  wallpaperDim: number;
  wallpaperParallax: boolean;
  iconPack: IconPackId;
  maskShape: IconMaskShape;
  cornerRadius: number;
  iconScale: number;
  showLabels: boolean;
  showBadges: boolean;
  glassOpacity: number;
  glassBlur: number;
  specularIntensity: number;
  globalTintHue: number;
  gridLayout: GridLayoutId;
  dockCount: 4 | 5;
  dockShowGlassBar: boolean;
  animationProfile: AnimationProfileId;
  widgets: WidgetConfig[];
  apps: LauncherAppItem[];
  shizuku: ShizukuConfig;
  lockScreen: LockScreenConfig;
  customCommands: string[];
}
