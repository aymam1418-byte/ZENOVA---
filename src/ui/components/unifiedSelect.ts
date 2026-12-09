import { esc } from '../helpers';

export interface UnifiedSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  swatchColor?: string;
}

export interface UnifiedSelectConfig {
  id: string;
  name?: string;
  value: string;
  options: UnifiedSelectOption[];
  action?: string;
  appearanceField?: string;
  fullWidth?: boolean;
  compact?: boolean;
  alignMenu?: 'start' | 'end';
  ariaLabel?: string;
}

export function renderUnifiedSelect(cfg: UnifiedSelectConfig): string {
  const opts = cfg.options.length > 0 ? cfg.options : [{ value: cfg.value, label: cfg.value }];
  const selected = opts.find((o) => o.value === cfg.value) || opts[0];
  const fullWidthClass = cfg.fullWidth ? 'w-full' : '';
  const compactClass = cfg.compact ? 'zenova-dropdown-trigger-compact' : '';
  const alignClass = cfg.alignMenu === 'end' ? 'end-0' : 'start-0';

  return `
    <div class="zenova-dropdown ${fullWidthClass}" data-dropdown="${esc(cfg.id)}">
      <input
        type="hidden"
        id="${esc(cfg.id)}"
        ${cfg.name ? `name="${esc(cfg.name)}"` : ''}
        value="${esc(selected.value)}"
        ${cfg.action ? `data-dropdown-action="${esc(cfg.action)}"` : ''}
        ${cfg.appearanceField ? `data-dropdown-appearance="${esc(cfg.appearanceField)}"` : ''}
        data-dropdown-value-input
      />
      <button
        type="button"
        data-dropdown-toggle="${esc(cfg.id)}"
        aria-haspopup="listbox"
        aria-expanded="false"
        ${cfg.ariaLabel ? `aria-label="${esc(cfg.ariaLabel)}"` : ''}
        class="zenova-dropdown-trigger ${compactClass} ${fullWidthClass}"
      >
        <span class="flex items-center gap-2 min-w-0 truncate">
          ${
            selected.swatchColor
              ? `<span data-dropdown-swatch class="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30" style="background:${esc(selected.swatchColor)}"></span>`
              : ''
          }
          <span data-dropdown-label class="truncate">${esc(selected.label)}</span>
          ${
            selected.sublabel
              ? `<span data-dropdown-sublabel class="text-[10px] opacity-65 font-mono-num shrink-0">${esc(selected.sublabel)}</span>`
              : ''
          }
        </span>
        <svg class="zenova-dropdown-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
        </svg>
      </button>

      <div class="zenova-dropdown-menu ${alignClass}" role="listbox" data-dropdown-menu="${esc(cfg.id)}">
        ${opts
          .map((opt) => {
            const isSelected = opt.value === selected.value;
            return `
              <button
                type="button"
                role="option"
                aria-selected="${isSelected ? 'true' : 'false'}"
                data-dropdown-option="${esc(opt.value)}"
                data-dropdown-target="${esc(cfg.id)}"
                data-label="${esc(opt.label)}"
                data-sublabel="${esc(opt.sublabel || '')}"
                data-swatch="${esc(opt.swatchColor || '')}"
                class="zenova-dropdown-item ${isSelected ? 'is-selected' : ''}"
              >
                <span class="flex items-center gap-2 min-w-0">
                  ${
                    opt.swatchColor
                      ? `<span class="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25" style="background:${esc(opt.swatchColor)}"></span>`
                      : ''
                  }
                  <span class="truncate">${esc(opt.label)}</span>
                  ${
                    opt.sublabel
                      ? `<span class="text-[10px] opacity-65 font-mono-num shrink-0">${esc(opt.sublabel)}</span>`
                      : ''
                  }
                </span>
                <span class="zenova-dropdown-check" aria-hidden="true">✓</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
