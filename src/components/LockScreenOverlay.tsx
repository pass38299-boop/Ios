import {
  Camera,
  Delete,
  Flashlight,
  Lock,
  LockOpen,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { LockScreenConfig } from '../types/launcher';

interface LockScreenOverlayProps {
  config: LockScreenConfig;
  nowTime: Date;
  glassBlur: number;
  previewIsDark: boolean;
  onStartUnlock?: () => void;
  onUnlock: () => void;
  onOpenShizuku: () => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

const KEY_LETTERS: Record<string, string> = {
  '2': 'ABC',
  '3': 'DEF',
  '4': 'GHI',
  '5': 'JKL',
  '6': 'MNO',
  '7': 'PQRS',
  '8': 'TUV',
  '9': 'WXYZ',
};

export function LockScreenOverlay({
  config,
  nowTime,
  glassBlur,
  previewIsDark,
  onStartUnlock,
  onUnlock,
  onOpenShizuku,
}: LockScreenOverlayProps) {
  const [stage, setStage] = useState<'lock' | 'pin' | 'unlocking'>('lock');
  const [entered, setEntered] = useState('');
  const [shake, setShake] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraHint, setCameraHint] = useState(false);

  const targetPin = /^\d{4,6}$/.test(config.pin) ? config.pin : '2700';

  const hours = nowTime.getHours().toString().padStart(2, '0');
  const minutes = nowTime.getMinutes().toString().padStart(2, '0');
  const dateLabel = nowTime.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const handleDigit = useCallback(
    (digit: string) => {
      if (stage !== 'pin' || entered.length >= targetPin.length) return;
      const next = entered + digit;
      setEntered(next);

      if (next.length === targetPin.length) {
        if (next === targetPin) {
          setStage('unlocking');
          onStartUnlock?.();
          window.setTimeout(() => {
            onUnlock();
          }, 380);
        } else {
          setAttempts((a) => a + 1);
          setShake(true);
          window.setTimeout(() => {
            setShake(false);
            setEntered('');
          }, 420);
        }
      }
    },
    [entered, onStartUnlock, onUnlock, stage, targetPin]
  );

  const handleDelete = useCallback(() => {
    if (stage !== 'pin') return;
    setEntered((prev) => prev.slice(0, -1));
  }, [stage]);

  // Allow keyboard PIN entry when keypad is open
  useEffect(() => {
    if (stage !== 'pin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape') {
        setStage('lock');
        setEntered('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDelete, handleDigit, stage]);

  const blurPx = Math.max(10, Math.min(26, glassBlur + 6));

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col justify-between transition-[transform,opacity,filter] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        stage === 'unlocking'
          ? 'opacity-0 -translate-y-8 scale-[1.06] pointer-events-none'
          : 'opacity-100 translate-y-0 scale-100'
      }`}
      style={{
        backdropFilter:
          stage === 'pin' ? `blur(${blurPx}px) saturate(165%)` : 'blur(2px)',
        WebkitBackdropFilter:
          stage === 'pin' ? `blur(${blurPx}px) saturate(165%)` : 'blur(2px)',
        background:
          stage === 'pin'
            ? 'rgba(8, 12, 20, 0.56)'
            : previewIsDark
            ? 'rgba(5, 8, 14, 0.22)'
            : 'rgba(15, 23, 42, 0.16)',
      }}
    >
      {/* Subtle simulated flashlight glow */}
      {torchOn && stage === 'lock' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-t from-amber-100/25 via-transparent to-transparent"
        />
      )}

      {/* Stage 1: iOS 27 Liquid Glass Lock Screen */}
      {stage === 'lock' && (
        <div
          className="flex-1 flex flex-col justify-between px-5 pt-11 pb-4 text-white"
          onClick={() => setStage('pin')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStage('pin');
            }
          }}
          aria-label="Open PIN unlock keypad"
        >
          {/* Top lock glyph + clock */}
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 opacity-90">
              <Lock size={17} />
            </div>
            <div className="text-[13px] font-medium text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              {dateLabel}
            </div>
            <div className="font-display text-[68px] leading-[0.95] font-semibold tracking-tight tabular-nums mt-1 text-white/95 drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              {hours}:{minutes}
            </div>
          </div>

          {/* Glass Notification Preview */}
          <div className="mt-auto mb-6 space-y-2">
            {config.showNotifications && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setStage('pin');
                  onOpenShizuku();
                }}
                className="liquid-glass-surface rounded-[20px] p-3 bg-white/16 border border-white/22 backdrop-blur-xl shadow-lg flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-sky-500/85 flex items-center justify-center shrink-0">
                  <ShieldCheck size={17} className="text-white" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      LiquiOS Shizuku
                    </span>
                    <span className="text-[10px] text-white/70">now</span>
                  </div>
                  <p className="text-[11px] text-white/80 truncate mt-0.5">
                    Redmi 9 Prime profile ready to flash
                  </p>
                </div>
              </div>
            )}

            {cameraHint && (
              <div className="text-center text-[11px] text-white/85 bg-black/35 backdrop-blur-md rounded-xl py-1.5 px-3">
                Camera shortcut triggered
              </div>
            )}
          </div>

          {/* Bottom quick actions + Swipe up home indicator */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTorchOn((v) => !v);
                }}
                aria-label="Toggle flashlight"
                className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all cursor-pointer backdrop-blur-xl ${
                  torchOn
                    ? 'bg-white text-slate-900 border-white shadow-lg'
                    : 'bg-black/30 text-white border-white/20 hover:bg-black/45'
                }`}
              >
                <Flashlight size={18} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStage('pin');
                }}
                className="text-[11px] font-medium text-white/85 tracking-wide hover:text-white cursor-pointer"
              >
                Tap to enter PIN
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCameraHint(true);
                  window.setTimeout(() => setCameraHint(false), 1800);
                }}
                aria-label="Camera shortcut"
                className="w-11 h-11 rounded-full bg-black/30 text-white border border-white/20 hover:bg-black/45 flex items-center justify-center backdrop-blur-xl transition-all cursor-pointer"
              >
                <Camera size={18} />
              </button>
            </div>

            <div className="flex justify-center pt-1">
              <span className="w-28 h-1 rounded-full bg-white/85" />
            </div>
          </div>
        </div>
      )}

      {/* Stage 2: iOS Liquid Glass PIN Keypad */}
      {(stage === 'pin' || stage === 'unlocking') && (
        <div className="animate-lock-reveal flex-1 flex flex-col justify-between px-6 pt-12 pb-6 text-white">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-3 flex items-center justify-center">
              {stage === 'unlocking' && (
                <span
                  aria-hidden="true"
                  className="animate-unlock-ring absolute inset-0 rounded-full border border-emerald-300/80 pointer-events-none"
                />
              )}
              <div
                className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                  stage === 'unlocking'
                    ? 'animate-unlock-pop bg-emerald-400/20 border-emerald-300/70'
                    : 'bg-white/12 border-white/20'
                }`}
              >
                {stage === 'unlocking' ? (
                  <LockOpen size={17} className="text-emerald-200" />
                ) : (
                  <Lock size={16} className="text-white" />
                )}
              </div>
            </div>
            <div className="text-[15px] font-semibold tracking-tight">
              {stage === 'unlocking' ? 'Unlocked' : 'Enter Passcode'}
            </div>

            {/* PIN Dots */}
            <div
              className={`flex items-center gap-3.5 mt-4 ${
                shake ? 'animate-pin-shake' : ''
              }`}
              aria-label={`${entered.length} of ${targetPin.length} digits entered`}
            >
              {Array.from({ length: targetPin.length }).map((_, i) => {
                const filled = i < entered.length;
                return (
                  <span
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full border transition-all duration-150 ${
                      stage === 'unlocking'
                        ? 'bg-emerald-300 border-emerald-300 scale-110'
                        : filled
                        ? 'bg-white border-white scale-110'
                        : 'bg-transparent border-white/75'
                    }`}
                  />
                );
              })}
            </div>

            <div className="h-5 mt-2.5 text-[11px] text-white/75">
              {shake
                ? 'Incorrect PIN — try again'
                : attempts >= 1
                ? `Current demo PIN: ${targetPin}`
                : 'Enter your LiquiOS passcode'}
            </div>
          </div>

          {/* Numeric Keypad */}
          <div className="space-y-3 my-auto pt-2">
            {KEYPAD_ROWS.map((row) => (
              <div key={row.join('')} className="grid grid-cols-3 gap-3 justify-items-center">
                {row.map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    className="liquid-glass-surface w-[66px] h-[66px] rounded-full bg-white/15 hover:bg-white/25 active:bg-white/40 active:scale-95 border border-white/22 backdrop-blur-xl flex flex-col items-center justify-center transition-all cursor-pointer"
                  >
                    <span className="font-display text-2xl font-medium leading-none tabular-nums">
                      {digit}
                    </span>
                    {KEY_LETTERS[digit] && (
                      <span className="text-[8px] tracking-[0.18em] text-white/70 mt-0.5 font-medium">
                        {KEY_LETTERS[digit]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}

            <div className="grid grid-cols-3 gap-3 justify-items-center items-center">
              <div className="w-[66px] h-[66px]" />
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="liquid-glass-surface w-[66px] h-[66px] rounded-full bg-white/15 hover:bg-white/25 active:bg-white/40 active:scale-95 border border-white/22 backdrop-blur-xl flex items-center justify-center transition-all cursor-pointer"
              >
                <span className="font-display text-2xl font-medium leading-none tabular-nums">
                  0
                </span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={entered.length === 0}
                aria-label="Delete digit"
                className="w-[66px] h-[66px] rounded-full flex items-center justify-center text-white/85 hover:text-white active:scale-90 disabled:opacity-30 transition-all cursor-pointer"
              >
                <Delete size={22} />
              </button>
            </div>
          </div>

          {/* Bottom Cancel row */}
          <div className="flex items-center justify-between px-4 text-xs font-medium text-white/85">
            <span className="tabular-nums text-[11px] text-white/60">
              PIN: {targetPin}
            </span>
            <button
              type="button"
              onClick={() => {
                setStage('lock');
                setEntered('');
                setShake(false);
              }}
              className="hover:text-white transition-colors cursor-pointer py-1 px-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
