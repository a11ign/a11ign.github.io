import { llmsTxt } from '../lib/seo-files.ts';

export function GET() {
	return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
