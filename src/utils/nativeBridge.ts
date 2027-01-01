export interface NativeShizukuStatus {
  isNative: boolean;
  shizukuInstalled: boolean;
  shizukuRunning: boolean;
  permissionGranted: boolean;
  isDefaultLauncher: boolean;
  packageName: string;
  deviceModel: string;
  androidVersion: string;
  sdkInt: number;
}

export interface NativeInstalledApp {
  packageName: string;
  label: string;
  isSystem: boolean;
  iconDataUrl?: string;
}

export interface NativeExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface NativeBatteryStatus {
  percent: number;
  charging: boolean;
}

interface RawShizukuBridge {
  getStatus: () => Promise<NativeShizukuStatus>;
  requestPermission: () => Promise<{ granted: boolean; reason?: string }>;
  openShizukuApp: () => Promise<{ opened: boolean }>;
  execCommand: (opts: { command: string }) => Promise<NativeExecResult>;
  getInstalledApps: () => Promise<{ apps: NativeInstalledApp[] }>;
  launchApp: (opts: { packageName: string }) => Promise<{ launched: boolean }>;
  openDefaultHomePicker: () => Promise<{ opened: boolean }>;
  openSystemSettings: (opts: { panel: string }) => Promise<{ opened: boolean }>;
  getBatteryStatus: () => Promise<NativeBatteryStatus>;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        ShizukuBridge?: RawShizukuBridge;
      };
    };
  }
}

export function getNativeBridge(): RawShizukuBridge | null {
  if (typeof window === 'undefined') return null;
  return window.Capacitor?.Plugins?.ShizukuBridge ?? null;
}

export function isNativeAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.Plugins?.ShizukuBridge
  );
}

export const FALLBACK_STATUS: NativeShizukuStatus = {
  isNative: false,
  shizukuInstalled: false,
  shizukuRunning: false,
  permissionGranted: false,
  isDefaultLauncher: false,
  packageName: 'app.liquios.launcher',
  deviceModel: 'Web Preview',
  androidVersion: 'Browser',
  sdkInt: 0,
};

export async function fetchNativeStatus(): Promise<NativeShizukuStatus> {
  const bridge = getNativeBridge();
  if (!bridge) return FALLBACK_STATUS;
  try {
    return await bridge.getStatus();
  } catch {
    return { ...FALLBACK_STATUS, isNative: true };
  }
}

export async function requestShizukuPermission(): Promise<{
  granted: boolean;
  reason?: string;
}> {
  const bridge = getNativeBridge();
  if (!bridge) {
    return { granted: false, reason: 'web_preview' };
  }
  return bridge.requestPermission();
}

export async function execShizukuCommand(command: string): Promise<NativeExecResult> {
  const bridge = getNativeBridge();
  if (!bridge) {
    throw new Error('Not running inside Android APK');
  }
  return bridge.execCommand({ command });
}

export async function loadInstalledAndroidApps(): Promise<NativeInstalledApp[]> {
  const bridge = getNativeBridge();
  if (!bridge) return [];
  const res = await bridge.getInstalledApps();
  return Array.isArray(res?.apps) ? res.apps : [];
}

export async function launchAndroidApp(packageName: string): Promise<void> {
  const bridge = getNativeBridge();
  if (!bridge) return;
  await bridge.launchApp({ packageName });
}

export async function openShizukuManager(): Promise<boolean> {
  const bridge = getNativeBridge();
  if (!bridge) return false;
  const res = await bridge.openShizukuApp();
  return Boolean(res?.opened);
}

export async function openHomeLauncherPicker(): Promise<void> {
  const bridge = getNativeBridge();
  if (!bridge) return;
  await bridge.openDefaultHomePicker();
}

export async function openAndroidSettings(
  panel: 'settings' | 'wifi' | 'bluetooth' | 'display' | 'developer'
): Promise<void> {
  const bridge = getNativeBridge();
  if (!bridge) return;
  await bridge.openSystemSettings({ panel });
}

export async function fetchAndroidBattery(): Promise<NativeBatteryStatus> {
  const bridge = getNativeBridge();
  if (!bridge) return { percent: -1, charging: false };
  try {
    return await bridge.getBatteryStatus();
  } catch {
    return { percent: -1, charging: false };
  }
}
