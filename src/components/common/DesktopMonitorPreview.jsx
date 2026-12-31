'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MonitorPlay, Pause, Play, Power, RotateCw, Square } from 'lucide-react';
import { Tooltip } from '@infinibay/harbor';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import { StatusChip } from '@/components/common/StatusChip';
import { OsIcon, normalizeOsKey } from '@/components/common/OsIcon';

const OS_WALLPAPER = {
  windows11: 'linear-gradient(135deg, #102a4c 0%, #1d4e89 52%, #0c1b33 100%)',
  windows10: 'linear-gradient(135deg, #0d2b45 0%, #15537a 52%, #0a1929 100%)',
  ubuntu: 'linear-gradient(135deg, #3b1724 0%, #772953 52%, #1d1018 100%)',
  fedora: 'linear-gradient(135deg, #13294b 0%, #294172 52%, #0e1828 100%)',
  unknown: 'linear-gradient(135deg, #14223b 0%, #1e3557 52%, #0f172a 100%)',
};

function normalizePreviewStatus(rawStatus) {
  const s = (rawStatus || '').toString().toLowerCase();
  if (s === 'running' || s === 'online') return 'running';
  if (s === 'paused' || s === 'suspended' || s === 'degraded') return 'paused';
  if (s === 'building' || s === 'creating' || s === 'rebuilding') return 'building';
  if (s === 'starting' || s === 'provisioning' || s === 'prelaunch') return 'starting';
  if (s === 'stopping' || s === 'maintenance') return 'stopping';
  if (s === 'moving' || s === 'inmigrate' || s === 'postmigrate') return 'moving';
  if (s === 'locked') return 'locked';
  if (s === 'error') return 'error';
  return 'off';
}

function toStatusChipKey(norm) {
  switch (norm) {
    case 'running':
      return 'online';
    case 'paused':
      return 'degraded';
    case 'building':
      return 'building';
    case 'starting':
      return 'provisioning';
    case 'stopping':
      return 'maintenance';
    case 'moving':
      return 'moving';
    case 'locked':
      return 'locked';
    case 'error':
      return 'error';
    default:
      return 'offline';
  }
}

/**
 * 16:10 (or 16:9 compact) Desktop Monitor Preview.
 *
 * Renders live RAM-backed VM screen captures from `GET /screenshots/:id.webp`
 * (same-origin HttpOnly cookie auth) with an automatic JWT `Authorization: Bearer`
 * fetch fallback to `GET /api/machines/:id/preview.webp` when a browser session
 * only holds a `localStorage` token.
 *
 * Whenever a live screenshot is loaded, ONLY the crisp real `<img>` (plus corner
 * status badges & hover controls) is rendered — the fake OS wallpaper gradient
 * and decorative window silhouettes are completely unmounted and reserved strictly
 * as fallback when no live screenshot is available.
 *
 * @param {object} props
 * @param {object} props.desktop - Machine / Desktop record (real GraphQL Machine or normalized shape).
 * @param {boolean} [props.compact=false] - Compact 16:9 variant for dense cards / shelves.
 * @param {boolean} [props.livePreview=true] - Whether to load live VM screenshots when running/paused.
 * @param {string} [props.previewUrl] - Optional explicit thumbnail URL override.
 * @param {string} [props.screenshotUrl] - Optional alias for `previewUrl`.
 * @param {number} [props.refreshIntervalMs=30000] - Auto-refresh interval in ms while tab is visible (0 = load once).
 * @param {() => void} [props.onConnect] - Optional Connect hover action.
 * @param {(action: 'start' | 'pause' | 'reboot' | 'stop') => void} [props.onPower] - Optional quick power actions on hover.
 * @param {() => void} [props.onClick] - Optional click handler on the monitor frame.
 * @param {string} [props.className='']
 */
export function DesktopMonitorPreview({
  desktop,
  compact = false,
  livePreview = true,
  previewUrl,
  screenshotUrl,
  refreshIntervalMs = 30000,
  onConnect,
  onPower,
  onClick,
  className = '',
}) {
  const explicitPreviewUrl = previewUrl || screenshotUrl || null;
  const normStatus = desktop?.goldenImageBuildId
    ? 'locked'
    : normalizePreviewStatus(desktop?.status);
  const isRunning = normStatus === 'running';
  const isInstalling = isRunning && desktop?.setupComplete === false;
  const isPaused = normStatus === 'paused';
  const isTransitioning =
    normStatus === 'building' ||
    normStatus === 'starting' ||
    normStatus === 'stopping' ||
    normStatus === 'moving' ||
    normStatus === 'locked';
  const chipStatus = isInstalling ? 'provisioning' : toStatusChipKey(normStatus);
  const chipLabel = isInstalling ? 'Installing…' : undefined;

  const rawOs = desktop?.os || desktop?.configuration?.os || desktop?.template?.os || '';
  const osKey = normalizeOsKey(rawOs);
  const cpuCores = desktop?.cpuCores ?? desktop?.configuration?.cores ?? desktop?.cores;
  const ramRaw = desktop?.ramGB ?? desktop?.configuration?.ram ?? desktop?.ram;
  const ramGB = typeof ramRaw === 'number' && ramRaw > 256 ? Math.round(ramRaw / 1024) : ramRaw;
  const hasSharedGpu =
    desktop?.gpuMode === 'shared' ||
    String(desktop?.gpuType || desktop?.configuration?.gpuType || desktop?.graphics?.type || '').toLowerCase() === 'infinigpu' ||
    Boolean(desktop?.configuration?.gpuEnabled) ||
    Boolean(desktop?.configuration?.vramMB) ||
    Boolean(desktop?.configuration?.gpuVramMaxMb) ||
    Boolean(desktop?.configuration?.vramMaxMb) ||
    Boolean(desktop?.gpuVramMaxMb) ||
    Boolean(desktop?.vramMaxMb) ||
    Boolean(desktop?.configuration?.infinigpuEnabled);

  const machineId = desktop?.id;
  const imgRef = useRef(null);
  const activeBlobUrlRef = useRef(null);

  const [refreshTick, setRefreshTick] = useState(0);
  // 'direct' tries same-origin /screenshots/:id.webp (cookie auth);
  // if that fails and a localStorage token exists, switches to 'bearer'.
  const [authMode, setAuthMode] = useState('direct');
  const [bearerBlobUrl, setBearerBlobUrl] = useState(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const setBlobUrlClean = (nextUrl) => {
    const prev = activeBlobUrlRef.current;
    activeBlobUrlRef.current = nextUrl;
    setBearerBlobUrl(nextUrl);
    if (prev && prev !== nextUrl) {
      URL.revokeObjectURL(prev);
    }
  };

  // Cleanup any blob URL on unmount
  useEffect(() => () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  // Reset image state when the target VM, explicit URL, or power state changes.
  useEffect(() => {
    setAuthMode('direct');
    setImgLoaded(false);
    setImgFailed(false);
    setRefreshTick(0);
    setBlobUrlClean(null);
  }, [explicitPreviewUrl, machineId, isRunning, isPaused]);

  // Periodic background refresh while running and tab is visible.
  useEffect(() => {
    if (explicitPreviewUrl || !livePreview || !machineId || !isRunning || refreshIntervalMs <= 0) {
      return undefined;
    }

    const tickIfVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        setImgFailed(false);
        setRefreshTick((t) => t + 1);
      }
    };

    const timer = window.setInterval(tickIfVisible, refreshIntervalMs);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tickIfVisible();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [machineId, isRunning, livePreview, explicitPreviewUrl, refreshIntervalMs]);

  const w = compact ? 480 : 640;
  const h = compact ? 270 : 360;

  // Tier 2: Bearer-authenticated fetch when direct cookie <img> failed
  useEffect(() => {
    if (
      authMode !== 'bearer' ||
      explicitPreviewUrl ||
      !livePreview ||
      !machineId ||
      (!isRunning && !isPaused)
    ) {
      return undefined;
    }

    const token =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem('token')
        : null;

    if (!token) {
      setImgFailed(true);
      setImgLoaded(false);
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();

    const fetchWithBearer = async () => {
      try {
        const baseUrl = getBackendBaseUrl().replace(/\/+$/, '');
        const url = `${baseUrl}/api/machines/${encodeURIComponent(machineId)}/preview.webp?w=${w}&h=${h}${refreshTick > 0 ? `&t=${refreshTick}` : ''}`;
        const res = await fetch(url, {
          method: 'GET',
          credentials: 'include',
          headers: {
            Accept: 'image/webp,image/jpeg,image/*',
            Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
          },
          signal: controller.signal,
        });
        if (!res.ok) {
          if (!cancelled) {
            setBlobUrlClean(null);
            setImgLoaded(false);
            setImgFailed(true);
          }
          return;
        }
        const blob = await res.blob();
        if (cancelled) return;
        if (!blob.size) {
          setBlobUrlClean(null);
          setImgLoaded(false);
          setImgFailed(true);
          return;
        }
        const nextUrl = URL.createObjectURL(blob);
        setImgFailed(false);
        setBlobUrlClean(nextUrl);
      } catch {
        if (!cancelled) {
          setBlobUrlClean(null);
          setImgLoaded(false);
          setImgFailed(true);
        }
      }
    };

    fetchWithBearer();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [authMode, explicitPreviewUrl, livePreview, machineId, isRunning, isPaused, w, h, refreshTick]);

  const directScreenshotUrl =
    !explicitPreviewUrl && livePreview && machineId && (isRunning || isPaused)
      ? `/screenshots/${encodeURIComponent(machineId)}.webp?w=${w}&h=${h}${refreshTick > 0 ? `&t=${refreshTick}` : ''}`
      : null;

  const liveSrc = imgFailed
    ? null
    : explicitPreviewUrl
      ? explicitPreviewUrl
      : authMode === 'bearer'
        ? bearerBlobUrl
        : directScreenshotUrl;

  // Handle cached images that already finished loading before React attached onLoad.
  useEffect(() => {
    if (!liveSrc) {
      setImgLoaded(false);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, [liveSrc]);

  const showLiveScreenshot = Boolean(liveSrc && imgLoaded && !imgFailed);
  const canTryLive = Boolean(explicitPreviewUrl || (livePreview && machineId && (isRunning || isPaused)));
  // Render fallback ONLY when no live screenshot is loaded AND either live preview isn't applicable or failed.
  const showFallback = !showLiveScreenshot && (!canTryLive || imgFailed);

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden rounded-lg border border-border-default bg-[#0a0d14] select-none ${
        compact ? 'aspect-[16/9]' : 'aspect-[16/10]'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Fallback wallpaper & decorative silhouettes: STRICTLY hidden whenever a live screenshot is loaded */}
      {showFallback && (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              background: isRunning
                ? OS_WALLPAPER[osKey] || OS_WALLPAPER.unknown
                : 'linear-gradient(135deg, #121620 0%, #1a202e 100%)',
              opacity: isRunning ? 1 : isPaused ? 0.65 : 0.45,
            }}
          />

          {isRunning ? (
            <div
              className={`absolute inset-0 ${
                compact ? 'p-2' : 'p-3'
              } flex flex-col justify-between pointer-events-none`}
            >
              <div className={compact ? 'h-3' : 'h-5'} />
              <div className="flex-1 grid grid-cols-12 gap-1.5 my-1 opacity-85">
                <div className="col-span-7 rounded border border-white/15 bg-black/40 backdrop-blur-sm p-1.5 flex flex-col gap-1">
                  <div className="flex items-center gap-1">
                    <span className="h-1 w-1 rounded-full bg-white/40" />
                    <span className="h-1 w-1 rounded-full bg-white/40" />
                    <span className="h-1 w-8 rounded-full bg-white/20 ml-0.5" />
                  </div>
                  <div className="h-1 w-3/4 rounded bg-blue-300/50" />
                  <div className="h-1 w-1/2 rounded bg-white/20" />
                </div>
                <div className="col-span-5 rounded border border-white/10 bg-black/30 backdrop-blur-sm p-1.5 flex flex-col justify-between">
                  <div className="h-1 w-1/2 rounded bg-emerald-300/50" />
                  <div className="grid grid-cols-2 gap-1">
                    <div className="h-4 rounded bg-white/15" />
                    <div className="h-4 rounded bg-blue-400/25" />
                  </div>
                </div>
              </div>
              {!compact && (
                <div className="mx-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 backdrop-blur-md">
                  <OsIcon os={rawOs} size={10} />
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
                </div>
              )}
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/45 pointer-events-none">
              <Power size={compact ? 15 : 22} strokeWidth={1.6} />
              {!compact && (
                <span className="text-[11px] font-medium">
                  {isPaused
                    ? 'Paused'
                    : normStatus === 'building'
                      ? 'Building…'
                      : normStatus === 'starting'
                        ? 'Starting…'
                        : normStatus === 'stopping'
                          ? 'Stopping…'
                          : normStatus === 'moving'
                            ? 'Moving…'
                            : normStatus === 'locked'
                              ? 'Building image…'
                              : normStatus === 'error'
                                ? 'Error'
                                : 'Powered off'}
                </span>
              )}
            </div>
          )}
        </>
      )}

      {/* Crisp real VM screen capture thumbnail — completely unobstructed when loaded */}
      {liveSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={liveSrc}
          alt={desktop?.name ? `${desktop.name} desktop preview` : 'Desktop preview'}
          onLoad={() => {
            setImgLoaded(true);
            setImgFailed(false);
          }}
          onError={() => {
            setImgLoaded(false);
            if (!explicitPreviewUrl && authMode === 'direct') {
              const hasToken =
                typeof window !== 'undefined' &&
                window.localStorage &&
                Boolean(window.localStorage.getItem('token'));
              if (hasToken) {
                setAuthMode('bearer');
                return;
              }
            }
            setBlobUrlClean(null);
            setImgFailed(true);
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
            !imgLoaded ? 'opacity-0' : isPaused ? 'opacity-70 grayscale-[35%]' : 'opacity-100'
          }`}
        />
      )}

      {/* Clean non-overlapping overlay badges */}
      <div
        className={`absolute ${
          compact ? 'top-1.5 inset-x-1.5' : 'top-2.5 inset-x-2.5'
        } flex items-center justify-between gap-1.5 z-10 pointer-events-none`}
      >
        {compact ? (
          <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-black/60 backdrop-blur-md">
            <OsIcon os={rawOs} size={12} />
          </span>
        ) : isRunning && hasSharedGpu ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#090d16]/85 border border-white/20 px-2 py-0.5 text-[10px] font-mono text-[#f8fafc] whitespace-nowrap backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
            InfiniGPU
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#090d16]/80 border border-white/15 px-2 py-0.5 text-[10px] font-mono text-[#e2e8f0] whitespace-nowrap backdrop-blur-md">
            <OsIcon os={rawOs} size={10} />
            {cpuCores != null && ramGB != null ? `${cpuCores}c · ${ramGB}G` : rawOs || 'Desktop'}
          </span>
        )}
        {!compact && <StatusChip status={chipStatus} label={chipLabel} size="xs" overlay />}
      </div>

      {/* Hover Controls */}
      {((isRunning && (onConnect || (onPower && !compact))) || (!isRunning && !isTransitioning && onPower)) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 bg-black/55 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center gap-2 z-20 p-2"
        >
          {isRunning && onConnect ? (
            <button
              type="button"
              onClick={onConnect}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent text-white px-3 py-1.5 text-xs font-semibold shadow-lg hover:brightness-110 transition-all whitespace-nowrap"
            >
              <MonitorPlay size={13} />
              {isInstalling ? 'View Install' : 'Connect'}
            </button>
          ) : !isRunning && !isTransitioning && onPower ? (
            <button
              type="button"
              onClick={() => onPower('start')}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent text-white px-3 py-1.5 text-xs font-semibold shadow-lg hover:brightness-110 transition-all whitespace-nowrap"
            >
              <Play size={13} />
              {isPaused ? 'Resume' : 'Start'}
            </button>
          ) : null}

          {onPower && isRunning && !compact && (
            <div className="flex items-center gap-1 rounded-md border border-white/15 bg-black/70 px-1.5 py-1">
              <Tooltip content="Pause">
                <button
                  type="button"
                  onClick={() => onPower('pause')}
                  className="p-1 rounded text-white/80 hover:text-white hover:bg-white/15"
                  aria-label="Pause"
                >
                  <Pause size={12} />
                </button>
              </Tooltip>
              <Tooltip content="Reboot">
                <button
                  type="button"
                  onClick={() => onPower('reboot')}
                  className="p-1 rounded text-white/80 hover:text-white hover:bg-white/15"
                  aria-label="Reboot"
                >
                  <RotateCw size={12} />
                </button>
              </Tooltip>
              <Tooltip content="Stop">
                <button
                  type="button"
                  onClick={() => onPower('stop')}
                  className="p-1 rounded text-rose-300 hover:bg-rose-500/20"
                  aria-label="Stop"
                >
                  <Square size={11} />
                </button>
              </Tooltip>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DesktopMonitorPreview;
