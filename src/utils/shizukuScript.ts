import type { LauncherState } from '../types/launcher';
import { ANIMATION_PROFILES, GRID_LAYOUTS } from '../data/presets';

export function buildShizukuScript(state: LauncherState): string {
  const { shizuku } = state;
  const grid = GRID_LAYOUTS.find((g) => g.id === state.gridLayout) ?? GRID_LAYOUTS[1];
  const anim = ANIMATION_PROFILES.find((a) => a.id === state.animationProfile) ?? ANIMATION_PROFILES[0];
  const activeScale = shizuku.animationScale ?? anim.adbScale;

  const lines: string[] = [
    '#!/system/bin/sh',
    '# LiquiOS Non-Root Shizuku Configuration Script',
    '# Target device: Xiaomi Redmi 9 Prime (lancelot · Helio G80 · 1080x2340 IPS 60Hz)',
    '# Run inside Termux/rish (Shizuku shell) or via adb shell — NO ROOT REQUIRED',
    '',
    'set -e',
    '',
    'echo "[1/6] Verifying shell privilege (uid 2000 = ADB/Shizuku)..."',
    'id',
    '',
    'echo "[2/6] Applying smooth animation scales for Redmi 9 Prime..."',
    `settings put global window_animation_scale ${activeScale.toFixed(2)}`,
    `settings put global transition_animation_scale ${activeScale.toFixed(2)}`,
    `settings put global animator_duration_scale ${activeScale.toFixed(2)}`,
  ];

  if (shizuku.dpiOverride !== 440) {
    lines.push(
      '',
      `echo "[3/6] Setting display density to ${shizuku.dpiOverride} dpi (stock: 440)..."`,
      `wm density ${shizuku.dpiOverride}`,
      '# To restore stock DPI anytime: wm density reset'
    );
  } else {
    lines.push('', 'echo "[3/6] Keeping stock Redmi 9 Prime display density (440 dpi)."');
  }

  if (shizuku.disableHeavySystemBlur) {
    lines.push(
      '',
      'echo "[4/6] Enabling lightweight window blur for steady 60Hz Helio G80 framing..."',
      'settings put global disable_window_blurs 1'
    );
  } else {
    lines.push(
      '',
      'echo "[4/6] Allowing full system window blur..."',
      'settings put global disable_window_blurs 0'
    );
  }

  if (shizuku.forceGpuComposition) {
    lines.push(
      'setprop debug.sf.disable_backpressure 1',
      'setprop debug.hwui.renderer skiagl'
    );
  }

  if (shizuku.refreshLock60Hz) {
    lines.push(
      'settings put system min_refresh_rate 60.0',
      'settings put system peak_refresh_rate 60.0'
    );
  }

  if (shizuku.gestureBarHidden) {
    lines.push(
      'settings put global hide_gesture_line 1'
    );
  }

  if (shizuku.immersiveStatusTint) {
    lines.push(
      `settings put secure ui_night_mode ${state.previewDarkOverride === 'light' ? 1 : 2}`
    );
  }

  lines.push('', 'echo "[5/6] Writing LiquiOS launcher grid & icon mask preferences..."');
  lines.push(
    `settings put global liquios_grid "${grid.cols}x${grid.rows}"`,
    `settings put global liquios_icon_pack "${state.iconPack}"`,
    `settings put global liquios_mask_shape "${state.maskShape}"`,
    `settings put global liquios_corner_radius ${state.cornerRadius}`,
    `settings put global liquios_glass_blur ${state.glassBlur}`,
    `settings put global liquios_glass_opacity ${state.glassOpacity}`,
    `settings put global liquios_specular ${state.specularIntensity}`
  );

  if (shizuku.iconOverlayMaskPackage) {
    lines.push(
      '# Apply icon shape overlay mask without root (requires matching RRO overlay installed):',
      `# cmd overlay enable --user 0 app.liquios.mask.${state.maskShape}`
    );
  }

  if (shizuku.setDefaultLauncher) {
    lines.push(
      '',
      `echo "[6/6] Binding default home launcher (${shizuku.targetPackage})..."`,
      `# Uncomment once your APK implementing this package is installed:`,
      `# cmd package set-home-activity ${shizuku.targetPackage}/.MainActivity`
    );
  } else {
    lines.push('', 'echo "[6/6] Skipping default home reassignment."');
  }

  if (shizuku.pinLauncherMemory) {
    lines.push(
      '# Reduce background eviction for smoother return-to-home on 4GB RAM:',
      `cmd appops set ${shizuku.targetPackage} RUN_IN_BACKGROUND allow || true`,
      `dumpsys deviceidle whitelist +${shizuku.targetPackage} || true`
    );
  }

  if (shizuku.trimMiuiBackgroundApps) {
    lines.push(
      '',
      '# Optional safe non-root MIUI idle cleanup (does not uninstall system apps):',
      'am kill-all || true'
    );
  }

  if (state.customCommands.length > 0) {
    lines.push('', '# Custom flashed commands:');
    state.customCommands.forEach((cmd) => lines.push(cmd));
  }

  lines.push('', 'echo "Done. LiquiOS profile applied safely without root access."');
  return lines.join('\n');
}

export function buildOneLineAdb(state: LauncherState): string {
  const s = state.shizuku.animationScale.toFixed(2);
  const parts = [
    `settings put global window_animation_scale ${s}`,
    `settings put global transition_animation_scale ${s}`,
    `settings put global animator_duration_scale ${s}`,
    `settings put global disable_window_blurs ${state.shizuku.disableHeavySystemBlur ? 1 : 0}`,
  ];
  if (state.shizuku.dpiOverride !== 440) {
    parts.push(`wm density ${state.shizuku.dpiOverride}`);
  }
  return `adb shell "${parts.join(' && ')}"`;
}

export function buildRevertScript(): string {
  return [
    '#!/system/bin/sh',
    '# Restore Redmi 9 Prime stock system display and animation values',
    'settings put global window_animation_scale 1.0',
    'settings put global transition_animation_scale 1.0',
    'settings put global animator_duration_scale 1.0',
    'settings put global disable_window_blurs 0',
    'settings put global hide_gesture_line 0',
    'wm density reset',
    'echo "Restored stock Redmi 9 Prime defaults."',
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
