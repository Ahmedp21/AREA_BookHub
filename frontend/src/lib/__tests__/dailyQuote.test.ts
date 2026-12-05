import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import type { QuoteItem } from '../../data/quotes.ts';
import {
  formatQuoteCopyText,
  getQuoteOfTheDay,
  getRandomNextIndex,
  getWrappedIndex,
  msUntilNextLocalMidnight,
} from '../dailyQuote.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const enQuotes: QuoteItem[] = JSON.parse(
  readFileSync(resolve(__dirname, '../../data/quotes/en.json'), 'utf8')
);
const arQuotes: QuoteItem[] = JSON.parse(
  readFileSync(resolve(__dirname, '../../data/quotes/ar.json'), 'utf8')
);

describe('dailyQuote helper', () => {
  it('returns the exact same quote at different times on the same local date', () => {
    const morning = new Date(2026, 4, 18, 7, 15, 0);
    const afternoon = new Date(2026, 4, 18, 15, 42, 30);
    const lateNight = new Date(2026, 4, 18, 23, 58, 59);

    const a = getQuoteOfTheDay(enQuotes, { now: morning });
    const b = getQuoteOfTheDay(enQuotes, { now: afternoon });
    const c = getQuoteOfTheDay(enQuotes, { now: lateNight });

    assert.equal(a.quote.id, b.quote.id);
    assert.equal(b.quote.id, c.quote.id);
    assert.equal(a.dayIndex, b.dayIndex);
    assert.equal(a.localDateKey, '2026-05-18');
  });

  it('returns different quotes on consecutive local days', () => {
    const day1 = new Date(2026, 6, 10, 12, 0, 0);
    const day2 = new Date(2026, 6, 11, 12, 0, 0);
    const day3 = new Date(2026, 6, 12, 12, 0, 0);

    const q1 = getQuoteOfTheDay(enQuotes, { now: day1 });
    const q2 = getQuoteOfTheDay(enQuotes, { now: day2 });
    const q3 = getQuoteOfTheDay(enQuotes, { now: day3 });

    assert.notEqual(q1.quote.id, q2.quote.id);
    assert.notEqual(q2.quote.id, q3.quote.id);
    assert.notEqual(q1.quote.id, q3.quote.id);
  });

  it('visits every quote in a full cycle before repeating for both languages', () => {
    for (const library of [enQuotes, arQuotes]) {
      const seenIds = new Set<string>();
      for (let offset = 0; offset < library.length; offset += 1) {
        const day = new Date(2026, 0, 1 + offset, 10, 0, 0);
        const result = getQuoteOfTheDay(library, { now: day });
        seenIds.add(result.quote.id);
      }
      assert.equal(seenIds.size, library.length);

      // Day N repeats day 0 cleanly
      const cycleStart = getQuoteOfTheDay(library, { now: new Date(2026, 0, 1, 10, 0, 0) });
      const cycleWrap = getQuoteOfTheDay(library, {
        now: new Date(2026, 0, 1 + library.length, 10, 0, 0),
      });
      assert.equal(cycleStart.quote.id, cycleWrap.quote.id);
    }
  });

  it('switches quote across a mocked clock crossing local midnight', () => {
    const beforeMidnight = new Date(2026, 11, 5, 23, 59, 59, 500);
    const afterMidnight = new Date(2026, 11, 6, 0, 0, 1, 0);

    const before = getQuoteOfTheDay(enQuotes, { now: beforeMidnight });
    const after = getQuoteOfTheDay(enQuotes, { now: afterMidnight });

    assert.notEqual(before.localDateKey, after.localDateKey);
    assert.notEqual(before.quote.id, after.quote.id);
    assert.equal(
      getWrappedIndex(before.dayIndex + 1, enQuotes.length),
      after.dayIndex
    );

    const msLeft = msUntilNextLocalMidnight(beforeMidnight);
    assert.ok(msLeft >= 500 && msLeft <= 1000);
  });

  it('returns quotes in the requested language when switching EN and AR', () => {
    const now = new Date(2026, 8, 22, 14, 0, 0);
    const enResult = getQuoteOfTheDay(enQuotes, { now });
    const arResult = getQuoteOfTheDay(arQuotes, { now });

    assert.equal(enResult.quote.lang, 'en');
    assert.equal(arResult.quote.lang, 'ar');
    assert.notEqual(enResult.quote.id, arResult.quote.id);
  });

  it('never picks the same index twice on Surprise me and formats attribution cleanly', () => {
    for (let current = 0; current < 10; current += 1) {
      const next = getRandomNextIndex(current, enQuotes.length, () => 0);
      assert.notEqual(next, current);
      const nextHigh = getRandomNextIndex(current, enQuotes.length, () => 0.999999);
      assert.notEqual(nextHigh, current);
    }

    const verifiedQuote = enQuotes.find((q) => q.verified)!;
    const attributedQuote = enQuotes.find((q) => !q.verified)!;
    assert.ok(!formatQuoteCopyText(verifiedQuote).includes('(attributed)'));
    assert.ok(formatQuoteCopyText(attributedQuote).includes('(attributed)'));

    const attributedAr = arQuotes.find((q) => !q.verified)!;
    assert.ok(formatQuoteCopyText(attributedAr).includes('(منسوب)'));
  });
});
