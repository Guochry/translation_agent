<script setup>
import { ref } from 'vue';
import manga from '../../assets/tasks/manga.svg';
import sunset from '../../assets/tasks/sunset.svg';
import moonlight from '../../assets/tasks/moonlight.svg';
import castle from '../../assets/tasks/castle.svg';
import fables from '../../assets/tasks/fables.svg';

document.title = 'Annotation tasks · Translation Evaluation';
const help = ref(null);
const tasks = [
    { id: 'manga_multilingual_comparison_part1', title: 'Manga', image: manga, size: '30 pages', source: 'Japanese', languages: 9 },
    { id: 'subtitle_multilingual', title: 'Subtitles', batch: 1, image: sunset, size: '50 clips', source: 'Chinese', languages: 8 },
    { id: 'subtitle_multilingual_batch2', title: 'Subtitles', batch: 2, image: moonlight, size: '50 clips', source: 'Chinese', languages: 8 },
    { id: 'game_dialogue_multilingual', title: 'Game dialogue', image: castle, size: '50 screenshots', source: 'English', languages: 8 },
    { id: 'book_multilingual', title: 'Books', image: fables, size: '20 fables', source: 'English', languages: 8 },
];
</script>

<template>
    <div class="home">
        <header>
            <div class="wrap bar">
                <div class="brand">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                        <path fill="#92b6ff" d="M15 13h16a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-1v5l-7-5h-8a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4Z"/>
                        <path fill="#2f56d9" d="M6 2h16a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5H12l-8 6v-6.4a5 5 0 0 1-3-4.6V7a5 5 0 0 1 5-5Z"/>
                        <path stroke="white" stroke-width="2.4" stroke-linecap="round" d="M8 10h12M8 15h8"/>
                    </svg>
                    Translation Evaluation
                </div>
                <button class="help" @click="help.showModal()">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.7 2.7 0 1 1 4 2.4Q12 12 12 13.5M12 17v.1"/>
                    </svg>
                    Save &amp; resume
                </button>
            </div>
        </header>

        <section class="wrap directory" aria-labelledby="heading">
            <h1 id="heading">Annotation tasks</h1>
            <p>Open your assigned task, then choose your native language.</p>
            <ul>
                <li v-for="task in tasks" :key="task.id">
                    <a :href="`?i=templates/demo/${task.id}.yml&d=data/demo/${task.id}.json`">
                        <img :src="task.image" alt="" width="120" height="72" />
                        <span class="name">{{ task.title }} <span v-if="task.batch" class="batch">Batch {{ task.batch }}</span></span>
                        <span class="detail">{{ task.source }} source <span aria-hidden="true">·</span> {{ task.languages }} languages</span>
                        <span class="size">{{ task.size }}</span>
                        <svg class="arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">
                            <path d="M4 12h16m-7-7 7 7-7 7"/>
                        </svg>
                    </a>
                </li>
            </ul>
        </section>

        <dialog ref="help" aria-labelledby="help-title">
            <h2 id="help-title">Save &amp; resume</h2>
            <p>Before closing a task, download your annotations. Keep a separate JSON file for each task and batch.</p>
            <p>To continue, reopen the same task and upload your latest file.</p>
            <form method="dialog"><button>Close</button></form>
        </dialog>
    </div>
</template>

<style scoped>
:global(body:has(.home)) { margin: 0; }
.home { min-height: 100vh; color: #17223b; background: #f6f8fc; font: 16px/1.5 system-ui, sans-serif; }
.wrap { width: min(880px, 90%); margin: auto; }
header { background: white; border-bottom: 1px solid #e3e8f1; }
.bar, .brand, .help, .name { display: flex; align-items: center; }
.bar { min-height: 74px; justify-content: space-between; gap: 12px; }
.brand { gap: 11px; font-size: 18px; letter-spacing: -.55px; font-weight: 700; }
button { font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; border-radius: 7px; border: none; }
.help { background: none; color: #45536c; gap: 7px; padding: 10px 0; }
.help:hover, a:hover .name { color: #2f56d9; }
.directory { padding: clamp(30px, 5vh, 60px) 0; }
h1, h2, ul, p { margin: 0; }
h1 { font-size: clamp(30px, 4vw, 38px); line-height: 1.2; letter-spacing: -1.4px; }
p { margin-top: 9px; color: #53617a; }
ul { margin-top: 28px; padding: 0; list-style: none; display: grid; gap: 12px; }
a {
    display: grid;
    grid-template: "art name size arrow" auto "art detail size arrow" auto / auto 1fr auto auto;
    align-items: center; gap: 4px 22px; padding: 13px 25px 13px 14px;
    color: inherit; text-decoration: none; background: white; border: 1px solid #dee4ef;
    border-radius: 16px; box-shadow: 0 2px 4px #15294b05;
}
a:hover { border-color: #9bb5fd; box-shadow: 0 3px 10px #2f56d912; }
:focus-visible { outline: 3px solid #335be3; outline-offset: 3px; }
img { grid-area: art; border-radius: 9px; }
.name { grid-area: name; align-self: end; gap: 10px; font-size: 20px; letter-spacing: -.5px; font-weight: 680; }
.batch { background: #edf2ff; color: #3358ba; border-radius: 6px; font-size: 13px; padding: 2px 8px; letter-spacing: 0; font-weight: 600; }
.detail, .size { font-size: 14px; }
.detail { grid-area: detail; align-self: start; color: #5b6881; }
.detail span { margin: 0 3px; }
.size { grid-area: size; font-weight: 550; color: #43516b; }
.arrow { grid-area: arrow; color: #345bdd; }
dialog { width: min(380px, 75%); padding: 26px; border: none; border-radius: 16px; color: inherit; }
dialog::backdrop { background: #1a27465c; }
dialog p { margin: 16px 0; }
form { text-align: right; }
form button { padding: 9px 20px; background: #2f56d9; color: white; }
@media (max-width: 620px) {
    .bar { min-height: 64px; }
    .brand { font-size: 15px; gap: 7px; }
    .brand svg { width: 28px; }
    .help { font-size: 12px; gap: 4px; }
    .directory p { font-size: 15px; }
    ul { margin-top: 22px; gap: 10px; }
    a { grid-template: "art name arrow" auto "art size arrow" auto "art detail arrow" auto / auto 1fr auto; padding: 12px; gap: 2px 12px; }
    img { width: 82px; height: 65px; object-fit: cover; }
    .name { font-size: 17px; gap: 6px; }
    .batch { font-size: 11px; padding: 2px 6px; }
    .detail, .size { font-size: 12px; }
    .detail span { margin: 0; }
    .arrow { width: 17px; }
}
@media (max-width: 390px) {
    .wrap { width: 94%; }
    .help svg { display: none; }
    a { padding: 10px; column-gap: 8px; }
    img { width: 68px; height: 62px; }
    .name { flex-wrap: wrap; }
}
</style>
