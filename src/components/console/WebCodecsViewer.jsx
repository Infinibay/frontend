'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, ResponsiveStack } from '@infinibay/harbor';
import {
  ArrowLeft,
  Download,
  FileDown,
  Globe,
  Maximize2,
  Minimize2,
  RefreshCw,
  Stethoscope,
} from 'lucide-react';
import { toast } from 'sonner';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:console:webcodecs');

const VIDEO_META_LEN = 26;
const CODEC_RAW_BGRA = 2;

const CODEC_CONFIG_MAP = {
  0: { webcodecs: 'avc1.42E01E', label: 'H.264' },
  1: { webcodecs: 'hev1.1.6.L93.B0', label: 'HEVC' },
  2: { webcodecs: null, label: 'RAW' },
  3: { webcodecs: 'av01.0.04M.08', label: 'AV1' },
  H264: { webcodecs: 'avc1.42E01E', label: 'H.264', id: 0 },
  Hevc: { webcodecs: 'hev1.1.6.L93.B0', label: 'HEVC', id: 1 },
  RawBgra: { webcodecs: null, label: 'RAW', id: 2 },
  Av1: { webcodecs: 'av01.0.04M.08', label: 'AV1', id: 3 },
};

// Maps DOM KeyboardEvent.code to XT Set 1 scancodes (extended 0xE0 keys encoded
// with bit 7 set, matching QEMU D-Bus and RFB extended key events).
const CODE_TO_XT_SCANCODE = {
  Escape: 0x01,
  Digit1: 0x02,
  Digit2: 0x03,
  Digit3: 0x04,
  Digit4: 0x05,
  Digit5: 0x06,
  Digit6: 0x07,
  Digit7: 0x08,
  Digit8: 0x09,
  Digit9: 0x0a,
  Digit0: 0x0b,
  Minus: 0x0c,
  Equal: 0x0d,
  Backspace: 0x0e,
  Tab: 0x0f,
  KeyQ: 0x10,
  KeyW: 0x11,
  KeyE: 0x12,
  KeyR: 0x13,
  KeyT: 0x14,
  KeyY: 0x15,
  KeyU: 0x16,
  KeyI: 0x17,
  KeyO: 0x18,
  KeyP: 0x19,
  BracketLeft: 0x1a,
  BracketRight: 0x1b,
  Enter: 0x1c,
  ControlLeft: 0x1d,
  KeyA: 0x1e,
  KeyS: 0x1f,
  KeyD: 0x20,
  KeyF: 0x21,
  KeyG: 0x22,
  KeyH: 0x23,
  KeyJ: 0x24,
  KeyK: 0x25,
  KeyL: 0x26,
  Semicolon: 0x27,
  Quote: 0x28,
  Backquote: 0x29,
  ShiftLeft: 0x2a,
  Backslash: 0x2b,
  KeyZ: 0x2c,
  KeyX: 0x2d,
  KeyC: 0x2e,
  KeyV: 0x2f,
  KeyB: 0x30,
  KeyN: 0x31,
  KeyM: 0x32,
  Comma: 0x33,
  Period: 0x34,
  Slash: 0x35,
  ShiftRight: 0x36,
  NumpadMultiply: 0x37,
  AltLeft: 0x38,
  Space: 0x39,
  CapsLock: 0x3a,
  F1: 0x3b,
  F2: 0x3c,
  F3: 0x3d,
  F4: 0x3e,
  F5: 0x3f,
  F6: 0x40,
  F7: 0x41,
  F8: 0x42,
  F9: 0x43,
  F10: 0x44,
  NumLock: 0x45,
  ScrollLock: 0x46,
  Numpad7: 0x47,
  Numpad8: 0x48,
  Numpad9: 0x49,
  NumpadSubtract: 0x4a,
  Numpad4: 0x4b,
  Numpad5: 0x4c,
  Numpad6: 0x4d,
  NumpadAdd: 0x4e,
  Numpad1: 0x4f,
  Numpad2: 0x50,
  Numpad3: 0x51,
  Numpad0: 0x52,
  NumpadDecimal: 0x53,
  IntlBackslash: 0x56,
  F11: 0x57,
  F12: 0x58,
  NumpadEnter: 0x9c,
  ControlRight: 0x9d,
  NumpadDivide: 0xb5,
  PrintScreen: 0xb7,
  AltRight: 0xb8,
  Home: 0xc7,
  ArrowUp: 0xc8,
  PageUp: 0xc9,
  ArrowLeft: 0xcb,
  ArrowRight: 0xcd,
  End: 0xcf,
  ArrowDown: 0xd0,
  PageDown: 0xd1,
  Insert: 0xd2,
  Delete: 0xd3,
  MetaLeft: 0xdb,
  MetaRight: 0xdc,
  ContextMenu: 0xdd,
};

function buildAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (typeof window !== 'undefined' && window.localStorage) {
    const token = window.localStorage.getItem('token')?.trim();
    if (token) {
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
  }
  return headers;
}

function computePercentile(samples, percentile) {
  if (!Array.isArray(samples) || samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * percentile) - 1),
  );
  return Math.round(sorted[idx] * 10) / 10;
}

function clampEven(value, min, max) {
  const clamped = Math.min(max, Math.max(min, Math.round(value)));
  return clamped & ~1;
}

function buildStreamUrl(machineId, width, height) {
  const base = getBackendBaseUrl().replace(/\/+$/, '');
  const wsBase = base.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
  const params = new URLSearchParams();
  if (width && height) {
    params.set('width', String(clampEven(width, 640, 3840)));
    params.set('height', String(clampEven(height, 480, 2160)));
  }
  if (typeof window !== 'undefined') {
    const token = window.localStorage?.getItem('token')?.trim();
    if (token) {
      params.set('token', token);
    }
  }
  const qs = params.toString();
  return `${wsBase}/api/machines/${encodeURIComponent(machineId)}/stream${qs ? `?${qs}` : ''}`;
}

function resolveStatusMeta(status) {
  switch (status) {
    case 'connected':
      return { dotClass: 'bg-success', label: 'Connected' };
    case 'connecting':
      return { dotClass: 'bg-warning animate-pulse', label: 'Connecting…' };
    case 'error':
      return { dotClass: 'bg-danger', label: 'Error' };
    default:
      return { dotClass: 'bg-fg-subtle', label: 'Disconnected' };
  }
}

export function WebCodecsViewer({
  machineId,
  machineName,
  onBack,
  onDownloadNative,
  onDownloadFile,
}) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const wsRef = useRef(null);
  const decoderRef = useRef(null);
  const activeCodecRef = useRef(null);
  const awaitingKeyframeRef = useRef(true);
  const rawImageDataRef = useRef(null);
  const fbSizeRef = useRef({ width: 1280, height: 720 });
  const frameCountRef = useRef(0);
  const lastFpsRef = useRef(0);
  const pFrameDropsRef = useRef(0);
  const decodeStartTimesRef = useRef(new Map());
  const decodeDurationsMsRef = useRef([]);
  const rttMsRef = useRef(null);
  const pressedKeysRef = useRef(new Set());
  const lastResizeSentRef = useRef({ width: 0, height: 0 });
  const statusRef = useRef('connecting');

  const [supported, setSupported] = useState(true);
  const [isSecure, setIsSecure] = useState(true);
  const [status, setStatus] = useState('connecting');
  const [errorMessage, setErrorMessage] = useState(null);
  const [streamInfo, setStreamInfo] = useState({ width: 0, height: 0, codec: '' });
  const [liveFps, setLiveFps] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reconnectNonce, setReconnectNonce] = useState(0);
  const [sendingDiagnostics, setSendingDiagnostics] = useState(false);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    const hasWebCodecs =
      typeof window !== 'undefined' &&
      typeof window.VideoDecoder !== 'undefined' &&
      typeof window.EncodedVideoChunk !== 'undefined';
    setSupported(hasWebCodecs);
    setIsSecure(typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true);
  }, []);

  const sendInput = useCallback((payload) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore transient send errors while closing
    }
  }, []);

  const releaseAllKeys = useCallback(() => {
    const pressed = pressedKeysRef.current;
    if (pressed.size === 0) return;
    for (const scancode of pressed) {
      sendInput({ type: 'key', scancode, pressed: false });
    }
    pressed.clear();
  }, [sendInput]);

  // Sample decoded FPS once per second without re-rendering per frame
  useEffect(() => {
    if (!supported) return undefined;
    const timer = setInterval(() => {
      const fps = frameCountRef.current;
      lastFpsRef.current = fps;
      setLiveFps(fps);
      frameCountRef.current = 0;
    }, 1000);
    return () => clearInterval(timer);
  }, [supported]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Release held keys when the window loses focus
  useEffect(() => {
    window.addEventListener('blur', releaseAllKeys);
    return () => window.removeEventListener('blur', releaseAllKeys);
  }, [releaseAllKeys]);

  // Main WebSocket + VideoDecoder lifecycle
  useEffect(() => {
    if (!supported || !machineId || typeof window === 'undefined' || typeof window.VideoDecoder === 'undefined') {
      return undefined;
    }

    let disposed = false;
    setStatus('connecting');
    setErrorMessage(null);
    frameCountRef.current = 0;
    lastFpsRef.current = 0;
    pFrameDropsRef.current = 0;
    decodeStartTimesRef.current.clear();
    decodeDurationsMsRef.current = [];
    rttMsRef.current = null;
    setLiveFps(0);
    awaitingKeyframeRef.current = true;
    activeCodecRef.current = null;
    rawImageDataRef.current = null;

    const closeDecoder = () => {
      const dec = decoderRef.current;
      decoderRef.current = null;
      activeCodecRef.current = null;
      if (dec) {
        try {
          if (dec.state !== 'closed') dec.close();
        } catch {
          // Ignore errors when closing an already-closed decoder
        }
      }
    };

    const drawDecodedFrame = (frame) => {
      try {
        const canvas = canvasRef.current;
        if (!canvas || disposed) return;
        const w = frame.displayWidth || frame.codedWidth;
        const h = frame.displayHeight || frame.codedHeight;
        if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
          canvas.width = w;
          canvas.height = h;
          fbSizeRef.current = { width: w, height: h };
          setStreamInfo((prev) =>
            prev.width === w && prev.height === h ? prev : { ...prev, width: w, height: h }
          );
        }
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.drawImage(frame, 0, 0);
        }
        const startedAt = decodeStartTimesRef.current.get(frame.timestamp);
        if (startedAt != null) {
          decodeStartTimesRef.current.delete(frame.timestamp);
          const elapsed = Math.max(0, performance.now() - startedAt);
          const samples = decodeDurationsMsRef.current;
          samples.push(elapsed);
          if (samples.length > 120) samples.shift();
        }
        frameCountRef.current += 1;
      } finally {
        frame.close();
      }
    };

    const drawRawBgra = (bytes, width, height) => {
      const canvas = canvasRef.current;
      if (!canvas || width <= 0 || height <= 0 || bytes.byteLength < width * height * 4) return;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        fbSizeRef.current = { width, height };
        setStreamInfo((prev) =>
          prev.width === width && prev.height === height
            ? prev
            : { ...prev, width, height }
        );
      }
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      let img = rawImageDataRef.current;
      if (!img || img.width !== width || img.height !== height) {
        img = ctx.createImageData(width, height);
        rawImageDataRef.current = img;
      }
      const dst = img.data;
      const total = width * height * 4;
      for (let i = 0; i < total; i += 4) {
        dst[i] = bytes[i + 2];
        dst[i + 1] = bytes[i + 1];
        dst[i + 2] = bytes[i];
        dst[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      frameCountRef.current += 1;
    };

    const ensureDecoder = (codecId, width, height) => {
      if (codecId === CODEC_RAW_BGRA) {
        closeDecoder();
        activeCodecRef.current = CODEC_RAW_BGRA;
        return null;
      }
      const entry = CODEC_CONFIG_MAP[codecId];
      if (!entry?.webcodecs) {
        return null;
      }
      const existing = decoderRef.current;
      if (existing && existing.state === 'configured' && activeCodecRef.current === codecId) {
        return existing;
      }
      closeDecoder();
      const decoder = new window.VideoDecoder({
        output: drawDecodedFrame,
        error: (err) => {
          debug.error('decode', 'VideoDecoder error', { error: err?.message });
          awaitingKeyframeRef.current = true;
          closeDecoder();
        },
      });
      // Omit `description` so WebCodecs accepts Annex-B start-code bitstreams.
      decoder.configure({
        codec: entry.webcodecs,
        ...(width > 0 ? { codedWidth: width } : {}),
        ...(height > 0 ? { codedHeight: height } : {}),
        optimizeForLatency: true,
      });
      decoderRef.current = decoder;
      activeCodecRef.current = codecId;
      awaitingKeyframeRef.current = true;
      return decoder;
    };

    const stageRect = stageRef.current?.getBoundingClientRect();
    const initialW = stageRect && stageRect.width >= 320 ? stageRect.width : 1280;
    const initialH = stageRect && stageRect.height >= 240 ? stageRect.height : 720;
    const url = buildStreamUrl(machineId, initialW, initialH);

    const wsConnectStartMs = performance.now();
    const ws = new WebSocket(url);
    ws.binaryType = 'arraybuffer';
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposed) return;
      rttMsRef.current = Math.max(0, performance.now() - wsConnectStartMs);
    };

    ws.onmessage = (event) => {
      if (disposed) return;

      if (typeof event.data === 'string') {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (msg.type === 'ready') {
          const w = Number(msg.width) || 1280;
          const h = Number(msg.height) || 720;
          const entry = CODEC_CONFIG_MAP[msg.codec] || { label: String(msg.codec || 'H.264'), id: 0 };
          fbSizeRef.current = { width: w, height: h };
          setStreamInfo({ width: w, height: h, codec: entry.label });
          setStatus('connected');
          setErrorMessage(null);
          if (typeof entry.id === 'number') {
            ensureDecoder(entry.id, w, h);
          }
          canvasRef.current?.focus();
        } else if (msg.type === 'error') {
          setStatus('error');
          setErrorMessage(msg.message || 'Streaming host returned an error.');
        }
        return;
      }

      if (!(event.data instanceof ArrayBuffer) || event.data.byteLength < VIDEO_META_LEN) {
        return;
      }

      const buf = event.data;
      const view = new DataView(buf);
      const timestampUs = Number(view.getBigUint64(8, true));
      const width = view.getUint16(20, true);
      const height = view.getUint16(22, true);
      const codecId = view.getUint8(24);
      const isKeyframe = (view.getUint8(25) & 1) !== 0;
      const payload = new Uint8Array(buf, VIDEO_META_LEN);

      if (codecId === CODEC_RAW_BGRA) {
        drawRawBgra(payload, width, height);
        return;
      }

      const decoder = ensureDecoder(codecId, width, height);
      if (!decoder || decoder.state !== 'configured') return;

      if (awaitingKeyframeRef.current && !isKeyframe) {
        return;
      }

      // Drop stale delta frames if the decoder queue backs up; resync on next keyframe
      if (!isKeyframe && decoder.decodeQueueSize > 3) {
        pFrameDropsRef.current += 1;
        awaitingKeyframeRef.current = true;
        return;
      }

      if (isKeyframe) {
        awaitingKeyframeRef.current = false;
      }

      try {
        if (decodeStartTimesRef.current.size >= 64) {
          const oldestKey = decodeStartTimesRef.current.keys().next().value;
          decodeStartTimesRef.current.delete(oldestKey);
        }
        decodeStartTimesRef.current.set(timestampUs, performance.now());
        decoder.decode(
          new window.EncodedVideoChunk({
            type: isKeyframe ? 'key' : 'delta',
            timestamp: timestampUs,
            data: payload,
          })
        );
      } catch (err) {
        decodeStartTimesRef.current.delete(timestampUs);
        if (!isKeyframe) pFrameDropsRef.current += 1;
        debug.error('decode', 'Failed to queue EncodedVideoChunk', { error: err?.message });
        awaitingKeyframeRef.current = true;
      }
    };

    ws.onerror = () => {
      if (disposed) return;
      setStatus((prev) => (prev === 'error' ? prev : 'error'));
      setErrorMessage((prev) => prev || 'Connection to the browser stream relay failed.');
    };

    ws.onclose = (ev) => {
      if (disposed) return;
      releaseAllKeys();
      if (ev.code !== 1000 && statusRef.current !== 'error') {
        setStatus('error');
        setErrorMessage(ev.reason || `Stream disconnected (code ${ev.code}).`);
      } else {
        setStatus((prev) => (prev === 'error' ? prev : 'disconnected'));
      }
    };

    return () => {
      disposed = true;
      releaseAllKeys();
      wsRef.current = null;
      try {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close(1000, 'Client closed');
        }
      } catch {
        // Ignore close errors
      }
      closeDecoder();
    };
  }, [supported, machineId, reconnectNonce, releaseAllKeys]);

  // Debounced resize notification when the viewer viewport changes
  useEffect(() => {
    if (!supported || typeof ResizeObserver === 'undefined' || !stageRef.current) {
      return undefined;
    }
    let timer = null;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || statusRef.current !== 'connected') return;
      const width = clampEven(entry.contentRect.width, 640, 3840);
      const height = clampEven(entry.contentRect.height, 480, 2160);
      if (width === lastResizeSentRef.current.width && height === lastResizeSentRef.current.height) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        lastResizeSentRef.current = { width, height };
        sendInput({ type: 'resize', width, height });
      }, 250);
    });
    observer.observe(stageRef.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [supported, sendInput]);

  // Attach non-passive wheel listener so preventDefault works without browser warnings
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !supported) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const dx = e.deltaX === 0 ? 0 : Math.sign(e.deltaX) * 120;
      const dy = e.deltaY === 0 ? 0 : -Math.sign(e.deltaY) * 120;
      if (dx !== 0 || dy !== 0) {
        sendInput({ type: 'mouse_wheel', dx, dy });
      }
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [supported, sendInput]);

  const mapPointerCoords = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const { width: fbW, height: fbH } = fbSizeRef.current;
    const normX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const normY = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return {
      x: Math.round(normX * Math.max(1, fbW - 1)),
      y: Math.round(normY * Math.max(1, fbH - 1)),
    };
  }, []);

  const handlePointerMove = useCallback(
    (e) => {
      const coords = mapPointerCoords(e);
      if (!coords) return;
      sendInput({ type: 'mouse_move', x: coords.x, y: coords.y, absolute: true });
    },
    [mapPointerCoords, sendInput]
  );

  const handlePointerDown = useCallback(
    (e) => {
      e.preventDefault();
      canvasRef.current?.focus();
      const coords = mapPointerCoords(e);
      if (coords) {
        sendInput({ type: 'mouse_move', x: coords.x, y: coords.y, absolute: true });
      }
      sendInput({ type: 'mouse_button', button: e.button + 1, pressed: true });
    },
    [mapPointerCoords, sendInput]
  );

  const handlePointerUp = useCallback(
    (e) => {
      e.preventDefault();
      sendInput({ type: 'mouse_button', button: e.button + 1, pressed: false });
    },
    [sendInput]
  );

  const handleKeyDown = useCallback(
    (e) => {
      const scancode = CODE_TO_XT_SCANCODE[e.code];
      if (!scancode) return;
      e.preventDefault();
      if (e.repeat && pressedKeysRef.current.has(scancode)) return;
      pressedKeysRef.current.add(scancode);
      sendInput({ type: 'key', scancode, pressed: true });
    },
    [sendInput]
  );

  const handleKeyUp = useCallback(
    (e) => {
      const scancode = CODE_TO_XT_SCANCODE[e.code];
      if (!scancode) return;
      e.preventDefault();
      pressedKeysRef.current.delete(scancode);
      sendInput({ type: 'key', scancode, pressed: false });
    },
    [sendInput]
  );

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen rejections
    }
  }, []);

  const handleSendDiagnostics = useCallback(async () => {
    if (!machineId || sendingDiagnostics) return;
    setSendingDiagnostics(true);
    try {
      const decoderBackend =
        activeCodecRef.current === CODEC_RAW_BGRA
          ? 'raw_bgra'
          : decoderRef.current
            ? 'webcodecs'
            : 'none';
      const navRtt =
        typeof navigator !== 'undefined' &&
        typeof navigator.connection?.rtt === 'number' &&
        navigator.connection.rtt > 0
          ? navigator.connection.rtt
          : null;
      const rttP50Ms =
        rttMsRef.current != null
          ? Math.round(rttMsRef.current * 10) / 10
          : navRtt != null
            ? navRtt
            : 0;
      const decodeP95Ms = computePercentile(decodeDurationsMsRef.current, 0.95);

      const snapshot = {
        client_type: 'webcodecs',
        decoder_backend: decoderBackend,
        rtt_p50_ms: rttP50Ms,
        fps: lastFpsRef.current,
        p_frame_drops: pFrameDropsRef.current,
        audio_underruns: 0,
        decode_p95_ms: decodeP95Ms,
      };

      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(machineId)}/client-snapshot`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify(snapshot),
        },
      );

      if (!res.ok) {
        let serverMsg = '';
        try {
          const body = await res.json();
          serverMsg = body?.error || body?.message || '';
        } catch {
          // Ignore non-JSON body
        }
        throw new Error(serverMsg || `HTTP ${res.status}`);
      }

      toast.success('Zero-PII client telemetry attached for 10 min', {
        description: `${snapshot.fps} fps · ${snapshot.decoder_backend} · decode p95 ${snapshot.decode_p95_ms} ms`,
      });
    } catch (err) {
      debug.warn('diagnostics', 'Failed to upload WebCodecs client telemetry snapshot', {
        machineId,
        error: err?.message,
      });
      toast.error('Could not send client diagnostics', {
        description:
          err?.message || 'Unable to attach client telemetry right now. Try again in a moment.',
      });
    } finally {
      setSendingDiagnostics(false);
    }
  }, [machineId, sendingDiagnostics]);

  const statusMeta = resolveStatusMeta(status);
  const resolutionLabel =
    streamInfo.width > 0 && streamInfo.height > 0
      ? `${streamInfo.width}×${streamInfo.height}`
      : '—';

  if (!supported) {
    return (
      <div
        className="min-h-screen w-full bg-surface text-fg flex items-center justify-center p-6"
        data-testid="webcodecs-unsupported"
      >
        <div className="w-full max-w-lg rounded-xl border border-border-default bg-surface-raised p-7 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-warning/10 border border-warning/20 flex items-center justify-center shrink-0">
              <Globe size={20} className="text-warning" />
            </div>
            <div>
              <h1 className="text-base font-semibold m-0 text-fg">
                Browser viewer unavailable
              </h1>
              <p className="text-xs text-fg-muted m-0 mt-0.5">
                {machineName || `Desktop ${machineId}`}
              </p>
            </div>
          </div>

          <Alert tone="warning" title="WebCodecs API is not available">
            {!isSecure
              ? 'Browsers disable WebCodecs on plain HTTP addresses other than localhost. Open Infinibay over HTTPS or use the native Infinibay Client instead.'
              : 'Your current browser does not support the WebCodecs VideoDecoder API. Switch to a modern Chromium, Firefox, or Safari browser, or use the native Infinibay Client.'}
          </Alert>

          <ResponsiveStack direction="row" gap={2} wrap>
            {onDownloadNative && (
              <Button
                variant="primary"
                size="sm"
                icon={<Download size={14} />}
                onClick={onDownloadNative}
              >
                Download native app
              </Button>
            )}
            {onDownloadFile && (
              <Button
                variant="secondary"
                size="sm"
                icon={<FileDown size={14} />}
                onClick={onDownloadFile}
              >
                Download .infinibay
              </Button>
            )}
            {onBack && (
              <Button
                variant="ghost"
                size="sm"
                icon={<ArrowLeft size={14} />}
                onClick={onBack}
              >
                Back
              </Button>
            )}
          </ResponsiveStack>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-screen w-full bg-surface text-fg flex flex-col overflow-hidden"
      data-testid="webcodecs-viewer"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-surface-toolbar px-3 py-1.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <Button
              size="sm"
              variant="ghost"
              icon={<ArrowLeft size={14} />}
              onClick={onBack}
            >
              Back
            </Button>
          )}
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${statusMeta.dotClass}`}
            aria-label={statusMeta.label}
          />
          <span className="text-xs font-semibold truncate">
            {machineName || `Desktop ${machineId}`}
          </span>
          <Badge tone="neutral">Web</Badge>
          {streamInfo.codec && (
            <Badge tone="info">{streamInfo.codec}</Badge>
          )}
          <span className="hidden sm:inline text-xs font-mono tabular-nums text-fg-muted">
            {resolutionLabel}
          </span>
          <span className="hidden sm:inline text-xs font-mono tabular-nums text-fg-muted">
            {liveFps} fps
          </span>
        </div>

        <ResponsiveStack direction="row" gap={1.5} align="center">
          {(status === 'error' || status === 'disconnected') && (
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={13} />}
              onClick={() => setReconnectNonce((n) => n + 1)}
            >
              Reconnect
            </Button>
          )}
          {onDownloadNative && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={13} />}
              onClick={onDownloadNative}
            >
              Download native app
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            icon={<Stethoscope size={13} />}
            loading={sendingDiagnostics}
            disabled={!machineId || sendingDiagnostics}
            onClick={handleSendDiagnostics}
          >
            Send Diagnostics
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          />
        </ResponsiveStack>
      </header>

      <main
        ref={stageRef}
        className="relative flex-1 min-h-0 w-full bg-surface-sunken flex items-center justify-center overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onContextMenu={(e) => e.preventDefault()}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={releaseAllKeys}
          className="max-h-full max-w-full object-contain outline-none select-none"
        />

        {status === 'connecting' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-surface-sunken">
            <div className="rounded-lg border border-border-default bg-surface-raised px-5 py-3 text-xs text-fg-muted shadow-lg">
              Connecting to {machineName || 'desktop'}…
            </div>
          </div>
        )}

        {(status === 'error' || status === 'disconnected') && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-sunken p-6">
            <div className="w-full max-w-md space-y-4">
              <Alert
                tone={status === 'error' ? 'danger' : 'info'}
                title={status === 'error' ? 'Stream connection failed' : 'Stream disconnected'}
              >
                {errorMessage || 'The browser stream session has ended.'}
              </Alert>
              <ResponsiveStack direction="row" gap={2} wrap>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<RefreshCw size={14} />}
                  onClick={() => setReconnectNonce((n) => n + 1)}
                >
                  Reconnect
                </Button>
                {onDownloadNative && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Download size={14} />}
                    onClick={onDownloadNative}
                  >
                    Download native app
                  </Button>
                )}
                {onBack && (
                  <Button size="sm" variant="ghost" onClick={onBack}>
                    Back
                  </Button>
                )}
              </ResponsiveStack>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default WebCodecsViewer;
