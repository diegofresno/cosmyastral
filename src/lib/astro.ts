// Astronomical calculations: Jean Meeus simplified formulas
// Accuracy: Sun ~0.01°, Moon ~1°, Ascendant ~0.2°, sufficient for sign determination (30° per sign)

export type ZodiacSign =
  | 'Aries' | 'Tauro' | 'Géminis' | 'Cáncer' | 'Leo' | 'Virgo'
  | 'Libra' | 'Escorpio' | 'Sagitario' | 'Capricornio' | 'Acuario' | 'Piscis';

const SIGNS: ZodiacSign[] = [
  'Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo',
  'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis',
];

export const SIGN_SYMBOLS: Record<ZodiacSign, string> = {
  'Aries': '♈', 'Tauro': '♉', 'Géminis': '♊', 'Cáncer': '♋',
  'Leo': '♌', 'Virgo': '♍', 'Libra': '♎', 'Escorpio': '♏',
  'Sagitario': '♐', 'Capricornio': '♑', 'Acuario': '♒', 'Piscis': '♓',
};

export interface SignPos {
  sign: ZodiacSign;
  symbol: string;
  degree: number;
}

export interface NatalChart {
  sun: SignPos;
  moon: SignPos;
  ascendant: SignPos;
}

function norm(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function toRad(deg: number): number { return (deg * Math.PI) / 180; }
function toDeg(rad: number): number { return (rad * 180) / Math.PI; }

function toSignPos(eclipticLon: number): SignPos {
  const lon = norm(eclipticLon);
  const idx = Math.floor(lon / 30);
  const sign = SIGNS[idx];
  return { sign, symbol: SIGN_SYMBOLS[sign], degree: Math.floor(lon % 30) };
}

export function julianDay(
  year: number, month: number, day: number, hour: number, minute: number
): number {
  let Y = year, M = month;
  if (M <= 2) { Y--; M += 12; }
  const A = Math.floor(Y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (Y + 4716)) +
    Math.floor(30.6001 * (M + 1)) +
    day + B - 1524.5 +
    (hour + minute / 60) / 24
  );
}

function greenwichSiderealTime(jd: number): number {
  const T = (jd - 2451545.0) / 36525;
  return norm(
    280.46061837 +
    360.98564736629 * (jd - 2451545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38710000
  );
}

function sunLongitude(jd: number): number {
  const d = jd - 2451545.0;
  const L = norm(280.460 + 0.9856474 * d);
  const g = toRad(norm(357.528 + 0.9856003 * d));
  return norm(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
}

// Meeus, Astronomical Algorithms, cap. 47, tabla 47.A: los términos mayores
// de la longitud lunar. [D, M, M', F, coeficiente en grados]
const MOON_TERMS: [number, number, number, number, number][] = [
  [0, 0, 1, 0, 6.288774], [2, 0, -1, 0, 1.274027], [2, 0, 0, 0, 0.658314],
  [0, 0, 2, 0, 0.213618], [0, 1, 0, 0, -0.185116], [0, 0, 0, 2, -0.114332],
  [2, 0, -2, 0, 0.058793], [2, -1, -1, 0, 0.057066], [2, 0, 1, 0, 0.053322],
  [2, -1, 0, 0, 0.045758], [0, 1, -1, 0, -0.040923], [1, 0, 0, 0, -0.034720],
  [0, 1, 1, 0, -0.030383], [2, 0, 0, -2, 0.015327], [0, 0, 1, 2, -0.012528],
  [0, 0, 1, -2, 0.010980], [4, 0, -1, 0, 0.010675], [0, 0, 3, 0, 0.010034],
  [4, 0, -2, 0, 0.008548], [2, 1, -1, 0, -0.007888], [2, 1, 0, 0, -0.006766],
  [1, 0, -1, 0, -0.005163], [1, 1, 0, 0, 0.004987], [2, -1, 1, 0, 0.004036],
  [2, 0, 2, 0, 0.003994], [4, 0, 0, 0, 0.003861], [2, 0, -3, 0, 0.003665],
  [0, 1, -2, 0, -0.002689], [2, 0, -1, 2, -0.002602], [2, -1, -2, 0, 0.002390],
  [1, 0, 1, 0, -0.002348], [2, -2, 0, 0, 0.002236], [0, 1, 2, 0, -0.002120],
  [0, 2, 0, 0, -0.002069],
];

function moonLongitude(jd: number): number {
  const T  = (jd - 2451545.0) / 36525;
  const L  = 218.3164477 + 481267.88123421 * T;
  const D  = toRad(norm(297.8501921 + 445267.1114034 * T));
  const M  = toRad(norm(357.5291092 + 35999.0502909 * T));
  const Mp = toRad(norm(134.9633964 + 477198.8675055 * T));
  const F  = toRad(norm(93.2720950  + 483202.0175233 * T));
  // Corrección por la excentricidad de la órbita terrestre en los términos con M.
  const E  = 1 - 0.002516 * T - 0.0000074 * T * T;
  let sum = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) {
    sum += c * Math.pow(E, Math.abs(m)) * Math.sin(d * D + m * M + mp * Mp + f * F);
  }
  return norm(L + sum);
}

function ascendantLongitude(jd: number, latDeg: number, lngDeg: number): number {
  const eps  = toRad(23.439 - 0.0000004 * (jd - 2451545.0));
  const RAMC = toRad(norm(greenwichSiderealTime(jd) + lngDeg));
  const lat  = toRad(latDeg);
  // Con los signos así, atan2 cae siempre en el Ascendente. La versión anterior
  // solo corregía 180° cuando el denominador era negativo y en la mitad de los
  // casos devolvía el Descendente (signo opuesto).
  return norm(toDeg(Math.atan2(
    Math.cos(RAMC),
    -(Math.sin(RAMC) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps)),
  )));
}

export function calcChart(
  year: number, month: number, day: number,
  hourUTC: number, minuteUTC: number,
  latDeg: number, lngDeg: number
): NatalChart {
  const jd = julianDay(year, month, day, hourUTC, minuteUTC);
  return {
    sun:       toSignPos(sunLongitude(jd)),
    moon:      toSignPos(moonLongitude(jd)),
    ascendant: toSignPos(ascendantLongitude(jd, latDeg, lngDeg)),
  };
}

// Convert local birth datetime (dateStr='YYYY-MM-DD', timeStr='HH:MM') to UTC Date
// Uses Intl.DateTimeFormat which handles DST and historical timezone rules correctly
export function localToUTC(dateStr: string, timeStr: string, timezone: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute]     = timeStr.split(':').map(Number);

  // Step 1: treat local time as if UTC (naive guess)
  const naiveUTC = new Date(Date.UTC(year, month - 1, day, hour, minute));

  // Step 2: ask what that UTC instant looks like in the target timezone
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(naiveUTC);
  const p: Record<string, string> = {};
  for (const part of parts) p[part.type] = part.value;

  let h = parseInt(p.hour, 10);
  if (h === 24) h = 0; // midnight edge case in some implementations

  const shownMs = Date.UTC(
    parseInt(p.year, 10),
    parseInt(p.month, 10) - 1,
    parseInt(p.day, 10),
    h,
    parseInt(p.minute, 10)
  );

  // Step 3: offset = naiveUTC - shownLocal (the timezone offset in ms)
  const offsetMs  = naiveUTC.getTime() - shownMs;
  const wantedMs  = Date.UTC(year, month - 1, day, hour, minute);
  return new Date(wantedMs + offsetMs);
}
