import {
  Calculator,
  Calendar,
  Camera,
  Clock,
  CloudSun,
  Compass,
  FolderOpen,
  Globe,
  Image,
  Mail,
  Map,
  MessageCircle,
  Music,
  NotebookPen,
  Phone,
  Play,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import type {
  AppGlyphKey,
  IconMaskShape,
  IconPackId,
  LauncherAppItem,
} from '../types/launcher';
import { getShapeBorderRadius } from '../data/presets';

const GLYPH_MAP: Record<AppGlyphKey, typeof Phone> = {
  phone: Phone,
  messages: MessageCircle,
  safari: Globe,
  camera: Camera,
  photos: Image,
  music: Music,
  maps: Map,
  clock: Clock,
  weather: CloudSun,
  calendar: Calendar,
  notes: NotebookPen,
  settings: Settings,
  files: FolderOpen,
  mail: Mail,
  calculator: Calculator,
  store: ShoppingBag,
  wallet: Wallet,
  compass: Compass,
  shield: ShieldCheck,
  play: Play,
};

interface AppGlyphTileProps {
  app: LauncherAppItem;
  iconPack: IconPackId;
  maskShape: IconMaskShape;
  cornerRadius: number;
  iconScale: number;
  glassOpacity: number;
  glassBlur: number;
  specularIntensity: number;
  globalTintHue: number;
  previewIsDark: boolean;
  showBadge?: boolean;
  sizePx?: number;
}

export function AppGlyphTile({
  app,
  iconPack,
  maskShape,
  cornerRadius,
  iconScale,
  glassOpacity,
  glassBlur,
  specularIntensity,
  globalTintHue,
  previewIsDark,
  showBadge = true,
  sizePx = 54,
}: AppGlyphTileProps) {
  const Icon = GLYPH_MAP[app.glyph] ?? Settings;
  const effectiveMask =
    app.customMask && app.customMask !== 'inherit' ? app.customMask : maskShape;
  const radius = getShapeBorderRadius(effectiveMask, cornerRadius);
  const effectiveAccent = app.customTint || app.accentColor;

  const opacity = Math.max(0.14, Math.min(0.92, glassOpacity / 100));
  const rim = Math.max(0.08, Math.min(0.85, specularIntensity / 100));
  const blur = Math.max(0, glassBlur);
  const glyphSize = Math.round(sizePx * 0.44);

  let background = '';
  let border = '';
  let iconColor = '#ffffff';
  let shadow = '';

  switch (iconPack) {
    case 'obsidian-glass':
      background = `linear-gradient(155deg, rgba(24, 28, 36, ${Math.min(0.92, opacity + 0.34)}) 0%, rgba(11, 14, 20, ${Math.min(0.96, opacity + 0.42)}) 100%)`;
      border = `1px solid rgba(255, 255, 255, ${0.14 + rim * 0.22})`;
      iconColor = effectiveAccent;
      shadow = '0 10px 22px -8px rgba(0, 0, 0, 0.55)';
      break;
    case 'frosted-pearl':
      background = `linear-gradient(155deg, rgba(255, 255, 255, ${Math.min(0.94, opacity + 0.32)}) 0%, rgba(235, 241, 248, ${Math.min(0.9, opacity + 0.22)}) 100%)`;
      border = `1px solid rgba(255, 255, 255, ${0.55 + rim * 0.3})`;
      iconColor = previewIsDark ? '#0f172a' : '#1e293b';
      shadow = '0 10px 20px -10px rgba(15, 23, 42, 0.28)';
      break;
    case 'chromatic-tint':
      background = `linear-gradient(145deg, hsla(${globalTintHue}, 72%, 64%, ${Math.min(0.85, opacity + 0.14)}) 0%, hsla(${(globalTintHue + 18) % 360}, 62%, 34%, ${Math.min(0.88, opacity + 0.22)}) 100%)`;
      border = `1px solid rgba(255, 255, 255, ${0.28 + rim * 0.32})`;
      iconColor = '#f8fafc';
      shadow = `0 10px 22px -8px hsla(${globalTintHue}, 65%, 24%, 0.42)`;
      break;
    case 'outline-glass':
      background = previewIsDark
        ? `rgba(15, 23, 42, ${opacity * 0.46})`
        : `rgba(255, 255, 255, ${opacity * 0.44})`;
      border = `1.5px solid ${previewIsDark ? `rgba(255,255,255,${0.32 + rim * 0.38})` : `rgba(15,23,42,${0.2 + rim * 0.28})`}`;
      iconColor = previewIsDark ? '#f8fafc' : '#0f172a';
      shadow = '0 6px 14px -8px rgba(0, 0, 0, 0.26)';
      break;
    case 'liquid-clear':
    default:
      background = previewIsDark
        ? `linear-gradient(145deg, rgba(255, 255, 255, ${0.14 + opacity * 0.22}) 0%, rgba(255, 255, 255, ${0.05 + opacity * 0.08}) 100%)`
        : `linear-gradient(145deg, rgba(255, 255, 255, ${0.42 + opacity * 0.36}) 0%, rgba(241, 245, 249, ${0.22 + opacity * 0.28}) 100%)`;
      border = previewIsDark
        ? `1px solid rgba(255, 255, 255, ${0.2 + rim * 0.32})`
        : `1px solid rgba(255, 255, 255, ${0.48 + rim * 0.35})`;
      iconColor = previewIsDark ? '#ffffff' : '#0f172a';
      shadow = previewIsDark
        ? '0 10px 24px -10px rgba(0, 0, 0, 0.52)'
        : '0 8px 20px -10px rgba(15, 23, 42, 0.24)';
      break;
  }

  const tileStyle: CSSProperties = {
    width: `${sizePx}px`,
    height: `${sizePx}px`,
    borderRadius: radius,
    background,
    border,
    boxShadow: shadow,
    backdropFilter: `blur(${blur}px) saturate(165%)`,
    WebkitBackdropFilter: `blur(${blur}px) saturate(165%)`,
    transform: `scale(${iconScale / 100})`,
    ['--rim-opacity' as string]: String(rim * 0.65),
    ['--spec-top' as string]: String(Math.min(0.9, rim * 0.92)),
  };

  const showColorCore = iconPack === 'liquid-clear' && !app.customTint;

  return (
    <div className="relative inline-flex items-center justify-center">
      <div
        className={`liquid-glass-surface flex items-center justify-center transition-transform duration-150 ${
          effectiveMask === 'superellipse' ? 'mask-superellipse' : ''
        }`}
        style={tileStyle}
      >
        {showColorCore && (
          <span
            aria-hidden="true"
            className="absolute inset-[18%] rounded-full opacity-35 blur-md pointer-events-none"
            style={{ backgroundColor: effectiveAccent }}
          />
        )}
        <Icon
          size={glyphSize}
          strokeWidth={iconPack === 'outline-glass' ? 1.7 : 1.95}
          style={{
            color:
              iconPack === 'liquid-clear' && previewIsDark
                ? '#f8fafc'
                : iconColor,
            filter:
              iconPack === 'liquid-clear'
                ? 'drop-shadow(0 1px 4px rgba(0,0,0,0.2))'
                : undefined,
          }}
          className="relative z-10"
        />
        {iconPack === 'liquid-clear' && (
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 w-3.5 h-[2px] rounded-full opacity-80"
            style={{ backgroundColor: effectiveAccent }}
          />
        )}
      </div>

      {showBadge && app.notificationCount && app.notificationCount > 0 && (
        <span
          className="absolute -top-1 -right-1 z-20 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold leading-none flex items-center justify-center shadow-sm tabular-nums ring-1 ring-white/40"
          aria-label={`${app.notificationCount} notifications`}
        >
          {app.notificationCount}
        </span>
      )}
    </div>
  );
}
