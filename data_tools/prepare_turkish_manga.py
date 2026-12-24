"""Add Turkish CV runs to the existing manga comparison without changing other languages."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from prepare_multilingual_comparison import ROOT, lossless_asset, read_json, sha, write_json
from split_multilingual_comparison import prepare as split_batches


def collect(runs):
    # Job directories are timestamped. Keep the latest successful render for each pair.
    results = {}
    for comparison in sorted(runs.glob('cv_multilingual_jobs/*/comparisons/tr/*/*/comparison.json')):
        profile = comparison.parent.parent.name
        model, = read_json(comparison)['models']
        if (model['profile'], model['target_language']) != (profile, 'tr'):
            raise ValueError(f'Unexpected run metadata in {comparison}')
        for path in sorted((comparison.parent / 'outputs/tr' / profile).glob('*/pages/*/*/result.json')):
            result = read_json(path)
            if result['status'] != 'completed':
                continue
            page = result['page']
            key = '/'.join(Path(page['image_path']).parts[-3:])
            results[key, profile] = path, model['model'], page
    return results


def pack(row, profile, result, runs, assets, images):
    path, model, page = result
    meta = row['metadata']
    if (page['series'], page['index']) != (meta['book_title'], meta['page_index']):
        raise ValueError(f'Wrong page in {path}')
    reference = next(c for c in row['candidates'] if c['id'] != 'baseline' and c['available'])
    expected = {r['id']: (r['source'], r['bbox']) for r in reference['translation_regions']}
    regions = {r['id']: r for r in page['regions']}
    order = page['reading_order'] or list(regions)
    if (len(regions) != len(page['regions']) or len(order) != len(regions) or set(order) != set(regions)
            or {k: (r['source_text'], r['bbox']) for k, r in regions.items()} != expected):
        raise ValueError(f'Japanese text, region IDs, bounds or reading order mismatch in {path}')
    translated = []
    for rid in order:
        r = regions[rid]
        layout = r['layout']
        if layout['target_language'] != 'tr' or not r['translation'].strip():
            raise ValueError(f'Invalid Turkish translation for {rid} in {path}')
        translated.append(dict(id=rid, source=r['source_text'], target=r['translation'],
                               rendered_text=layout['display_text'], bbox=r['bbox'], kind='text',
                               source_alignment='exact_annotation', render_status=layout['status'],
                               render_reason=layout.get('reason'), font_size=layout.get('font_size'),
                               quality_score=None, presentation_score=None, edits=[]))
    source = Path(page['rendered_image']).resolve()
    if not source.is_relative_to(path.parent.resolve()):
        raise ValueError(f'Render outside page directory in {path}')
    relative = f"{profile}/tr/{meta['book_title']}__{meta['filename_stem']}.webp"
    image = lossless_asset(source, assets / relative, sha(source), images.get(relative))
    candidate = dict(id=profile, available=True, translated_image=(assets / relative).relative_to(ROOT).as_posix(),
                     fidelity_score=None, presentation_score=None, translation_regions=translated,
                     metadata=dict(model=model, target_language='tr', translated_sha256=image['sha256'],
                                   source_render_sha256=image['source_sha256'], pixel_sha256=image['pixel_sha256'],
                                   source_text_json=path.relative_to(runs).as_posix(), source_text_sha256=sha(path)))
    return relative, image, candidate


def prepare(runs, workers):
    output = ROOT / 'public/data/demo/manga_multilingual_comparison.json'
    report_path = output.with_suffix('.report.json')
    report = read_json(report_path)
    assets = ROOT / 'evaluation_assets/multilingual_comparison'
    manifest = read_json(assets / 'manifest.json')
    images = manifest['images']
    data = [h for h in read_json(output) if h['language'] != 'tr']
    results = collect(runs)
    originals = [h for h in data if h['language'] == 'en']
    profiles = set(report['candidate_ids']) - {'baseline'}
    if {p for _, p in results} != profiles or {key for key, _ in results} != {h['page_key'] for h in originals}:
        raise ValueError('Unexpected Turkish page or model coverage')
    missing = [r for r in report['missing_outputs'] if r['language'] != 'tr']
    jobs = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for row in originals:
            key = row['page_key']
            meta = {k: row['metadata'][k] for k in ('book_title', 'page_index', 'filename_stem', 'original_sha256')}
            if sha(ROOT / row['original_image']) != meta['original_sha256']:
                raise ValueError(f'Original page mismatch for {key}')
            task = {k: row[k] for k in ('page_key', 'original_image', 'reference_texts', 'reference_texts_ja')}
            task.update(language='tr', language_label='Turkish', metadata=dict(meta, language='tr'),
                        id=f'multilingual-comparison50:tr:{key}', candidates=[], edits=[])
            data.append(task)
            for candidate in row['candidates']:
                profile = candidate['id']
                if profile == 'baseline':
                    continue
                result = results.get((key, profile))
                if not result:
                    missing.append(dict(profile=profile, language='tr', page_key=key, reason='No completed render'))
                    continue
                jobs.append((task, pool.submit(pack, row, profile, result, runs, assets, images)))
        for task, job in jobs:
            relative, image, candidate = job.result()
            images[relative] = image
            task['candidates'].append(candidate)
    if any(len(t['candidates']) < 2 for t in data):
        raise ValueError('Every page needs at least two translations')
    rendered = [c for t in data for c in t['candidates'] if c['id'] != 'baseline' and c['available']]
    if {c['translated_image'] for c in rendered} != {(assets / k).relative_to(ROOT).as_posix() for k in images}:
        raise ValueError('Image manifest and task assets differ')
    report.update(pages_per_language=Counter(t['language'] for t in data), tasks=len(data),
                  completed_new_candidates=len(rendered), missing_new_candidates=len(missing),
                  missing_by_language=Counter(r['language'] for r in missing), missing_outputs=missing,
                  skipped_regions=sum(r['render_status'] == 'skipped' for c in rendered for r in c['translation_regions']),
                  source_image_bytes=sum(i['source_bytes'] for i in images.values()),
                  packaged_image_bytes=sum(i['asset_bytes'] for i in images.values()))
    write_json(assets / 'manifest.json', manifest)
    write_json(report_path, report)
    write_json(output, data)
    split_batches(write_templates=False)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--runs', type=Path, required=True)
    parser.add_argument('--workers', type=int, default=4)
    args = parser.parse_args()
    prepare(args.runs.resolve(), args.workers)
