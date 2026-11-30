import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const endpoint = process.env.ULTRALYTICS_ENDPOINT?.replace(/\/$/, '');
  const apiKey = process.env.ULTRALYTICS_API_KEY;
  const targetClass = (process.env.TARGET_CLASS_NAME || 'Emmanuel').trim().toLowerCase();

  if (!endpoint || !apiKey || apiKey === 'replace_with_your_private_api_key') {
    return NextResponse.json({ error: 'The AI service has not been configured. Add ULTRALYTICS_ENDPOINT and ULTRALYTICS_API_KEY to the server environment.' }, { status: 503 });
  }

  const incoming = await request.formData();
  const file = incoming.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Please provide an image file.' }, { status: 400 });
  if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Only image files are supported.' }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'Image is too large. Maximum size is 10 MB.' }, { status: 413 });

  const body = new FormData();
  body.append('file', file, file.name || 'capture.jpg');
  body.append('conf', '0.25');
  body.append('iou', '0.5');
  body.append('imgsz', '640');

  try {
    const upstream = await fetch(`${endpoint}/predict`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(55000)
    });
    const raw = await upstream.text();
    let payload: any;
    try { payload = JSON.parse(raw); } catch { payload = { message: raw.slice(0, 500) }; }
    if (!upstream.ok) {
      const message = payload?.detail || payload?.error || payload?.message || `AI service returned ${upstream.status}`;
      return NextResponse.json({ error: String(message), upstreamStatus: upstream.status }, { status: upstream.status >= 500 ? 502 : upstream.status });
    }

    const images = Array.isArray(payload?.images) ? payload.images : [];
    const detections = images.flatMap((image: any) => Array.isArray(image?.results) ? image.results : []);
    const matches = detections.filter((d: any) => String(d?.name ?? '').trim().toLowerCase() === targetClass);
    return NextResponse.json({
      success: true,
      detected: matches.length > 0,
      targetClass: process.env.TARGET_CLASS_NAME || 'Emmanuel',
      detections,
      matches,
      imageShape: images[0]?.shape ?? null,
      speed: images[0]?.speed ?? null,
      metadata: payload?.metadata ?? null
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not reach the AI service.';
    return NextResponse.json({ error: message.includes('timed out') ? 'The AI service took too long to respond. Please try again.' : 'Could not connect to the AI service. Check that your Ultralytics deployment is running.' }, { status: 502 });
  }
}
