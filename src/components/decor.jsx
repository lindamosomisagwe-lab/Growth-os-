import React from 'react';

/* Ever in Draft decorative SVG system.
   Paper-cut collage pieces in flat brand colour. All purely decorative,
   so every piece is aria-hidden and pointer-events none via CSS. */

const BLOB_PATHS = {
  // plump bean with a waist
  bean: 'M78.4 6.8c14.9 4.9 24.8 18.7 26.9 33.8 1.7 12.3-2.4 23.4-1.2 35.4 1.3 13.2-3.9 27.2-16.2 34C74.4 117.5 55 114.9 42.8 106 29.6 96.4 24.7 79.5 27.9 63.9c2.7-13.1-1.9-25.8 3.6-38C38.4 10.6 59.7.7 78.4 6.8Z',
  // wobbly pebble, flat-ish bottom
  pebble: 'M52.6 8.2c16.8-3.4 36.4 2.6 47.5 15.6 11.6 13.6 14.9 34.2 8.2 50.7-6.9 17-23.8 27.6-41.9 29.6-18.7 2-39.6-4.4-50.2-19.7C5.8 69.4 4.7 47.7 13.6 32.2 22.3 17 36.5 11.5 52.6 8.2Z',
  // teardrop leaning right with a kink
  drop: 'M55.9 4.6c10.8 12.4 26.9 22.8 36.9 36.2 9.7 13 13.4 30.4 7.4 45.4-6.2 15.5-21.9 25.9-38.5 26.8C44.9 114 28 105.8 19.6 91.4 11.3 77.2 12.9 58.3 21.5 44.2c8.3-13.6 22.6-40.9 34.4-39.6Z',
  // cloud mound with two humps
  mound: 'M33.8 30.4C38.7 16.9 53.9 8.6 67.4 12.7c9.2 2.8 15.2 10.3 23.6 14.1 12.4 5.6 20.6 19.3 19.2 32.7-1.5 14.6-13.2 26.2-27.4 29.6-15.5 3.7-33.6-.9-44.9-11.7C26.4 66.4 21.6 49.8 26.1 35.6c1.6-5 4.3-3.4 7.7-5.2Z',
};

export function Blob({ variant = 'bean', colour = '#F4BC39', className = '', style }) {
  return (
    <svg className={`decor decor-blob ${className}`} style={style} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path d={BLOB_PATHS[variant] || BLOB_PATHS.bean} fill={colour} />
    </svg>
  );
}

export function BlobOutline({ variant = 'pebble', colour = '#70172C', className = '', style }) {
  return (
    <svg className={`decor decor-blob ${className}`} style={style} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path d={BLOB_PATHS[variant] || BLOB_PATHS.pebble} fill="none" stroke={colour} strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" />
    </svg>
  );
}

/* Hand-drawn feeling underline squiggle */
export function Squiggle({ colour = '#E56D3D', className = '', style }) {
  return (
    <svg className={`decor decor-squiggle ${className}`} style={style} viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M4 14c14-9 24-9 36 0s22 9 36 0 24-9 36 0 22 9 36 0 24-9 36 0 20 8 32 2" fill="none" stroke={colour} strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/* Twelve point starburst, sticker style */
export function Starburst({ colour = '#F4BC39', className = '', style, children }) {
  const points = [];
  for (let i = 0; i < 24; i += 1) {
    const angle = (Math.PI / 12) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? 58 : 46;
    points.push(`${60 + radius * Math.cos(angle)},${60 + radius * Math.sin(angle)}`);
  }
  return (
    <span className={`decor-starburst ${className}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 120 120" focusable="false">
        <polygon points={points.join(' ')} fill={colour} />
      </svg>
      {children ? <span className="decor-starburst-text">{children}</span> : null}
    </span>
  );
}

/* Arch window shape, editorial collage staple */
export function Arch({ colour = '#DCA2C2', className = '', style }) {
  return (
    <svg className={`decor decor-arch ${className}`} style={style} viewBox="0 0 160 220" aria-hidden="true" focusable="false">
      <path d="M8 220V86C8 40 40 8 80 8s72 32 72 78v134Z" fill={colour} />
    </svg>
  );
}

/* Dotted wandering path with a small circle at the end */
export function DottedPath({ colour = '#4969BA', className = '', style }) {
  return (
    <svg className={`decor decor-path ${className}`} style={style} viewBox="0 0 320 140" aria-hidden="true" focusable="false">
      <path d="M8 124C70 124 66 44 128 44s62 66 118 58c26-4 44-22 52-44" fill="none" stroke={colour} strokeWidth="3.5" strokeDasharray="0.1 11" strokeLinecap="round" />
      <circle cx="302" cy="46" r="9" fill="none" stroke={colour} strokeWidth="3.5" />
      <circle cx="302" cy="46" r="3" fill={colour} />
    </svg>
  );
}

/* Scalloped edge divider. Colour fills below the scallops. */
export function Scallop({ colour = '#173D32', className = '', flip = false }) {
  const scallops = [];
  for (let x = 0; x < 1440; x += 48) {
    scallops.push(`a24 24 0 0 1 48 0`);
  }
  return (
    <svg
      className={`decor-scallop ${className}`}
      style={flip ? { transform: 'scaleY(-1)' } : undefined}
      viewBox="0 0 1440 26"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={`M0 26V24${scallops.join('')}V26Z`} fill={colour} />
    </svg>
  );
}

/* Small rotated sticker badge */
export function Sticker({ colour = '#F4BC39', ink = '#181817', rotate = -6, className = '', children }) {
  return (
    <span
      className={`decor-sticker ${className}`}
      style={{ background: colour, color: ink, transform: `rotate(${rotate}deg)` }}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

/* Row of brand colour dots */
export function ColourDots({ className = '' }) {
  const colours = ['#70172C', '#173D32', '#F4BC39', '#DCA2C2', '#E56D3D', '#4969BA'];
  return (
    <span className={`decor-dots ${className}`} aria-hidden="true">
      {colours.map((c) => (
        <span key={c} style={{ background: c }} />
      ))}
    </span>
  );
}
