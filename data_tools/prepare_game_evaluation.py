"""Sample matched Wesnoth dialogue screenshots and translations for annotation."""

import argparse
import hashlib
import json
import random
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[1]
PROJECT = REPO.parent
LANGUAGES = ('ar', 'es', 'hi', 'ka', 'ru', 'vi', 'zh-CN')
SYSTEMS = ('cohere', 'gemma31b', 'gpt', 'qwen27b', 'translategemma27b')
ASSET_DIR = 'evaluation_assets/wesnoth_dialogue'
SAMPLE_SIZE = 50
SAMPLE_SEED = 20261210


def prepare(index, runs, public, turkish_runs=None):
    index_bytes = index.read_bytes()
    index_hash = hashlib.sha256(index_bytes).hexdigest()
    dialogue = [row for row in json.loads(index_bytes)['records']
                if row['screenshot_type'] == 'character_dialogue']
    ids = {row['idx'] for row in dialogue}
    if len(ids) != len(dialogue):
        raise ValueError('Duplicate dialogue index')
    translations = {}
    languages = (*LANGUAGES, 'tr') if turkish_runs else LANGUAGES
    for language in languages:
        root = turkish_runs if language == 'tr' else runs
        for system in SYSTEMS:
            path = root / 'dialogue' / system / f'{language}.json'
            run = json.loads(path.read_bytes())
            meta = run['run']
            if (meta['dataset_sha256'], meta['screenshot_type'], meta['profile'], meta['target_code']) != (
                    index_hash, 'character_dialogue', system, language):
                raise ValueError(f'Run does not match the dataset, system or language: {path}')
            by_id = {row['idx']: row['translation'] for row in run['translations']}
            if len(by_id) != len(run['translations']) or not by_id.keys() <= ids:
                raise ValueError(f'Invalid or duplicate dialogue index: {path}')
            translations[language, system] = by_id

    eligible = sorted((row for row in dialogue if row['status'] == 'ok' and len(row['screenshots']) == 1
                       and all(isinstance(text := by_id.get(row['idx']), str) and text.strip()
                               for (code, _), by_id in translations.items() if code in LANGUAGES)), key=lambda row: row['idx'])
    selected = sorted(random.Random(SAMPLE_SEED).sample(eligible, SAMPLE_SIZE), key=lambda row: row['idx'])
    # The published sample is fixed by the original languages.
    for row in selected:
        for (code, system), by_id in translations.items():
            text = by_id.get(row['idx'])
            if not isinstance(text, str) or not text.strip():
                raise ValueError(f"Missing {code} translation from {system} for scene {row['idx']}")
    images = {}
    for row in selected:
        idx = row['idx']
        original = (index.parent / row['screenshots'][0]).resolve()
        if not original.is_relative_to(index.parent.resolve()) or not original.is_file():
            raise ValueError(f'Invalid screenshot path: {original}')
        relative = f'{ASSET_DIR}/{idx:03}.webp'
        output = public / relative
        output.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(original) as image:
            image.convert('RGB').save(output, format='WEBP', quality=87, method=5)
            width, height = image.size
        images[idx] = {'path': relative, 'width': width, 'height': height,
                       'sha256': hashlib.sha256(output.read_bytes()).hexdigest()}

    tasks = []
    for language in languages:
        for row in selected:
            idx = row['idx']
            systems = sorted(SYSTEMS, key=lambda system: hashlib.sha256(f'wesnoth:{idx}:{system}'.encode()).digest())
            tasks.append({
                'id': f'game-{language}-{idx}', 'task_type': 'game_evaluation', 'schema_version': 1,
                'language': language, 'source_language': 'en', 'source_index': idx,
                'source': row['texts']['en'].strip(), 'title': row['scenario'],
                'speaker': row['speaker'], 'screenshot': images[idx],
                'bookmark': False, 'post_edit': '', 'post_edit_origin': None,
                'candidates': [{
                    'id': system, 'available': True, 'translation_regions': [{
                        'id': f'dialogue-{idx}', 'target': translations[language, system][idx],
                        'quality_score': None, 'edits': [],
                    }],
                } for system in systems],
            })
    output = public / 'data/demo/game_dialogue_multilingual.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(tasks, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'Selected {len(selected)} of {len(eligible)} eligible dialogue scenes, wrote {len(tasks)} tasks to {output}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--index', type=Path, default=PROJECT / 'data/wesnoth/wesnoth_screenshots_496/index.json')
    parser.add_argument('--runs', type=Path, default=PROJECT / 'agent/game_tryout/baseline_infer/runs')
    parser.add_argument('--turkish-runs', type=Path, help='Add a separate Turkish runs directory to the fixed sample')
    parser.add_argument('--public', type=Path, default=REPO / 'public')
    args = parser.parse_args()
    prepare(args.index, args.runs, args.public, args.turkish_runs)
