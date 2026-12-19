// SVG/icon sanitizer for UNTRUSTED markup.
//
// `app.icon` comes from the backend application catalog and may be an inline
// `<svg>` string. It is injected via `dangerouslySetInnerHTML`, so if it
// contained a <script>, an on*= handler, or a javascript: URL it would execute
// in the user's session (stored XSS). Everything that reaches the DOM through
// dangerouslySetInnerHTML MUST pass through here first.
//
// We use DOMPurify (the industry-standard HTML/SVG sanitizer) in the browser,
// restricted to the SVG profile. DOMPurify needs a DOM, and although the two
// call-sites are 'use client' components, Next still server-renders the initial
// HTML. On the server (no `window`) we fall back to a conservative regex strip;
// the browser re-sanitizes with DOMPurify on hydration. For benign icons both
// paths produce the same markup (stable hydration); malicious input is stripped
// either way.

import DOMPurify from 'dompurify';

/**
 * Conservative server-side fallback. A regex cannot fully parse HTML, so this
 * is NOT relied upon as the real defense — it only runs during SSR, and the
 * browser re-sanitizes with DOMPurify on hydration. It strips the obvious
 * vectors so even the server-rendered frame is safe.
 *
 * @param {string} input - Raw SVG/icon markup.
 * @returns {string} Markup with script/handler/javascript: vectors removed.
 */
function regexStrip(input) {
  return input
    // Remove paired and self-closing dangerous elements (script, foreignObject,
    // iframe, object, embed, animate*, set)
    .replace(/<(script|foreignObject|iframe|object|embed|animate\w*|set)\b[\s\S]*?>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|animate\w*|set)\b[^>]*\/?>/gi, '')
    // Strip quoted and unquoted event-handler attributes (on*=)
    .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, '')
    // Strip javascript:, vbscript:, and data: URIs in href/xlink:href/src/action/values/from/to
    .replace(/(href|xlink:href|src|action|from|to|values)\s*=\s*(['"])\s*(?:javascript|vbscript|data):[\s\S]*?\2/gi, '')
    .replace(/(href|xlink:href|src|action|from|to|values)\s*=\s*(?:javascript|vbscript|data):[^\s>]+/gi, '');
}

// SVG profile + explicit denials. DOMPurify already drops scripts and event
// handlers under the SVG profile; FORBID_TAGS is belt-and-braces against
// <foreignObject> HTML smuggling.
const DOMPURIFY_CONFIG = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['script', 'foreignObject'],
};

/**
 * Ensure the root `<svg>` tag has a `viewBox` when numeric `width` and `height`
 * attributes are present (e.g. Adobe Creative Cloud icon with `width="290"
 * height="213.343"` and no `viewBox`). Without a `viewBox`, CSS sizing clips
 * the artwork instead of scaling it down.
 */
function ensureSvgViewBox(svg) {
  return svg.replace(/<svg\b([^>]*)>/i, (match, attrs) => {
    if (/\bviewBox\s*=/i.test(attrs)) return match;
    const wMatch = attrs.match(/\bwidth\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
    const hMatch = attrs.match(/\bheight\s*=\s*["']?(\d+(?:\.\d+)?)(?:px)?["']?/i);
    if (!wMatch || !hMatch) return match;
    return `<svg${attrs} viewBox="0 0 ${wMatch[1]} ${hMatch[1]}">`;
  });
}

/**
 * Sanitize an untrusted SVG/icon string. Returns '' for non-string/empty input.
 * Uses DOMPurify in the browser; a conservative regex strip on the server.
 *
 * @param {string} input - Raw SVG/icon markup (may be untrusted).
 * @returns {string} Sanitized markup safe for dangerouslySetInnerHTML.
 */
export function sanitizeSvg(input) {
  if (!input || typeof input !== 'string') return '';
  const sanitized =
    typeof window === 'undefined' || typeof DOMPurify.sanitize !== 'function'
      ? regexStrip(input)
      : DOMPurify.sanitize(input, DOMPURIFY_CONFIG);
  return ensureSvgViewBox(sanitized);
}

/**
 * Build a sanitized `{ __html }` object for `dangerouslySetInnerHTML` from an
 * untrusted SVG/icon string (e.g. `app.icon`).
 *
 * @param {string} svg - Raw SVG/icon markup.
 * @returns {{ __html: string }} Object for dangerouslySetInnerHTML.
 */
export function createSanitizedSVGMarkup(svg) {
  return { __html: sanitizeSvg(svg) };
}
