import { NextResponse } from 'next/server';
import { validateUrl, fetchWithTimeout, extractContent, generateWithFallback } from '@/lib/api-utils';

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Validate URL for SSRF protection
    const validation = validateUrl(url);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Fetch with timeout
    const response = await fetchWithTimeout(url);
    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL: ${response.status} ${response.statusText}` },
        { status: 502 }
      );
    }

    const html = await response.text();
    const content = extractContent(html);

    if (!content || content.length < 50) {
      return NextResponse.json({ error: 'Could not extract meaningful content from URL' }, { status: 422 });
    }

    // Extract experimental data with model fallback
    const prompt = `From the following scientific article, extract the experimental data, methodologies, and results. Present the data in a structured format, preferably as a markdown table.\n\n${content}`;
    const extractedData = await generateWithFallback(prompt);

    return NextResponse.json({ extractedData });
  } catch (error) {
    console.error("Data Extraction Error:", error);

    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return NextResponse.json({ error: 'Request timed out' }, { status: 504 });
      }
      if (error.message.includes('API_KEY')) {
        return NextResponse.json({ error: 'Service configuration error' }, { status: 503 });
      }
    }

    return NextResponse.json({ error: 'Failed to extract data' }, { status: 500 });
  }
}
