import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';

export async function GET(req: Request) {
  const gate = await requireAdminApi();
  if (!gate.supabase) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { searchParams } = new URL(req.url);
  const rawDoi = (searchParams.get('doi') ?? '')
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  if (!rawDoi || !/^10\./.test(rawDoi)) {
    return NextResponse.json({ error: 'Invalid DOI format' }, { status: 400 });
  }

  try {
    const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(rawDoi)}`, {
      headers: { 'User-Agent': 'site-pessoal-thomas-campello/1.0' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      return NextResponse.json({ error: 'DOI not found on Crossref' }, { status: 404 });
    }
    const json = (await res.json()) as {
      message?: {
        title?: string[];
        author?: { given?: string; family?: string }[];
        'container-title'?: string[];
        volume?: string;
        issue?: string;
        page?: string;
        type?: string;
        published?: { 'date-parts'?: number[][] };
        issued?: { 'date-parts'?: number[][] };
      };
    };
    const msg = json.message ?? {};
    const year =
      msg.published?.['date-parts']?.[0]?.[0] ??
      msg.issued?.['date-parts']?.[0]?.[0] ??
      new Date().getFullYear();

    return NextResponse.json({
      doi: rawDoi,
      url: `https://doi.org/${rawDoi}`,
      title: msg.title?.[0] ?? '',
      authors: (msg.author ?? []).map((a) => ({
        first: a.given ?? '',
        last: a.family ?? '',
      })),
      venue: msg['container-title']?.[0] ?? '',
      volume: msg.volume ?? '',
      issue: msg.issue ?? '',
      pages: msg.page ?? '',
      year,
      type: msg.type === 'proceedings-article' ? 'conference' : 'journal',
    });
  } catch {
    return NextResponse.json({ error: 'Crossref lookup failed' }, { status: 502 });
  }
}
