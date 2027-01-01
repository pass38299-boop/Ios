import { Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import { MASK_SHAPES } from '../data/presets';
import type {
  IconMaskShape,
  LauncherAppItem,
  LauncherState,
} from '../types/launcher';
import { AppGlyphTile } from './AppGlyphIcon';

const TINT_SWATCHES = [
  { label: 'Default', value: '' },
  { label: 'Sky', value: '#38bdf8' },
  { label: 'Emerald', value: '#34d399' },
  { label: 'Amber', value: '#fbbf24' },
  { label: 'Rose', value: '#fb7185' },
  { label: 'Indigo', value: '#818cf8' },
  { label: 'Slate', value: '#cbd5e1' },
];

interface IconEditorModalProps {
  app: LauncherAppItem;
  state: LauncherState;
  previewIsDark: boolean;
  onUpdate: (appId: string, patch: Partial<LauncherAppItem>) => void;
  onClose: () => void;
}

export function IconEditorModal({
  app,
  state,
  previewIsDark,
  onUpdate,
  onClose,
}: IconEditorModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="icon-editor-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="icon-editor-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Customize Icon
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
              {app.packageName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Live optical preview strip */}
          <div className="rounded-xl p-5 bg-slate-900 dark:bg-slate-950 flex items-center justify-center gap-6">
            <AppGlyphTile
              app={app}
              iconPack={state.iconPack}
              maskShape={state.maskShape}
              cornerRadius={state.cornerRadius}
              iconScale={105}
              glassOpacity={state.glassOpacity}
              glassBlur={state.glassBlur}
              specularIntensity={state.specularIntensity}
              globalTintHue={state.globalTintHue}
              previewIsDark={previewIsDark}
              showBadge={false}
              sizePx={72}
            />
            <div className="text-left">
              <div className="text-sm font-semibold text-white">
                {app.label || 'Untitled'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {app.customMask && app.customMask !== 'inherit'
                  ? `Mask: ${app.customMask}`
                  : `Inherits ${state.maskShape}`}
              </div>
            </div>
          </div>

          {/* Label */}
          <div>
            <label
              htmlFor="app-label-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              App Label
            </label>
            <input
              id="app-label-input"
              type="text"
              value={app.label}
              onChange={(e) => onUpdate(app.id, { label: e.target.value })}
              className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>

          {/* Per-app Mask Override */}
          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Mask Shape Override
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onUpdate(app.id, { customMask: 'inherit' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  !app.customMask || app.customMask === 'inherit'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Global
              </button>
              {MASK_SHAPES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdate(app.id, { customMask: m.id as IconMaskShape })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    app.customMask === m.id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          {/* Glyph Accent Tint */}
          <div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Accent Tint
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {TINT_SWATCHES.map((swatch) => {
                const selected = (app.customTint || '') === swatch.value;
                return (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() => onUpdate(app.id, { customTint: swatch.value })}
                    title={swatch.label}
                    className={`h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      selected
                        ? 'border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{
                        backgroundColor: swatch.value || app.accentColor,
                      }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Placement & visibility */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onUpdate(app.id, { hidden: !app.hidden })}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {app.hidden ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{app.hidden ? 'Show on home' : 'Hide from home'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdate(app.id, { customMask: 'inherit', customTint: '' })
              }
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset icon</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
