import React from 'react';
import { Check, X } from 'lucide-react';
import { appearanceOptions, type AppearanceMode } from './appearance';
import type { SystemId } from './systems';

interface AppearanceMenuProps {
  mode: AppearanceMode | null;
  activeSystemPreview: SystemId | null;
  selected: string;
  unavailable: Set<string>;
  onSelectMode: (mode: AppearanceMode) => void;
  onToggleSystemPreview: (id: SystemId) => void;
  onBlurSystemPreview?: (id: SystemId) => void;
  onSelectOption: (id: string) => void;
  onCloseDrawer: () => void;
}

export default function AppearanceMenu({
  mode,
  activeSystemPreview,
  selected,
  unavailable,
  onSelectMode,
  onToggleSystemPreview,
  onBlurSystemPreview,
  onSelectOption,
  onCloseDrawer,
}: AppearanceMenuProps) {
  const options = mode ? appearanceOptions[mode] : [];
  const current = options.find((option) => option.id === selected) || options[0];

  return (
    <div
      className={`appearance-menu ${mode ?? 'dock-only'}`}
      id={mode ? `appearance-${mode}` : 'veyra-control-panel'}
      role="region"
      aria-label="Vehicle controls"
    >
      {/* Unified Dock Row: Paint · Wheels · Hood · Battery */}
      <div className="veyra-dock-tabs" role="toolbar" aria-label="Vehicle customization and previews">
        <button
          type="button"
          className={`veyra-dock-tab ${mode === 'paint' ? 'active' : ''}`}
          aria-pressed={mode === 'paint'}
          onClick={() => onSelectMode('paint')}
        >
          Paint
        </button>
        <button
          type="button"
          className={`veyra-dock-tab ${mode === 'wheels' ? 'active' : ''}`}
          aria-pressed={mode === 'wheels'}
          onClick={() => onSelectMode('wheels')}
        >
          Wheels
        </button>
        <button
          type="button"
          className={`veyra-dock-tab ${activeSystemPreview === 'drive' ? 'active' : ''}`}
          aria-pressed={activeSystemPreview === 'drive'}
          onClick={() => onToggleSystemPreview('drive')}
          onBlur={() => onBlurSystemPreview?.('drive')}
        >
          Hood
        </button>
        <button
          type="button"
          className={`veyra-dock-tab ${activeSystemPreview === 'battery' ? 'active' : ''}`}
          aria-pressed={activeSystemPreview === 'battery'}
          onClick={() => onToggleSystemPreview('battery')}
          onBlur={() => onBlurSystemPreview?.('battery')}
        >
          Battery
        </button>
      </div>

      {/* Expandable Swatch / Wheel Design Drawer */}
      {mode && current && (
        <div className="appearance-drawer" role="group" aria-label={mode === 'paint' ? 'Body colour' : 'Wheel design'}>
          <div className="appearance-heading">
            <span>{mode === 'paint' ? 'Body colour' : 'Wheel design'}</span>
            <button
              type="button"
              className="appearance-close"
              onClick={onCloseDrawer}
              aria-label="Close panel"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="appearance-options">
            {options.map((option) => {
              const isSelected = option.id === selected;
              const isFailed = unavailable.has(option.image);

              return (
                <button
                  type="button"
                  key={option.id}
                  className={`appearance-option ${isSelected ? 'selected' : ''}`}
                  disabled={isFailed}
                  aria-label={`${option.label}${isFailed ? ' — unavailable' : ''}`}
                  aria-pressed={isSelected}
                  title={option.label}
                  onClick={() => onSelectOption(option.id)}
                >
                  {mode === 'paint' ? (
                    <span
                      className="paint-chip"
                      style={{
                        backgroundColor: option.color,
                        color: option.id === 'graphite' ? '#fff' : '#111',
                      }}
                    >
                      {isSelected && <Check size={14} />}
                    </span>
                  ) : (
                    <span
                      className="wheel-chip"
                      style={{ backgroundImage: `url("${option.image}")` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="appearance-caption" aria-live="polite">
            {current.label}
            <small>Select an option or close to continue</small>
          </div>
        </div>
      )}
    </div>
  );
}
