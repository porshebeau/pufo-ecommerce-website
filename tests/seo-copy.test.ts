import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_COPY, HOME_DESCRIPTION, PRODUCT_COPY } from '../scripts/seo-copy.ts';

// Google shows about 60 characters of a title and 155 of a description. The site adds " · PUFO" to titles.
const SUFFIX = ' · PUFO';

test('search copy fits in Google results and has no unverified placeholders', () => {
  assert.ok(HOME_DESCRIPTION.length <= 155, 'home description');
  for (const [key, copy] of [...Object.entries(CATEGORY_COPY), ...Object.entries(PRODUCT_COPY)]) {
    assert.ok((copy.metaTitle + SUFFIX).length <= 60, `${key} title is ${(copy.metaTitle + SUFFIX).length} characters`);
    assert.ok(copy.metaDescription.length <= 155, `${key} description is ${copy.metaDescription.length} characters`);
    assert.ok(!/PUFO$|\| ?PUFO/.test(copy.metaTitle), `${key} title repeats the brand the template already adds`);
    const all = JSON.stringify(copy);
    assert.ok(!/\[confirm/i.test(all), `${key} still has a [confirm] placeholder`);
  }
});
