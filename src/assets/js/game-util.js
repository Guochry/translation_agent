import { validateTextDataset } from './book-util.js';
import { restoreTranslationAnnotations } from './subtitle-util.js';

export const GAME_FIDELITY = { name: 'quality_score', label: 'Fidelity to the English dialogue', min: 0, max: 100, step: 5 };

export function validateGameDataset(data, languages) {
    validateTextDataset(data, languages, 'game_evaluation', 'game', 'screenshots');
    for (const hit of data) {
        const image = hit.screenshot;
        if (!image || !/^evaluation_assets\/wesnoth_dialogue\/\d+\.webp$/.test(image.path)
            || !/^[a-f0-9]{64}$/.test(image.sha256)
            || ![image.width, image.height].every(size => Number.isInteger(size) && size > 0))
            throw new Error('Invalid dialogue screenshot.');
    }
}

function gameContent(hit) {
    return JSON.stringify([hit.task_type, hit.schema_version, hit.id, hit.language, hit.source_index,
        hit.source_language, hit.source, hit.title, hit.speaker, hit.screenshot.path, hit.screenshot.sha256,
        hit.candidates.map(c => [c.id, c.available, c.translation_regions.map(r => [r.id, r.target])])]);
}

export function restoreGameAnnotations(canonical, saved) {
    return restoreTranslationAnnotations(canonical, saved, gameContent, 'game');
}
