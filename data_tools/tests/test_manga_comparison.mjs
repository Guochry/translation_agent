import test from 'node:test';
import assert from 'node:assert/strict';
import { comparisonRated, normalizeComparison, resetComparison, restoreComparisonAnnotations } from '../../src/assets/js/manga-comparison-util.js';
import { startSubtitlePostEdit, updateSubtitlePostEdit } from '../../src/assets/js/subtitle-util.js';

const scores = ['fidelity_score', 'presentation_score'].map(name => ({ name, min: 0, max: 100, step: 5 }));
const makeHit = () => ({ candidates: ['agent', 'baseline'].map(id => ({ id, fidelity_score: 0, presentation_score: 100,
    translation_regions: [{ id: `${id}:1`, target: 'Hello', quality_score: 0, presentation_score: 0, edits: [{ category: 'error', id: 1, output_idx: [[0, 2]] }] }] })) });

test('completion includes both candidates, accepts zero, rejects unfinished/off-step scores', () => {
    const hit = makeHit();
    assert.equal(comparisonRated(hit, scores), true);
    hit.candidates[1].translation_regions[0].quality_score = null;
    assert.equal(comparisonRated(hit, scores), false);
    hit.candidates[1].translation_regions[0].quality_score = 5;
    hit.candidates[1].fidelity_score = 12;
    assert.equal(comparisonRated(hit, scores), false);
    assert.equal(comparisonRated({ candidates: [hit.candidates[0]] }, scores), false);
});

test('normalization retains annotations and zero while clearing invalid imported scores', () => {
    const hit = makeHit();
    hit.candidates[1].fidelity_score = 101;
    hit.candidates[1].translation_regions[0].quality_score = 12;
    normalizeComparison(hit, scores);
    assert.equal(hit.candidates[0].fidelity_score, 0);
    assert.equal(hit.candidates[0].translation_regions[0].edits.length, 1);
    assert.equal(hit.candidates[1].fidelity_score, null);
    assert.equal(hit.candidates[1].translation_regions[0].quality_score, null);
});

test('reset clears ratings and errors for both systems while preserving content and identity', () => {
    const hit = makeHit();
    resetComparison(hit, scores);
    for (const candidate of hit.candidates) {
        assert.equal(candidate.fidelity_score, null);
        assert.equal(candidate.presentation_score, null);
        assert.equal(candidate.translation_regions[0].quality_score, null);
        assert.equal(candidate.translation_regions[0].presentation_score, null);
        assert.deepEqual(candidate.translation_regions[0].edits, []);
        assert.equal(candidate.translation_regions[0].target, 'Hello');
    }
    assert.deepEqual(hit.candidates.map(c => c.id), ['agent', 'baseline']);
    assert.equal(comparisonRated(hit, scores), false);
});


test('old quality ratings survive migration while missing presentation remains unfinished', () => {
    const hit = makeHit();
    delete hit.candidates[0].translation_regions[0].presentation_score;
    normalizeComparison(hit, scores);
    assert.equal(hit.candidates[0].translation_regions[0].quality_score, 0);
    assert.equal(hit.candidates[0].translation_regions[0].presentation_score, null);
    assert.equal(comparisonRated(hit, scores), false);
});

test('optional issue flags restore on the matching translation and clear on page reset', () => {
    const expected = makeHit();
    const saved = makeHit();
    const issue = { category: 'omission', note: 'The warning is missing.' };
    saved.candidates[1].annotation_issue = issue;
    const restored = restoreComparisonAnnotations(expected, saved, scores);
    assert.equal(restored.candidates[0].annotation_issue, undefined);
    assert.deepEqual(restored.candidates[1].annotation_issue, issue);
    assert.equal(comparisonRated(restored, scores), true);
    resetComparison(restored, scores);
    assert.equal(restored.candidates[1].annotation_issue, undefined);
});

test('optional page post-edit round-trips with the starting translation and clears on reset', () => {
    const expected = makeHit();
    const saved = updateSubtitlePostEdit(startSubtitlePostEdit(makeHit(), 'baseline'), 'Better dialogue');
    const restored = restoreComparisonAnnotations(expected, saved, scores);
    assert.equal(restored.post_edit, 'Better dialogue');
    assert.deepEqual(restored.post_edit_origin,
        { type: 'candidate', candidate_id: 'baseline', candidate_label: 'Translation B' });
    assert.equal(comparisonRated(restored, scores), true);
    assert.equal(restoreComparisonAnnotations(expected, makeHit(), scores).post_edit, undefined);
    resetComparison(restored, scores);
    assert.equal(restored.post_edit, undefined);
    assert.equal(restored.post_edit_origin, undefined);
});
