import { z } from 'zod';
import { REPORT_REASONS } from './types';

/** No 0/O or 1/I: people may have to type a printed code. */
export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 6;
const CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Codes work in capitals or lowercase. Returns null for anything that can't be a code. */
export function normalizeCode(value: string): string | null {
  const code = value.trim().toUpperCase();
  return CODE.test(code) ? code : null;
}

/** Accepts a bare code or a full link, as pasted into the report form. */
export function codeFromInput(value: string): string | null {
  return normalizeCode(value.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop() ?? '');
}

/**
 * The web address a link opens, or an error message. "instagram.com/me" is accepted as https.
 * Refuses other schemes, embedded logins, bare IPs and hosts, and our own /r/ links (which could loop).
 */
export function parseDestination(value: string): { url: string } | { error: string } {
  const text = value.trim();
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : /^[^\s/:?#]+\.[^\s/:?#]+/.test(text) ? `https://${text}` : '';
  let url: URL;
  try { url = new URL(candidate); } catch { return { error: 'Enter a full web address, like https://example.com.' }; }
  if (!['http:', 'https:'].includes(url.protocol)) return { error: 'Links can only open http:// or https:// addresses.' };
  if (url.username || url.password) return { error: 'Remove the username or password from the address.' };
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]*[a-z0-9]$/.test(host)) return { error: 'Use a public website address, not an IP or local address.' };
  if (/^(www\.)?voxlae\.com$/.test(host) && /^\/r(\/|$)/i.test(url.pathname)) return { error: 'A changeable link can’t open another changeable link.' };
  if (url.href.length > 2000) return { error: 'That address is too long. Keep it under 2,000 characters.' };
  return { url: url.href };
}

const destination = z.string().max(4000).transform((value, context) => {
  const parsed = parseDestination(value);
  if ('error' in parsed) { context.addIssue({ code: 'custom', message: parsed.error }); return z.NEVER; }
  return parsed.url;
});
const label = z.string().trim().max(60, 'Keep the name under 60 characters.');

export const createLinkSchema = z.object({ destination, label: label.default('') });
export const updateLinkSchema = z.object({ destination: destination.optional(), label: label.optional(), paused: z.boolean().optional() })
  .refine(value => Object.values(value).some(entry => entry !== undefined), 'Nothing to change.');
export const reportLinkSchema = z.object({
  link: z.string().max(300),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(500, 'Keep the details under 500 characters.').default(''),
});
export const moderateLinkSchema = z.object({ action: z.enum(['block', 'unblock', 'dismiss']) });
