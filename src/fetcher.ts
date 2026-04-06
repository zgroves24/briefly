import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';

const URL_PATTERN = /^https?:\/\//i;

export async function fetchContent(source: string): Promise<string> {
  if (URL_PATTERN.test(source)) {
    return fetchUrl(source);
  }
  return fetchFile(source);
}

async function fetchUrl(url: string): Promise<string> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('text/html')) {
    const html = await response.text();
    return stripHtml(html);
  }

  return response.text();
}

async function fetchFile(path: string): Promise<string> {
  await access(path, constants.R_OK);
  return readFile(path, 'utf-8');
}

function stripHtml(html: string): string {
  // Remove script and style blocks entirely
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Decode common HTML entities
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  // Collapse whitespace
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}
