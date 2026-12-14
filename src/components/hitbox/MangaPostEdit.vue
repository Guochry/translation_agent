<script setup>
import { computed, nextTick, ref } from 'vue';
import { mangaPostEditDraft, mangaPostEditOrigin } from '../../assets/js/manga-post-edit-util.js';

const props = defineProps({ hit: Object, rows: Array });
const emit = defineEmits(['update']);
const wholeTranslation = ref('');
const opened = ref('');
const panel = ref(null);
const draft = computed(() => new Map((props.hit.post_edit_regions || []).map(entry => [entry.source_id, entry])));
const previous = computed(() => props.hit.post_edit_previous?.text
    || (!props.hit.post_edit_regions ? props.hit.post_edit : ''));
const candidates = computed(() => props.hit.candidates.map((candidate, index) => ({
    id: candidate.id,
    label: `Translation ${String.fromCharCode(65 + index)}`,
})).filter(candidate => props.rows.some(row => row.options.some(option => option.candidate_id === candidate.id))));
const canFill = computed(() => props.rows.some(row => !draft.value.get(row.id)?.text.trim()
    && row.options.some(option => option.candidate_id === wholeTranslation.value)));

function save(entries) {
    const next = mangaPostEditDraft(props.rows, [...entries.values()]);
    if (props.hit.post_edit_previous) next.post_edit_previous = props.hit.post_edit_previous;
    else if (previous.value) next.post_edit_previous = { text: previous.value, origin: props.hit.post_edit_origin ?? null };
    emit('update', next);
}

function setLine(row, text, origin = draft.value.get(row.id)?.origin ?? null) {
    const entries = new Map(draft.value);
    entries.set(row.id, { source_id: row.id, text, origin });
    save(entries);
}

function useLine(row, option) {
    setLine(row, option.text, mangaPostEditOrigin(option));
    opened.value = '';
    focusLine(row);
}

function fillEmpty() {
    const entries = new Map(draft.value);
    for (const row of props.rows) {
        if (entries.get(row.id)?.text.trim()) continue;
        const option = row.options.find(option => option.candidate_id === wholeTranslation.value);
        if (option) entries.set(row.id, { source_id: row.id, text: option.text, origin: mangaPostEditOrigin(option) });
    }
    save(entries);
}

async function focusLine(row) {
    await nextTick();
    const field = panel.value?.querySelectorAll('.manga-post-edit-line textarea')[props.rows.indexOf(row)];
    field?.focus();
}

function useFromRatings(row, option) {
    if (!draft.value.get(row.id)?.text.trim()) useLine(row, option);
    else focusLine(row);
}

defineExpose({ useFromRatings });
</script>

<template>
    <section ref="panel" class="manga-post-edit" aria-label="Post-edit translation">
        <h2>Post-edit <small>(optional)</small></h2>
        <p>Build a page draft from different translations. Choose a line or write your own.</p>
        <div v-if="candidates.length" class="fill-tools">
            <label>Start from a whole translation
                <select v-model="wholeTranslation">
                    <option value="">Choose translation</option>
                    <option v-for="candidate in candidates" :key="candidate.id" :value="candidate.id">{{ candidate.label }}</option>
                </select>
            </label>
            <button type="button" :disabled="!canFill" @click="fillEmpty">Fill empty regions</button>
        </div>
        <details v-if="previous" class="previous-draft">
            <summary>Previous whole-page draft</summary>
            <p :lang="hit.language" dir="auto">{{ previous }}</p>
        </details>
        <ol class="post-edit-lines">
            <li v-for="(row, index) in rows" :key="row.id" class="manga-post-edit-line">
                <div class="line-heading"><strong>{{ index + 1 }}</strong> <span lang="ja">{{ row.source }}</span></div>
                <label>Draft
                    <textarea :value="draft.get(row.id)?.text || ''" :lang="hit.language" dir="auto" rows="2"
                        :aria-label="`Post-edit region ${index + 1}`" @input="setLine(row, $event.target.value)" />
                </label>
                <div class="line-actions">
                    <button v-if="row.options.length" type="button" :aria-expanded="opened === row.id"
                        @click="opened = opened === row.id ? '' : row.id">Compare translations</button>
                    <small v-if="draft.get(row.id)?.origin">Started from {{ draft.get(row.id).origin.candidate_label }}</small>
                    <small v-else-if="!row.options.length">No confirmed matches. Write or paste a line.</small>
                </div>
                <ul v-if="opened === row.id" class="line-options">
                    <li v-for="option in row.options" :key="option.candidate_id">
                        <strong>{{ option.candidate_label }}</strong>
                        <p :lang="hit.language" dir="auto">{{ option.text }}</p>
                        <button type="button" @click="useLine(row, option)">{{ draft.get(row.id)?.text ? 'Replace draft with this line' : 'Use this line' }}</button>
                    </li>
                </ul>
            </li>
        </ol>
        <details v-if="draft.size" class="page-preview">
            <summary>Preview assembled draft</summary>
            <p :lang="hit.language" dir="auto">{{ hit.post_edit }}</p>
        </details>
    </section>
</template>

<style scoped>
.manga-post-edit { margin-top: 1.5rem; padding: 1rem; border: 1px solid #dbe0e8; border-radius: 6px; background: #f6f8fb; }
h2 { font-size: 1.15rem; margin: 0 0 .6rem; }
small { color: #586270; font-size: .85rem; font-weight: normal; }
p { line-height: 1.5; margin: .4rem 0; }
label { display: grid; gap: .25rem; font-size: .85rem; font-weight: 600; }
.fill-tools, .line-actions { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; }
.fill-tools { align-items: end; margin: .75rem 0; }
.post-edit-lines, .line-options { list-style: none; padding: 0; margin: .65rem 0; display: grid; gap: .5rem; }
.manga-post-edit-line { padding: .55rem .7rem; border: 1px solid #dbe0e8; border-radius: 4px; background: white; }
.line-heading { margin-bottom: .35rem; overflow-wrap: anywhere; }
.line-heading strong { margin-right: .45rem; color: #586270; }
textarea { width: 100%; box-sizing: border-box; resize: vertical; font: inherit; font-weight: normal; padding: .35rem .5rem; }
.line-actions { margin-top: .35rem; }
button, select { border: 1px solid #b7bec9; border-radius: 4px; background: white; color: inherit; padding: .3rem .5rem; font: inherit; font-size: .85rem; cursor: pointer; }
button:disabled { cursor: default; opacity: .55; }
.line-options { grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr)); }
.line-options li { min-width: 0; border: 1px solid #dbe0e8; border-radius: 4px; padding: .45rem; }
.line-options p, details p { white-space: pre-wrap; overflow-wrap: anywhere; }
summary { cursor: pointer; font-weight: 600; font-size: .9rem; }
</style>
