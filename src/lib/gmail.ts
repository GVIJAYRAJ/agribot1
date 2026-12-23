import { GmailSummary, PendingEmailDraft } from '../types/agribot';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export class GmailApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface GmailHeader {
  name?: string;
  value?: string;
}

interface GmailMessagePart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailMessagePart[];
}

interface GmailMessagePayload {
  id: string;
  threadId: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    headers?: GmailHeader[];
    mimeType?: string;
    body?: { data?: string };
    parts?: GmailMessagePart[];
  };
}

function getHeaderValue(headers: GmailHeader[] | undefined, name: string): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return match?.value ?? '';
}

function decodeBase64Url(input: string): string {
  try {
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLength);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function extractPlainTextBody(payload?: GmailMessagePayload['payload']): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts && payload.parts.length > 0) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
      if (part.parts) {
        for (const sub of part.parts) {
          if (sub.mimeType === 'text/plain' && sub.body?.data) {
            return decodeBase64Url(sub.body.data);
          }
        }
      }
    }
    // Strip tags safely if only HTML body exists
    for (const part of payload.parts) {
      if (part.mimeType === 'text/html' && part.body?.data) {
        const html = decodeBase64Url(part.body.data);
        return html
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/p>/gi, '\n\n')
          .replace(/<[^>]+>/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }
    }
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

function mapMessage(data: GmailMessagePayload, includeBody: boolean): GmailSummary {
  const headers = data.payload?.headers;
  return {
    id: data.id,
    threadId: data.threadId,
    subject: getHeaderValue(headers, 'Subject') || '(No subject)',
    from: getHeaderValue(headers, 'From') || 'Unknown sender',
    to: getHeaderValue(headers, 'To') || '',
    date: getHeaderValue(headers, 'Date') || '',
    snippet: data.snippet || '',
    body: includeBody ? extractPlainTextBody(data.payload) || data.snippet || '' : undefined,
    labelIds: data.labelIds || [],
  };
}

async function gmailFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errorMessage = `Gmail request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.error?.message) {
        errorMessage = errBody.error.message;
      }
    } catch {
      // Fallback to status message
    }
    throw new GmailApiError(errorMessage, response.status);
  }

  return (await response.json()) as T;
}

export async function listGmailMessages(
  accessToken: string,
  options: { query?: string; maxResults?: number } = {}
): Promise<GmailSummary[]> {
  const params = new URLSearchParams();
  params.set('maxResults', String(options.maxResults ?? 15));
  if (options.query && options.query.trim()) {
    params.set('q', options.query.trim());
  }

  const listData = await gmailFetch<{ messages?: Array<{ id: string; threadId: string }> }>(
    `${GMAIL_API_BASE}/messages?${params.toString()}`,
    accessToken
  );

  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      gmailFetch<GmailMessagePayload>(
        `${GMAIL_API_BASE}/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
        accessToken
      ).then((msg) => mapMessage(msg, false))
    )
  );

  return details;
}

export async function getGmailMessage(
  accessToken: string,
  messageId: string
): Promise<GmailSummary> {
  const msg = await gmailFetch<GmailMessagePayload>(
    `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}?format=full`,
    accessToken
  );
  return mapMessage(msg, true);
}

export async function sendGmailMessage(
  accessToken: string,
  draft: PendingEmailDraft
): Promise<{ id: string; threadId: string }> {
  const sanitizedTo = draft.to.replace(/[\r\n]/g, '').trim();
  const sanitizedSubject = draft.subject.replace(/[\r\n]/g, ' ').trim();
  const encodedSubject = `=?UTF-8?B?${btoa(
    String.fromCharCode(...new TextEncoder().encode(sanitizedSubject))
  )}?=`;

  const rawMime = [
    `To: ${sanitizedTo}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    draft.body,
  ].join('\r\n');

  const raw = encodeBase64Url(rawMime);

  return gmailFetch<{ id: string; threadId: string }>(`${GMAIL_API_BASE}/messages/send`, accessToken, {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
}
