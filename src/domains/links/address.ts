import { SITE_URL } from '@/lib/env';
/** The link people share and type. */
export const linkUrl = (code: string) => `${SITE_URL}/r/${code}`;
/** Capitals let a QR code use its compact letter mode, so it needs fewer squares and scans from further away. */
export const qrLinkUrl = (code: string) => linkUrl(code).toUpperCase();
/** Opens SystemDecoder's QR tool with the link filled in. The part after # is never sent to a server. */
export const qrToolUrl = (code: string) => `https://www.systemdecoder.com/tools/qr-code-generator#text=${encodeURIComponent(qrLinkUrl(code))}`;
