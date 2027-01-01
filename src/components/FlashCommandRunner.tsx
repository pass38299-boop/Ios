import {
  Check,
  Copy,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LauncherState } from '../types/launcher';
import {
  execShizukuCommand,
  type NativeShizukuStatus,
} from '../utils/nativeBridge';

interface LogEntry {
  id: string;
  kind: 'cmd' | 'ok' | 'info' | 'warn';
  text: string;
}

interface FlashCommandRunnerProps {
  state: LauncherState;
  shizukuScript: string;
  nativeStatus: NativeShizukuStatus;
  onRequestShizuku: () => Promise<void>;
  onPatch: (patch: Partial<LauncherState>) => void;
  onPatchShizuku: (patch: Partial<LauncherState['shizuku']>) => void;
  onAddCustomCommand: (cmd: string) => void;
  onClearCustomCommands: () => void;
}

const QUICK_FLASH_CMDS: { label: string; cmd: string }[] = [
  {
    label: '0.5× Motion',
    cmd: 'settings put global window_animation_scale 0.50',
  },
  {
    label: '400 dpi Crisp',
    cmd: 'wm density 400',
  },
  {
    label: 'Lite Blur (60Hz)',
    cmd: 'settings put global disable_window_blurs 1',
  },
  {
    label: 'Hide Gesture Bar',
    cmd: 'settings put global hide_gesture_line 1',
  },
  {
    label: 'Reset Stock DPI',
    cmd: 'wm density reset',
  },
];

export function FlashCommandRunner({
  state,
  shizukuScript,
  nativeStatus,
  onRequestShizuku,
  onPatch,
  onPatchShizuku,
  onAddCustomCommand,
  onClearCustomCommands,
}: FlashCommandRunnerProps) {
  const canRunReal = nativeStatus.isNative && nativeStatus.permissionGranted;
  const [commandInput, setCommandInput] = useState('');
  const [isFlashing, setIsFlashing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copiedLog, setCopiedLog] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      kind: 'info',
      text: canRunReal
        ? `LIVE Shizuku shell connected · ${nativeStatus.deviceModel} (no root)`
        : nativeStatus.isNative
        ? `Android APK detected · Grant Shizuku permission to run real shell commands`
        : 'Web preview mode · Dry-run previews live here; APK runs real Shizuku commands.',
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const announcedLiveRef = useRef(canRunReal);

  useEffect(() => {
    if (canRunReal && !announcedLiveRef.current) {
      announcedLiveRef.current = true;
      setLogs((prev) => [
        ...prev,
        {
          id: `live-${Date.now()}`,
          kind: 'ok',
          text: `✓ Shizuku connected on ${nativeStatus.deviceModel}. Commands now execute directly on device.`,
        },
      ]);
    }
  }, [canRunReal, nativeStatus.deviceModel]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const pushLog = (kind: LogEntry['kind'], text: string) => {
    setLogs((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, text },
    ]);
  };

  // Applies supported shell commands directly to the live simulator state
  const applyCommandToPreview = (raw: string): string => {
    const cmd = raw.trim();

    const scaleMatch = cmd.match(
      /settings put global (?:window_animation_scale|transition_animation_scale|animator_duration_scale)\s+(0\.5|0\.50|0\.75|1|1\.0|1\.00)/
    );
    if (scaleMatch) {
      const val = Number(scaleMatch[1]) as 0.5 | 0.75 | 1.0;
      onPatchShizuku({ animationScale: val });
      onPatch({
        animationProfile:
          val === 0.5 ? 'snappy' : val === 0.75 ? 'redmi-balanced' : 'silky',
      });
      return `Applied live animation scale → ${val.toFixed(2)}×`;
    }

    if (cmd === 'wm density reset') {
      onPatchShizuku({ dpiOverride: 440 });
      return 'Restored live display density → 440 dpi (stock)';
    }

    const dpiMatch = cmd.match(/^wm density\s+(\d{3})$/);
    if (dpiMatch) {
      const dpi = Math.max(360, Math.min(440, Number(dpiMatch[1])));
      onPatchShizuku({ dpiOverride: dpi });
      return `Applied live density override → ${dpi} dpi`;
    }

    const blurMatch = cmd.match(/disable_window_blurs\s+([01])/);
    if (blurMatch) {
      const disable = blurMatch[1] === '1';
      onPatchShizuku({ disableHeavySystemBlur: disable });
      onPatch({ glassBlur: disable ? 8 : 20 });
      return disable
        ? 'Enabled lite blur mode (glass blur → 8px) for 60Hz'
        : 'Enabled full blur mode (glass blur → 20px)';
    }

    const gestureMatch = cmd.match(/hide_gesture_line\s+([01])/);
    if (gestureMatch) {
      const hide = gestureMatch[1] === '1';
      onPatchShizuku({ gestureBarHidden: hide });
      return hide ? 'Hidden bottom gesture bar in preview' : 'Restored gesture bar in preview';
    }

    const nightMatch = cmd.match(/ui_night_mode\s+([12])/);
    if (nightMatch) {
      const isDark = nightMatch[1] === '2';
      onPatch({ previewDarkOverride: isDark ? 'dark' : 'light' });
      return `Switched phone preview theme → ${isDark ? 'Dark' : 'Light'}`;
    }

    if (cmd.startsWith('cmd package set-home-activity')) {
      return 'Queued default launcher binding (runs on physical device via rish/adb)';
    }

    if (cmd.startsWith('cmd overlay enable')) {
      return 'Queued RRO icon mask overlay command for Shizuku shell';
    }

    if (cmd === 'am kill-all' || cmd.startsWith('dumpsys') || cmd.startsWith('cmd appops')) {
      return 'Validated safe non-root Shizuku command';
    }

    return 'Queued command in your Shizuku script backup';
  };

  const handleRunSingle = async (raw: string, saveToScript = true) => {
    const cmd = raw.trim();
    if (!cmd) return;
    pushLog('cmd', `$ ${cmd}`);

    if (canRunReal) {
      try {
        const res = await execShizukuCommand(cmd);
        if (res.stdout) pushLog('ok', res.stdout);
        if (res.stderr) pushLog('warn', res.stderr);
        if (res.exitCode === 0) {
          applyCommandToPreview(cmd);
          pushLog('ok', '✓ Applied on device (exit 0)');
        } else {
          pushLog('warn', `Command exited with code ${res.exitCode}`);
        }
      } catch (err) {
        pushLog(
          'warn',
          err instanceof Error ? err.message : 'Shizuku command failed'
        );
      }
    } else {
      const result = applyCommandToPreview(cmd);
      pushLog('ok', `✓ [Preview] ${result}`);
    }

    if (saveToScript && !state.customCommands.includes(cmd)) {
      onAddCustomCommand(cmd);
    }
    setCommandInput('');
  };

  const handleFlashAll = async () => {
    if (isFlashing) return;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const executableLines = shizukuScript
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && !l.startsWith('echo ') && l !== 'set -e');

    setIsFlashing(true);
    setProgress(0);

    if (canRunReal) {
      pushLog('info', `Executing ${executableLines.length} REAL commands via Shizuku...`);
      for (let idx = 0; idx < executableLines.length; idx++) {
        const line = executableLines[idx];
        pushLog('cmd', `$ ${line}`);
        try {
          const res = await execShizukuCommand(line);
          if (res.stdout) pushLog('ok', res.stdout);
          if (res.stderr) pushLog('warn', res.stderr);
          if (res.exitCode === 0) {
            applyCommandToPreview(line);
          } else {
            pushLog('warn', `exit ${res.exitCode}`);
          }
        } catch (err) {
          pushLog(
            'warn',
            err instanceof Error ? err.message : 'Execution error'
          );
        }
        setProgress(Math.round(((idx + 1) / executableLines.length) * 100));
      }
      pushLog('ok', 'Done. Real Shizuku commands applied to your device!');
      setIsFlashing(false);
      return;
    }

    pushLog('info', `Previewing ${executableLines.length} non-root commands (dry-run)...`);
    executableLines.forEach((line, idx) => {
      const timer = window.setTimeout(() => {
        pushLog('cmd', `$ ${line}`);
        if (line === 'id') {
          pushLog('ok', '✓ uid=2000(shell) gid=2000(shell) [Preview]');
        } else {
          const note = applyCommandToPreview(line);
          pushLog('ok', `✓ ${note}`);
        }
        const pct = Math.round(((idx + 1) / executableLines.length) * 100);
        setProgress(pct);
        if (idx === executableLines.length - 1) {
          pushLog('ok', 'Done. Install the APK or download .sh to apply on device.');
          setIsFlashing(false);
        }
      }, 160 * (idx + 1));
      timersRef.current.push(timer);
    });
  };

  const handleClearConsole = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsFlashing(false);
    setProgress(0);
    setLogs([
      {
        id: `clr-${Date.now()}`,
        kind: 'info',
        text: 'Console cleared. Ready to flash commands.',
      },
    ]);
  };

  const handleCopyLogs = async () => {
    const text = logs.map((l) => l.text).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedLog(true);
    window.setTimeout(() => setCopiedLog(false), 1600);
  };

  return (
    <section className="space-y-3 pt-5 border-t border-slate-200/80 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-sky-600 dark:text-sky-400" />
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Flash Commands Inside App
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClearConsole}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Clear</span>
          </button>
          <button
            type="button"
            onClick={handleCopyLogs}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
          >
            {copiedLog ? <Check size={12} /> : <Copy size={12} />}
            <span>{copiedLog ? 'Copied log' : 'Copy log'}</span>
          </button>
          <button
            type="button"
            disabled={isFlashing}
            onClick={() => void handleFlashAll()}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
          >
            <Play size={12} className="fill-current" />
            <span>
              {isFlashing
                ? `Flashing ${progress}%`
                : canRunReal
                ? 'Apply via Shizuku'
                : 'Flash All'}
            </span>
          </button>
        </div>
      </div>

      {nativeStatus.isNative && !nativeStatus.permissionGranted && (
        <button
          type="button"
          onClick={() => void onRequestShizuku()}
          className="w-full px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-medium flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck size={15} />
            <span>Grant real Shizuku permission to execute on device</span>
          </span>
          <span className="underline font-semibold">Grant</span>
        </button>
      )}

      {/* Quick one-tap flash chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_FLASH_CMDS.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={isFlashing}
            onClick={() => handleRunSingle(item.cmd, false)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Console Output */}
      <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
        {progress > 0 && (
          <div className="h-1 w-full bg-slate-800">
            <div
              className="h-full bg-sky-500 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        <div
          ref={scrollRef}
          className="studio-scroll p-3.5 max-h-[210px] overflow-y-auto font-mono text-[11.5px] leading-relaxed space-y-1"
        >
          {logs.map((entry) => (
            <div
              key={entry.id}
              className={
                entry.kind === 'cmd'
                  ? 'text-sky-300'
                  : entry.kind === 'ok'
                  ? 'text-emerald-300'
                  : entry.kind === 'warn'
                  ? 'text-amber-300'
                  : 'text-slate-400'
              }
            >
              {entry.text}
            </div>
          ))}
        </div>

        {/* Custom command input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunSingle(commandInput, true);
          }}
          className="flex items-center gap-2 px-3 py-2 border-t border-slate-800 bg-slate-900/70"
        >
          <span className="text-sky-400 font-mono text-xs shrink-0">$</span>
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="wm density 392  or  settings put global disable_window_blurs 1"
            className="flex-1 min-w-0 bg-transparent text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1 rounded-md text-xs font-medium bg-white text-slate-900 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
          >
            Flash
          </button>
        </form>
      </div>

      {state.customCommands.length > 0 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            {state.customCommands.length} custom command
            {state.customCommands.length === 1 ? '' : 's'} appended to .sh script
          </span>
          <button
            type="button"
            onClick={onClearCustomCommands}
            className="text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Trash2 size={12} />
            <span>Remove custom</span>
          </button>
        </div>
      )}
    </section>
  );
}
