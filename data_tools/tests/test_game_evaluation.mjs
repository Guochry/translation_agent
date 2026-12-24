import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { restoreGameAnnotations, validateGameDataset } from '../../src/assets/js/game-util.js';
import { labelRegionSpan } from '../../src/assets/js/manga-span-util.js';

const root = new URL('../../public/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/demo/game_dialogue_multilingual.json', root)));
const languages = ['ar', 'es', 'hi', 'ka', 'ru', 'tr', 'vi', 'zh-CN'];

test('the same 50 dialogue scenes and their original images are available in every language', () => {
    validateGameDataset(data, languages);
    const original = data.filter(row => row.language === 'ar');
    assert.equal(new Set(original.map(row => row.source_index)).size, 50);
    assert.equal(new Set(original.map(row => row.screenshot.path)).size, 50);
    for (const row of original) {
        const image = readFileSync(new URL(row.screenshot.path, root));
        assert.equal(createHash('sha256').update(image).digest('hex'), row.screenshot.sha256);
    }
    for (const language of languages) {
        const rows = data.filter(row => row.language === language);
        assert.equal(rows.length, 50);
        for (const [i, row] of rows.entries()) {
            const first = original[i];
            assert.equal(row.source_index, first.source_index);
            assert.equal(row.source, first.source);
            assert.deepEqual(row.screenshot, first.screenshot);
            assert.equal(row.candidates.length, 5);
            assert.deepEqual(row.candidates.map(c => c.id), first.candidates.map(c => c.id));
            assert(row.candidates.every(c => c.available));
        }
    }
});

test('game exports restore fidelity and spans and reject mismatched screenshots or dialogue', () => {
    const saved = structuredClone(data[0]);
    const candidate = saved.candidates[0];
    candidate.translation_regions[0] = labelRegionSpan(
        { ...candidate.translation_regions[0], quality_score: 85 }, 0, 2, 'strength');
    const [restored] = restoreGameAnnotations(data, [saved]);
    const [region] = restored.candidates[0].translation_regions;
    assert.equal(region.quality_score, 85);
    assert.equal(region.edits[0].category, 'strength');
    assert.equal(Object.hasOwn(region, 'presentation_score'), false);
    const wrongImage = { ...saved, screenshot: data[1].screenshot };
    assert.throws(() => restoreGameAnnotations(data, [wrongImage]), /different game content/);
    saved.source += ' changed';
    assert.throws(() => restoreGameAnnotations(data, [saved]), /different game content/);
});
