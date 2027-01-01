import type {
  AnimationProfileId,
  GridLayoutId,
  IconMaskShape,
  IconPackId,
  LauncherAppItem,
  LauncherState,
  WallpaperOption,
  WidgetConfig,
} from '../types/launcher';

export const REDMI_9_PRIME_SPECS = {
  model: 'Redmi 9 Prime',
  codename: 'lancelot',
  chipset: 'MediaTek Helio G80',
  display: '6.53" FHD+ IPS (1080 × 2340)',
  refreshRate: '60 Hz',
  defaultDpi: 440,
  ram: '4 GB / 6 GB LPDDR4X',
  recommendedScale: 0.75 as const,
};

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: 'obsidian-tide',
    name: 'Obsidian Tide',
    mood: 'dark',
    src: '/src/assets/images/wallpaper_obsidian_tide_1798818433191.jpg',
    description: 'Smoked sapphire glass folds tuned for crisp dark-mode refraction.',
    fallbackGradient: 'linear-gradient(155deg, #0b1118 0%, #162836 48%, #070a0f 100%)',
    accentSwatch: '#38bdf8',
  },
  {
    id: 'liquid-frost',
    name: 'Liquid Frost',
    mood: 'adaptive',
    src: '/src/assets/images/wallpaper_liquid_frost_1798818432660.jpg',
    description: 'Cool architectural ice ribbons that let translucent icons breathe.',
    fallbackGradient: 'linear-gradient(155deg, #5d6f80 0%, #9ab0c4 45%, #2b3847 100%)',
    accentSwatch: '#64748b',
  },
  {
    id: 'alpine-amber',
    name: 'Alpine Dawn',
    mood: 'light',
    src: '/src/assets/images/wallpaper_alpine_amber_1798818432924.jpg',
    description: 'Sunlit frosted arcs transitioning from warm titanium to horizon blue.',
    fallbackGradient: 'linear-gradient(180deg, #98a2ab 0%, #e6d7bd 52%, #7ba3c4 100%)',
    accentSwatch: '#0284c7',
  },
  {
    id: 'emerald-mist',
    name: 'Jade Smoked Glass',
    mood: 'dark',
    src: '/src/assets/images/wallpaper_emerald_mist_1798818433661.jpg',
    description: 'Deep forest slate glass ribbons balanced for calm everyday contrast.',
    fallbackGradient: 'linear-gradient(155deg, #0a1412 0%, #1c3a32 50%, #09100e 100%)',
    accentSwatch: '#10b981',
  },
];

export const ICON_PACKS: {
  id: IconPackId;
  name: string;
  subtitle: string;
}[] = [
  {
    id: 'liquid-clear',
    name: 'Liquid Clear',
    subtitle: 'Translucent optical glass with color-matched glyphs',
  },
  {
    id: 'obsidian-glass',
    name: 'Obsidian Dark',
    subtitle: 'Smoked dark tiles tuned for low-glare night use',
  },
  {
    id: 'frosted-pearl',
    name: 'Frosted Pearl',
    subtitle: 'Bright satin glass finish with crisp slate symbols',
  },
  {
    id: 'chromatic-tint',
    name: 'Chromatic Tint',
    subtitle: 'Unified hue wash across every masked app icon',
  },
  {
    id: 'outline-glass',
    name: 'Pure Outline',
    subtitle: 'Minimal glass rim frame with hairline glyphs',
  },
];

export const MASK_SHAPES: {
  id: IconMaskShape;
  name: string;
  defaultRadius: number;
}[] = [
  { id: 'squircle', name: 'Squircle', defaultRadius: 28 },
  { id: 'rounded', name: 'Rounded', defaultRadius: 20 },
  { id: 'superellipse', name: 'Superellipse', defaultRadius: 34 },
  { id: 'circle', name: 'Circle', defaultRadius: 50 },
  { id: 'teardrop', name: 'Teardrop', defaultRadius: 28 },
];

export const GRID_LAYOUTS: {
  id: GridLayoutId;
  name: string;
  cols: number;
  rows: number;
  note: string;
}[] = [
  { id: '4x5', name: '4 × 5', cols: 4, rows: 5, note: 'Spacious iOS rhythm' },
  { id: '4x6', name: '4 × 6', cols: 4, rows: 6, note: 'Best for 6.53" FHD+' },
  { id: '5x6', name: '5 × 6', cols: 5, rows: 6, note: 'High-density layout' },
];

export const ANIMATION_PROFILES: {
  id: AnimationProfileId;
  name: string;
  durationMs: number;
  adbScale: 0.5 | 0.75 | 1.0;
  note: string;
}[] = [
  {
    id: 'redmi-balanced',
    name: 'Redmi 9 Prime Balanced',
    durationMs: 240,
    adbScale: 0.75,
    note: 'Smooth spring settle tuned for 60Hz Helio G80.',
  },
  {
    id: 'silky',
    name: 'Silky Fluid',
    durationMs: 360,
    adbScale: 1.0,
    note: 'Full elastic glass transitions and parallax drift.',
  },
  {
    id: 'snappy',
    name: 'Snappy 0.5x',
    durationMs: 145,
    adbScale: 0.5,
    note: 'Fast app open feel with minimal frame latency.',
  },
  {
    id: 'battery',
    name: 'Light Motion',
    durationMs: 100,
    adbScale: 0.5,
    note: 'Reduces compositor overhead to preserve battery.',
  },
];

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  {
    id: 'w-clock',
    type: 'clock-glass',
    title: 'Glass Clock',
    description: 'Large tabular clock with date and Redmi 9 Prime profile label.',
    enabled: true,
    size: '4x2',
    page: 0,
    order: 0,
  },
  {
    id: 'w-weather',
    type: 'weather',
    title: 'Weather',
    description: 'Minimal forecast tile with frosted temperature readout.',
    enabled: true,
    size: '2x2',
    page: 0,
    order: 1,
  },
  {
    id: 'w-perf',
    type: 'device-perf',
    title: 'Helio G80 Tuner',
    description: 'Quick view of DPI, animation scale, and blur mode.',
    enabled: true,
    size: '2x2',
    page: 0,
    order: 2,
  },
  {
    id: 'w-music',
    type: 'music',
    title: 'Now Playing',
    description: 'Liquid glass audio player with interactive play/skip controls.',
    enabled: false,
    size: '4x1',
    page: 0,
    order: 3,
  },
  {
    id: 'w-calendar',
    type: 'calendar',
    title: 'Up Next',
    description: 'Today’s schedule card in matching translucent glass.',
    enabled: false,
    size: '2x2',
    page: 1,
    order: 4,
  },
  {
    id: 'w-toggles',
    type: 'quick-toggles',
    title: 'Quick Switches',
    description: 'One-tap Wi-Fi, Bluetooth, Dark Mode, and Refresh controls.',
    enabled: true,
    size: '4x1',
    page: 1,
    order: 5,
  },
];

export const DEFAULT_APPS: LauncherAppItem[] = [
  // Dock
  { id: 'app-phone', packageName: 'com.android.dialer', label: 'Phone', glyph: 'phone', accentColor: '#22c55e', page: 0, isDock: true },
  { id: 'app-messages', packageName: 'com.google.android.apps.messaging', label: 'Messages', glyph: 'messages', accentColor: '#10b981', page: 0, isDock: true, notificationCount: 2 },
  { id: 'app-browser', packageName: 'com.android.chrome', label: 'Browser', glyph: 'safari', accentColor: '#0ea5e9', page: 0, isDock: true },
  { id: 'app-camera', packageName: 'com.android.camera', label: 'Camera', glyph: 'camera', accentColor: '#64748b', page: 0, isDock: true },
  { id: 'app-music', packageName: 'com.apple.android.music', label: 'Music', glyph: 'music', accentColor: '#f43f5e', page: 0, isDock: true },

  // Page 1
  { id: 'app-photos', packageName: 'com.google.android.apps.photos', label: 'Photos', glyph: 'photos', accentColor: '#f59e0b', page: 0 },
  { id: 'app-maps', packageName: 'com.google.android.apps.maps', label: 'Maps', glyph: 'maps', accentColor: '#14b8a6', page: 0 },
  { id: 'app-clock', packageName: 'com.android.deskclock', label: 'Clock', glyph: 'clock', accentColor: '#f97316', page: 0 },
  { id: 'app-weather', packageName: 'com.miui.weather2', label: 'Weather', glyph: 'weather', accentColor: '#38bdf8', page: 0 },
  { id: 'app-calendar', packageName: 'com.google.android.calendar', label: 'Calendar', glyph: 'calendar', accentColor: '#ef4444', page: 0 },
  { id: 'app-notes', packageName: 'com.miui.notes', label: 'Notes', glyph: 'notes', accentColor: '#eab308', page: 0 },
  { id: 'app-files', packageName: 'com.mi.android.globalFileexplorer', label: 'Files', glyph: 'files', accentColor: '#3b82f6', page: 0 },
  { id: 'app-settings', packageName: 'com.android.settings', label: 'Settings', glyph: 'settings', accentColor: '#94a3b8', page: 0, notificationCount: 1 },

  // Page 2
  { id: 'app-mail', packageName: 'com.google.android.gm', label: 'Mail', glyph: 'mail', accentColor: '#0284c7', page: 1, notificationCount: 4 },
  { id: 'app-calc', packageName: 'com.miui.calculator', label: 'Calculator', glyph: 'calculator', accentColor: '#f97316', page: 1 },
  { id: 'app-store', packageName: 'com.android.vending', label: 'Store', glyph: 'store', accentColor: '#06b6d4', page: 1 },
  { id: 'app-wallet', packageName: 'com.google.android.apps.walletnfcrel', label: 'Wallet', glyph: 'wallet', accentColor: '#6366f1', page: 1 },
  { id: 'app-compass', packageName: 'com.miui.compass', label: 'Compass', glyph: 'compass', accentColor: '#ef4444', page: 1 },
  { id: 'app-shizuku', packageName: 'moe.shizuku.privileged.api', label: 'Shizuku', glyph: 'shield', accentColor: '#0ea5e9', page: 1 },
  { id: 'app-video', packageName: 'com.google.android.youtube', label: 'Video', glyph: 'play', accentColor: '#e11d48', page: 1 },
];

export const DEFAULT_STATE: LauncherState = {
  darkMode: true,
  previewDarkOverride: 'sync',
  wallpaperId: 'obsidian-tide',
  wallpaperDim: 14,
  wallpaperParallax: true,
  iconPack: 'liquid-clear',
  maskShape: 'squircle',
  cornerRadius: 28,
  iconScale: 100,
  showLabels: true,
  showBadges: true,
  glassOpacity: 44,
  glassBlur: 18,
  specularIntensity: 70,
  globalTintHue: 204,
  gridLayout: '4x6',
  dockCount: 4,
  dockShowGlassBar: true,
  animationProfile: 'redmi-balanced',
  widgets: DEFAULT_WIDGETS,
  apps: DEFAULT_APPS,
  shizuku: {
    targetPackage: 'app.liquios.launcher',
    setDefaultLauncher: true,
    animationScale: 0.75,
    dpiOverride: 400,
    forceGpuComposition: true,
    disableHeavySystemBlur: true,
    pinLauncherMemory: true,
    trimMiuiBackgroundApps: false,
    gestureBarHidden: true,
    immersiveStatusTint: true,
    iconOverlayMaskPackage: true,
    refreshLock60Hz: true,
  },
  lockScreen: {
    enabled: true,
    pin: '2700',
    showNotifications: true,
    lockOnLoad: true,
  },
  customCommands: [],
};

export const QUICK_LOOK_PRESETS: {
  id: string;
  name: string;
  summary: string;
  patch: Partial<LauncherState>;
}[] = [
  {
    id: 'ios27-clear',
    name: 'iOS 27 Liquid Glass',
    summary: 'Clear optical glass icons over Obsidian Tide.',
    patch: {
      wallpaperId: 'obsidian-tide',
      iconPack: 'liquid-clear',
      maskShape: 'squircle',
      cornerRadius: 28,
      glassOpacity: 42,
      glassBlur: 20,
      specularIntensity: 76,
      previewDarkOverride: 'dark',
    },
  },
  {
    id: 'alpine-day',
    name: 'Daylight Pearl',
    summary: 'Frosted pearl icons on bright Alpine Dawn.',
    patch: {
      wallpaperId: 'alpine-amber',
      iconPack: 'frosted-pearl',
      maskShape: 'squircle',
      cornerRadius: 27,
      glassOpacity: 62,
      glassBlur: 16,
      specularIntensity: 68,
      previewDarkOverride: 'light',
    },
  },
  {
    id: 'helio-fast',
    name: 'Redmi 9 Prime Smooth',
    summary: 'Lightweight blur and 0.5× motion for zero stutter.',
    patch: {
      wallpaperId: 'emerald-mist',
      iconPack: 'obsidian-glass',
      maskShape: 'rounded',
      cornerRadius: 22,
      glassOpacity: 58,
      glassBlur: 8,
      specularIntensity: 48,
      animationProfile: 'snappy',
      gridLayout: '4x6',
      previewDarkOverride: 'dark',
    },
  },
];

export function getShapeBorderRadius(shape: IconMaskShape, cornerRadius: number): string {
  switch (shape) {
    case 'circle':
      return '9999px';
    case 'teardrop':
      return `${cornerRadius}% ${cornerRadius}% 10% ${cornerRadius}%`;
    case 'rounded':
      return `${Math.min(cornerRadius, 24)}%`;
    case 'superellipse':
      return `${Math.max(cornerRadius, 30)}%`;
    case 'squircle':
    default:
      return `${cornerRadius}%`;
  }
}
