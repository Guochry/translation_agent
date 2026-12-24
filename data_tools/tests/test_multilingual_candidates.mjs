import test from 'node:test';
import assert from 'node:assert/strict';
import {comparisonRated,comparisonContentMatches,restoreComparisonAnnotations,resetComparison} from '../../src/assets/js/manga-comparison-util.js';
import {multilingualPageRated,normalizeMultilingualScores,validateMultilingualData} from '../../src/assets/js/manga-multilingual-util.js';
const config={scores:['fidelity_score','presentation_score'].map(name=>({name,min:0,max:100,step:5}))};
const makeHit=()=>({id:'comparison:en:page',language:'en',page_key:'book/ja/004.jpg',original_image:'original.jpg',metadata:{original_sha256:'original'},
    candidates:['baseline','qwen','gemma','cohere','gpt','translation'].map(id=>({id,available:true,translated_image:`${id}.webp`,fidelity_score:0,presentation_score:100,metadata:{translated_sha256:id},
        translation_regions:[{id:'r1',source:'日本語',target:`${id} text`,quality_score:0,presentation_score:100,edits:[]}]}))});

test('six candidates require independent scores, unavailable outputs are skipped rather than scored zero',()=>{
    const hit=makeHit();assert.equal(multilingualPageRated(hit,config),true);
    hit.candidates[5].translation_regions[0].presentation_score=null;
    assert.equal(comparisonRated(hit,config.scores),false);
    hit.candidates[5].available=false;assert.equal(comparisonRated(hit,config.scores),true);
    hit.candidates.forEach(c=>c.available=false);assert.equal(comparisonRated(hit,config.scores),false);
    assert.equal(comparisonRated({candidates:{}},config.scores),false);
});
test('comparison imports reject reordered, substituted, or modified candidate content',()=>{
    const original=makeHit();assert.equal(validateMultilingualData([makeHit()],[original],['en']),true);
    for(const mutate of [h=>h.candidates.reverse(),h=>h.candidates.pop(),h=>h.candidates[0].metadata.translated_sha256='changed',
        h=>h.candidates[0].translation_regions[0].target='changed',h=>h.candidates[0].available=false]){
        const hit=makeHit();mutate(hit);assert.equal(comparisonContentMatches(hit,original),false);
        assert.throws(()=>validateMultilingualData([hit],[original],['en']));
    }
});
test('import copies annotations onto canonical Japanese sources and preserves missing text',()=>{
    const original=makeHit(),saved=makeHit();saved.candidates[0].translation_regions[0].source='tampered';
    saved.candidates[0].translation_regions[0].edits=[{category:'strength',id:1,output_idx:[[0,4]]}];
    delete saved.candidates[1].translation_regions[0].presentation_score;
    const restored=restoreComparisonAnnotations(original,saved,config.scores);
    assert.equal(restored.candidates[0].translation_regions[0].source,'日本語');
    assert.equal(restored.candidates[0].translation_regions[0].edits[0].category,'strength');
    assert.equal(restored.candidates[1].translation_regions[0].quality_score,0);
    assert.equal(restored.candidates[1].translation_regions[0].presentation_score,null);
    const missing=makeHit();missing.candidates[0].translation_regions=null;
    normalizeMultilingualScores(missing,config);assert.equal(multilingualPageRated(missing,config),false);
    resetComparison(restored,config.scores);assert.ok(restored.candidates.every(c=>c.fidelity_score===null&&c.translation_regions.every(r=>r.quality_score===null&&r.presentation_score===null&&r.edits.length===0)));
});

for (const [language, firstCount, secondCount] of [['tr', 140, 97], ['es', 150, 100]]) {
    test(`${language} manga preserves the Japanese regions, page order and available model order in both batches`, async () => {
        const { readFileSync } = await import('node:fs');
        const { mangaPostEditRows } = await import('../../src/assets/js/manga-post-edit-util.js');
        const read = suffix => JSON.parse(readFileSync(new URL(
            `../../public/data/demo/manga_multilingual_comparison${suffix}.json`, import.meta.url)));
        const full = read('');
        const original = full.filter(h => h.language === 'en');
        const translated = full.filter(h => h.language === language);
        assert.equal(translated.length, 50);
        assert.deepEqual(translated.map(h => h.page_key), original.map(h => h.page_key));
        for (const [i, hit] of translated.entries()) {
            const source = original[i];
            assert.equal(hit.original_image, source.original_image);
            assert.deepEqual(hit.reference_texts_ja, source.reference_texts_ja);
            const ids = hit.candidates.map(c => c.id);
            if (language === 'es') assert.equal(ids.length, 5);
            assert.deepEqual(ids, source.candidates.filter(c => c.id !== 'baseline' && ids.includes(c.id)).map(c => c.id));
            const exact = source.candidates.find(c => c.id !== 'baseline' && c.available);
            const regions = new Map(exact.translation_regions.map(r => [r.id, r]));
            const options = mangaPostEditRows(hit).flatMap(r => r.options);
            for (const c of hit.candidates) {
                assert.ok(c.available && c.translated_image.includes(`/${c.id}/${language}/`));
                assert.equal(c.translation_regions.length, regions.size);
                for (const r of c.translation_regions) {
                    assert.equal(r.source, regions.get(r.id).source);
                    assert.deepEqual(r.bbox, regions.get(r.id).bbox);
                    assert.ok(r.target.trim());
                    assert.ok(options.some(o => o.candidate_id === c.id && o.region_id === r.id && o.text === r.target));
                }
            }
        }
        for (const [part, expected, count] of [[1, translated.slice(0,30), firstCount], [2, translated.slice(30), secondCount]]) {
            const batch = read(`_part${part}`).filter(h => h.language === language);
            assert.deepEqual(batch.map(h => h.id), expected.map(h => h.id));
            assert.deepEqual(batch.map(h => h.candidates), expected.map(h => h.candidates));
            assert.equal(batch.flatMap(h => h.candidates).length, count);
            assert.ok(validateMultilingualData(batch, expected, [language]));
        }
    });
}
