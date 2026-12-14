import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Adora Logo Lockup — spiral violet #592eff + Plus Jakarta Sans 600 20px #21164c
 */
export function LogoLockup({ compact = false, active = false }) {
  return (
    <Link
      to="/"
      aria-current={active ? 'page' : undefined}
      className={`inline-flex items-center gap-2.5 group shrink-0 rounded-pill px-3 py-1.5 transition-all ${
        active
          ? 'border border-violet bg-violet/5'
          : 'border border-transparent hover:bg-concrete/70'
      }`}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 transition-transform duration-300 ${
          active ? 'rotate-12 scale-105' : 'group-hover:rotate-12'
        }`}
        aria-hidden="true"
      >
        <path
          d="M16 16c0-1.7 1.3-3 3-3s3 1.3 3 3c0 3.3-2.7 6-6 6s-6-2.7-6-6c0-5 4-9 9-9s9 4 9 9c0 6.6-5.4 12-12 12S4 22.6 4 16"
          stroke="#592eff"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span
          className={`font-sans font-semibold text-[20px] leading-none tracking-tight2 transition-colors ${
            active ? 'text-violet' : 'text-plum'
          }`}
        >
          Eventra
        </span>
      )}
    </Link>
  );
}

/**
 * Adora Squiggle Underline — hand-drawn wavy SVG below 1-2 headline words
 */
export function SquiggleWord({ children, color = '#ffaae6' }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 180 20"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute -bottom-1.5 sm:-bottom-2 -left-1.5 w-[calc(100%+12px)] h-[12px] sm:h-[16px] pointer-events-none"
      >
        <path
          d="M4 13.5C28 4.5 52 17.5 78 9.5C104 1.5 130 16.5 154 8.5C164 5.2 171 7 176 9.5"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * Adora Tag Badge — Stadium pill (200px), #353241 text for contrast, chromatic 1px border + dot
 */
const BADGE_STYLES = {
  cyan: { border: 'border-cyan', dot: 'bg-cyan' },
  lime: { border: 'border-limepop', dot: 'bg-limepop' },
  magenta: { border: 'border-magenta', dot: 'bg-magenta' },
  violet: { border: 'border-violet', dot: 'bg-violet' },
  danger: { border: 'border-danger', dot: 'bg-danger' },
  warning: { border: 'border-warning', dot: 'bg-warning' },
  neutral: { border: 'border-pearl', dot: 'bg-slate' },
};

export function TagBadge({ children, tone = 'cyan', className = '' }) {
  const style = BADGE_STYLES[tone] || BADGE_STYLES.cyan;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill border bg-white px-3 py-1 text-[13px] sm:text-[14px] font-medium leading-none tracking-tight2 text-charcoal ${style.border} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} />
      <span>{children}</span>
    </span>
  );
}

/**
 * Adora Primary Action Button — Single Electric Violet #592eff CTA per viewport
 */
export function PrimaryButton({ children, to, className = '', type = 'button', disabled, onClick }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-btn bg-violet px-5 py-2.5 text-[15px] sm:text-[16px] font-medium leading-none tracking-tight2 text-white transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed';
  if (to) {
    return (
      <Link to={to} className={`${base} ${className}`}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${className}`}>
      {children}
    </button>
  );
}

/**
 * Adora Ghost Action Button — Transparent, 1px #e0e0db border, #353241 text, 8px radius
 */
export function GhostButton({ children, to, className = '', type = 'button', disabled, onClick }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-btn border border-pearl bg-white px-5 py-2.5 text-[15px] sm:text-[16px] font-medium leading-none tracking-tight2 text-charcoal transition-colors hover:border-charcoal disabled:opacity-45 disabled:cursor-not-allowed';
  if (to) {
    return (
      <Link to={to} className={`${base} ${className}`}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${className}`}>
      {children}
    </button>
  );
}

/**
 * Adora Surface Card — White, 1px #e0e0db border, 40px radius (28px mobile), no shadow
 */
export function AdoraCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-card-sm sm:rounded-card border border-pearl bg-white p-5 sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Abstract Editorial Poster — Adora Imagery rule: no stock photography, no 3D renders.
 * Uses clean UI/geometric composition over the Adora painterly canvas.
 */
const POSTER_META = {
  'cloud-mesh': { tag: 'AWS · EC2 · ALB', code: 'AZ-A / AZ-B', accent: '#2ed6ff' },
  'studio-sprint': { tag: '24H UI SPRINT', code: 'DESIGNATHON', accent: '#f843c2' },
  'acoustic-wave': { tag: 'LIVE AMPHITHEATER', code: 'SENJA 17:30', accent: '#a2ea13' },
  'founder-grid': { tag: 'PITCH & MVP', code: 'FOUNDER 101', accent: '#2ed6ff' },
  'cyber-matrix': { tag: 'CTF JEOPARDY', code: 'FLAG{2027}', accent: '#f843c2' },
  'api-pulse': { tag: 'UPDLOCK · K6', code: '200 REQ/S', accent: '#2ed6ff' },
};

export function EventPosterArtwork({ event, orgName, className = 'h-48 sm:h-52' }) {
  if (event.poster_url) {
    return (
      <div className={`adora-painterly overflow-hidden rounded-[22px] sm:rounded-[28px] p-2.5 ${className}`}>
        <img
          src={event.poster_url}
          alt={event.title}
          className="h-full w-full rounded-[16px] sm:rounded-[20px] object-cover border border-pearl bg-white"
        />
      </div>
    );
  }

  const meta = POSTER_META[event.poster_theme] || POSTER_META['cloud-mesh'];
  return (
    <div
      className={`adora-painterly relative overflow-hidden rounded-[22px] sm:rounded-[28px] p-3.5 sm:p-4 flex items-end ${className}`}
    >
      {/* Frosted/white editorial card sitting inside painterly backdrop — never text directly on paint */}
      <div className="relative z-10 w-full rounded-[18px] sm:rounded-[22px] border border-pearl bg-white px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-slate truncate">
            {meta.tag}
          </p>
          <p className="font-display text-[15px] sm:text-[16px] font-bold text-plum truncate mt-0.5">
            {orgName || 'UKM Kampus'}
          </p>
        </div>
        <div className="shrink-0 flex items-center gap-1.5 rounded-pill border border-pearl px-2.5 py-1 bg-white">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: meta.accent }}
          />
          <span className="font-mono text-[11px] font-medium text-charcoal">{meta.code}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Date/Time Formatting helpers (Indonesian locale)
 */
export function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '-';
  return `${formatDate(iso)} · ${formatTime(iso)} WIB`;
}
