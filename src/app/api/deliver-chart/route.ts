import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import {
  cartaGratisHtml, cartaGratisSubject, cartaGratisText, isSign,
  type BirthData, type KChart,
} from '@/lib/email/cartaGratis';

// Sin KERYKEION_URL (producción hoy) el email lleva solo Sol, Luna y Ascendente,
// calculados en el navegador. Con él, añade la tabla completa de posiciones.
const KERYKEION_URL = process.env.KERYKEION_URL;

// La cuenta de Resend la comparten otros proyectos: los contactos de la
// calculadora van al segmento "Cosmyastral: carta gratis".
const SEGMENT_ID = process.env.RESEND_SEGMENT_ID ?? '0d59a9b5-c315-444a-89bb-5a7afd216511';

interface Payload {
  email: string;
  consent?: boolean;
  birth: BirthData & { lat: number; lng: number; tz: string };
}

async function fetchKerykeion(b: Payload['birth']): Promise<KChart | null> {
  if (!KERYKEION_URL) return null;
  try {
    const res = await fetch(`${KERYKEION_URL}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Consulta',
        year: b.year, month: b.month, day: b.day,
        hour: b.hour, minute: b.minute,
        lat: b.lat, lng: b.lng, tz: b.tz,
      }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok ? await res.json() as KChart : null;
  } catch {
    return null;
  }
}

// Se guarda a todo el que pide la carta, pero solo queda suscrito quien marca
// la casilla: la política de privacidad no permite marketing sin consentimiento.
async function saveContact(resend: Resend, email: string, b: BirthData, consent: boolean) {
  const properties = { sun_sign: b.sunSign, moon_sign: b.moonSign ?? '', asc_sign: b.ascSign ?? '' };

  const created = await resend.contacts.create({
    email, unsubscribed: !consent, properties, segments: [{ id: SEGMENT_ID }],
  });
  if (!created.error) return;

  // Ya estaba de otra consulta. No se le da de baja por no volver a marcar la casilla.
  const updated = await resend.contacts.update({
    email, properties, ...(consent ? { unsubscribed: false } : {}),
  });
  if (updated.error) {
    console.error(`[deliver-chart] contacto: ${created.error.message} / ${updated.error.message}`);
    return;
  }
  await resend.contacts.segments.add({ email, segmentId: SEGMENT_ID });
}

export async function POST(req: NextRequest) {
  let body: Payload;
  try {
    body = await req.json() as Payload;
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const { email, birth } = body;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Email inválido' }, { status: 400 });
  }
  if (!birth || !isSign(birth.sunSign) || !birth.year || !birth.month || !birth.day) {
    return NextResponse.json({ error: 'Faltan datos de nacimiento' }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error('[deliver-chart] RESEND_API_KEY no configurado');
    return NextResponse.json({ error: 'Email no configurado' }, { status: 500 });
  }

  const kChart = await fetchKerykeion(birth);
  const resend = new Resend(key);

  // Resend no lanza excepción si rechaza el envío: devuelve el error.
  const { error } = await resend.emails.send({
    from:    `Cosmyastral <${process.env.RESEND_FROM ?? 'hola@cosmyastral.com'}>`,
    replyTo: 'hola@cosmyastral.com',
    to:      email,
    subject: cartaGratisSubject(birth),
    html:    cartaGratisHtml(birth, kChart),
    text:    cartaGratisText(birth),
  });

  if (error) {
    console.error(`[deliver-chart] Resend ${error.statusCode ?? ''} ${error.name}: ${error.message}`);
    return NextResponse.json({ error: 'No se pudo enviar el email' }, { status: 502 });
  }

  // El email ya ha salido: si falla el guardado del contacto, el usuario no lo nota.
  try {
    await saveContact(resend, email, birth, body.consent === true);
  } catch (err) {
    console.error('[deliver-chart] contacto:', err);
  }

  return NextResponse.json({ ok: true });
}
