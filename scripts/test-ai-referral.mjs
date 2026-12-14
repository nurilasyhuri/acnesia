import assert from 'node:assert/strict';
import { classifyReferral, cleanReferralEvent } from '../src/utils/aiReferral.ts';

assert.deepEqual(
  classifyReferral({ referrer: 'https://chatgpt.com/c/xyz', search: '' }),
  { source: 'chatgpt', confidence: 'high', via: 'referrer' }
);
assert.deepEqual(
  classifyReferral({ referrer: 'https://evil-chatgpt.com.attacker.test/', search: '' }),
  { source: 'unknown', confidence: 'low', via: 'none' }
);
assert.deepEqual(
  classifyReferral({ referrer: 'https://www.google.com/', search: '' }),
  { source: 'unknown', confidence: 'low', via: 'none' }
);
assert.deepEqual(
  classifyReferral({ referrer: '', search: '?utm_source=chatgpt.com' }),
  { source: 'chatgpt', confidence: 'medium', via: 'utm' }
);
assert.deepEqual(
  classifyReferral({ referrer: '', search: '?utm_source=notclaude-fan' }),
  { source: 'unknown', confidence: 'low', via: 'none' }
);
assert.equal(cleanReferralEvent({ source: 'chatgpt', page: '//evil.com' }), null);

console.log('test-ai-referral: all assertions passed');
