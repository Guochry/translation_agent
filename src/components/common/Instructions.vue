<script setup>
import VueMarkdown from 'vue-markdown-render'
</script>

<script>
export default {
  components: {
    VueMarkdown
  },
  props: [
    'config',
    'instructions_open',
    'toggle_instructions'
  ],
  mounted() {
    const panel = this.$el?.closest('[data-panel]')
    const $p = panel ? $(panel) : $('.container')
    $p.removeClass('container-extra-space')
    if (this.config.prepend_instructions) {
      $p.addClass('container-extra-space')
    }
  }
}
</script>


<template>
  <main>
    <section v-if="config.instructions && config.prepend_instructions" :class="{ 'manga-score-guide': config.manga_post_edit }">
        <vue-markdown :source=config.instructions :options="options" class="mt0 mb0" />
        <br /><hr /><br />
    </section>

    <div class="overlay" v-if="instructions_open" @click="toggle_instructions"></div>
    <section v-if="instructions_open" class="modal br-pill-ns">
        <vue-markdown :source=config.instructions :options="options" class="mt0 mb0" />
    </section>
  </main>
</template>

<style scoped>
.manga-score-guide :deep(table) { display: block; overflow-x: auto; border-collapse: collapse; margin: .5rem 0; }
.manga-score-guide :deep(th),
.manga-score-guide :deep(td) { border-bottom: 1px solid #dbe0e8; padding: .25rem .5rem; text-align: left; vertical-align: top; }
.manga-score-guide :deep(th) { white-space: nowrap; }
.manga-score-guide :deep(td:not(:first-child)) { min-width: 6rem; }
</style>
