/**
 * Styles for the composer model seat.
 *
 * The visual language follows dsh-claude-style's model/effort pickers (MIT,
 * see LICENSE): a 28px shared box of two bare hit areas, compact cards that
 * grow upward from the box's right edge, compact 27px model rows,
 * and a chunky 26px effort groove with a white travelling knob whose top rung
 * swaps the fill for the accent dot matrix. Card surfaces, borders and apex
 * text use opaque theme-specific colours; host menu tokens may be translucent.
 * Other typography continues to follow the host's --dsw-* aliases.
 */
export const QUICK_PROVIDERS_CSS = String.raw`
/* ---------- tokens ---------- */
.dsh-qp-root,
.dsh-qp-pop {
  --qp-surface: #fffefc;
  --qp-label: var(--dsw-alias-label-primary, #1b1a19);
  --qp-label-2: var(--dsw-alias-label-secondary, #6f6963);
  --qp-caption: var(--dsw-alias-label-caption, #a19a93);
  --qp-border: #cfcac4;
  --qp-hover: #eeebe7;
  --qp-accent: var(--dsw-alias-brand-primary, #d97757);
  --qp-apex: #8b7ad0;
  --qp-apex-text: #6841a6;
  --qp-apex-flash: #d8c9ff;
  --qp-warning: var(--dsw-alias-state-warning-primary, #b4571f);
  --qp-radius: var(--dsw-radius-lg, 12px);
  --qp-shadow: 0 10px 28px rgba(24, 22, 20, 0.22);
  color: var(--qp-label);
  font-family: var(--dsw-font-family, inherit);
  font-size: 13px;
  line-height: 20px;
}

[data-ds-dark-theme] .dsh-qp-root,
[data-ds-dark-theme] .dsh-qp-pop {
  --qp-surface: #2b2c30;
  --qp-label: var(--dsw-alias-label-primary, #f4f1ed);
  --qp-label-2: var(--dsw-alias-label-secondary, #c4beb6);
  --qp-caption: var(--dsw-alias-label-caption, #9c948b);
  --qp-border: #55565e;
  --qp-hover: #3b3c42;
  --qp-apex: #9d8ce0;
  --qp-apex-text: #b99aee;
  --qp-apex-flash: #f5efff;
  --qp-warning: var(--dsw-alias-state-warning-primary, #e2a273);
  --qp-shadow: 0 10px 28px rgba(0, 0, 0, 0.5);
}

/* ---------- the shared 28px box ---------- */
.dsh-qp-root {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: none;
  min-width: 0;
}

.dsh-qp-box {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 28px;
  min-width: 0;
}

.dsh-qp-btn {
  appearance: none;
  border: 0;
  margin: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  height: 28px;
  padding: 0 7px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;
}

@media (hover: hover) {
  .dsh-qp-btn:hover {
    background: var(--qp-hover);
  }
}

.dsh-qp-btn[data-open='true'] {
  background: var(--qp-hover);
}

.dsh-qp-btn:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-model-text {
  display: block;
  max-width: 208px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--qp-label);
  font-weight: 500;
}

.dsh-qp-effort-text {
  display: block;
  color: var(--qp-label-2);
  font-variant-numeric: tabular-nums;
}

.dsh-qp-effort-btn[data-apex='true'] .dsh-qp-effort-text {
  color: var(--qp-apex-text);
  font-weight: 600;
}

.dsh-qp-root[data-locked='true'] .dsh-qp-btn {
  opacity: 0.55;
  cursor: default;
}

.dsh-qp-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* ---------- cards ---------- */
.dsh-qp-pop {
  position: fixed;
  z-index: 1300;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 4px;
  border: 1px solid var(--qp-border);
  border-radius: var(--qp-radius);
  background: var(--qp-surface);
  background-image: none;
  opacity: 1;
  backdrop-filter: none;
  box-shadow: var(--qp-shadow);
  color: var(--qp-label);
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  cursor: default;
}

.dsh-qp-model-pop {
  min-width: 248px;
  max-width: min(360px, calc(100vw - 16px));
  width: max-content;
}

.dsh-qp-model-pop[data-narrow='true'] {
  width: min(340px, calc(100vw - 24px));
  min-width: 0;
  max-width: calc(100vw - 24px);
}

.dsh-qp-side-pop {
  height: min(520px, calc(100dvh - 16px));
  min-height: 0;
  width: max-content;
  min-width: 248px;
  max-width: min(360px, calc(100vw - 16px));
}

.dsh-qp-model-pop[data-narrow='true'][data-pane='more'],
.dsh-qp-model-pop[data-narrow='true'][data-pane='manage'] {
  height: min(520px, calc(100dvh - 16px));
}

.dsh-qp-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.dsh-qp-group + .dsh-qp-group {
  margin-top: 2px;
}

.dsh-qp-group-name {
  padding: 5px 8px 2px;
  color: var(--qp-caption);
  font-size: 11px;
  line-height: 14px;
  font-weight: 500;
  letter-spacing: 0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dsh-qp-row {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 27px;
  margin: 0;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.dsh-qp-row-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1 1 auto;
  gap: 0;
}

.dsh-qp-row-name {
  color: var(--qp-label);
  font-size: 13px;
  line-height: 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-qp-row-desc {
  color: var(--qp-caption);
  font-size: 11px;
  line-height: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-qp-row-tail {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  width: 14px;
  height: 14px;
  color: var(--qp-label);
}

.dsh-qp-row[data-selected='true'] .dsh-qp-row-name {
  font-weight: 500;
}

@media (hover: hover) {
  .dsh-qp-row:hover:not(:disabled) {
    background: var(--qp-hover);
  }
}

.dsh-qp-row:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-row:disabled {
  opacity: 0.6;
  cursor: default;
}

.dsh-qp-divider {
  flex: none;
  height: 1px;
  margin: 4px 6px;
  background: var(--qp-border);
}

.dsh-qp-more {
  appearance: none;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 28px;
  margin: 0;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--qp-label-2);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-qp-more:hover {
    background: var(--qp-hover);
    color: var(--qp-label);
  }
}

.dsh-qp-more:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-team-row {
  appearance: none;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  margin: 2px 0 0;
  padding: 5px 8px;
  overflow: hidden;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 200ms ease, box-shadow 200ms ease;
}

.dsh-qp-team-row[data-on='true'] {
  background: rgba(139, 110, 240, 0.13);
}

[data-ds-dark-theme] .dsh-qp-team-row[data-on='true'] .dsh-qp-row-name {
  color: #c8b6ff;
}

.dsh-qp-team-row[data-on='false'] .dsh-qp-row-name {
  color: var(--qp-label);
}

@media (hover: hover) {
  .dsh-qp-team-row:hover:not(:disabled) {
    background: var(--qp-hover);
  }
  .dsh-qp-team-row[data-on='true']:hover:not(:disabled) {
    background: rgba(139, 110, 240, 0.2);
  }
}

.dsh-qp-team-row:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-team-row:disabled {
  opacity: 0.65;
  cursor: default;
}

.dsh-qp-team-row .dsh-qp-row-main {
  min-width: 0;
  flex: 1 1 0;
  overflow: hidden;
}

.dsh-qp-team-switch {
  position: relative;
  flex: 0 0 38px;
  box-sizing: border-box;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  background: #565861;
  border: 1px solid rgba(255, 255, 255, 0.12);
  transition: background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
}

.dsh-qp-team-switch[data-on='true'] {
  background: #8b6ef0;
  border-color: #a894ff;
  box-shadow: 0 0 6px rgba(139, 110, 240, 0.45);
}

.dsh-qp-team-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  transform: translateX(0);
  transition: transform 260ms cubic-bezier(0.34, 1.45, 0.64, 1);
}

.dsh-qp-team-switch[data-on='true'] .dsh-qp-team-knob {
  transform: translateX(16px);
}

.dsh-qp-team-switch[data-pulse='true'] {
  animation: dsh-qp-team-flash 520ms ease-out;
}

@keyframes dsh-qp-team-flash {
  0% { box-shadow: 0 0 0 0 rgba(139, 110, 240, 0.7), 0 0 6px rgba(139, 110, 240, 0.45); }
  100% { box-shadow: 0 0 0 5px rgba(139, 110, 240, 0), 0 0 6px rgba(139, 110, 240, 0.45); }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-qp-team-row,
  .dsh-qp-team-switch,
  .dsh-qp-team-knob {
    transition: none;
  }
  .dsh-qp-team-switch[data-pulse='true'] {
    animation: none;
  }
}

.dsh-qp-state {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 27px;
  padding: 3px 8px;
  color: var(--qp-caption);
  font-size: 12px;
  line-height: 18px;
}

.dsh-qp-state-error {
  color: var(--qp-warning);
  flex-wrap: wrap;
}

.dsh-qp-link {
  appearance: none;
  border: 0;
  padding: 0 2px;
  background: transparent;
  color: var(--qp-label-2);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.dsh-qp-link:disabled {
  color: var(--qp-caption);
  opacity: 0.6;
  cursor: default;
  text-decoration: none;
}

.dsh-qp-search-wrap {
  flex: none;
  padding: 2px 2px 6px;
}

.dsh-qp-search {
  appearance: none;
  box-sizing: border-box;
  width: 100%;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  outline: none;
  background: var(--qp-hover);
  color: var(--qp-label);
  font: inherit;
  font-size: 13px;
}

.dsh-qp-search::placeholder {
  color: var(--qp-caption);
}

.dsh-qp-search:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-manage-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 2px;
}

.dsh-qp-manage-title {
  color: var(--qp-label-2);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dsh-qp-manage-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  flex: none;
}

.dsh-qp-back {
  appearance: none;
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--qp-label-2);
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-qp-back:hover {
    background: var(--qp-hover);
  }
}

.dsh-qp-back:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-manage-list {
  padding: 2px 0;
}

.dsh-qp-manage-row {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 30px;
  margin: 0;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-qp-manage-row:hover {
    background: var(--qp-hover);
  }
}

.dsh-qp-manage-row:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-checkbox {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1px solid var(--qp-border);
  border-radius: 4px;
  color: var(--qp-surface);
  background: transparent;
}

.dsh-qp-manage-row[data-checked='true'] .dsh-qp-checkbox {
  border-color: var(--qp-label);
  background: var(--qp-label);
}

.dsh-qp-checkbox svg {
  width: 11px;
  height: 11px;
}

.dsh-qp-error,
.dsh-qp-notice {
  flex: none;
  margin: 4px 4px 2px;
  padding: 5px 7px;
  border-radius: 6px;
  font-size: 11.5px;
  line-height: 16px;
}

.dsh-qp-error {
  color: var(--qp-warning);
  background: color-mix(in srgb, var(--qp-warning) 10%, transparent);
}

.dsh-qp-notice {
  color: var(--qp-label-2);
  background: var(--qp-hover);
}

/* ---------- effort card ---------- */
.dsh-qp-effort-pop {
  width: 280px;
  min-width: 264px;
  max-width: min(320px, calc(100vw - 16px));
  overflow: visible;
}

.dsh-qp-effort {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 3px 7px 4px;
  user-select: none;
  -webkit-user-select: none;
}

.dsh-qp-effort-head {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}

.dsh-qp-effort-label {
  flex: none;
  color: var(--qp-label-2);
  font-size: 13px;
  line-height: 16px;
}

.dsh-qp-effort-value {
  --qp-name-direction: 1;
  position: relative;
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--qp-label);
  font-size: 13px;
  line-height: 16px;
}

.dsh-qp-effort-value[data-apex='true'] {
  color: var(--qp-apex-text);
  font-weight: 600;
}

/* Outgoing words are a visual layer; accessible text stays the current name. */
.dsh-qp-effort-value[data-direction='down'] { --qp-name-direction: -1; }
.dsh-qp-effort-name { display: inline-block; }
.dsh-qp-effort-value[data-swapping='true'] .dsh-qp-effort-name {
  animation: dsh-qp-name-in 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.dsh-qp-effort-value[data-swapping='true']::before {
  content: attr(data-previous);
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  animation: dsh-qp-name-out 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
@keyframes dsh-qp-name-in {
  from { opacity: 0.15; transform: translateY(calc(7px * var(--qp-name-direction))); filter: blur(1px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
}
@keyframes dsh-qp-name-out {
  from { opacity: 0.85; transform: translateY(0); filter: blur(0); }
  to { opacity: 0; transform: translateY(calc(-7px * var(--qp-name-direction))); filter: blur(1px); }
}

.dsh-qp-effort-ends {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--qp-caption);
  font-size: 11px;
  line-height: 14px;
}

.dsh-qp-effort-track {
  position: relative;
  height: 30px;
  margin-top: 1px;
  cursor: pointer;
  touch-action: none;
}

.dsh-qp-effort-track:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: 1px;
  border-radius: 10px;
}

.dsh-qp-effort-groove {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 26px;
  margin-top: -13px;
  border-radius: 8px;
  background: var(--qp-hover);
}

.dsh-qp-effort-fill {
  position: absolute;
  left: 0;
  top: 50%;
  height: 26px;
  margin-top: -13px;
  border-radius: 8px 0 0 8px;
  background: color-mix(in srgb, var(--qp-label) 26%, transparent);
  pointer-events: none;
  transition: width 180ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease;
}

.dsh-qp-effort-ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: opacity 180ms ease;
}

.dsh-qp-effort-tick {
  position: absolute;
  top: 50%;
  width: 4px;
  height: 4px;
  margin-top: -2px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: color-mix(in srgb, var(--qp-label) 26%, transparent);
}

/* Five device-pixel-aligned rows painted by EffortMatrix: twinkle, travelling
   clusters and a right-to-left arrival. The field owns its visibility/motion lifecycle. */
.dsh-qp-effort-matrix {
  display: none;
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 26px;
  margin-top: -13px;
  border-radius: 8px;
  overflow: hidden;
  pointer-events: none;
  width: 100%;
  color: var(--qp-apex);
}

.dsh-qp-effort[data-apex='true'] .dsh-qp-effort-matrix {
  display: block;
}

.dsh-qp-effort[data-apex='true'] .dsh-qp-effort-fill,
.dsh-qp-effort[data-apex='true'] .dsh-qp-effort-ticks {
  opacity: 0;
}

.dsh-qp-effort-knob {
  position: absolute;
  left: 0;
  top: 50%;
  width: 16px;
  height: 30px;
  margin-top: -15px;
  border-radius: 5px;
  background: var(--dsw-static-neutral-bluish-00, #ffffff);
  box-shadow: 0 1px 3px rgba(20, 20, 19, 0.28), 0 0 0 1px rgba(20, 20, 19, 0.06);
  pointer-events: none;
  scale: 1;
  transition: translate 180ms cubic-bezier(0.2, 0.8, 0.2, 1), scale 120ms ease, background-color 180ms ease, box-shadow 180ms ease;
  will-change: translate, scale;
}

[data-ds-dark-theme] .dsh-qp-effort-knob {
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.4);
}

.dsh-qp-effort[data-apex='true'] .dsh-qp-effort-knob {
  background: color-mix(in srgb, var(--qp-apex) 22%, #ffffff);
  box-shadow: 0 0 10px color-mix(in srgb, var(--qp-apex) 80%, transparent), 0 0 0 1px color-mix(in srgb, var(--qp-apex) 35%, transparent);
}

[data-ds-dark-theme] .dsh-qp-effort[data-apex='true'] .dsh-qp-effort-knob {
  box-shadow: 0 0 10px color-mix(in srgb, var(--qp-apex) 80%, transparent), 0 0 0 1px color-mix(in srgb, var(--qp-apex) 35%, transparent);
}

.dsh-qp-effort[data-dragging='true'] .dsh-qp-effort-knob {
  scale: 1.1;
  transition: scale 120ms ease, background-color 180ms ease, box-shadow 180ms ease;
}

.dsh-qp-effort[data-dragging='true'] .dsh-qp-effort-fill {
  transition: none;
}

.dsh-qp-effort[data-disabled='true'] {
  opacity: 0.6;
}

.dsh-qp-effort[data-single='true'] {
  padding-bottom: 3px;
}

/* Initial width/layout must land at the saved rung without a sweep from zero. */
.dsh-qp-effort:not([data-interacted='true']) .dsh-qp-effort-knob,
.dsh-qp-effort:not([data-interacted='true']) .dsh-qp-effort-fill,
.dsh-qp-effort:not([data-interacted='true']) .dsh-qp-effort-ticks {
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .dsh-qp-effort-value[data-swapping='true']::before { display: none; }
  .dsh-qp-effort-value[data-swapping='true'] .dsh-qp-effort-name { animation: none; }
  .dsh-qp-effort-knob,
  .dsh-qp-effort-fill,
  .dsh-qp-effort-ticks {
    transition: none;
  }
}

/* ---------- spinner ---------- */
.dsh-qp-spinner {
  display: inline-block;
  width: 11px;
  height: 11px;
  border: 1.5px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: dsh-qp-spin 0.8s linear infinite;
}

@keyframes dsh-qp-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-qp-spinner {
    animation-duration: 2.4s;
  }
}
`
