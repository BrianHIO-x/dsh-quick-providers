/* dsh-quick-providers client bundle — original implementation, MIT. */
window.__ModuleLoader__.load({
  id: "dsh-quick-providers",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/ModelSeat.tsx
var import_react4 = require("react");
var import_react_dom = require("react-dom");

// src/client/EffortSlider.tsx
var import_react3 = require("react");

// src/client/detent.ts
var DETENT = 0.8;
function dampedTravel(raw, span, steps) {
  if (steps < 2 || span <= 0) return raw;
  const segment = span / (steps - 1);
  const index = Math.floor(raw / segment);
  if (index >= steps - 1) return raw;
  const t = (raw - index * segment) / segment;
  return (index + t - DETENT * Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * segment;
}
function nearestIndex(raw, span, steps) {
  if (steps <= 1) return 0;
  const ratio = span <= 0 ? 0 : raw / span;
  return Math.max(0, Math.min(steps - 1, Math.round(ratio * (steps - 1))));
}

// src/client/EffortMatrix.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var smooth = (value) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
function scatter(row, col) {
  let hash = Math.imul(row + 1, 2654435761) ^ Math.imul(col + 1, 2246822507);
  hash = Math.imul(hash ^ hash >>> 15, 625341585);
  return ((hash ^ hash >>> 13) >>> 0) / 4294967296;
}
function EffortMatrix({ active, width, reveal }) {
  const canvasRef = (0, import_react.useRef)(null);
  const wasActive = (0, import_react.useRef)(active);
  (0, import_react.useLayoutEffect)(() => {
    const enteringTop = active && !wasActive.current;
    wasActive.current = active;
    const canvas = canvasRef.current;
    if (!active || width <= 0 || canvas === null) return;
    const context = canvas.getContext("2d");
    if (context === null) return;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(26 * dpr);
    const gap = Math.max(1, Math.round(dpr));
    const size = Math.max(3, Math.floor((canvas.height - 2 * dpr - gap * 4) / 5));
    const pitch = size + gap;
    const columns = Math.max(1, Math.floor((canvas.width + gap) / pitch));
    const left = Math.floor((canvas.width - (columns * size + (columns - 1) * gap)) / 2);
    const top = Math.floor((canvas.height - (5 * size + 4 * gap)) / 2);
    const pixels = [];
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        const fraction = columns > 1 ? col / (columns - 1) : 1;
        pixels.push({
          x: left + col * pitch,
          y: top + row * pitch,
          size,
          fade: smooth((fraction - 0.025) / 0.7),
          seed: scatter(row, col),
          row,
          fraction
        });
      }
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = null;
    let started = performance.now();
    let paintedAt = -Infinity;
    let disposed = false;
    let revealing = reveal && enteringTop;
    let firstRun = true;
    let accent = [157, 140, 224];
    let flash = [245, 238, 255];
    const readColours = () => {
      const css = getComputedStyle(canvas);
      const rgb = css.color.match(/[0-9.]+/g)?.slice(0, 3).map(Number);
      if (rgb?.length === 3) accent = rgb;
      const value = css.getPropertyValue("--qp-apex-flash").trim().replace("#", "");
      if (/^[a-f0-9]{6}$/i.test(value)) flash = [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16));
    };
    const draw = (elapsed, still) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const pixel of pixels) {
        const arrival = still || !revealing ? 1 : smooth((elapsed - (1 - pixel.fraction) * 0.36 - pixel.seed * 0.05) / 0.24);
        if (arrival === 0 || pixel.fade === 0) continue;
        const twinkle = (Math.sin(elapsed * (1.5 + pixel.seed * 0.5) + pixel.seed * 31) + 1) / 2;
        const phase = (elapsed / 1.85 + pixel.fraction + pixel.row * 0.035 + pixel.seed * 0.07) % 1;
        const stream = Math.max(0, 1 - Math.min(phase, 1 - phase) / 0.09) * (pixel.seed > 0.43 ? 1 : 0.15);
        const frontier = Math.max(0, 1 - Math.abs(arrival - 0.55) / 0.4);
        const light = still ? 0.16 + pixel.seed * 0.18 : Math.min(1, Math.pow(twinkle, 7) * 0.5 + stream * 0.8 + frontier * 0.7);
        const channels = accent.map((base, channel) => Math.round(base + ((flash[channel] ?? base) - base) * light));
        context.globalAlpha = pixel.fade * arrival * (still ? 0.78 : 0.48 + twinkle * 0.22 + stream * 0.3);
        context.fillStyle = "rgb(" + channels.join(",") + ")";
        context.beginPath();
        context.roundRect(pixel.x, pixel.y, pixel.size, pixel.size, Math.max(1, dpr * 0.65));
        context.fill();
      }
      context.globalAlpha = 1;
    };
    const stop = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    };
    const tick = (now) => {
      frame = null;
      if (disposed) return;
      if (document.hidden || reduced.matches) {
        canvas.dataset.motion = reduced.matches ? "still" : "paused";
        revealing = false;
        draw(2, true);
        return;
      }
      if (now - paintedAt >= 1e3 / 30) {
        paintedAt = now;
        draw((now - started) / 1e3, false);
      }
      frame = requestAnimationFrame(tick);
    };
    const restart = () => {
      stop();
      if (disposed) return;
      if (!firstRun) revealing = false;
      firstRun = false;
      readColours();
      canvas.dataset.motion = reduced.matches ? "still" : document.hidden ? "paused" : "running";
      if (reduced.matches || document.hidden) {
        draw(2, true);
        return;
      }
      started = performance.now();
      paintedAt = -Infinity;
      draw(0, false);
      frame = requestAnimationFrame(tick);
    };
    const theme = new MutationObserver(restart);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-ds-dark-theme"] });
    theme.observe(document.body, { attributes: true, attributeFilter: ["class", "style", "data-ds-dark-theme"] });
    reduced.addEventListener("change", restart);
    document.addEventListener("visibilitychange", restart);
    restart();
    return () => {
      disposed = true;
      stop();
      theme.disconnect();
      reduced.removeEventListener("change", restart);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [active, width, reveal]);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", { ref: canvasRef, className: "dsh-qp-effort-matrix", "aria-hidden": "true" });
}

// src/client/EffortName.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function EffortName({ name, index, apex }) {
  const last = (0, import_react2.useRef)({ name, index });
  const [outgoing, setOutgoing] = (0, import_react2.useState)(null);
  (0, import_react2.useLayoutEffect)(() => {
    const previous = last.current;
    last.current = { name, index };
    if (previous.name !== name) setOutgoing({ name: previous.name, direction: index >= previous.index ? 1 : -1 });
  }, [name, index]);
  (0, import_react2.useEffect)(() => {
    if (outgoing === null) return;
    const timer = setTimeout(() => {
      setOutgoing(null);
    }, 220);
    return () => {
      clearTimeout(timer);
    };
  }, [outgoing]);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "span",
    {
      className: "dsh-qp-effort-value",
      "data-apex": apex ? "true" : void 0,
      "data-previous": outgoing?.name,
      "data-direction": outgoing?.direction === -1 ? "down" : "up",
      "data-swapping": outgoing === null ? void 0 : "true",
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-qp-effort-name", children: name }, index + ":" + name)
    }
  );
}

// src/client/effortLadder.ts
var DEFAULT_EFFORT_LABEL = "默认";
var EFFORT_STRENGTH = Object.freeze({
  none: 0,
  off: 0,
  minimal: 1,
  light: 2,
  low: 3,
  medium: 4,
  high: 5,
  on: 5,
  xhigh: 6,
  max: 7,
  ultra: 8
});
function isRankedEffort(id) {
  return Object.prototype.hasOwnProperty.call(EFFORT_STRENGTH, id);
}
function orderEffortIds(ids) {
  const ranked = ids.filter((id) => id !== void 0 && isRankedEffort(id));
  ranked.sort((left, right) => (EFFORT_STRENGTH[left] ?? 0) - (EFFORT_STRENGTH[right] ?? 0));
  let next = 0;
  const levels = [];
  for (const id of ids) {
    if (id === void 0) continue;
    levels.push(isRankedEffort(id) ? ranked[next++] : id);
  }
  return [...ids.filter((id) => id === void 0), ...levels];
}
function stepName(step) {
  const name = step.name.trim();
  return name === "" ? step.id : name;
}
function effortLadder(model, effective) {
  const reasoning = model.reasoning;
  if (reasoning === void 0) return { steps: [], index: 0 };
  const ids = [
    ...reasoning.defaultEffort === void 0 ? [void 0] : [],
    ...reasoning.efforts.map((effort) => effort.id)
  ];
  const names = new Map(reasoning.efforts.map((effort) => [effort.id, stepName(effort)]));
  const steps = orderEffortIds(ids).map((id) => id === void 0 ? { id, name: DEFAULT_EFFORT_LABEL } : { id, name: names.get(id) ?? id });
  const found = steps.findIndex((step) => step.id === effective);
  return { steps, index: found < 0 ? 0 : found };
}
function isTopEffort(steps, index) {
  return steps.length > 1 && index === steps.length - 1;
}

// src/client/EffortSlider.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var KNOB_WIDTH = 16;
var PENDING_ECHO_MS = 12e3;
function EffortSlider(props) {
  const { steps, hostIndex, hostId, disabled, onSubmit } = props;
  const count = steps.length;
  const [trackWidth, setTrackWidth] = (0, import_react3.useState)(0);
  const [preview, setPreview] = (0, import_react3.useState)(null);
  const [dragX, setDragX] = (0, import_react3.useState)(null);
  const [pending2, setPending] = (0, import_react3.useState)(null);
  const [committing, setCommitting] = (0, import_react3.useState)(false);
  const [dragging, setDragging] = (0, import_react3.useState)(false);
  const [interacted, setInteracted] = (0, import_react3.useState)(false);
  const trackRef = (0, import_react3.useRef)(null);
  const dragRef = (0, import_react3.useRef)(null);
  const timerRef = (0, import_react3.useRef)(null);
  const aliveRef = (0, import_react3.useRef)(true);
  const commitToken = (0, import_react3.useRef)(0);
  const dragChangeRef = (0, import_react3.useRef)(void 0);
  (0, import_react3.useEffect)(() => {
    dragChangeRef.current = props.onDragChange;
  }, [props.onDragChange]);
  const notifyDrag = (0, import_react3.useCallback)((active) => {
    dragChangeRef.current?.(active);
  }, []);
  const clearTimer = (0, import_react3.useCallback)(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  const clearPending = (0, import_react3.useCallback)(() => {
    commitToken.current += 1;
    clearTimer();
    setPending(null);
  }, [clearTimer]);
  const startTimer = (0, import_react3.useCallback)(() => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commitToken.current += 1;
      setPending(null);
      setCommitting(false);
    }, PENDING_ECHO_MS);
  }, [clearTimer]);
  (0, import_react3.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTimer();
      dragRef.current = null;
      notifyDrag(false);
    };
  }, [clearTimer, notifyDrag]);
  (0, import_react3.useLayoutEffect)(() => {
    const track = trackRef.current;
    if (track === null) return;
    const update = () => {
      setTrackWidth(track.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => {
      observer.disconnect();
    };
  }, [count]);
  (0, import_react3.useEffect)(() => {
    if (pending2 !== null && hostId !== pending2.baseId) clearPending();
  }, [hostId, pending2, clearPending]);
  const clamp = (index) => Math.max(0, Math.min(count - 1, index));
  const pendingIndex = pending2 === null ? null : clamp(pending2.index);
  const shownIndex = count === 0 ? 0 : clamp(preview ?? pendingIndex ?? hostIndex);
  const shownName = count === 0 ? "" : steps[shownIndex]?.name ?? "";
  const apex = isTopEffort(steps, shownIndex);
  const locked = disabled || committing;
  const span = Math.max(0, trackWidth - KNOB_WIDTH);
  const xForIndex = (index) => count < 2 ? 0 : index / (count - 1) * span;
  const committedX = xForIndex(shownIndex);
  const visualX = dragging ? dragX ?? committedX : committedX;
  const fillWidth = count === 0 ? 0 : visualX + KNOB_WIDTH / 2;
  const readPointer = (clientX) => {
    const track = trackRef.current;
    if (track === null || count < 2) return { raw: 0, index: 0 };
    const rect = track.getBoundingClientRect();
    const raw = Math.max(0, Math.min(span, clientX - rect.left - KNOB_WIDTH / 2));
    return { raw, index: nearestIndex(raw, span, count) };
  };
  const releaseCapture = (pointerId) => {
    const track = trackRef.current;
    if (track !== null && track.hasPointerCapture(pointerId)) {
      try {
        track.releasePointerCapture(pointerId);
      } catch {
      }
    }
  };
  const cancelDrag = (0, import_react3.useCallback)(() => {
    const drag = dragRef.current;
    if (drag === null) return;
    dragRef.current = null;
    releaseCapture(drag.pointerId);
    setDragging(false);
    setPreview(null);
    setDragX(null);
    notifyDrag(false);
  }, [notifyDrag]);
  const commit = (0, import_react3.useCallback)((rawIndex) => {
    if (disabled || committing || count < 2) return;
    const index = clamp(rawIndex);
    const effortId = steps[index]?.id;
    const baseline = pending2 === null ? hostId : pending2.id;
    if (effortId === baseline) return;
    const token = ++commitToken.current;
    setPending({ index, id: effortId, baseId: hostId });
    startTimer();
    setCommitting(true);
    void (async () => {
      let ok = false;
      try {
        ok = await onSubmit(effortId);
      } catch {
        ok = false;
      }
      if (!aliveRef.current) return;
      setCommitting(false);
      if (token !== commitToken.current) return;
      if (!ok) clearPending();
    })();
  }, [disabled, committing, count, steps, pending2, hostId, onSubmit, startTimer, clearPending]);
  (0, import_react3.useEffect)(() => {
    if (disabled) cancelDrag();
  }, [disabled, cancelDrag]);
  const onPointerDown = (event) => {
    if (locked || count < 2) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    setInteracted(true);
    event.currentTarget.focus();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
    }
    dragRef.current = { pointerId: event.pointerId };
    setDragging(true);
    notifyDrag(true);
    const at = readPointer(event.clientX);
    setPreview(at.index);
    setDragX(dampedTravel(at.raw, span, count));
  };
  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    const at = readPointer(event.clientX);
    setPreview(at.index);
    setDragX(dampedTravel(at.raw, span, count));
  };
  const onPointerUp = (event) => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    const at = readPointer(event.clientX);
    dragRef.current = null;
    releaseCapture(event.pointerId);
    setDragging(false);
    setPreview(null);
    setDragX(null);
    notifyDrag(false);
    commit(at.index);
  };
  const onPointerCancel = (event) => {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;
    cancelDrag();
  };
  const onLostPointerCapture = () => {
    if (dragRef.current !== null) cancelDrag();
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      if (dragRef.current !== null) {
        event.preventDefault();
        event.stopPropagation();
        cancelDrag();
      }
      return;
    }
    if (locked || count < 2) return;
    let next;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = shownIndex - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = shownIndex + 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else return;
    event.preventDefault();
    event.stopPropagation();
    setInteracted(true);
    commit(next);
  };
  if (count === 0) return null;
  const head = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-qp-effort-head", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-qp-effort-label", children: "推理等级" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EffortName, { name: shownName, index: shownIndex, apex })
  ] });
  if (count === 1) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-qp-effort", "data-apex": apex ? "true" : void 0, "data-single": "true", children: head });
  }
  const knobStyle = { translate: Math.round(visualX) + "px" };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      className: "dsh-qp-effort",
      "data-apex": apex ? "true" : void 0,
      "data-disabled": locked ? "true" : void 0,
      "data-dragging": dragging ? "true" : void 0,
      "data-interacted": interacted ? "true" : void 0,
      children: [
        head,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-qp-effort-ends", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "更快" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "更强" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "div",
          {
            ref: trackRef,
            className: "dsh-qp-effort-track",
            role: "slider",
            tabIndex: 0,
            "aria-label": "推理等级",
            "aria-valuemin": 0,
            "aria-valuemax": count - 1,
            "aria-valuenow": shownIndex,
            "aria-valuetext": shownName,
            "aria-disabled": locked || void 0,
            title: "拖动调整推理等级",
            style: { touchAction: "none" },
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel,
            onLostPointerCapture,
            onKeyDown,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-qp-effort-groove", "aria-hidden": "true" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-qp-effort-fill", style: { width: fillWidth + "px" }, "aria-hidden": "true" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-qp-effort-ticks", "aria-hidden": "true", children: steps.map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "span",
                {
                  className: "dsh-qp-effort-tick",
                  style: { left: xForIndex(index) + KNOB_WIDTH / 2 + "px" }
                },
                (step.id ?? "default") + "-" + index
              )) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EffortMatrix, { active: apex, width: trackWidth, reveal: interacted }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-qp-effort-knob", style: knobStyle, "aria-hidden": "true" })
            ]
          }
        )
      ]
    }
  );
}

// src/client/preferences.ts
var PREFERENCES_KEY = "dsh-quick-providers/preferences/v1";
var PREFERENCES_VERSION = 1;
var MAX_FAVORITES = 200;
var EMPTY_PREFERENCES = Object.freeze({
  version: 1,
  favorites: Object.freeze([])
});
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function normalizeFavorites(value) {
  if (!Array.isArray(value)) {
    return { favorites: [], changed: value !== void 0 };
  }
  const favorites = [];
  const seen = /* @__PURE__ */ new Set();
  let changed = false;
  for (const item of value) {
    if (typeof item !== "string") {
      changed = true;
      continue;
    }
    const id = item.trim();
    if (id === "") {
      changed = true;
      continue;
    }
    if (seen.has(id)) {
      changed = true;
      continue;
    }
    seen.add(id);
    favorites.push(id);
    if (favorites.length >= MAX_FAVORITES) {
      if (value.length > MAX_FAVORITES) changed = true;
      break;
    }
  }
  return { favorites, changed };
}
function parsePreferences(raw) {
  if (raw === null || raw.trim() === "") {
    return { preferences: EMPTY_PREFERENCES, issue: null };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { preferences: EMPTY_PREFERENCES, issue: "corrupt" };
  }
  if (!isRecord(parsed) || parsed["version"] !== PREFERENCES_VERSION || !Array.isArray(parsed["favorites"])) {
    return { preferences: EMPTY_PREFERENCES, issue: "corrupt" };
  }
  const normalized = normalizeFavorites(parsed["favorites"]);
  return {
    preferences: Object.freeze({
      version: PREFERENCES_VERSION,
      favorites: Object.freeze(normalized.favorites)
    }),
    issue: normalized.changed ? "corrupt" : null
  };
}
function serializePreferences(preferences) {
  const normalized = normalizeFavorites(preferences.favorites);
  return JSON.stringify({ version: PREFERENCES_VERSION, favorites: normalized.favorites });
}
function defaultStorage() {
  try {
    const candidate = globalThis.localStorage;
    return candidate === void 0 ? void 0 : candidate;
  } catch {
    return void 0;
  }
}
function safeStorage(getStorage) {
  try {
    return getStorage();
  } catch {
    return void 0;
  }
}
function loadPreferences(storage) {
  const target = storage ?? defaultStorage();
  if (target === void 0) {
    return { preferences: EMPTY_PREFERENCES, issue: "unavailable" };
  }
  let raw;
  try {
    raw = target.getItem(PREFERENCES_KEY);
  } catch {
    return { preferences: EMPTY_PREFERENCES, issue: "unavailable" };
  }
  return parsePreferences(raw);
}
function savePreferences(storage, preferences) {
  if (storage === void 0) return { ok: false, issue: "unavailable" };
  try {
    storage.setItem(PREFERENCES_KEY, serializePreferences(preferences));
    return { ok: true, issue: null };
  } catch {
    return { ok: false, issue: "unavailable" };
  }
}
function createPreferenceStore(getStorage = defaultStorage) {
  return {
    load: () => {
      const storage = safeStorage(getStorage);
      return storage === void 0 ? { preferences: EMPTY_PREFERENCES, issue: "unavailable" } : loadPreferences(storage);
    },
    save: (preferences) => savePreferences(safeStorage(getStorage), preferences)
  };
}

// src/client/logic.ts
function providerDisplayName(provider) {
  const name = typeof provider.name === "string" ? provider.name.trim() : "";
  return name === "" ? provider.id : name;
}
function catalogSettled(state) {
  return state.status === "ready" || state.status === "error";
}
function findModel(groups, selection) {
  if (selection === null) return void 0;
  for (const group of groups) {
    if (group.id !== selection.provider) continue;
    const model = group.models.find((candidate) => candidate.id === selection.model);
    if (model !== void 0) return { group, model };
  }
  return void 0;
}
function sameRoute(selection, provider, model) {
  return selection !== null && selection !== void 0 && selection.provider === provider && selection.model === model;
}
function normalizeQuery(query) {
  return query.trim().toLocaleLowerCase();
}
function isSubsequence(text, term) {
  let at = 0;
  for (const character of term) {
    const found = text.indexOf(character, at);
    if (found < 0) return false;
    at = found + 1;
  }
  return true;
}
function scoreTerm(text, term) {
  if (text === term) return 0;
  if (text.startsWith(term)) return 1;
  const index = text.indexOf(term);
  if (index >= 0) return 2 + Math.min(index, 500) / 1e3;
  if (isSubsequence(text, term)) return 10 + Math.min(text.length, 500) / 1e3;
  return null;
}
function scoreText(text, query) {
  const haystack = text.toLocaleLowerCase();
  const needle = normalizeQuery(query);
  if (needle === "") return 0;
  const terms = needle.split(/\s+/u).filter((term) => term !== "");
  if (terms.length === 0) return 0;
  let total = 0;
  for (const term of terms) {
    const score = scoreTerm(haystack, term);
    if (score === null) return null;
    total += score;
  }
  return total;
}
function modelSearchText(model) {
  return [model.name, model.id, model.description ?? ""].join(" ");
}
function searchProviderGroups(groups, include, query) {
  const needle = normalizeQuery(query);
  const scoredGroups = [];
  groups.forEach((group, groupIndex) => {
    if (!include(group) || group.models.length === 0) return;
    const providerScore = needle === "" ? 0 : scoreText(providerDisplayName(group) + " " + group.id, needle);
    const models = group.models.flatMap((model, modelIndex) => {
      const ownScore = needle === "" ? 0 : scoreText(modelSearchText(model), needle);
      if (providerScore === null && ownScore === null) return [];
      const score = providerScore === null ? ownScore : ownScore === null ? providerScore : Math.min(providerScore, ownScore);
      return [{ model, index: modelIndex, score }];
    });
    if (models.length === 0) return;
    models.sort((left, right) => left.score - right.score || left.index - right.index);
    scoredGroups.push({
      group,
      index: groupIndex,
      models,
      best: models[0]?.score ?? 0
    });
  });
  if (needle !== "") {
    scoredGroups.sort((left, right) => left.best - right.best || left.index - right.index);
  }
  return scoredGroups.map((entry) => ({
    id: entry.group.id,
    name: providerDisplayName(entry.group),
    models: entry.models.map((item) => item.model)
  }));
}
function searchAllGroups(groups, query) {
  return searchProviderGroups(groups, (group) => group.models.length > 0, query);
}
function manageProviders(state, favorites) {
  const rows = [];
  const seen = /* @__PURE__ */ new Set();
  for (const group of state.groups) {
    if (seen.has(group.id)) continue;
    seen.add(group.id);
    const available = group.models.length > 0;
    rows.push({
      id: group.id,
      name: providerDisplayName(group),
      modelCount: group.models.length,
      available,
      ...available ? {} : { failure: "此供应商当前没有可用模型" }
    });
  }
  for (const failure of state.failures) {
    if (seen.has(failure.id)) continue;
    seen.add(failure.id);
    rows.push({
      id: failure.id,
      name: providerDisplayName(failure),
      modelCount: 0,
      available: false,
      failure: failure.message.trim() === "" ? "供应商加载失败" : failure.message
    });
  }
  for (const rawId of favorites) {
    const id = rawId.trim();
    if (id === "" || seen.has(id)) continue;
    seen.add(id);
    rows.push({
      id,
      name: id,
      modelCount: 0,
      available: false,
      failure: "当前模型目录中没有此供应商"
    });
  }
  return rows;
}
function toggleFavorite(favorites, id) {
  const normalizedId = id.trim();
  if (normalizedId === "") return [...favorites];
  const next = new Set(favorites);
  if (next.has(normalizedId)) next.delete(normalizedId);
  else next.add(normalizedId);
  return [...next].slice(0, MAX_FAVORITES);
}
function mergeFavorites(favorites, ids) {
  const next = new Set(favorites);
  for (const rawId of ids) {
    const id = rawId.trim();
    if (id !== "") next.add(id);
    if (next.size >= MAX_FAVORITES) break;
  }
  return [...next].slice(0, MAX_FAVORITES);
}
function modelEfforts(model) {
  return model.reasoning?.efforts ?? [];
}
function modelDefaultEffort(model) {
  const configured = model.reasoning?.defaultEffort;
  if (configured === void 0) return void 0;
  return modelEfforts(model).some((effort) => effort.id === configured) ? configured : void 0;
}
function legalEffort(model, effort) {
  if (effort !== void 0 && modelEfforts(model).some((candidate) => candidate.id === effort)) return effort;
  return modelDefaultEffort(model);
}
function effectiveEffort(current, providerId, model) {
  if (current === null || current.provider !== providerId || current.model !== model.id) {
    return modelDefaultEffort(model);
  }
  return legalEffort(model, current.reasoningEffort);
}
function withEffort(route, effort) {
  return effort === void 0 ? route : { ...route, reasoningEffort: effort };
}
function selectionForModel(current, providerId, model) {
  const same = current !== null && current.provider === providerId && current.model === model.id;
  const effort = same ? legalEffort(model, current.reasoningEffort) : modelDefaultEffort(model);
  return withEffort({ provider: providerId, model: model.id }, effort);
}
function selectionForEffort(providerId, model, effort) {
  const resolved = effort === void 0 ? modelDefaultEffort(model) : legalEffort(model, effort);
  return withEffort({ provider: providerId, model: model.id }, resolved);
}
function effortLabel(model, effort) {
  if (model.reasoning === void 0) return "";
  if (effort === void 0) return "默认";
  return model.reasoning.efforts.find((candidate) => candidate.id === effort)?.name ?? effort;
}
function selectionEquals(current, proposed) {
  return current !== null && current.provider === proposed.provider && current.model === proposed.model && current.reasoningEffort === proposed.reasoningEffort;
}

// src/client/levelOne.ts
var OFFICIAL_PROVIDER_ID = "deepseek-official";
var ACCOUNT_PROVIDER_ID = "deepseek-account";
function leadingProvider(groups) {
  const nonEmpty = groups.filter((group) => group.models.length > 0);
  return nonEmpty.find((group) => group.id === OFFICIAL_PROVIDER_ID) ?? nonEmpty.find((group) => group.id === ACCOUNT_PROVIDER_ID);
}
function view(group) {
  return { id: group.id, name: providerDisplayName(group), models: group.models };
}
function levelOneSections(groups, favorites) {
  const byId = new Map(groups.map((group) => [group.id, group]));
  const sections = [];
  const seen = /* @__PURE__ */ new Set();
  const append = (group) => {
    if (group === void 0 || group.models.length === 0 || seen.has(group.id)) return;
    seen.add(group.id);
    sections.push(view(group));
  };
  append(leadingProvider(groups));
  for (const id of favorites) append(byId.get(id));
  if (sections.length === 0) {
    for (const group of groups) append(group);
  }
  return sections;
}

// src/client/modelDescriptions.ts
var SENTENCES = new Intl.Segmenter(void 0, { granularity: "sentence" });
var USE_CASE = /\b(?:suited (?:for|to)|designed (?:for|to)|built (?:for|to)|optimized (?:for|to)|excels (?:at|in)|strong at|specializes in|ideal for|intended for|model for)\b|适合|擅长|专为|可用于/u;
function completeSentence(line) {
  if (!/(?:\.{3}|…)$/u.test(line)) return line;
  const stem = line.replace(/(?:\.{3}|…)$/u, "").trimEnd();
  const uses = stem.match(/^((?:It|This model) is (?:designed|suited|built|optimized) for )([\w -]+(?:, [\w -]+)*),$/iu);
  const prefix = uses?.[1], phrases = uses?.[2];
  if (prefix !== void 0 && phrases !== void 0) {
    const list = phrases.split(", ");
    const last = list.pop() ?? "";
    return prefix + (list.length > 0 ? list.join(", ") + " and " + last : last) + ".";
  }
  const clause = stem.match(/^(.+\bmodel for [^,]+), (?:suited|designed|built|optimized)$/iu);
  return clause?.[1] === void 0 ? void 0 : clause[1] + ".";
}
function modelIntro(text) {
  const plain = text?.slice(0, 8e3).replace(/\[([^\]\r\n]+)\]\([^\r\n)]+\)/gu, "$1").replace(/^\s*(?:#{1,6} |[-*] )/gmu, "").replace(/\*\*|__/gu, "").replace(/\x60/gu, "").trim();
  if (!plain) return void 0;
  const sentences = plain.split(/\r?\n+/u).flatMap((line) => Array.from(SENTENCES.segment(line), (item) => completeSentence(item.segment.trim())).filter((sentence2) => Boolean(sentence2)));
  const sentence = sentences.find((line) => USE_CASE.test(line.toLowerCase())) ?? sentences.find((line) => /\bsupports?\b|支持/iu.test(line)) ?? sentences[0];
  return sentence?.replace(/\s+/gu, " ");
}
var modelKey = (value) => value.trim().toLowerCase();
function addAlias(map, key, intro) {
  if (!key) return;
  const candidate = intro ?? null;
  if (!map.has(key)) map.set(key, candidate);
  else if (map.get(key) !== candidate) map.set(key, null);
}
function publicModelIntros(payload) {
  if (typeof payload !== "object" || payload === null || !("data" in payload) || !Array.isArray(payload.data)) return void 0;
  const exact = /* @__PURE__ */ new Map();
  const aliases = /* @__PURE__ */ new Map();
  const owners = /* @__PURE__ */ new Map();
  for (const row of payload.data) {
    if (typeof row !== "object" || row === null || typeof row.id !== "string") continue;
    const id = modelKey(row.id);
    if (!/^[a-z0-9_-]+\/[a-z0-9._:+-]+$/u.test(id)) continue;
    const intro = modelIntro(typeof row.description === "string" ? row.description : void 0);
    addAlias(exact, id, intro);
    const slug = typeof row.canonical_slug === "string" ? modelKey(row.canonical_slug) : "";
    for (const alias of /* @__PURE__ */ new Set([id.split("/")[1] ?? "", slug, slug.split("/")[1] ?? ""])) {
      if (!alias || alias === id) continue;
      const owner = slug || id;
      if (!owners.has(alias)) owners.set(alias, owner);
      if (owners.get(alias) !== owner) aliases.set(alias, null);
      else addAlias(aliases, alias, intro);
    }
  }
  return exact.size > 0 ? { exact, aliases } : void 0;
}
function lookupPublicIntro(index, modelId, modelName) {
  if (index === void 0) return void 0;
  const key = modelKey(modelId);
  if (index.exact.has(key)) return index.exact.get(key) ?? void 0;
  if (index.aliases.has(key)) return index.aliases.get(key) ?? void 0;
  if (key.includes("/")) return void 0;
  const name = modelKey(modelName).replace(/[ _]+/gu, "-");
  return /\d/u.test(name) ? index.aliases.get(name) ?? void 0 : void 0;
}
var PUBLIC_CATALOG = "https://openrouter.ai/api/v1/models";
var cached;
var refreshAfter = 0;
var pending;
async function loadPublicModelIntros() {
  if (pending !== void 0) return pending;
  if (Date.now() < refreshAfter) return cached;
  pending = (async () => {
    try {
      const response = await fetch(PUBLIC_CATALOG, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(6e3)
      });
      const index = response.ok ? publicModelIntros(await response.json()) : void 0;
      if (index !== void 0) {
        cached = index;
        refreshAfter = Date.now() + 60 * 60 * 1e3;
        return cached;
      }
    } catch {
    }
    refreshAfter = Date.now() + 60 * 1e3;
    return cached;
  })();
  try {
    return await pending;
  } finally {
    pending = void 0;
  }
}

// src/client/ModelSeat.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var EMPTY_TEAM_STORE = {
  getSnapshot: () => null,
  subscribe: (_listener) => () => {
  }
};
var OPEN_DELAY_MODEL = 150;
var CLOSE_DELAY = 220;
var NARROW_WIDTH = 560;
var CARD_GAP = 6;
function ChevronRight() {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M6 3.6 10.4 8 6 12.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) });
}
function ChevronLeft() {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M10 3.6 5.6 8 10 12.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }) });
}
function CheckMark() {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M3.4 8.3 6.3 11.3 12.7 4.8", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round" }) });
}
function Spinner() {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-spinner", "aria-hidden": "true" });
}
function ModelRow(props) {
  const { groupId, model, description, selected, pending: pending2, disabled, onPick } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "button",
    {
      type: "button",
      role: "option",
      "aria-selected": selected,
      className: "dsh-qp-row",
      "data-selected": selected ? "true" : void 0,
      "data-qp-autofocus": selected ? "true" : void 0,
      disabled,
      "data-desc": description === void 0 ? void 0 : "true",
      title: description ?? model.name,
      onClick: () => {
        onPick(groupId, model);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-qp-row-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-name", children: model.name }),
          description === void 0 ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-desc", children: description })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-tail", "data-pending": pending2 ? "true" : void 0, children: pending2 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Spinner, {}) : selected ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CheckMark, {}) : null })
      ]
    }
  );
}
function friendlyError(error) {
  if (error.code === "session/writer-held") return "会话正在写入，暂时无法切换模型，请稍后重试。";
  if (error.code === "remote-access/denied" || error.code === "forbidden") return "当前连接没有切换模型的权限。";
  const message = error.message.trim() === "" ? "未知错误" : error.message;
  return "切换失败：" + message + "（" + error.code + "）";
}
function ModelSeat(props) {
  const { locked, useAccess, available, directory, load, select, preferences, team } = props;
  const state = (0, import_react4.useSyncExternalStore)(
    (0, import_react4.useCallback)((listener) => directory.subscribe(listener), [directory]),
    (0, import_react4.useCallback)(() => directory.getSnapshot(), [directory])
  );
  const allowed = useAccess("session/selectModel");
  const teamStore = team?.store ?? EMPTY_TEAM_STORE;
  const teamState = (0, import_react4.useSyncExternalStore)(
    (0, import_react4.useCallback)((listener) => teamStore.subscribe(listener), [teamStore]),
    (0, import_react4.useCallback)(() => teamStore.getSnapshot(), [teamStore])
  );
  const [panel, setPanel] = (0, import_react4.useState)(null);
  const [publicIntros, setPublicIntros] = (0, import_react4.useState)();
  const [pane, setPane] = (0, import_react4.useState)("level-one");
  const [openBy, setOpenBy] = (0, import_react4.useState)("click");
  const [query, setQuery] = (0, import_react4.useState)("");
  const [prefs, setPrefs] = (0, import_react4.useState)(EMPTY_PREFERENCES);
  const [prefsReady, setPrefsReady] = (0, import_react4.useState)(false);
  const [notice, setNotice] = (0, import_react4.useState)(null);
  const [selectionError, setSelectionError] = (0, import_react4.useState)(null);
  const [announcement, setAnnouncement] = (0, import_react4.useState)("");
  const [narrow, setNarrow] = (0, import_react4.useState)(() => window.innerWidth <= NARROW_WIDTH);
  const [geometry, setGeometry] = (0, import_react4.useState)(null);
  const [sideGeometry, setSideGeometry] = (0, import_react4.useState)(null);
  const [dragging, setDragging] = (0, import_react4.useState)(false);
  const [teamSaving, setTeamSaving] = (0, import_react4.useState)(false);
  const boxRef = (0, import_react4.useRef)(null);
  const modelTriggerRef = (0, import_react4.useRef)(null);
  const effortTriggerRef = (0, import_react4.useRef)(null);
  const modelCardRef = (0, import_react4.useRef)(null);
  const effortCardRef = (0, import_react4.useRef)(null);
  const sideCardRef = (0, import_react4.useRef)(null);
  const openTimer = (0, import_react4.useRef)(null);
  const closeTimer = (0, import_react4.useRef)(null);
  const lastActionRef = (0, import_react4.useRef)("load");
  const draggingRef = (0, import_react4.useRef)(false);
  const aliveRef = (0, import_react4.useRef)(true);
  const inFlightRef = (0, import_react4.useRef)(false);
  const requestSeq = (0, import_react4.useRef)(0);
  const lastSubmitKindRef = (0, import_react4.useRef)("model");
  const lastSelectionRef = (0, import_react4.useRef)(null);
  const lastTriggerRef = (0, import_react4.useRef)("model");
  const blocked = locked || !allowed;
  const busy = state.status === "selecting" || state.pending !== null;
  const currentInfo = (0, import_react4.useMemo)(() => findModel(state.groups, state.current), [state.groups, state.current]);
  const currentEffort = currentInfo === void 0 ? void 0 : effectiveEffort(state.current, currentInfo.group.id, currentInfo.model);
  const currentEffortLabel = currentInfo === void 0 ? "" : effortLabel(currentInfo.model, currentEffort);
  const currentLadder = (0, import_react4.useMemo)(
    () => currentInfo === void 0 ? { steps: [], index: 0 } : effortLadder(currentInfo.model, currentEffort),
    [currentInfo, currentEffort]
  );
  const ladderKey = currentInfo === void 0 ? "" : currentInfo.group.id + "\0" + currentInfo.model.id + "\0" + currentLadder.steps.map((step) => step.id ?? "").join("\0");
  const hasReasoning = currentInfo !== void 0 && currentInfo.model.reasoning !== void 0;
  const levelOne = (0, import_react4.useMemo)(
    () => levelOneSections(state.groups, prefs.favorites),
    [state.groups, prefs.favorites]
  );
  const searchResults = (0, import_react4.useMemo)(() => searchAllGroups(state.groups, query), [state.groups, query]);
  const vendorIntros = (0, import_react4.useMemo)(() => {
    const intros = /* @__PURE__ */ new Map();
    for (const group of state.groups) {
      for (const model of group.models) {
        const intro = modelIntro(model.description);
        if (intro !== void 0) intros.set(model, intro);
      }
    }
    return intros;
  }, [state.groups]);
  const needsPublicIntros = state.groups.some((group) => group.models.some((model) => !vendorIntros.has(model)));
  (0, import_react4.useEffect)(() => {
    if (panel !== "model" || !needsPublicIntros || !available) return;
    let active = true;
    void loadPublicModelIntros().then((index) => {
      if (active) setPublicIntros(index);
    });
    return () => {
      active = false;
    };
  }, [panel, needsPublicIntros, available]);
  const manageRows = (0, import_react4.useMemo)(
    () => manageProviders(state, prefs.favorites),
    [state.groups, state.failures, prefs.favorites]
  );
  const favoriteSet = (0, import_react4.useMemo)(() => new Set(prefs.favorites), [prefs.favorites]);
  const settled = catalogSettled(state);
  const modelText = currentInfo !== void 0 ? currentInfo.model.name : state.current !== null ? state.current.model : state.status === "loading" ? "加载中…" : "选择模型";
  const clearOpenTimer = (0, import_react4.useCallback)(() => {
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }, []);
  const clearCloseTimer = (0, import_react4.useCallback)(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);
  const clearTimers = (0, import_react4.useCallback)(() => {
    clearOpenTimer();
    clearCloseTimer();
  }, [clearOpenTimer, clearCloseTimer]);
  (0, import_react4.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTimers();
      draggingRef.current = false;
    };
  }, [clearTimers]);
  (0, import_react4.useEffect)(() => {
    if (!available) return;
    lastActionRef.current = "load";
    load();
  }, [available, load]);
  (0, import_react4.useEffect)(() => {
    const result = preferences.load();
    if (!aliveRef.current) return;
    setPrefs(result.preferences);
    setPrefsReady(true);
    if (result.issue === "corrupt") setNotice("本地偏好数据已损坏，已重置为空。");
    else if (result.issue === "unavailable") setNotice("无法读取本地偏好，本次选择仅在当前页面有效。");
  }, [preferences]);
  (0, import_react4.useEffect)(() => {
    const update = () => {
      setNarrow(window.innerWidth <= NARROW_WIDTH);
    };
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
    };
  }, []);
  const measure = (0, import_react4.useCallback)(() => {
    const box = boxRef.current;
    if (box === null) return;
    const rect = box.getBoundingClientRect();
    setGeometry({
      right: Math.max(8, window.innerWidth - rect.right),
      bottom: Math.max(8, window.innerHeight - rect.top + CARD_GAP),
      maxHeight: Math.max(0, rect.top - CARD_GAP - 8)
    });
  }, []);
  (0, import_react4.useLayoutEffect)(() => {
    if (panel === null) {
      setGeometry(null);
      return;
    }
    measure();
    const update = () => {
      measure();
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [panel, measure]);
  (0, import_react4.useLayoutEffect)(() => {
    if (panel !== "model" || narrow || pane === "level-one") {
      setSideGeometry(null);
      return;
    }
    const modelCard = modelCardRef.current;
    const sideCard = sideCardRef.current;
    if (modelCard === null || sideCard === null) return;
    const modelRect = modelCard.getBoundingClientRect();
    const sideWidth = sideCard.offsetWidth;
    const margin = 8;
    const right = modelRect.right + CARD_GAP;
    const fitsRight = right + sideWidth <= window.innerWidth - margin;
    const left = fitsRight ? right : Math.max(margin, modelRect.left - CARD_GAP - sideWidth);
    const desiredHeight = Math.min(520, window.innerHeight - margin * 2);
    const top = Math.max(margin, Math.min(
      modelRect.bottom - desiredHeight,
      window.innerHeight - desiredHeight - margin
    ));
    setSideGeometry({
      left,
      top,
      maxHeight: Math.max(0, window.innerHeight - top - margin)
    });
  }, [panel, narrow, pane, geometry, levelOne, searchResults, manageRows, publicIntros]);
  const closePanel = (0, import_react4.useCallback)((restoreFocus) => {
    clearTimers();
    setPanel(null);
    setPane("level-one");
    setQuery("");
    setSelectionError(null);
    if (restoreFocus) {
      const trigger = lastTriggerRef.current === "effort" ? effortTriggerRef.current : modelTriggerRef.current;
      queueMicrotask(() => {
        trigger?.focus();
      });
    }
  }, [clearTimers]);
  const openPanel = (0, import_react4.useCallback)((next, by) => {
    if (blocked || !available) return;
    clearTimers();
    lastTriggerRef.current = next;
    if (panel === next) {
      if (by === "click") {
        if (openBy === "hover") setOpenBy("click");
        else closePanel(true);
      }
      return;
    }
    setSelectionError(null);
    setAnnouncement("");
    setPanel(next);
    setOpenBy(by);
    if (next === "model") {
      setPane("level-one");
      setQuery("");
      if (state.status === "idle") {
        lastActionRef.current = "load";
        load();
      }
    }
  }, [blocked, available, clearTimers, panel, closePanel, state.status, load, openBy]);
  const scheduleOpen = (0, import_react4.useCallback)((next) => {
    if (next !== "model" || blocked || !available || panel === "effort" || panel !== null && openBy === "click") return;
    clearCloseTimer();
    if (panel === next) return;
    clearOpenTimer();
    if (panel !== null) {
      openPanel(next, "hover");
      return;
    }
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      openPanel(next, "hover");
    }, OPEN_DELAY_MODEL);
  }, [blocked, available, clearCloseTimer, clearOpenTimer, panel, openPanel, openBy]);
  const hoveredCard = (0, import_react4.useCallback)(() => {
    for (const element of [boxRef.current, modelCardRef.current, sideCardRef.current, effortCardRef.current]) {
      if (element !== null && element.matches(":hover")) return true;
    }
    return false;
  }, []);
  const scheduleClose = (0, import_react4.useCallback)(() => {
    clearOpenTimer();
    clearCloseTimer();
    if (draggingRef.current || openBy === "click" || panel === "effort" || pane !== "level-one") return;
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      if (draggingRef.current || hoveredCard()) return;
      closePanel(false);
    }, CLOSE_DELAY);
  }, [clearOpenTimer, clearCloseTimer, hoveredCard, closePanel, openBy, panel, pane]);
  const cancelClose = (0, import_react4.useCallback)(() => {
    clearCloseTimer();
  }, [clearCloseTimer]);
  (0, import_react4.useEffect)(() => {
    if (panel === null) return;
    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      for (const element of [boxRef.current, modelCardRef.current, sideCardRef.current, effortCardRef.current]) {
        if (element !== null && element.contains(target)) return;
      }
      closePanel(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [panel, closePanel]);
  (0, import_react4.useEffect)(() => {
    if (panel === null) return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (draggingRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      closePanel(true);
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [panel, closePanel]);
  (0, import_react4.useLayoutEffect)(() => {
    if (panel === null || openBy !== "click") return;
    const card = panel === "model" ? modelCardRef.current : effortCardRef.current;
    if (card === null) return;
    const target = card.querySelector("[data-qp-autofocus]") ?? card.querySelector('input:not([disabled]), button:not([disabled]), [role="slider"]');
    target?.focus({ preventScroll: true });
  }, [panel, pane, openBy, prefsReady, narrow]);
  (0, import_react4.useEffect)(() => {
    if (panel !== null && (blocked || !available)) closePanel(false);
  }, [panel, blocked, available, closePanel]);
  (0, import_react4.useEffect)(() => {
    if (selectionError === null || lastSubmitKindRef.current !== "effort") return;
    const failed = lastSelectionRef.current;
    if (failed === null || sameRoute(state.current, failed.provider, failed.model)) return;
    lastSelectionRef.current = null;
    setSelectionError(null);
  }, [state.current, selectionError]);
  if (!available) return null;
  const updateFavorites = (favorites) => {
    const next = { version: 1, favorites: [...favorites] };
    setPrefs(next);
    try {
      const result = preferences.save(next);
      if (!result.ok) setNotice("浏览器阻止了偏好保存，本次修改仅在当前页面有效。");
    } catch {
      setNotice("浏览器阻止了偏好保存，本次修改仅在当前页面有效。");
    }
  };
  const toggleFavoriteId = (id) => {
    updateFavorites(toggleFavorite(prefs.favorites, id));
  };
  const selectAllAvailable = () => {
    updateFavorites(mergeFavorites(
      prefs.favorites,
      state.groups.filter((group) => group.models.length > 0).map((group) => group.id)
    ));
  };
  const toggleTeam = async () => {
    if (team === void 0 || teamState === null || blocked || teamSaving) return;
    setTeamSaving(true);
    setSelectionError(null);
    try {
      const result = await team.select(!teamState.enabled);
      if (result !== void 0 && !result.ok) setSelectionError("多智能体协作切换失败：" + result.error.message);
    } finally {
      setTeamSaving(false);
    }
  };
  const submitSelection = async (selection, kind) => {
    if (!available) {
      setSelectionError("此会话不支持切换模型。");
      return false;
    }
    if (locked) {
      setSelectionError("会话正在忙，暂时无法切换模型。");
      return false;
    }
    if (!allowed) {
      setSelectionError("当前连接没有切换模型的权限。");
      return false;
    }
    if (inFlightRef.current) return false;
    inFlightRef.current = true;
    lastActionRef.current = "select";
    lastSubmitKindRef.current = kind;
    const sequence = ++requestSeq.current;
    lastSelectionRef.current = selection;
    setSelectionError(null);
    setAnnouncement("");
    try {
      const result = await select(selection);
      if (!aliveRef.current || sequence !== requestSeq.current) return false;
      if (result === void 0) {
        setSelectionError("此会话不支持切换模型。");
        setAnnouncement("切换失败：此会话不支持切换模型。");
        return false;
      }
      if (!result.ok) {
        const message = friendlyError(result.error);
        setSelectionError(message);
        setAnnouncement("切换失败：" + message);
        return false;
      }
      if (kind === "model") {
        closePanel(true);
        setAnnouncement("已切换模型，将在下一请求生效。");
      } else {
        setAnnouncement("已切换推理等级，将在下一请求生效。");
      }
      return true;
    } catch (error) {
      if (!aliveRef.current || sequence !== requestSeq.current) return false;
      const message = error instanceof Error ? error.message : String(error);
      setSelectionError("切换失败：" + message);
      setAnnouncement("切换失败：" + message);
      return false;
    } finally {
      inFlightRef.current = false;
    }
  };
  const pickModel = (groupId, model) => {
    if (busy) return;
    const selection = selectionForModel(state.current, groupId, model);
    if (selectionEquals(state.current, selection)) {
      closePanel(true);
      return;
    }
    void submitSelection(selection, "model");
  };
  const pickEffort = async (effort) => {
    if (currentInfo === void 0) return false;
    const selection = selectionForEffort(currentInfo.group.id, currentInfo.model, effort);
    if (selectionEquals(state.current, selection)) return true;
    return submitSelection(selection, "effort");
  };
  const handleDragChange = (active) => {
    draggingRef.current = active;
    setDragging(active);
    if (active) clearCloseTimer();
  };
  const onTriggerKeyDown = (next) => (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    openPanel(next, "click");
  };
  const modelTitle = currentInfo === void 0 ? state.status === "loading" ? "正在加载模型…" : "选择模型" : providerDisplayName(currentInfo.group) + " / " + currentInfo.model.name;
  const renderModelRow = (groupId, model, key) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
    ModelRow,
    {
      groupId,
      description: vendorIntros.get(model) ?? lookupPublicIntro(publicIntros, model.id, model.name),
      model,
      selected: sameRoute(state.current, groupId, model.id),
      pending: state.pending !== null && state.pending.provider === groupId && state.pending.model === model.id,
      disabled: busy,
      onPick: pickModel
    },
    key
  );
  const renderLoadState = () => {
    if (lastActionRef.current !== "load") return null;
    if (state.status === "loading") {
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-state", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Spinner, {}),
        "正在加载模型…"
      ] });
    }
    if (state.error !== null) {
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-state dsh-qp-state-error", role: "alert", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
          "加载失败：",
          state.error
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dsh-qp-link", onClick: () => {
          lastActionRef.current = "load";
          load();
        }, children: "重试" })
      ] });
    }
    return null;
  };
  const renderErrorStrip = () => selectionError === null ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-error", role: "alert", children: selectionError });
  const renderNotice = () => notice === null ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-notice", role: "status", children: notice });
  const renderLevelOne = () => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-scroll", role: "listbox", "aria-label": "模型", children: [
      renderLoadState(),
      levelOne.map((group) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-group", role: "group", "aria-label": group.name, children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-group-name", children: group.name }),
        group.models.map((model) => renderModelRow(group.id, model, "one:" + group.id + ":" + model.id))
      ] }, group.id)),
      settled && levelOne.length === 0 && state.status !== "error" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-state", children: "暂无可选模型" })
    ] }),
    teamState !== null && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        className: "dsh-qp-team-row",
        role: "switch",
        "aria-checked": teamState.enabled,
        "aria-label": "多智能体协作",
        disabled: blocked || teamSaving,
        onClick: () => {
          void toggleTeam();
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-qp-row-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-name", children: "多智能体协作" }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-desc", children: "通过共享任务板协调多个智能体，适合复杂任务" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-team-state", children: teamSaving ? "保存中…" : teamState.enabled ? "开启" : "关闭" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-team-chevron", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ChevronRight, {}) })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-divider", role: "separator" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        className: "dsh-qp-more",
        onClick: () => {
          clearTimers();
          setOpenBy("click");
          setPane(pane === "level-one" ? "more" : "level-one");
          setQuery("");
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "更多模型" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ChevronRight, {})
        ]
      }
    ),
    renderNotice(),
    renderErrorStrip()
  ] });
  const renderMore = () => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-search-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      "input",
      {
        className: "dsh-qp-search",
        type: "search",
        value: query,
        placeholder: "搜索模型或供应商",
        "aria-label": "搜索模型或供应商",
        "data-qp-autofocus": "true",
        onChange: (event) => {
          setQuery(event.target.value);
        },
        onKeyDown: (event) => {
          if (event.key === "Escape" && query !== "") {
            event.stopPropagation();
            setQuery("");
          }
        }
      }
    ) }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-scroll", role: "listbox", "aria-label": "所有模型", children: [
      renderLoadState(),
      searchResults.map((group) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-group", role: "group", "aria-label": group.name, children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-group-name", children: group.name }),
        group.models.map((model) => renderModelRow(group.id, model, "all:" + group.id + ":" + model.id))
      ] }, group.id)),
      settled && searchResults.length === 0 && state.status !== "error" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-state", children: query.trim() === "" ? "暂无可选模型" : "没有匹配的模型" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-divider", role: "separator" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "dsh-qp-more", onClick: () => {
      setPane("manage");
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "管理快捷供应商" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ChevronRight, {})
    ] }),
    renderErrorStrip()
  ] });
  const renderManage = () => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-manage-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-qp-back",
          "aria-label": "返回模型列表",
          onClick: () => {
            setPane("more");
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ChevronLeft, {})
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-manage-title", children: "管理快捷供应商" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-qp-manage-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-qp-link",
            disabled: state.groups.every((group) => group.models.length === 0),
            onClick: selectAllAvailable,
            children: "全选"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-qp-link",
            disabled: prefs.favorites.length === 0,
            onClick: () => {
              updateFavorites([]);
            },
            children: "清空"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-qp-scroll dsh-qp-manage-list", children: manageRows.map((row) => {
      const favorite = favoriteSet.has(row.id);
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "button",
        {
          type: "button",
          className: "dsh-qp-manage-row",
          "aria-pressed": favorite,
          "data-checked": favorite ? "true" : void 0,
          onClick: () => {
            toggleFavoriteId(row.id);
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-checkbox", "aria-hidden": "true", children: favorite ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CheckMark, {}) : null }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-qp-row-main", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-name", children: row.name }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-row-desc", children: row.failure ?? row.modelCount + " 个模型" })
            ] })
          ]
        },
        row.id
      );
    }) }),
    renderErrorStrip()
  ] });
  const isMorePane = pane === "more" || pane === "manage";
  const paneTitle = pane === "manage" ? "管理快捷供应商" : "更多模型";
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-qp-root", "data-locked": blocked ? "true" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "span",
      {
        ref: boxRef,
        className: "dsh-qp-box",
        "data-open": panel !== null ? "true" : void 0,
        "data-dragging": dragging ? "true" : void 0,
        onPointerEnter: cancelClose,
        onPointerLeave: scheduleClose,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              ref: modelTriggerRef,
              type: "button",
              className: "dsh-qp-btn dsh-qp-model-btn",
              "aria-haspopup": "dialog",
              "aria-expanded": panel === "model",
              "aria-label": "选择模型：" + modelTitle,
              "aria-disabled": blocked || void 0,
              "data-open": panel === "model" ? "true" : void 0,
              title: modelTitle,
              onPointerEnter: () => {
                scheduleOpen("model");
              },
              onFocus: () => {
                cancelClose();
              },
              onClick: () => {
                openPanel("model", "click");
              },
              onKeyDown: onTriggerKeyDown("model"),
              children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-model-text", children: modelText })
            }
          ),
          hasReasoning && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              ref: effortTriggerRef,
              type: "button",
              className: "dsh-qp-btn dsh-qp-effort-btn",
              "aria-haspopup": "dialog",
              "aria-expanded": panel === "effort",
              "aria-label": "推理等级：" + currentEffortLabel,
              "aria-disabled": blocked || void 0,
              "data-open": panel === "effort" ? "true" : void 0,
              "data-apex": isTopEffort(currentLadder.steps, currentLadder.index) ? "true" : void 0,
              title: "推理等级：" + currentEffortLabel,
              onPointerEnter: clearTimers,
              onFocus: () => {
                cancelClose();
              },
              onClick: () => {
                openPanel("effort", "click");
              },
              onKeyDown: onTriggerKeyDown("effort"),
              children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-effort-text", children: currentEffortLabel })
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-sr", role: "status", "aria-live": "polite", children: announcement }),
    panel === "model" && (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
          "div",
          {
            ref: modelCardRef,
            className: "dsh-qp-pop dsh-qp-model-pop",
            role: "dialog",
            "aria-label": narrow && isMorePane ? paneTitle : "选择模型",
            "aria-modal": "false",
            "data-narrow": narrow ? "true" : void 0,
            "data-pane": pane,
            style: geometry === null ? { visibility: "hidden" } : { right: geometry.right, bottom: geometry.bottom, maxHeight: geometry.maxHeight },
            onPointerEnter: cancelClose,
            onPointerLeave: scheduleClose,
            children: [
              narrow && isMorePane && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-qp-manage-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "dsh-qp-back",
                    "aria-label": "返回模型列表",
                    onClick: () => {
                      setPane("level-one");
                    },
                    children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ChevronLeft, {})
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-qp-manage-title", children: paneTitle })
              ] }),
              narrow && isMorePane ? pane === "manage" ? renderManage() : renderMore() : renderLevelOne()
            ]
          }
        ),
        !narrow && isMorePane && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "div",
          {
            ref: sideCardRef,
            className: "dsh-qp-pop dsh-qp-side-pop",
            role: "dialog",
            "aria-label": paneTitle,
            "aria-modal": "false",
            "data-pane": pane,
            style: sideGeometry === null ? { visibility: "hidden" } : { left: sideGeometry.left, top: sideGeometry.top, maxHeight: sideGeometry.maxHeight },
            onPointerEnter: cancelClose,
            onPointerLeave: scheduleClose,
            children: pane === "manage" ? renderManage() : renderMore()
          }
        )
      ] }),
      document.body
    ),
    panel === "effort" && currentInfo !== void 0 && (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          ref: effortCardRef,
          className: "dsh-qp-pop dsh-qp-effort-pop",
          role: "dialog",
          "aria-label": "推理等级",
          "aria-modal": "false",
          style: geometry === null ? { visibility: "hidden" } : { right: geometry.right, bottom: geometry.bottom, maxHeight: geometry.maxHeight },
          onPointerEnter: cancelClose,
          onPointerLeave: scheduleClose,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              EffortSlider,
              {
                steps: currentLadder.steps,
                hostIndex: currentLadder.index,
                hostId: currentEffort,
                disabled: busy || blocked,
                onSubmit: pickEffort,
                onDragChange: handleDragChange
              },
              ladderKey
            ),
            renderErrorStrip()
          ]
        }
      ),
      document.body
    )
  ] });
}

// src/client/styles.ts
var QUICK_PROVIDERS_CSS = String.raw`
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

.dsh-qp-row[data-desc='true'] {
  min-height: 34px;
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
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  margin: 2px 0 0;
  padding: 3px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-qp-team-row:hover:not(:disabled) { background: var(--qp-hover); }
}

.dsh-qp-team-row:focus-visible {
  outline: 2px solid var(--qp-accent);
  outline-offset: -2px;
}

.dsh-qp-team-row:disabled {
  opacity: 0.6;
  cursor: default;
}

.dsh-qp-team-state {
  flex: none;
  color: var(--qp-label-2);
  font-size: 11px;
}

.dsh-qp-team-chevron {
  flex: none;
  display: inline-flex;
  color: var(--qp-caption);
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
`;

// src/client/index.tsx
var inject = ["slots", "modelDirectories", "sessions", "remoteAccess", "remote"];
function apply(ctx) {
  ctx.effect(() => {
    const style = document.createElement("style");
    style.dataset["dshQuickProviders"] = "";
    style.textContent = QUICK_PROVIDERS_CSS;
    document.head.append(style);
    return () => {
      style.remove();
    };
  }, "quick-providers: styles");
  const preferences = createPreferenceStore();
  ctx.slots.inject("conversation.input.model", () => ctx.slots.register({
    name: "conversation.input.model",
    // The native entry stays registered at the default priority 0. A lower
    // rank wins the single slot's cell; the native entry remains the fallback
    // without a second mount or any DOM hiding.
    priority: -100,
    inject: (sessionId) => {
      const directory = ctx.modelDirectories.directoryFor(sessionId);
      const available = ctx.sessions.subagentAddress(sessionId) === void 0;
      const access = ctx.remoteAccess.source("session", sessionId, "session/selectModel");
      const sessionList = ctx.sessions.list;
      const teamStore = {
        getSnapshot: () => {
          const value = sessionList?.getSnapshot().projectionsBySession?.[sessionId]?.values?.agentTeam;
          return value === void 0 ? null : value;
        },
        subscribe: (listener) => sessionList?.subscribe?.(listener) ?? (() => {
        })
      };
      const remoteTeams = ctx.remote?.agentTeams;
      return {
        available,
        directory: directory.store,
        load: () => {
          if (!available) return;
          directory.load().catch(() => {
          });
        },
        select: async (selection) => {
          if (!available) return void 0;
          let canSelect = false;
          try {
            canSelect = access.getSnapshot();
          } catch {
            canSelect = false;
          }
          if (!canSelect) {
            return { ok: false, error: { code: "forbidden", message: "当前连接没有切换模型的权限" } };
          }
          try {
            const result = await directory.select(selection);
            return result.ok ? { ok: true, value: void 0 } : { ok: false, error: { code: result.error.code, message: result.error.message } };
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            return { ok: false, error: { code: "select-failed", message } };
          }
        },
        team: {
          store: teamStore,
          select: async (enabled) => {
            if (!available) return void 0;
            const setEnabled = remoteTeams?.setEnabled;
            if (setEnabled === void 0) {
              return { ok: false, error: { code: "team-unavailable", message: "当前 DSH 未启用多智能体协作" } };
            }
            try {
              const result = await setEnabled(sessionId, enabled);
              return result.ok ? { ok: true, value: void 0 } : { ok: false, error: result.error };
            } catch (error) {
              return { ok: false, error: { code: "team-select-failed", message: error instanceof Error ? error.message : String(error) } };
            }
          }
        },
        preferences
      };
    }
  }, ModelSeat));
}

    return module.exports;
  }
});
