import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cloneSubtitleData as clone, validateSubtitleDataset, restoreSubtitleAnnotations, resetSubtitleClip,
    subtitleClipRated, subtitleCandidateRated, subtitleMediaUrl, updateSubtitlePostEdit, startSubtitlePostEdit } from '../../src/assets/js/subtitle-util.js';
import { labelRegionSpan } from '../../src/assets/js/manga-span-util.js';
const data = JSON.parse(fs.readFileSync(new URL('../../public/data/demo/subtitle_multilingual.json', import.meta.url)));
const languages = ['en', 'vi', 'ka', 'ar', 'hi', 'ru', 'es', 'tr'];

const batch2 = JSON.parse(fs.readFileSync(new URL('../../public/data/demo/subtitle_multilingual_batch2.json', import.meta.url)));

for (const [batch, tasks, total, missing] of [
    [1, data, 2096, { '430559': 'qwen27b', '430694': 'cohere', '430721': 'cohere' }],
    [2, batch2, 2097, { '430821': 'qwen27b' }],
]) {
    test(`batch ${batch} keeps anonymous order across eight languages and omits missing Turkish responses`, () => {
        validateSubtitleDataset(tasks, languages);
        assert.equal(tasks.length, 50 * languages.length);
        assert.equal(tasks.flatMap(h => h.candidates).filter(c => c.available).length, total);
        for (const language of languages) {
            const hits = tasks.filter(h => h.language === language);
            assert.equal(hits.length, 50);
            for (const [i, hit] of hits.entries()) {
                assert.equal(hit.clip_id, tasks[i].clip_id);
                const omitted = language === 'tr' ? missing[hit.clip_id] : undefined;
                const expected = tasks[i].candidates.map(c => c.id).filter(id =>
                    id !== omitted && (id !== 'human_reference' || ['en', 'vi'].includes(language)));
                assert.deepEqual(hit.candidates.map(c => c.id), expected);
                assert.equal(hit.source_language, 'zh');
                if (language === 'tr') {
                    assert.equal(hit.candidates.length, omitted ? 4 : 5);
                    assert.ok(hit.candidates.every(c => c.available && c.translation.trim()
                        && c.translated_video.endsWith(`/${c.id}/tr/${hit.clip_id}.mp4`)));
                }
            }
        }
    });
}

test('zero counts; only the subtitle score pair is required; missing candidates excluded', () => {
    const hit = clone(data[0]);
    assert.equal(subtitleClipRated(hit), false);
    for (const c of hit.candidates) {
        for (const r of c.translation_regions) { r.quality_score = 60; r.presentation_score = 0; }
    }
    assert.equal(subtitleClipRated(hit), true);
    hit.candidates[0].translation_regions[0].presentation_score = 61;
    assert.equal(subtitleCandidateRated(hit.candidates[0]), false);
    hit.candidates[0].available = false;
    assert.equal(subtitleClipRated(hit), true);
    for (const c of hit.candidates) c.available = false;
    assert.equal(subtitleClipRated(hit), false);
});

test('upload restores scores, notes, bookmark and Unicode spans without crossing language/candidate', () => {
    const saved = clone(data.find(h => h.language === 'ar'));
    saved.bookmark = true;
    saved.candidates[0].comment = 'font too small';
    const region = saved.candidates[0].translation_regions[0];
    saved.candidates[0].translation_regions[0] = labelRegionSpan({ ...region, quality_score: 0, presentation_score: 60 }, 0, 3, 'strength');
    const [restored] = restoreSubtitleAnnotations(data, [saved]);
    assert.equal(restored.bookmark, true);
    assert.equal(restored.candidates[0].translation_regions[0].quality_score, 0);
    assert.equal(restored.candidates[0].comment, 'font too small');
    assert.equal(restored.candidates[0].translation_regions[0].edits[0].category, 'strength');
    assert.equal(restored.candidates[1].translation_regions[0].quality_score, null);
    assert.equal(data.find(h => h.id === saved.id).candidates[0].translation_regions[0].quality_score, null);
    const reset = resetSubtitleClip(restored);
    assert.equal(reset.candidates[0].translation_regions[0].edits.length, 0);
    assert.equal(reset.candidates[0].translation_regions[0].presentation_score, null);
    assert.equal(reset.bookmark, true);
});

test('uploads reject changed media, cue timing, language, model order, invalid scores/spans and duplicates', () => {
    for (const mutate of [
        h => { h.original_video += '-changed'; },
        h => { h.candidates[0].translated_video += '-changed'; },
        h => { h.candidates[0].metadata.render_identity += '-old-render'; },
        h => { h.candidates[0].metadata.video_bytes += 1; },
        h => { h.candidates[0].translation_regions[0].end_seconds += 1; },
        h => { h.candidates[0].translation_regions[0].source += 'x'; },
        h => { h.language = 'ar'; },
        h => { h.candidates.reverse(); },
        h => { h.candidates[0].translation_regions[0].quality_score = 62; },
        h => { h.candidates[0].translation_regions[0].edits = [{ category:'error', id:1, output_idx:[[0,99999]] }]; },
        h => { h.candidates[0].translation_regions[0].edits = [{ category:'error', id:1, output_idx:[[0,3]] }, { category:'strength', id:2, output_idx:[[1,4]] }]; },
    ]) {
        const hit = clone(data[0]); mutate(hit);
        assert.throws(() => restoreSubtitleAnnotations(data, [hit]));
    }
    assert.throws(() => restoreSubtitleAnnotations(data, [data[0], data[0]]));
});

test('issue flags stay with the candidate on upload, accept older exports, and clear on reset', () => {
    const saved = clone(data[0]);
    const issue = { category: 'omission', note: 'The line leaves out who spoke.' };
    saved.candidates[1].annotation_issue = issue;
    const [restored] = restoreSubtitleAnnotations(data, [saved]);
    assert.deepEqual(restored.candidates[1].annotation_issue, issue);
    assert.equal(restored.candidates[0].annotation_issue, null);
    assert.equal(resetSubtitleClip(restored).candidates[1].annotation_issue, null);
    saved.candidates[1].annotation_issue = { category: 'render_mismatch', note: 'The last line is different.' };
    assert.deepEqual(restoreSubtitleAnnotations(data, [saved])[0].candidates[1].annotation_issue,
        { category: 'other', note: 'Text differs from video. The last line is different.' });
    saved.candidates[1].annotation_issue = { ...issue, category: 'unknown' };
    assert.throws(() => restoreSubtitleAnnotations(data, [saved]), /Invalid subtitle issue flag/);
});

test('video URLs use local media in dev and an external base in production', () => {
    const path = data[0].original_video;
    assert.equal(subtitleMediaUrl(path, { dev: true }), '/' + path);
    assert.equal(subtitleMediaUrl(path), '');
    assert.equal(subtitleMediaUrl(path, { mediaBase: 'https://example.org/media' }), `https://example.org/media/original/${data[0].clip_id}.mp4`);
    assert.equal(subtitleMediaUrl('https://example.org/video.mp4'), 'https://example.org/video.mp4');
});

test('English reference context is complete and older annotation exports retain their ratings', () => {
    const english = new Map(data.filter(h => h.language === 'en').map(h => [h.clip_id, h]));
    for (const hit of data) {
        for (const field of ['context_before_en', 'context_after_en']) {
            assert.deepEqual(hit[field], english.get(hit.clip_id)[field]);
            assert.equal(hit[field].length, hit[field.replace('_en', '')].length);
        }
    }
    const saved = clone(data[0]);
    delete saved.context_before_en;
    delete saved.context_after_en;
    saved.candidates[0].translation_regions[0].quality_score = 75;
    const [restored] = restoreSubtitleAnnotations(data, [saved]);
    assert.equal(restored.candidates[0].translation_regions[0].quality_score, 75);
    assert.deepEqual(restored.context_before_en, data[0].context_before_en);
    assert.deepEqual(restored.context_after_en, data[0].context_after_en);
    saved.context_before_en = ['Changed text in upload'];
    assert.deepEqual(restoreSubtitleAnnotations(data, [saved])[0].context_before_en, data[0].context_before_en);
    const incomplete = clone(data);
    incomplete[0].context_before_en.push('unexpected context');
    assert.throws(() => validateSubtitleDataset(incomplete, languages), /English dialogue context/);
});

test('legacy clip scores are discarded without replacing the subtitle score pair', () => {
    const saved = clone(data[0]);
    saved.candidates[0].fidelity_score = 100;
    saved.candidates[0].presentation_score = 100;
    saved.candidates[0].translation_regions[0].quality_score = 65;
    saved.candidates[0].translation_regions[0].presentation_score = 0;
    const [result] = restoreSubtitleAnnotations(data, [saved]);
    assert.equal(Object.hasOwn(result.candidates[0], 'fidelity_score'), false);
    assert.equal(Object.hasOwn(result.candidates[0], 'presentation_score'), false);
    assert.equal(result.candidates[0].translation_regions[0].quality_score, 65);
    assert.equal(result.candidates[0].translation_regions[0].presentation_score, 0);
    assert.equal(subtitleCandidateRated(result.candidates[0]), true);
    assert.equal(subtitleClipRated(result), false);
    assert.equal(Object.hasOwn(resetSubtitleClip(saved).candidates[0], 'fidelity_score'), false);
});

test('human-reference candidates match the original references only in English and Vietnamese', () => {
    let count = 0;
    for (const hit of data) {
        const reference = hit.candidates.find(c => c.id === 'human_reference');
        if (!['en', 'vi'].includes(hit.language)) { assert.equal(reference, undefined); continue; }
        count++;
        assert.equal(reference.available, true);
        assert.equal(reference.metadata.translation_type, 'human_reference');
        assert.equal(reference.metadata.reference_field, hit.language);
        assert.equal(reference.metadata.model, null);
        const expected = hit.references.find(r => r.language === hit.language).text;
        assert.equal(reference.translation, expected);
        assert.equal(reference.translation_regions[0].target.replace(/\s+/g, ' ').trim(), expected.replace(/\s+/g, ' ').trim());
        assert.equal(reference.translation_regions[0].source, hit.source);
        const counterpart = data.find(h => h.clip_id === hit.clip_id && h.language === (hit.language === 'en' ? 'vi' : 'en'));
        assert.deepEqual(hit.candidates.map(c => c.id), counterpart.candidates.map(c => c.id));
    }
    assert.equal(count, 100);
    const positions = new Set(data.filter(h => h.language === 'en').map(h => h.candidates.findIndex(c => c.id === 'human_reference')));
    assert.equal(positions.size, 6);
});

test('post-edits are shared per clip/language, optional, restored independently, and reset with the clip', () => {
    const saved = clone(data.find(h => h.language === 'ar'));
    saved.post_edit = 'ترجمة محسنة\nبصياغة طبيعية 🎬';
    const [restored] = restoreSubtitleAnnotations(data, [saved]);
    assert.equal(restored.post_edit, saved.post_edit);
    assert.equal(data.find(h => h.id === saved.id).post_edit, '');
    assert.equal(data.find(h => h.language === 'en').post_edit, '');
    assert.equal(restored.candidates.some(c => Object.hasOwn(c, 'post_edit')), false);
    assert.equal(resetSubtitleClip(restored).post_edit, '');
    const older = clone(saved); delete older.post_edit;
    assert.equal(restoreSubtitleAnnotations(data, [older])[0].post_edit, '');
    const bad = clone(saved); bad.post_edit = { text: 'wrong shape' };
    assert.throws(() => restoreSubtitleAnnotations(data, [bad]), /Post-edit must be text/);
    assert.throws(() => validateSubtitleDataset([bad], ['ar']), /Post-edit must be text/);
    const rated = clone(data[0]);
    for (const c of rated.candidates.filter(c => c.available)) {
        for (const region of c.translation_regions) { region.quality_score = 80; region.presentation_score = 75; }
    }
    assert.equal(rated.post_edit, '');
    assert.equal(subtitleClipRated(rated), true);
    rated.post_edit = 'Improved wording';
    assert.equal(subtitleClipRated(rated), true);
});

test('post-edit starting points track candidate ID/label or manual entry, survive edits/imports, and clear on reset', () => {
    const original = clone(data.find(h => h.language === 'en'));
    const index = original.candidates.findIndex(c => c.id === 'human_reference');
    const label = `Translation ${String.fromCharCode(65 + index)}`;
    const started = startSubtitlePostEdit(original, 'human_reference');
    assert.deepEqual(started.post_edit_origin, { type: 'candidate', candidate_id: 'human_reference', candidate_label: label });
    assert.equal(started.post_edit, original.candidates[index].translation_regions[0].target);
    assert.equal(original.post_edit, '');
    assert.equal(original.post_edit_origin, null);
    const edited = updateSubtitlePostEdit(started, started.post_edit + ' Improved.');
    assert.deepEqual(edited.post_edit_origin, started.post_edit_origin);
    assert.equal(startSubtitlePostEdit(edited, 'gpt'), edited);
    const [restored] = restoreSubtitleAnnotations(data, [edited]);
    assert.deepEqual(restored.post_edit_origin, started.post_edit_origin);
    assert.equal(updateSubtitlePostEdit(edited, '').post_edit_origin, null);
    assert.equal(resetSubtitleClip(edited).post_edit_origin, null);
    const manual = updateSubtitlePostEdit(original, 'Written or pasted directly');
    assert.deepEqual(manual.post_edit_origin, { type: 'manual' });
    assert.deepEqual(restoreSubtitleAnnotations(data, [manual])[0].post_edit_origin, { type: 'manual' });
    const legacy = clone(edited); delete legacy.post_edit_origin;
    assert.deepEqual(restoreSubtitleAnnotations(data, [legacy])[0].post_edit_origin, { type: 'unknown' });
    assert.deepEqual(updateSubtitlePostEdit(legacy, 'Updated legacy draft').post_edit_origin, { type: 'unknown' });
    for (const origin of [
        { type: 'candidate', candidate_id: 'missing', candidate_label: label },
        { type: 'candidate', candidate_id: 'human_reference', candidate_label: 'wrong label' },
        { type: 'unsupported' },
    ]) {
        const bad = { ...edited, post_edit_origin: origin };
        assert.throws(() => restoreSubtitleAnnotations(data, [bad]), /starting point/);
        assert.throws(() => validateSubtitleDataset([bad], ['en']), /starting point/);
    }
});
