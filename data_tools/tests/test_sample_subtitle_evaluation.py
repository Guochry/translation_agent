import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('subtitle_sample', ROOT / 'data_tools/sample_subtitle_evaluation.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class SubtitleSamplingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pool = json.loads((ROOT / 'data_tools/datasets/subtitle_multilingual_pool.json').read_text())

    def test_reproducible_length_balanced_selection_sorted_by_actual_movie_time(self):
        original = copy.deepcopy(self.pool)
        selected, report = module.sample_tasks(self.pool)
        self.assertEqual(self.pool, original)
        self.assertEqual((selected, report), module.sample_tasks(self.pool))
        self.assertNotEqual(report['selected_clip_ids_in_movie_order'], module.sample_tasks(self.pool, seed=1)[1]['selected_clip_ids_in_movie_order'])
        self.assertEqual([s['selected_count'] for s in report['strata']], [16, 24, 40])
        self.assertEqual(len(selected), 640)
        self.assertTrue(all(module.chinese_character_count(row['source']) >= 10 for row in selected))
        reference_ids = report['selected_clip_ids_in_movie_order']
        self.assertEqual(len(set(reference_ids)), 80)
        pool_by_id = {row['id']: row for row in self.pool}
        for language in ['en', 'vi', 'ka', 'ar', 'hi', 'ru', 'es', 'tr']:
            rows = [row for row in selected if row['language'] == language]
            self.assertEqual([row['clip_id'] for row in rows], reference_ids)
            self.assertEqual([row['clip_index'] for row in rows], list(range(1, 81)))
            starts = [row['metadata']['movie_interval_ms']['start'] for row in rows]
            self.assertEqual(starts, sorted(starts))
            for row in rows:
                original_row = pool_by_id[row['id']]
                self.assertEqual(row['candidates'], original_row['candidates'])
                self.assertEqual(row['post_edit'], original_row['post_edit'])
                self.assertEqual(row['post_edit_origin'], original_row['post_edit_origin'])
                self.assertEqual(row['metadata']['movie_order_index'], original_row['metadata']['movie_order_index'])

    def test_bad_counts_duplicates_and_coverage_are_rejected(self):
        for count in [0, 2, 178, True, 1.5]:
            with self.subTest(count=count), self.assertRaises(ValueError): module.sample_tasks(self.pool, count)
        with self.assertRaises(ValueError): module.sample_tasks(self.pool + [self.pool[0]])
        with self.assertRaises(ValueError): module.sample_tasks(self.pool[1:])
        wrong = copy.deepcopy(self.pool)
        wrong[-1]['source'] += 'changed'
        with self.assertRaises(ValueError): module.sample_tasks(wrong)

    def test_minimum_counts_chinese_letters_not_spaces_or_punctuation(self):
        self.assertEqual(module.chinese_character_count('你好世界欢迎大家， hello 123！'), 8)
        self.assertEqual(module.chinese_character_count('七个汉字示例呀！！！ abc 123'), 7)
        sources = ['一' * 9 + '！！！ abc 123', '一' * 10, '一' * 11, '一' * 12, '一' * 13, '一' * 14]
        tasks = [{'id': f'{lang}-{i}', 'language': lang, 'clip_id': str(i), 'source': source,
                  'metadata': {'movie_interval_ms': {'start': i*100, 'end': i*100+50}}}
                 for lang in ['en', 'vi'] for i, source in enumerate(sources)]
        selected, report = module.sample_tasks(tasks, count=5)
        self.assertEqual(report['eligible_clips_per_language'], 5)
        self.assertNotIn('0', report['selected_clip_ids_in_movie_order'])
        self.assertIn('1', report['selected_clip_ids_in_movie_order'])
        self.assertTrue(all(row['metadata']['source_chinese_characters'] >= 10 for row in selected))

    def test_published_selection_matches_seeded_sampler(self):
        initial, initial_report = module.sample_tasks(self.pool)
        expected, report = module.retain_first_tasks(initial, initial_report)
        self.assertEqual(expected, [row for row in initial if row['clip_index'] <= 50])
        self.assertEqual(len(expected), 400)
        self.assertEqual(report['initial_sample_count_per_language'], 80)
        self.assertEqual(report['selected_clip_ids_in_movie_order'], initial_report['selected_clip_ids_in_movie_order'][:50])
        for count in [0, 81, True]:
            with self.assertRaises(ValueError): module.retain_first_tasks(initial, initial_report, count)
        actual = json.loads((ROOT / 'public/data/demo/subtitle_multilingual.json').read_text())
        saved_report = json.loads((ROOT / 'public/data/demo/subtitle_multilingual_sample.report.json').read_text())
        self.assertEqual(actual, expected)
        self.assertEqual(saved_report, report)

    def test_second_batch_draws_from_outside_the_first_batch(self):
        directory = ROOT / 'public/data/demo'
        previous = json.loads((directory / 'subtitle_multilingual.json').read_text())
        excluded = {row['clip_id'] for row in previous}
        expected, report = module.sample_tasks(
            [row for row in self.pool if row['clip_id'] not in excluded],
            count=50, seed=20261203)
        actual = json.loads((directory / 'subtitle_multilingual_batch2.json').read_text())
        saved_report = json.loads((directory / 'subtitle_multilingual_batch2.report.json').read_text())
        self.assertEqual(actual, expected)
        self.assertEqual(saved_report, {**report, 'excluded_first_batch_clip_ids': sorted(excluded)})
        selected_ids = report['selected_clip_ids_in_movie_order']
        self.assertEqual(len(set(selected_ids)), 50)
        self.assertTrue(excluded.isdisjoint(selected_ids))
        for language in report['languages']:
            self.assertEqual([row['clip_id'] for row in actual if row['language'] == language], selected_ids)


if __name__ == '__main__':
    unittest.main()
