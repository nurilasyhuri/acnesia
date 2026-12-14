export const AI_SOURCES = ['chatgpt', 'perplexity', 'claude', 'gemini', 'copilot'] as const;
export type AiSource = (typeof AI_SOURCES)[number];

const HOSTS: Record<AiSource, string[]> = {
  chatgpt: ['chatgpt.com', 'chat.openai.com'],
  perplexity: ['perplexity.ai'],
  claude: ['claude.ai'],
  gemini: ['gemini.google.com'],
  copilot: ['copilot.microsoft.com'],
};

const UTM_SOURCES: Record<string, AiSource> = {
  'chatgpt.com': 'chatgpt',
  chatgpt: 'chatgpt',
  perplexity: 'perplexity',
  'perplexity.ai': 'perplexity',
  claude: 'claude',
  'claude.ai': 'claude',
  gemini: 'gemini',
  'gemini.google.com': 'gemini',
  copilot: 'copilot',
  'copilot.microsoft.com': 'copilot',
};

const hostOf = (value: string): string => {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return '';
  }
};

const onHost = (host: string, domain: string): boolean =>
  host === domain || host.endsWith('.' + domain);

export interface ReferralClassification {
  source: AiSource | 'unknown';
  confidence: 'high' | 'medium' | 'low';
  via: 'referrer' | 'utm' | 'none';
}

export function classifyReferral({
  referrer = '',
  search = '',
}: { referrer?: string; search?: string } = {}): ReferralClassification {
  const host = hostOf(referrer);
  for (const [source, domains] of Object.entries(HOSTS) as Array<[AiSource, string[]]>) {
    if (domains.some((d) => onHost(host, d))) {
      return { source, confidence: 'high', via: 'referrer' };
    }
  }
  const utm = new URLSearchParams(search).get('utm_source')?.trim().toLowerCase();
  if (utm && UTM_SOURCES[utm]) {
    return { source: UTM_SOURCES[utm], confidence: 'medium', via: 'utm' };
  }
  return { source: 'unknown', confidence: 'low', via: 'none' };
}

export interface CleanReferralEvent {
  source: AiSource;
  confidence: 'high' | 'medium' | 'low';
  landingPath: string;
  referrerHost: string | null;
}

export function cleanReferralEvent(data: unknown): CleanReferralEvent | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;
  if (typeof record.source !== 'string' || !(AI_SOURCES as readonly string[]).includes(record.source)) {
    return null;
  }
  if (
    typeof record.page !== 'string' ||
    record.page.length === 0 ||
    record.page.length > 2048 ||
    !record.page.startsWith('/') ||
    record.page.startsWith('//') ||
    /[\u0000-\u001f\u007f]/.test(record.page)
  ) {
    return null;
  }
  const confidence =
    record.confidence === 'high' || record.confidence === 'medium' || record.confidence === 'low'
      ? record.confidence
      : 'low';
  const referrerHost =
    typeof record.referrer === 'string' ? hostOf(record.referrer).slice(0, 253) || null : null;
  return {
    source: record.source as AiSource,
    confidence,
    landingPath: record.page.split(/[?#]/)[0],
    referrerHost,
  };
}
