#!/usr/bin/env python3
"""Sample subtitle evaluation batches favoring longer source text."""
import argparse
import copy
import json
import random
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
POOL = ROOT / 'data_tools/datasets/subtitle_multilingual_pool.json'


def chinese_character_count(text):
    return sum(unicodedata.name(character, '').startswith(('CJK UNIFIED IDEOGRAPH', 'CJK COMPATIBILITY IDEOGRAPH')) for character in text)


def sample_tasks(tasks, count=80, seed=20261119, minimum_chinese_characters=10):
    groups, ids = {}, set()
    if not isinstance(tasks, list) or not tasks:
        raise ValueError('Expected a nonempty task pool')
    for task in tasks:
        if task['id'] in ids:
            raise ValueError('Duplicate task ID')
        ids.add(task['id'])
        groups.setdefault(task['language'], []).append(task)
    reference = next(iter(groups.values()))
    by_clip = {task['clip_id']: task for task in reference}
    pool_count = len(by_clip)
    if not isinstance(minimum_chinese_characters, int) or isinstance(minimum_chinese_characters, bool) or minimum_chinese_characters < 0:
        raise ValueError('Minimum Chinese character count must be a nonnegative integer')
    for language, rows in groups.items():
        if len(rows) != len(by_clip) or {row['clip_id'] for row in rows} != set(by_clip):
            raise ValueError(f'Clip coverage differs or duplicates exist for {language}')
        for row in rows:
            expected = by_clip[row['clip_id']]
            if row['source'] != expected['source'] or row['metadata']['movie_interval_ms'] != expected['metadata']['movie_interval_ms']:
                raise ValueError('Source or movie timestamp differs across languages')
    length = lambda clip_id: len(re.sub(r'\s+', '', by_clip[clip_id]['source']))
    eligible = [clip_id for clip_id in by_clip if chinese_character_count(by_clip[clip_id]['source']) >= minimum_chinese_characters]
    if not isinstance(count, int) or isinstance(count, bool) or count < 3 or count > len(eligible):
        raise ValueError('Sample count must be between three and the number of eligible clips')
    ranked = sorted(eligible, key=lambda clip_id: (length(clip_id), clip_id))
    n = len(ranked)
    strata = [ranked[:n//3], ranked[n//3:2*n//3], ranked[2*n//3:]]
    quotas = [min(len(stratum), max(1, int(count * weight))) for stratum, weight in zip(strata, [.2, .3, .5])]
    remaining = count - sum(quotas)
    while remaining > 0:
        for index in [2, 1, 0]:
            if remaining and quotas[index] < len(strata[index]):
                quotas[index] += 1
                remaining -= 1
    rng = random.Random(seed)
    selected = set()
    reports = []
    for name, stratum, quota in zip(['short', 'medium', 'long'], strata, quotas):
        picked = rng.sample(stratum, quota)
        selected.update(picked)
        reports.append({'group': name, 'pool_size': len(stratum), 'selected_count': quota,
                        'source_character_range': [min(map(length, stratum)), max(map(length, stratum))]})
    order = sorted(selected, key=lambda clip_id: (by_clip[clip_id]['metadata']['movie_interval_ms']['start'],
                    by_clip[clip_id]['metadata']['movie_interval_ms']['end'], clip_id))
    output = []
    for rows in groups.values():
        lookup = {row['clip_id']: row for row in rows}
        for index, clip_id in enumerate(order, 1):
            row = copy.deepcopy(lookup[clip_id])
            row['clip_index'] = index
            for field in ['evaluation_batch', 'batch_clip_index']:
                row['metadata'].pop(field, None)
            row['metadata'].update(selection_index=index, sampling_seed=seed, sampling_method='source_length_stratified_random')
            row['metadata'].update(source_chinese_characters=chinese_character_count(row['source']), minimum_chinese_characters=minimum_chinese_characters)
            output.append(row)
    report = {'selection_count_per_language': count, 'pool_clips_per_language': pool_count, 'eligible_clips_per_language': n,
              'minimum_chinese_characters': minimum_chinese_characters, 'minimum_length_measure': 'Chinese ideographs, excluding spaces and punctuation', 'seed': seed,
              'sampling_method': 'Random sampling within source-length strata, favoring longer text (20% short, 30% medium, 50% long)' ,
              'length_measure': 'Chinese source characters excluding whitespace',
              'order_basis': 'Original movie video_interval_ms.start', 'strata': reports,
              'selected_clip_ids_in_movie_order': order, 'languages': list(groups), 'task_records': len(output)}
    return output, report


def retain_first_tasks(data, report, count=50):
    if not isinstance(count, int) or isinstance(count, bool) or not 1 <= count <= report['selection_count_per_language']:
        raise ValueError('Retained count must be within the sampled clip count')
    result = copy.deepcopy(report)
    result['initial_sample_count_per_language'] = report['selection_count_per_language']
    result['initial_sample_clip_ids_in_movie_order'] = list(report['selected_clip_ids_in_movie_order'])
    result['selection_count_per_language'] = count
    result['selected_clip_ids_in_movie_order'] = report['selected_clip_ids_in_movie_order'][:count]
    result['retention_rule'] = 'Keep the first clips in movie order from the initial random sample'
    selected = set(result['selected_clip_ids_in_movie_order'])
    tasks = [copy.deepcopy(task) for task in data if task['clip_id'] in selected]
    result['task_records'] = len(tasks)
    return tasks, result


def prepare(pool=POOL, count=80, seed=20261119, root=ROOT, minimum_chinese_characters=10, retain_first=50):
    root = Path(root)
    data, report = sample_tasks(json.loads(Path(pool).read_text()), count, seed, minimum_chinese_characters)
    data, report = retain_first_tasks(data, report, retain_first)
    (root / 'public/data/demo/subtitle_multilingual.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    (root / 'public/data/demo/subtitle_multilingual_sample.report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return report


def prepare_batch2(pool=POOL, root=ROOT, seed=20261203, minimum_chinese_characters=10):
    output = Path(root) / 'public/data/demo'
    previous = json.loads((output / 'subtitle_multilingual.json').read_text())
    excluded = {row['clip_id'] for row in previous}
    if not excluded:
        raise ValueError('The first batch must contain clips to exclude')
    remaining = [row for row in json.loads(Path(pool).read_text()) if row['clip_id'] not in excluded]
    data, report = sample_tasks(remaining, count=50, seed=seed,
                                minimum_chinese_characters=minimum_chinese_characters)
    report['excluded_first_batch_clip_ids'] = sorted(excluded)
    (output / 'subtitle_multilingual_batch2.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    (output / 'subtitle_multilingual_batch2.report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pool', type=Path, default=POOL)
    parser.add_argument('--count', type=int, default=80)
    parser.add_argument('--seed', type=int, help='Override the default seed for the selected batch')
    parser.add_argument('--batch2', action='store_true', help='Sample a new set of 50 clips, excluding the first batch')
    parser.add_argument('--minimum-chinese-characters', type=int, default=10)
    parser.add_argument('--retain-first', type=int, default=50)
    args = parser.parse_args()
    if args.batch2:
        prepare_batch2(args.pool, seed=args.seed if args.seed is not None else 20261203,
                       minimum_chinese_characters=args.minimum_chinese_characters)
    else:
        prepare(args.pool, args.count, args.seed if args.seed is not None else 20261119,
                minimum_chinese_characters=args.minimum_chinese_characters, retain_first=args.retain_first)
