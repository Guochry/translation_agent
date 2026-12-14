<script setup>
import MangaCandidateTabs from './MangaCandidateTabs.vue';
import { mangaImageUrl } from '../../assets/js/manga-multilingual-util.js';
import MangaSpanLegend from './MangaSpanLegend.vue';
import OverallScore from '../common/OverallScore.vue';
import MangaTextRegion from './MangaTextRegion.vue';
import AnnotationIssue from './AnnotationIssue.vue';
import SubtitlePostEdit from './SubtitlePostEdit.vue';
import MangaPostEdit from './MangaPostEdit.vue';
import { mangaPostEditRows } from '../../assets/js/manga-post-edit-util.js';
import { startSubtitlePostEdit, updateSubtitlePostEdit } from '../../assets/js/subtitle-util.js';
</script>
<script>
export default {
    props: ['hit', 'scores', 'update_candidate', 'update_post_edit', 'config'],
    data() {
        return { span_category: 'error', active: 0, image_errors: {}, uid: this.$.uid }
    },
    computed: {
        candidates() { return this.hit.candidates || [] },
        many_candidates() { return this.candidates.length > 2 },
        panels() {
            const visible = this.candidates.map((candidate, index) => ({ label: this.label(index), image: candidate.translated_image, candidate, index }))
                .filter(panel => !this.many_candidates || panel.index === this.active)
            return [{ label: 'Original Japanese', image: this.hit.original_image },
                ...visible]
        },
        active_candidate() { return this.candidates[this.active] },
        post_edit_rows() { return this.config?.manga_post_edit ? mangaPostEditRows(this.hit) : [] },
        post_edit_lines() {
            const result = new Map();
            for (const row of this.post_edit_rows) {
                const option = row.options.find(option => option.candidate_id === this.active_candidate?.id);
                if (option) result.set(option.region_id, { row, option });
            }
            return result;
        }
    },
    watch: { active() { this.image_errors = {} } },
    mounted() {
        window.addEventListener('keydown', this.switch_candidate_shortcut)
    },
    beforeUnmount() {
        window.removeEventListener('keydown', this.switch_candidate_shortcut)
    },
    methods: {
        switch_candidate_shortcut(event) {
            if (!this.config?.manga_multilingual || event.defaultPrevented || event.isComposing ||
                event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
            const key = event.key.toLowerCase()
            const count = this.candidates.length
            if ((key !== 'a' && key !== 'd') || count < 2) return
            const target = event.target instanceof Element ? event.target : document.activeElement
            if (target?.closest('input, textarea, select') || target?.isContentEditable) return

            event.preventDefault()
            this.active = (this.active + (key === 'a' ? -1 : 1) + count) % count
            if (target?.closest('.candidate-tabs')) {
                document.getElementById(`pair-tab-${this.uid}-${this.active}`)?.focus()
            }
        },
        label(index) { return `Translation ${String.fromCharCode(65 + index)}` },
        image_url(path) {
            return mangaImageUrl(path, { baseUrl: import.meta.env.BASE_URL,
                externalPrefix: this.config?.external_asset_prefix, externalBase: this.config?.external_asset_base,
                useExternal: import.meta.env.PROD })
        },
        update_score(index, data) { this.update_candidate(index, data[0]) },
        edit_draft(text) { this.update_post_edit(updateSubtitlePostEdit(this.hit, text)) },
        start_draft(id) { this.update_post_edit(startSubtitlePostEdit(this.hit, id)) },
        use_region(id) {
            const { row, option } = this.post_edit_lines.get(id);
            this.$refs.post_edit.useFromRatings(row, option);
        },
        region_has_draft(id) {
            const sourceId = this.post_edit_lines.get(id)?.row.id;
            return (this.hit.post_edit_regions || []).some(entry => entry.source_id === sourceId && entry.text.trim());
        },
        update_region(index, region) {
            const candidate = JSON.parse(JSON.stringify(this.active_candidate))
            if (candidate.translation_regions[index]?.id !== region.id) return
            candidate.translation_regions[index] = region
            this.update_candidate(this.active, candidate)
        }
    }
}
</script>
<template>
    <section class="manga-pair" aria-label="Manga translation comparison">
        <header class="pair-heading">
            <h2>{{ hit.metadata?.book_title || 'Manga comparison' }}</h2>
            <span>Page {{ hit.metadata?.page_index }}</span>
        </header>
        <p v-if="config?.manga_multilingual" class="candidate-shortcuts">Translations: <kbd>A</kbd> previous · <kbd>D</kbd> next. Pages: <kbd>Q</kbd> previous · <kbd>E</kbd> next.</p>
        <MangaCandidateTabs v-if="many_candidates" :candidates="candidates" :active="active" :uid="uid" @select="active = $event" />
        <div class="pair-workspace" :class="{ 'many-candidates': many_candidates }">
            <details class="pair-references" :open="many_candidates || !config?.manga_multilingual">
                <summary>Human reference</summary>
                <ol v-if="hit.reference_texts?.length">
                    <li v-for="(text, index) in hit.reference_texts" :key="index">
                        <p lang="ja">{{ hit.reference_texts_ja?.[index] || 'Japanese text unavailable' }}</p>
                        <p lang="en">{{ text }}</p>
                    </li>
                </ol>
                <p v-else>No reference text for this page.</p>
            </details>
        <div class="pair-images">
            <figure v-for="panel in panels" :key="panel.candidate?.id || 'original'">
                <figcaption><h3>{{ panel.label }}</h3>
                    <a v-if="image_url(panel.image)" :href="image_url(panel.image)" target="_blank" rel="noopener noreferrer">Open full-size image</a>
                </figcaption>
                <a v-if="image_url(panel.image) && !image_errors[panel.image]" :href="image_url(panel.image)" target="_blank" rel="noopener noreferrer">
                    <img :src="image_url(panel.image)" :alt="`${panel.label}, page ${hit.metadata?.page_index}`" @error="image_errors[panel.image] = true" />
                </a>
                <p v-else-if="panel.candidate?.available === false" role="status">This translation is unavailable for this page.</p>
                <p v-else role="status">Image unavailable. Try opening the full-size image.</p>
                <div v-if="panel.candidate && panel.candidate.available !== false" class="pair-scores" :aria-label="`${panel.label} page ratings`">
                    <OverallScore v-for="score in scores" :key="score.name" :hits_data="[panel.candidate]" :current_hit="1"
                        :set_hits_data="data => update_score(panel.index, data)" :config="{}" :score_definition="score" :caption="score.label" />
                </div>
            </figure>
        </div>

            <aside class="pair-text" aria-label="Translation text assessment">
                <MangaCandidateTabs v-if="!many_candidates" :candidates="candidates" :active="active" :uid="uid" @select="active = $event" />
                <div v-if="active_candidate" :key="active_candidate.id" role="tabpanel" :id="`pair-text-${uid}`" :aria-labelledby="`pair-tab-${uid}-${active}`">
                    <h3>{{ label(active) }} — region assessment</h3>
                    <p>Rate translation fidelity and visual presentation: <strong>0–100, steps of 5</strong>.</p>
                    <AnnotationIssue v-if="config?.manga_multilingual && active_candidate.available !== false"
                        :model-value="active_candidate.annotation_issue"
                        @update:model-value="issue => update_candidate(active, { ...active_candidate, annotation_issue: issue })" />
                    <p v-if="active_candidate.available === false" role="status">This translation is unavailable for this page.</p>
                    <p v-else-if="active_candidate.translation_regions === null" role="status">Translation text is unavailable for this page.</p>
                    <template v-else>
                    <MangaSpanLegend v-model="span_category" />
                    <p v-if="!active_candidate.translation_regions?.length">No translation text for this page.</p>
                    <MangaTextRegion v-for="(region, index) in active_candidate.translation_regions || []" :key="region.id"
                        :region="region" :region_index="index" :span_category="span_category" :language="hit.language"
                        :hide_heading="config?.manga_post_edit" :update_region="update_region">
                        <button v-if="post_edit_lines.has(region.id)" type="button" class="use-post-edit" @click="use_region(region.id)">
                            {{ region_has_draft(region.id) ? 'Go to post-edit draft' : 'Use in post-edit' }}
                        </button>
                    </MangaTextRegion>
                    </template>
                </div>
            </aside>
        </div>
        <MangaPostEdit v-if="post_edit_rows.length" ref="post_edit" :hit="hit" :rows="post_edit_rows"
            @update="update_post_edit" />
        <SubtitlePostEdit v-else-if="config?.manga_post_edit" :model-value="hit.post_edit || ''"
            :origin="hit.post_edit_origin" :language="hit.language"
            :language-label="config.languages.find(language => language.code === hit.language)?.label"
            :candidates="candidates" text-type="version of the page dialogue"
            @update:model-value="edit_draft" @start-from="start_draft" />
    </section>
</template>
<style scoped>
.candidate-shortcuts { font-size: .85rem; color: #555; margin: 0 0 .75rem; }
.use-post-edit { margin-top: .4rem; font-size: .8rem; }
.pair-heading { display: flex; align-items: baseline; gap: 1rem; margin-bottom: 1rem; }
.pair-heading h2 { margin: 0; font-size: 1.3rem; }
.pair-workspace { display: grid; grid-template-columns: minmax(240px, 1fr) minmax(0, 2fr); gap: 1rem; align-items: start; }
.pair-images { grid-column: 1 / -1; grid-row: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; align-items: start; }
figure { margin: 0; min-width: 0; }
figcaption { margin-bottom: .75rem; }
h3 { font-size: 1.1rem; margin: 0 0 .5rem; }
a { color: #245ba0; }
img { box-sizing: border-box; display: block; width: 100%; height: auto; border: 1px solid #ddd; }
.pair-scores { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; margin: .75rem 0; }
.pair-scores :deep(.candidate-score-box) { width: auto; min-width: 0; margin: 0; }
.pair-scores :deep(.score-question) { font-size: .8rem; }
.pair-references { grid-column: 1; grid-row: 2; }
.pair-text { grid-column: 2; grid-row: 2; }
.pair-references, .pair-text { min-width: 0; box-sizing: border-box; border: 1px solid #ddd; padding: 1rem; border-radius: 4px; max-height: 80vh; overflow: auto; background: #fafafa; }
summary { cursor: pointer; font-weight: 600; }
li { border-bottom: 1px solid #ddd; padding: .5rem 0; }
li p { white-space: pre-wrap; overflow-wrap: anywhere; margin: .4rem 0; }
.pair-workspace.many-candidates { grid-template-columns: minmax(190px, .65fr) minmax(0, 2fr) minmax(300px, 1fr); }
.many-candidates .pair-references { grid-column: 1; grid-row: 1; }
.many-candidates .pair-images { grid-column: 2; grid-row: 1; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.many-candidates .pair-text { grid-column: 3; grid-row: 1; }
@media (max-width: 1100px) {
    .pair-workspace.many-candidates { grid-template-columns: minmax(0, 1fr); }
    .many-candidates .pair-references, .many-candidates .pair-images, .many-candidates .pair-text { grid-column: 1; grid-row: auto; }
}
@media (max-width: 900px) {
    .pair-workspace { grid-template-columns: minmax(0, 1fr); }
    .pair-references, .pair-images, .pair-text { grid-column: 1; grid-row: auto; }
    .pair-scores { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 650px) { .pair-images, .many-candidates .pair-images { grid-template-columns: minmax(0, 1fr); } }
</style>
