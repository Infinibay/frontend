"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import styles from "./InfinibayLogoAnimated.module.css";
import {
  LOGO_INTRO_DURATION_MS,
  D_SUN,
  D_SUN_HORIZON,
  D_SAND,
  D_SAND_MID,
  D_SAND_LIGHT,
  D_BLUE,
  D_BLUE_UPPER,
  D_SAND_FULL,
  D_SAND_FULL_MID,
  D_SAND_FULL_LIGHT,
  SAND_SPECKLES_BASE,
  SAND_SPECKLES_EXT,
  computeLogoFrame,
} from "./InfinibayLogoAnimated.math.mjs";

export { LOGO_INTRO_DURATION_MS };

/**
 * Animated vector version of the Infinibay logo:
 * 1. Single seamless C2-continuous extended sandy shoreline is drawn at t=0.
 * 2. Crisp ocean wave surges RIGHT -> LEFT with a dynamic tapered, curling crest
 *    (shared mask across dark/light bands, zero vertical seam, zero filter blur).
 *    The sand's right edge retreats strictly in lockstep with waveHeadX so it
 *    never pokes out to the right behind the advancing wave, locking cleanly
 *    onto the exact final logo D_SAND cut once passed.
 * 3. Clean golden-orange sun rises smoothly from behind the wave horizon.
 */
export function InfinibayLogoAnimated({
  animate = true,
  width = 132,
  height,
  className = "",
  style,
  onComplete,
  ...rest
}) {
  const uid = useId().replace(/:/g, "");
  const id = (name) => `ib-${uid}-${name}`;

  const sandClipRef = useRef(null);
  const sandFinalBlendRef = useRef(null);
  const waveGroupRef = useRef(null);
  const waveMaskRef = useRef(null);
  const sunBodyRef = useRef(null);
  const sunGlowRef = useRef(null);
  const onCompleteRef = useRef(onComplete);

  const [settled, setSettled] = useState(!animate);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const applyFrame = (f) => {
      if (sandClipRef.current) {
        sandClipRef.current.setAttribute("d", f.sandClipPath);
      }
      if (sandFinalBlendRef.current) {
        sandFinalBlendRef.current.setAttribute("opacity", f.sandBandBlend.toFixed(3));
      }
      if (waveGroupRef.current) {
        waveGroupRef.current.setAttribute("opacity", f.waveOpacity.toFixed(3));
        if (f.waveTransform) {
          waveGroupRef.current.setAttribute("transform", f.waveTransform);
        } else {
          waveGroupRef.current.removeAttribute("transform");
        }
      }
      if (waveMaskRef.current) {
        waveMaskRef.current.setAttribute("d", f.waveMaskPath || "M0 0Z");
      }
      if (sunBodyRef.current) {
        sunBodyRef.current.setAttribute("opacity", f.sunOpacity.toFixed(3));
        if (f.sunTransform) {
          sunBodyRef.current.setAttribute("transform", f.sunTransform);
        } else {
          sunBodyRef.current.removeAttribute("transform");
        }
      }
      if (sunGlowRef.current) {
        sunGlowRef.current.setAttribute("opacity", f.sunGlowOpacity.toFixed(3));
        sunGlowRef.current.setAttribute("transform", f.sunGlowTransform);
      }
    };

    if (!animate) {
      setSettled(true);
      return undefined;
    }

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setSettled(true);
      onCompleteRef.current?.();
      return undefined;
    }

    setSettled(false);
    applyFrame(computeLogoFrame(0));

    let rafId = 0;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const frame = computeLogoFrame(elapsed);
      applyFrame(frame);
      if (frame.done) {
        setSettled(true);
        onCompleteRef.current?.();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [animate]);

  const computedHeight = height ?? Math.round((Number(width) || 132) * (385 / 934));
  const isAnimating = animate && !settled;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 934 385"
      width={width}
      height={computedHeight}
      role="img"
      aria-label="Infinibay"
      className={`${styles.root} ${className}`.trim()}
      style={{ width, height: height ?? "auto", ...style }}
      {...rest}
    >
      <defs>
        <linearGradient id={id("wave-dark")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0481c4" />
          <stop offset="50%" stopColor="#0582c4" />
          <stop offset="100%" stopColor="#0785c7" />
        </linearGradient>
        <linearGradient id={id("wave-light")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0481c4" stopOpacity="0" />
          <stop offset="8%" stopColor="#0886c8" stopOpacity="0.35" />
          <stop offset="20%" stopColor="#1290cb" stopOpacity="0.85" />
          <stop offset="32%" stopColor="#1794cf" stopOpacity="1" />
          <stop offset="48%" stopColor="#22aae0" stopOpacity="1" />
          <stop offset="70%" stopColor="#23b9e4" stopOpacity="1" />
          <stop offset="90%" stopColor="#25cbee" stopOpacity="1" />
          <stop offset="100%" stopColor="#27d0f1" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={id("sun")} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#fcbd23" />
          <stop offset="50%" stopColor="#faa31b" />
          <stop offset="100%" stopColor="#fa831b" />
        </linearGradient>
        <radialGradient id={id("sun-glow")} cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#fb923c" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("sand-base")} gradientUnits="userSpaceOnUse" x1="20" y1="200" x2="880" y2="320">
          <stop offset="0%" stopColor="#c89756" />
          <stop offset="50%" stopColor="#bb894a" />
          <stop offset="100%" stopColor="#b07f42" />
        </linearGradient>
        <linearGradient id={id("sand-mid")} gradientUnits="userSpaceOnUse" x1="20" y1="190" x2="880" y2="310">
          <stop offset="0%" stopColor="#e4ba7c" />
          <stop offset="50%" stopColor="#dab070" />
          <stop offset="100%" stopColor="#d0a462" />
        </linearGradient>
        <linearGradient id={id("sand-light")} gradientUnits="userSpaceOnUse" x1="20" y1="180" x2="880" y2="300">
          <stop offset="0%" stopColor="#f7e2ba" />
          <stop offset="50%" stopColor="#f3dab0" />
          <stop offset="100%" stopColor="#ecd0a0" />
        </linearGradient>

        <clipPath id={id("clip-wave")}>
          <path d={D_BLUE} />
        </clipPath>
        {isAnimating && (
          <clipPath id={id("clip-wave-front")}>
            <path ref={waveMaskRef} d="M0 0Z" />
          </clipPath>
        )}
        <clipPath id={id("clip-sand")}>
          <path ref={sandClipRef} d={isAnimating ? D_SAND_FULL : D_SAND} />
        </clipPath>
        {isAnimating && (
          <clipPath id={id("clip-sand-full")}>
            <path d={D_SAND_FULL} />
          </clipPath>
        )}
        <clipPath id={id("clip-sun-horizon")}>
          <path d={D_SUN_HORIZON} />
        </clipPath>
      </defs>

      {/* 3. Rising Sun (clipped behind the wave horizon, clean dome) */}
      <g clipPath={`url(#${id("clip-sun-horizon")})`}>
        {isAnimating && (
          <ellipse
            ref={sunGlowRef}
            cx="669"
            cy="160"
            rx="220"
            ry="150"
            fill={`url(#${id("sun-glow")})`}
            opacity="0"
          />
        )}
        <g ref={sunBodyRef} opacity={isAnimating ? "0" : "1"}>
          <path d={D_SUN} fill={`url(#${id("sun")})`} />
        </g>
      </g>

      {/* 1. Single Unified Sandy Coast (smooth C2 curve -> exact final D_SAND cut) */}
      <g clipPath={`url(#${id("clip-sand")})`}>
        {isAnimating ? (
          <g clipPath={`url(#${id("clip-sand-full")})`}>
            <path d={D_SAND_FULL} fill={`url(#${id("sand-base")})`} />
            <path d={D_SAND_FULL_MID} fill={`url(#${id("sand-mid")})`} />
            <path d={D_SAND_FULL_LIGHT} fill={`url(#${id("sand-light")})`} />
            <g ref={sandFinalBlendRef} opacity="0">
              <path d={D_SAND} fill={`url(#${id("sand-base")})`} />
              <path d={D_SAND_MID} fill={`url(#${id("sand-mid")})`} />
              <path d={D_SAND_LIGHT} fill={`url(#${id("sand-light")})`} />
            </g>
          </g>
        ) : (
          <>
            <path d={D_SAND} fill={`url(#${id("sand-base")})`} />
            <path d={D_SAND_MID} fill={`url(#${id("sand-mid")})`} />
            <path d={D_SAND_LIGHT} fill={`url(#${id("sand-light")})`} />
          </>
        )}
        {SAND_SPECKLES_BASE.map(([cx, cy, r, fill, op], idx) => (
          <circle key={`sb-${idx}`} cx={cx} cy={cy} r={r} fill={fill} fillOpacity={op} />
        ))}
        {isAnimating &&
          SAND_SPECKLES_EXT.map(([cx, cy, r, fill, op], idx) => (
            <circle key={`se-${idx}`} cx={cx} cy={cy} r={r} fill={fill} fillOpacity={op} />
          ))}
      </g>

      {/* 2. Main Ocean Wave (single shared tapered crest clip across both tones) */}
      <g ref={waveGroupRef} opacity={isAnimating ? "0" : "1"}>
        <g clipPath={isAnimating ? `url(#${id("clip-wave-front")})` : undefined}>
          <g clipPath={`url(#${id("clip-wave")})`}>
            <path d={D_BLUE} fill={`url(#${id("wave-dark")})`} />
            <path d={D_BLUE_UPPER} fill={`url(#${id("wave-light")})`} />
          </g>
        </g>
      </g>
    </svg>
  );
}

export default InfinibayLogoAnimated;
