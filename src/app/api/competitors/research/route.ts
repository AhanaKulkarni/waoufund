import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

interface CompetitorInput {
  name: string;
  websiteUrl: string;
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^www\./i.test(trimmed) || /^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html: string, attr: string): string {
  const re = new RegExp(
    `<meta[^>]+(?:name|property)=["']${attr}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const m = html.match(re);
  if (m?.[1]) return m[1].trim();
  const reRev = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${attr}["']`,
    'i'
  );
  const mRev = html.match(reRev);
  return mRev?.[1]?.trim() || '';
}

async function fetchPublicWebsite(url: string): Promise<{
  ok: boolean;
  finalUrl: string;
  title: string;
  description: string;
  headings: string[];
  bodySnippet: string;
  error?: string;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WaoUFundResearch/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        finalUrl: url,
        title: '',
        description: '',
        headings: [],
        bodySnippet: '',
        error: `Website returned HTTP ${res.status}.`,
      };
    }

    const html = (await res.text()).slice(0, 120000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch?.[1]?.trim() || '';
    const description =
      extractMeta(html, 'description') ||
      extractMeta(html, 'og:description') ||
      extractMeta(html, 'twitter:description');

    const headings: string[] = [];
    const hRegex = /<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/gi;
    let hm: RegExpExecArray | null;
    while ((hm = hRegex.exec(html)) !== null && headings.length < 8) {
      const text = stripTags(hm[1]);
      if (text.length >= 4 && text.length <= 140) headings.push(text);
    }

    const bodySnippet = stripTags(html).slice(0, 1400);

    return {
      ok: true,
      finalUrl: res.url || url,
      title,
      description,
      headings,
      bodySnippet,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      finalUrl: url,
      title: '',
      description: '',
      headings: [],
      bodySnippet: '',
      error: err instanceof Error ? err.message : 'Unable to reach public website.',
    };
  }
}

async function fetchPublicUpdates(competitorName: string): Promise<
  Array<{
    competitorName: string;
    update: string;
    source: string;
    publishedDate: string;
    verified: boolean;
  }>
> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(
      competitorName
    )}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(rssUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return [
        {
          competitorName,
          update: 'Could not confirm recent public updates (news feed unavailable).',
          source: 'Public News Feed',
          publishedDate: 'Unavailable',
          verified: false,
        },
      ];
    }
    const xml = await res.text();
    const items: Array<{
      competitorName: string;
      update: string;
      source: string;
      publishedDate: string;
      verified: boolean;
    }> = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRegex.exec(xml)) !== null && items.length < 3) {
      const block = m[1];
      const title = (block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '')
        .replace(/<!\[CDATA\[|\]\]>/g, '')
        .trim();
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || '').trim();
      const source = (block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] || 'Google News RSS').trim();
      if (title) {
        items.push({
          competitorName,
          update: title,
          source,
          publishedDate: pubDate || 'Date unavailable',
          verified: true,
        });
      }
    }
    if (items.length === 0) {
      return [
        {
          competitorName,
          update: 'No confirmed recent public updates found.',
          source: 'Google News RSS',
          publishedDate: 'Unavailable',
          verified: false,
        },
      ];
    }
    return items;
  } catch {
    return [
      {
        competitorName,
        update: 'Real-time update lookup could not be confirmed.',
        source: 'Public News Feed',
        publishedDate: 'Unavailable',
        verified: false,
      },
    ];
  }
}

function pickRelevantSnippet(text: string, regex: RegExp, fallback: string): string {
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 15);
  const matched = sentences.filter((s) => regex.test(s)).slice(0, 2);
  if (matched.length > 0) return matched.join(' ').slice(0, 320);
  return fallback;
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user || user.role !== 'startup') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const mode = String(body?.mode || 'quick') as 'quick' | 'detailed' | 'updates';
    const competitors = Array.isArray(body?.competitors)
      ? (body.competitors as CompetitorInput[]).filter((c) => c?.name?.trim())
      : [];

    if (competitors.length === 0) {
      return NextResponse.json(
        { error: 'Add or extract at least one competitor before running research.' },
        { status: 400 }
      );
    }

    if (mode === 'updates') {
      const nested = await Promise.all(
        competitors.slice(0, 8).map((c) => fetchPublicUpdates(c.name.trim()))
      );
      return NextResponse.json({ mode, updates: nested.flat() });
    }

    const results = await Promise.all(
      competitors.slice(0, 8).map(async (comp) => {
        const cleanUrl = normalizeUrl(comp.websiteUrl || '');
        if (!cleanUrl) {
          return {
            name: comp.name.trim(),
            websiteUrl: 'Website URL unavailable',
            verifiedSource: false,
            quickSummary:
              'Official website URL is not provided or could not be verified. Add an official website URL to fetch public information.',
            detailed: {
              productsServices: 'Unavailable — no verified website URL provided.',
              businessPositioning: 'Unavailable — no verified website URL provided.',
              valueProposition: 'Unavailable — no verified website URL provided.',
              featuresOfferings: 'Unavailable — no verified website URL provided.',
              marketPresence: 'Unavailable — no verified website URL provided.',
              differentiation: 'Unavailable — no verified website URL provided.',
              sourceReference: 'Unavailable',
            },
          };
        }

        const fetched = await fetchPublicWebsite(cleanUrl);
        if (!fetched.ok) {
          return {
            name: comp.name.trim(),
            websiteUrl: cleanUrl,
            verifiedSource: false,
            quickSummary: `Could not retrieve public website data (${fetched.error || 'unreachable'}).`,
            detailed: {
              productsServices: `Unavailable (${fetched.error || 'website unreachable'}).`,
              businessPositioning: 'Unavailable from public source.',
              valueProposition: 'Unavailable from public source.',
              featuresOfferings: 'Unavailable from public source.',
              marketPresence: 'Unavailable from public source.',
              differentiation: 'Unavailable from public source.',
              sourceReference: cleanUrl,
            },
          };
        }

        const combined = [fetched.title, fetched.description, fetched.headings.join('. '), fetched.bodySnippet]
          .filter(Boolean)
          .join('. ');

        const quickSummary =
          fetched.description ||
          (fetched.title ? `${fetched.title} — ${fetched.headings.slice(0, 2).join('; ')}` : '') ||
          fetched.bodySnippet.slice(0, 240) ||
          'Public website reached, but descriptive metadata was minimal.';

        return {
          name: comp.name.trim(),
          websiteUrl: fetched.finalUrl,
          verifiedSource: true,
          quickSummary,
          detailed: {
            productsServices: pickRelevantSnippet(
              combined,
              /\b(product|service|platform|solution|software|suite|tool)\b/i,
              fetched.description || fetched.title || 'Not explicitly stated on fetched landing page.'
            ),
            businessPositioning: pickRelevantSnippet(
              combined,
              /\b(for|enterprise|startup|sme|b2b|b2c|leading|global|built for)\b/i,
              fetched.title || 'Not explicitly stated on fetched landing page.'
            ),
            valueProposition: pickRelevantSnippet(
              combined,
              /\b(save|faster|automate|reduce|grow|scale|improve|help|enable)\b/i,
              fetched.description || 'Not explicitly stated on fetched landing page.'
            ),
            featuresOfferings:
              fetched.headings.length > 0
                ? fetched.headings.slice(0, 4).join(' | ')
                : 'Not explicitly listed in fetched headings.',
            marketPresence: pickRelevantSnippet(
              combined,
              /\b(customer|client|user|country|countries|global|trusted|partner|million)\b/i,
              'Market presence metrics not confirmed on fetched landing page.'
            ),
            differentiation: pickRelevantSnippet(
              combined,
              /\b(unique|only|first|ai|proprietary|unlike|advantage|patented)\b/i,
              'Specific differentiation claims not confirmed on fetched landing page.'
            ),
            sourceReference: fetched.finalUrl,
          },
        };
      })
    );

    return NextResponse.json({ mode, results });
  } catch (err: unknown) {
    console.error('[POST /api/competitors/research] Error:', err);
    return NextResponse.json(
      { error: 'Unable to complete competitor research right now.' },
      { status: 500 }
    );
  }
}
