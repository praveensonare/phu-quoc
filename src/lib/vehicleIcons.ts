import type { Transport } from "./transport";

// Top-down vehicles drawn pointing UP (north); the map rotates them to the direction of travel.
const WHITE = "#fff";
const DARK = "#1e293b";
const GLASS = "#bfe6ff";

const art: Record<Transport, (c: string) => string> = {
  plane: (c) => `
    <path d="M32 2c2.4 0 3.8 2.6 3.8 6.4V22l22.4 14.4v6.4L35.8 36v12.6l6.2 4.6V59L32 56 22 59v-5.8l6.2-4.6V36L5.8 42.8v-6.4L28.2 22V8.4C28.2 4.6 29.6 2 32 2z" fill="${WHITE}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="32" cy="12" rx="2" ry="4" fill="${GLASS}"/>
    <rect x="20" y="36" width="4" height="6" rx="2" fill="${c}"/><rect x="40" y="36" width="4" height="6" rx="2" fill="${c}"/>`,
  car: (c) => `
    <rect x="15" y="12" width="5" height="11" rx="2" fill="${DARK}"/><rect x="44" y="12" width="5" height="11" rx="2" fill="${DARK}"/>
    <rect x="15" y="42" width="5" height="11" rx="2" fill="${DARK}"/><rect x="44" y="42" width="5" height="11" rx="2" fill="${DARK}"/>
    <rect x="18" y="5" width="28" height="54" rx="12" fill="${c}" stroke="${WHITE}" stroke-width="2.4"/>
    <path d="M23 20c0-3 2-5 4-5h10c2 0 4 2 4 5l-2.4 8H25.4z" fill="${GLASS}"/>
    <rect x="23" y="29" width="18" height="12" rx="3" fill="${WHITE}" opacity=".35"/>
    <path d="M24.6 43h14.8l2 6c0 1.6-1 2.6-2.6 2.6H25.2c-1.6 0-2.6-1-2.6-2.6z" fill="${GLASS}"/>
    <circle cx="24" cy="9" r="2.4" fill="#fde68a"/><circle cx="40" cy="9" r="2.4" fill="#fde68a"/>`,
  cable_car: (c) => `
    <line x1="32" y1="0" x2="32" y2="64" stroke="#475569" stroke-width="2.4"/>
    <rect x="29" y="4" width="6" height="12" rx="2" fill="#475569"/>
    <rect x="14" y="14" width="36" height="42" rx="9" fill="${c}" stroke="${WHITE}" stroke-width="2.4"/>
    <rect x="19" y="20" width="26" height="30" rx="5" fill="${GLASS}" opacity=".9"/>
    <line x1="32" y1="20" x2="32" y2="50" stroke="${c}" stroke-width="2"/><line x1="19" y1="35" x2="45" y2="35" stroke="${c}" stroke-width="2"/>`,
  // Centered on (32,32) so the marker sits on the walker, not behind it. Face / toes / chevron point up; the backpack is behind.
  walk: (c) => `
    <path d="M32 1.5l6.5 8.5H25.5z" fill="${WHITE}" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="25" cy="18" rx="4.4" ry="8.4" fill="${DARK}"/><ellipse cx="39" cy="48" rx="4.4" ry="8.4" fill="${DARK}"/>
    <ellipse cx="13.5" cy="25" rx="3.8" ry="9" fill="${c}" stroke="${WHITE}" stroke-width="1.6"/><ellipse cx="50.5" cy="40" rx="3.8" ry="9" fill="${c}" stroke="${WHITE}" stroke-width="1.6"/>
    <circle cx="13.5" cy="15.5" r="2.8" fill="#f1c9a5"/><circle cx="50.5" cy="49.5" r="2.8" fill="#f1c9a5"/>
    <rect x="22" y="33" width="20" height="15" rx="5" fill="#f59e0b" stroke="${DARK}" stroke-width="1.6"/>
    <ellipse cx="32" cy="30" rx="16" ry="8.5" fill="${c}" stroke="${WHITE}" stroke-width="2.4"/>
    <circle cx="32" cy="29" r="8" fill="#f1c9a5" stroke="${DARK}" stroke-width="1.6"/>
    <path d="M24.2 29.6a8 8 0 0 0 15.6 0c0 3.6-3.4 6.2-7.8 6.2s-7.8-2.6-7.8-6.2z" fill="${DARK}"/>
    <path d="M32 18.2l2.6 3.4h-5.2z" fill="#f1c9a5" stroke="${DARK}" stroke-width="1"/>`,
  // A long single-decker from above: wheels, a roof with an air-con unit, a windscreen in front and a row of windows.
  bus: (c) => `
    <rect x="15" y="10" width="5" height="11" rx="2" fill="${DARK}"/><rect x="44" y="10" width="5" height="11" rx="2" fill="${DARK}"/>
    <rect x="15" y="44" width="5" height="11" rx="2" fill="${DARK}"/><rect x="44" y="44" width="5" height="11" rx="2" fill="${DARK}"/>
    <rect x="18" y="2" width="28" height="60" rx="6" fill="${c}" stroke="${WHITE}" stroke-width="2.4"/>
    <rect x="21" y="5" width="22" height="7" rx="2.5" fill="${GLASS}"/>
    <g fill="${GLASS}" opacity=".85"><rect x="19.6" y="16" width="2.6" height="40" rx="1.3"/><rect x="41.8" y="16" width="2.6" height="40" rx="1.3"/></g>
    <rect x="25" y="26" width="14" height="12" rx="2.5" fill="${WHITE}" opacity=".45"/>
    <circle cx="23" cy="4.4" r="1.8" fill="#fde68a"/><circle cx="41" cy="4.4" r="1.8" fill="#fde68a"/>`,
  train: (c) => `
    <path d="M22 60V16c0-8 4-13 10-13s10 5 10 13v44z" fill="${c}" stroke="${WHITE}" stroke-width="2.4"/>
    <path d="M25 18c0-4 3-8 7-8s7 4 7 8v5H25z" fill="${GLASS}"/>
    <g fill="${GLASS}"><rect x="25" y="30" width="14" height="5" rx="1.5"/><rect x="25" y="38" width="14" height="5" rx="1.5"/><rect x="25" y="46" width="14" height="5" rx="1.5"/></g>
    <circle cx="32" cy="6" r="2" fill="#fde68a"/>`,
  buggy: (c) => `
    <rect x="14" y="12" width="6" height="12" rx="2.4" fill="${DARK}"/><rect x="44" y="12" width="6" height="12" rx="2.4" fill="${DARK}"/>
    <rect x="14" y="40" width="6" height="12" rx="2.4" fill="${DARK}"/><rect x="44" y="40" width="6" height="12" rx="2.4" fill="${DARK}"/>
    <rect x="18" y="7" width="28" height="50" rx="10" fill="#f8fafc" stroke="${c}" stroke-width="2.4"/>
    <rect x="21" y="22" width="22" height="30" rx="6" fill="${c}" stroke="${WHITE}" stroke-width="2"/>
    <g stroke="${WHITE}" stroke-width="1.6" opacity=".8"><line x1="21" y1="30" x2="43" y2="30"/><line x1="21" y1="38" x2="43" y2="38"/><line x1="21" y1="46" x2="43" y2="46"/></g>
    <rect x="23" y="12" width="18" height="6" rx="3" fill="${GLASS}"/><circle cx="25" cy="9" r="2" fill="#fde68a"/><circle cx="39" cy="9" r="2" fill="#fde68a"/>`,
  water_taxi: (c) => `
    <path d="M22 60c-5 1-9 0-13-2M42 60c5 1 9 0 13-2" stroke="${WHITE}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".75"/>
    <path d="M32 2c8 9 12 21 12 36v17c0 2.4-2 4.4-4.4 4.4H24.4C22 59.4 20 57.4 20 55V38C20 23 24 11 32 2z" fill="${c}" stroke="${WHITE}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="24" y="30" width="16" height="19" rx="5" fill="${WHITE}"/>
    <rect x="26.5" y="33" width="11" height="7" rx="2.5" fill="${GLASS}"/>
    <path d="M32 9c3 4 5 9 5.4 14H26.6C27 18 29 13 32 9z" fill="${WHITE}" opacity=".35"/>`,
  cycle: (c) => `
    <rect x="29.4" y="2" width="5.2" height="19" rx="2.6" fill="${DARK}"/><rect x="29.4" y="43" width="5.2" height="19" rx="2.6" fill="${DARK}"/>
    <line x1="32" y1="14" x2="32" y2="52" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>
    <line x1="19" y1="17" x2="45" y2="17" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="32" cy="36" rx="9" ry="6.5" fill="${c}" stroke="${WHITE}" stroke-width="2"/>
    <circle cx="32" cy="33" r="5.6" fill="#f1c9a5" stroke="${DARK}" stroke-width="1.8"/>
    <line x1="21" y1="18" x2="27" y2="32" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><line x1="43" y1="18" x2="37" y2="32" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`,
};

/** SVG markup for a vehicle in the mode's colour. */
export const vehicleSvg = (id: Transport, color: string) =>
  `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${art[id](color)}</svg>`;
