// Email de la carta natal gratis que se envía desde la calculadora (/api/deliver-chart).
// HTML de email: tablas y estilos en línea, sin CSS externo. Las fuentes web solo
// cargan en Apple Mail; Gmail y Outlook caen a Georgia y Arial.

import type { ZodiacSign } from '../astro';
import { SUN_DESC, MOON_DESC, ASC_DESC } from '../interpretations';

export interface BirthData {
  year: number; month: number; day: number;
  hour: number; minute: number;
  city: string;
  sunSign: string; moonSign?: string; ascSign?: string;
}

export interface KPlanet {
  name_es: string;
  sign_es: string;
  position: number;
  retrograde: boolean;
  house: string;
}

export interface KChart {
  ascendant: KPlanet;
  planets: Record<string, KPlanet>;
}

const SIGNS: ZodiacSign[] = [
  'Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo',
  'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis',
];

export function isSign(s: unknown): s is ZodiacSign {
  return typeof s === 'string' && (SIGNS as string[]).includes(s);
}

const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

const C = {
  bg:      '#f7eedb',
  card:    '#fdf8ee',
  warm:    '#f0e3c8',
  ink:     '#2a1c10',
  soft:    '#4a3520',
  mute:    '#6b5638',
  accent:  '#6b1f2a',
  gold:    '#b88b3e',
  line:    '#d9c6a3',
};

const SERIF = "'EB Garamond',Georgia,'Times New Roman',serif";
const SANS  = "Inter,Arial,Helvetica,sans-serif";

const SITE = 'https://cosmyastral.com';

const PLANET_ORDER = [
  { key: 'sun',     label: 'Sol',      glyph: '☉' },
  { key: 'moon',    label: 'Luna',     glyph: '☽' },
  { key: 'mercury', label: 'Mercurio', glyph: '☿' },
  { key: 'venus',   label: 'Venus',    glyph: '♀' },
  { key: 'mars',    label: 'Marte',    glyph: '♂' },
  { key: 'jupiter', label: 'Júpiter',  glyph: '♃' },
  { key: 'saturn',  label: 'Saturno',  glyph: '♄' },
  { key: 'uranus',  label: 'Urano',    glyph: '⛢' },
  { key: 'neptune', label: 'Neptuno',  glyph: '♆' },
  { key: 'pluto',   label: 'Plutón',   glyph: '♇' },
  { key: 'chiron',  label: 'Quirón',   glyph: '⚷' },
];

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function birthLine(b: BirthData): string {
  const date = `${b.day} de ${MONTHS_ES[b.month - 1]} de ${b.year}`;
  const time = `${String(b.hour).padStart(2, '0')}:${String(b.minute).padStart(2, '0')}`;
  return `${date} · ${time} · ${b.city}`;
}

interface BigThreeItem { glyph: string; label: string; theme: string; sign: ZodiacSign; desc: string }

function bigThree(b: BirthData): BigThreeItem[] {
  const items: BigThreeItem[] = [];
  if (isSign(b.sunSign))  items.push({ glyph: '☉', label: 'Sol',        theme: 'Tu esencia',         sign: b.sunSign,  desc: SUN_DESC[b.sunSign] });
  if (isSign(b.moonSign)) items.push({ glyph: '☽', label: 'Luna',       theme: 'Tu mundo interior',  sign: b.moonSign, desc: MOON_DESC[b.moonSign] });
  if (isSign(b.ascSign))  items.push({ glyph: '↑', label: 'Ascendente', theme: 'Cómo te ven',        sign: b.ascSign,  desc: ASC_DESC[b.ascSign] });
  return items;
}

export function cartaGratisSubject(b: BirthData): string {
  return isSign(b.moonSign) && isSign(b.ascSign)
    ? `Tu carta natal: Sol en ${b.sunSign}, Luna en ${b.moonSign}, Ascendente ${b.ascSign}`
    : `${b.sunSign}, tu carta natal`;
}

function summaryCells(items: BigThreeItem[]): string {
  const w = Math.floor(100 / items.length);
  return items.map(i => `
            <td width="${w}%" align="center" valign="top" style="padding:18px 6px;">
              <div style="font-family:${SERIF};font-size:26px;line-height:1;color:${C.gold};">${i.glyph}</div>
              <div style="font-family:${SANS};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${C.mute};padding-top:10px;">${i.label}</div>
              <div style="font-family:${SERIF};font-size:21px;color:${C.ink};padding-top:4px;">${i.sign}</div>
            </td>`).join('');
}

function sections(items: BigThreeItem[]): string {
  return items.map(i => `
        <tr><td class="px" style="padding:34px 40px 0;">
          <div style="font-family:${SANS};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${C.gold};">${i.glyph}&nbsp;&nbsp;${i.theme}</div>
          <h2 style="margin:8px 0 12px;font-family:${SERIF};font-weight:400;font-size:26px;line-height:1.2;color:${C.ink};">${i.label} en ${i.sign}</h2>
          <p style="margin:0;font-family:${SERIF};font-size:17px;line-height:1.7;color:${C.soft};">${esc(i.desc)}</p>
        </td></tr>`).join('');
}

function planetsTable(k: KChart): string {
  const all: Record<string, KPlanet> = { ...k.planets };
  const td = `padding:9px 12px;border-bottom:1px solid ${C.line};font-family:${SERIF};font-size:15px;color:${C.ink};`;
  const th = `padding:9px 12px;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:10px;letter-spacing:2px;text-transform:uppercase;color:${C.mute};font-weight:600;text-align:left;`;
  const rows = [
    `<tr><td style="${td}"><span style="color:${C.gold};">AC</span>&nbsp; Ascendente</td><td style="${td}">${esc(k.ascendant.sign_es)}</td><td style="${td}color:${C.mute};">Casa 1</td></tr>`,
    ...PLANET_ORDER.filter(p => all[p.key]).map(({ key, label, glyph }) => {
      const p = all[key];
      const rx = p.retrograde ? ` <span style="font-family:${SANS};font-size:11px;color:${C.gold};">Rx</span>` : '';
      return `<tr><td style="${td}"><span style="color:${C.gold};">${glyph}</span>&nbsp; ${label}${rx}</td><td style="${td}">${esc(p.sign_es)}</td><td style="${td}color:${C.mute};">Casa ${esc(String(p.house))}</td></tr>`;
    }),
  ];
  return `
        <tr><td class="px" style="padding:34px 40px 0;">
          <h2 style="margin:0 0 12px;font-family:${SERIF};font-weight:400;font-size:24px;color:${C.ink};">Todas tus posiciones</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:1px solid ${C.line};">
            <tr><th style="${th}">Planeta</th><th style="${th}">Signo</th><th style="${th}">Casa</th></tr>
            ${rows.join('')}
          </table>
        </td></tr>`;
}

export function cartaGratisHtml(b: BirthData, k: KChart | null = null): string {
  const items = bigThree(b);
  const preheader = 'Tu Sol, tu Luna y tu Ascendente, explicados.';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Tu carta natal</title>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>
  @media (max-width:480px) {
    .px { padding-left:22px !important; padding-right:22px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.bg};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};">
    <tr><td align="center" style="padding:32px 12px;">

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.card};border:1px solid ${C.line};border-radius:10px;">

        <!-- Cabecera -->
        <tr><td class="px" align="center" style="padding:40px 40px 0;">
          <div style="font-family:${SERIF};font-size:22px;color:${C.gold};line-height:1;">✦</div>
          <div style="font-family:${SERIF};font-size:15px;letter-spacing:6px;text-transform:uppercase;color:${C.ink};padding-top:10px;">Cosmyastral</div>
        </td></tr>

        <tr><td class="px" align="center" style="padding:28px 40px 0;">
          <h1 style="margin:0;font-family:${SERIF};font-weight:400;font-size:38px;line-height:1.15;color:${C.ink};">Tu carta natal</h1>
          <p style="margin:12px 0 0;font-family:${SANS};font-size:13px;color:${C.mute};">${esc(birthLine(b))}</p>
        </td></tr>

        <!-- Big Three en una fila -->
        <tr><td class="px" style="padding:28px 40px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};">
            <tr>${summaryCells(items)}
            </tr>
          </table>
        </td></tr>

        <tr><td class="px" style="padding:28px 40px 0;">
          <p style="margin:0;font-family:${SERIF};font-size:17px;line-height:1.7;color:${C.soft};">
            Sol, Luna y Ascendente son lo que en astrología se llama el <em>Big Three</em>: quién eres por dentro, qué necesitas para sentirte bien y cómo te perciben los demás. Esto es lo que dice cada uno en tu carta.
          </p>
        </td></tr>
${sections(items)}
${k ? planetsTable(k) : ''}
        <!-- Separador -->
        <tr><td class="px" align="center" style="padding:40px 40px 0;">
          <div style="font-family:${SERIF};font-size:16px;color:${C.gold};letter-spacing:10px;">✦ ✦ ✦</div>
        </td></tr>

        <!-- Carta completa -->
        <tr><td class="px" style="padding:32px 40px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.warm};border-radius:8px;">
            <tr><td style="padding:30px 28px;">
              <h2 style="margin:0 0 12px;font-family:${SERIF};font-weight:400;font-size:25px;line-height:1.2;color:${C.ink};">Lo que falta en esta carta</h2>
              <p style="margin:0 0 14px;font-family:${SERIF};font-size:17px;line-height:1.7;color:${C.soft};">
                Sol, Luna y Ascendente son tres de las más de veinte piezas de una carta natal. La carta natal interpretada las recorre todas: cada planeta en su signo y en su casa, los aspectos entre ellos, Quirón y los Nodos lunares.
              </p>
              <p style="margin:0 0 24px;font-family:${SERIF};font-size:17px;line-height:1.7;color:${C.soft};">
                Son más de 10.000 palabras escritas para tu fecha, hora y lugar de nacimiento. Te llega en PDF en un plazo de 24 a 48 horas.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${C.accent};border-radius:4px;">
                <a href="${SITE}/carta-natal-interpretada/" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">Ver la carta natal interpretada</a>
              </td></tr></table>
            </td></tr>
          </table>
        </td></tr>

        <!-- Pie -->
        <tr><td class="px" style="padding:32px 40px 40px;">
          <p style="margin:0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.mute};">
            Recibes este correo porque calculaste tu carta natal en <a href="${SITE}/" style="color:${C.mute};">cosmyastral.com</a>. Si tienes cualquier duda, responde a este correo y te contestamos.
          </p>
        </td></tr>

      </table>

    </td></tr>
  </table>
</body>
</html>`;
}

export function cartaGratisText(b: BirthData): string {
  const items = bigThree(b);
  return [
    'TU CARTA NATAL',
    birthLine(b),
    '',
    ...items.flatMap(i => [`${i.label} en ${i.sign} (${i.theme.toLowerCase()})`, i.desc, '']),
    'LO QUE FALTA EN ESTA CARTA',
    'Sol, Luna y Ascendente son tres de las más de veinte piezas de una carta natal. La carta natal interpretada las recorre todas en más de 10.000 palabras, y te llega en PDF en 24 a 48 horas.',
    `${SITE}/carta-natal-interpretada/`,
    '',
    'Recibes este correo porque calculaste tu carta natal en cosmyastral.com. Si tienes cualquier duda, responde a este correo.',
  ].join('\n');
}
