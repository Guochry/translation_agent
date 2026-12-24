<div align="center">
    <img src="./public/img/logo.png" width="400" />
    <!-- <h3 style="margin: 0">thresh.tools: Fine-grained evaluation for text generation</h3> -->

[**Build an Interface**](https://thresh.tools) | [**Video Tutorial**](#quick_start) | [**Paper**](https://arxiv.org/abs/2308.06953)

<!-- | [**Paper**](https://arxiv.org/) -->
</div>
<br />
<div align="center">
    <img src="./public/img/github-banner.jpg" width="100%" style="max-width: 1000px" />
</div>

<!-- TODO ADD GIF DEMO HERE -->

------------------------------------------------

**thresh.tools** is a platform which makes it easy to create and share fine-grained annotation. It was written specifically for complex annotation of text generation (such as [**Scarecrow**](https://thresh.tools/scarecrow) or [**SALSA**](https://thresh.tools/salsa)) and built to be universal across annotation tasks, quickly customizable and easily deployable.

<a id="quick_start"></a>

## Quick Start

Open the [translation annotation homepage](https://guochry.github.io/translation_agent/) for Manga Part 1, both subtitle batches, Game Dialogue, and Books. The [template builder](https://guochry.github.io/translation_agent/demo) is available at `/demo`. Direct task URLs still open the assigned evaluation.

Visit [**thresh.tools/demo**](https://thresh.tools/?t=demo_start) for an explanation of how our interface creation works!

https://github.com/davidheineman/thresh/assets/9833172/6138408a-1650-42ec-8588-0affb5c98eb5

## Manga Translation Evaluation

The [manga template](./public/templates/demo/manga_translation.yml) shows one matched original Japanese manga page and translated image per task. A text sidebar beside the image pair contains human Japanese/English references from OpenMantra and separate cards for the agent's generated translation regions. Each page has two independent overall scores from **0 to 100 in steps of 5**:

- **Fidelity:** Overall translation quality of the page’s text: meaning, accuracy, completeness, style, tone, and naturalness.
- **Presentation:** Overall visual readability, lettering, layout, and presentation style.

Each generated-region card shows Japanese source and the translated wording, with independent **Fidelity** and **Presentation** scores (0–100, steps of 5). Region fidelity measures translation meaning, accuracy, completeness, style, tone, and naturalness compared with Japanese. Presentation measures the rendered text's readable font, size, length, spacing, and balloon fit. The score anchors are 0 (very poor), 60 (acceptable/pass), and 100 (excellent). Page fidelity rates overall translation quality of the page's text; page presentation rates overall visual readability, lettering, layout, and style. Choose **Strength** or **Error** above the list, then select translated words to label effective, meaning-preserving creative choices (idioms, wordplay, or cultural references) or inaccurate/unnatural wording. **Okay** means acceptable wording and is left unmarked. Green and red highlights distinguish the two active labels; selecting an exact existing span with another label reclassifies it. Partial overlaps must be removed first. Highlights are optional and can be removed individually. Human references and generated regions are separate lists because region counts and boundaries can differ.

Scores start blank. Navigation retains ratings and highlights during the session. A page counts as fully rated once both overall scores and both scores for every generated region are filled; **0** is valid for every score and error highlights are optional. Pages with no generated regions need only the two overall scores. Download JSON at any point to save partial work and upload that file to resume. Reset clears both overall ratings, every region's quality and presentation scores, and all span highlights for the current page.

After deploying this checkout with the existing GitHub Pages workflow, open:

[Manga Translation Evaluation](https://guochry.github.io/translation_agent/?i=templates/demo/manga_translation.yml&d=data/demo/manga_translation.json)

For local use, run `npm run dev` and open [the local task](http://localhost:5173/?i=templates/demo/manga_translation.yml&d=data/demo/manga_translation.json). The template is also available in the interface builder as **Manga Translation**.

### Compare two translations

Run `python data_tools/prepare_manga_comparison.py` to package the intersection of the existing agent task and baseline images/text from `../agent/manga_tryout/manga_agent/baselines/rendered_results`. Override the source with `--baseline-root PATH`.

Open [the local comparison](http://localhost:5173/?i=templates/demo/manga_comparison.yml&d=data/demo/manga_comparison.json) after `npm run dev`, or [the deployed comparison](https://guochry.github.io/translation_agent/?i=templates/demo/manga_comparison.yml&d=data/demo/manga_comparison.json) after deploying.

The comparison contains 191 shared pages: one original and two translations, each with independent fidelity/presentation ratings and text-region quality/presentation scores and labeled spans. A/B order is deterministically shuffled per page; exported `candidates[].id` identifies `agent` or `baseline`. Human references are shared, and the text tabs retain independent annotations. Completion requires all four overall ratings and all region scores in both tabs. Reset clears both candidates on the current page. Download/upload preserves both systems together; single-system exports cannot be imported into this task.

Baseline text is image transcription, with no assumed Japanese-region or bounding-box alignment. Transcription uncertainty and notes are preserved in the JSON. Images are copied unchanged (about 464 MB additional assets). The packaging report lists 12 excluded agent pages and 11 unused baseline pages. The existing single-translation dataset and URL remain available.

Validate packaging with `python -m unittest discover -s data_tools/tests -v`. Validate comparison completion, score normalization, and reset with `node --experimental-default-type=module --test data_tools/tests/test_manga_comparison.mjs` (Node 22).

### Multilingual 50-page evaluation

The [multilingual template](./public/templates/demo/manga_multilingual.yml) reuses the original/translation layout with buttons for Arabic, English, Hindi, Georgian, Russian, Vietnamese, and Simplified Chinese. Each language has the same 50 originals and one translation. Scores and error highlights are independent per language. Switching languages keeps the current page number; Reset page affects only that page in the selected language. All scores use 0–100 in steps of 5, and text quality asks about natural wording in the target language. Arabic target text and marked errors use right-to-left layout. Shared human references are Japanese/English, not target-language references; expand the reference section to consult them. Bundled Noto fonts cover Japanese, Chinese, and Hindi without relying on installed fonts; font licenses are included in `public/fonts/manga/`.

Package the data with:

```bash
python data_tools/prepare_manga_multilingual.py
# Optional: --source-root PATH --references PATH_TO_OPENMANTRA_ANNOTATION_JSON
```

Open [the local multilingual task](http://localhost:5173/?i=templates/demo/manga_multilingual.yml&d=data/demo/manga_multilingual.json) after `npm run dev`. After pushing and deploying, use [the multilingual website](https://guochry.github.io/translation_agent/?i=templates/demo/manga_multilingual.yml&d=data/demo/manga_multilingual.json).

The output is 350 records with stable IDs, `page_key`, `language`, `language_label`, image paths, original/translated SHA-256 hashes, human references, text-extraction provenance, and independent ratings/highlights. Download saves all seven languages in one JSON file. Upload merges saved annotations by ID and language, checks image hashes and exact text identity, and supports partial-language exports. Invalid scores are cleared. A Georgian extraction failure for `balloon_dream/ja/013.jpg` is preserved as unavailable text (`translation_regions: null`), so its image can be rated without falsely counting missing text as completed. The report lists unavailable extractions.

Region cards show Japanese source above the translation. Source text is copied verbatim from the existing Japanese references after semantic matching with Gemini; reference and translation list order is never assumed to agree. `source_reference_indices` records zero-based reference indices and supports merged/split regions. `source_alignment` is `matched`, `uncertain` (shown as **Check match**), or `unmatched` (shown as **Source not matched**). Blank Japanese annotations cannot become confirmed matches. The page metadata records the alignment model and an input fingerprint. These matches are machine-generated, not human-verified alignments. Older rating exports remain importable; the current canonical source matches are retained when restoring ratings.

To generate or resume source matching and rebuild the task:

```bash
python data_tools/align_manga_multilingual.py --key-file /path/to/gemini_key.txt
python data_tools/prepare_manga_multilingual.py
# Also enrich the original extracted-text JSON files in the source folder:
python data_tools/export_manga_source_alignments.py
```

Alternatively configure `GEMINI_API_KEY` or `GOOGLE_API_KEY`. The alignment step uses the existing Japanese/English references and target text; it does not regenerate images or translate new Japanese. Completed results are saved in `public/data/demo/manga_multilingual.alignments.json` and reused only when their input fingerprints match. The converter picks up that file automatically, or accepts `--alignments PATH`. Commit the alignment JSON alongside the rebuilt dataset and UI changes. The export command adds `source_text`, `source_reference_indices`, and `source_alignment` to each extracted region in all seven source `translated_text.json` files. Pages include `reference_texts_ja` and alignment provenance; original extraction fields are preserved. It validates all languages before writing, backs up changed JSON files under `japanese_alignment_backups/`, and replaces them atomically. Repeating the command with the same inputs makes no changes and performs no API calls.


The 400 original/translated images add approximately 851 MB, which would put this checkout beyond [GitHub Pages’ 1 GB published-site limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). They are copied byte-for-byte to `evaluation_assets/multilingual_50/`, outside `public/`, and must be committed and pushed along with the new JSON and template. Vite serves this directory locally; production loads it from `raw.githubusercontent.com/Guochry/translation_agent/main/evaluation_assets/`, configured by `external_asset_prefix` and `external_asset_base` in the template. These images are excluded from the Pages artifact. If deploying from another repository/branch or image host, update `external_asset_base`. The existing tasks and URLs continue to use their existing public images.

Validate packaging with `python -m unittest discover -s data_tools/tests -v`, and multilingual state/import checks with `node --experimental-default-type=module --test data_tools/tests/test_manga_multilingual.mjs` (Node 22).

### Multilingual manga comparison

The task is also split into two consecutive batches, using the same source-page order in every language:

- [Part 1: first 30 pages per language](https://guochry.github.io/translation_agent/?i=templates/demo/manga_multilingual_comparison_part1.yml&d=data/demo/manga_multilingual_comparison_part1.json)
- [Part 2: remaining 20 pages per language](https://guochry.github.io/translation_agent/?i=templates/demo/manga_multilingual_comparison_part2.yml&d=data/demo/manga_multilingual_comparison_part2.json)

Regenerate both batches after refreshing the full dataset with `python data_tools/split_multilingual_comparison.py --data-only` to preserve the batch-specific templates. The split adds no image copies or inference calls. Task IDs, candidate IDs/order, scores, and spans are retained; metadata records `evaluation_batch` and `original_task_index` (one-based position in the original 50-page task). Part 1 contains 270 page/language records and Part 2 contains 180. Each site shows navigation and completion counts for its own batch.

Open [the deployed comparison](https://guochry.github.io/translation_agent/?i=templates/demo/manga_multilingual_comparison.yml&d=data/demo/manga_multilingual_comparison.json), or [the local comparison](http://localhost:5173/?i=templates/demo/manga_multilingual_comparison.yml&d=data/demo/manga_multilingual_comparison.json) after `npm run dev`.

Choose a language, then switch between the available translations. Press **A** / **D** for the previous / next candidate, wrapping at the ends, and **Q** / **E** for the previous / next manga page, stopping at batch boundaries. Shortcuts pause while typing in score or notes fields. This works in the full multilingual comparison and both batches. On desktop, the Human reference panel appears to the left of the Japanese original, followed by the selected translation and region assessment. References and annotation cards remain visible together with independent scrolling. The reference panel starts expanded; narrow screens stack the sections. Each candidate has independent page Fidelity/Presentation scores, region Fidelity/Presentation scores, and Strength/Error spans. The existing single-translation multilingual URL and the older two-system comparison remain available. The task contains 50 pages in nine languages. Seven languages include the Nano Banana baseline and five translation systems. Spanish has all five systems on every page, and Turkish has up to five. The site shuffles candidates deterministically per page and preserves their relative order across languages. Exports include system IDs.

The five systems produced 2,215 completed renders. Spanish includes 150 in Part 1 and 100 in Part 2. Turkish includes 140 in Part 1 and 97 in Part 2. The site omits 13 unfinished Turkish renders and keeps the 22 existing unavailable slots in other languages for compatibility with saved annotations. Thirteen regions have translated text that the renderer could not draw. The annotation panel identifies these regions.

Download saves all candidates and languages. Upload merges annotations onto canonical candidate content and checks candidate order, IDs, image hashes, and exact target text. Reset page clears all candidates for the current source page and language. Other task formats are rejected to avoid mixing results. Pages count as complete only when all available candidates have both page scores and both scores on every region.

Prepare the task with Pillow installed:

```bash
python data_tools/prepare_multilingual_comparison.py \
  --source-root ../agent/manga_tryout/manga_agent/runs/multilingual_results
python data_tools/prepare_turkish_manga.py --runs ~/manga-turkish-20261218/runs
```

The packager validates the collection manifest, text/image hashes, original page identity, Japanese annotation IDs/text/bounding boxes, reading order when supplied, and completed/missing coverage. It takes exact Japanese/target pairs directly from the saved results: no inference or new alignment API calls. Saved model wording and rendered casing are retained separately as `target` and `rendered_text`. Baseline source matches are reused unchanged. New translations are encoded as **lossless WebP**, and every decoded RGBA pixel is compared with its source PNG before accepting the asset. The Turkish step uses the latest completed result per system and page, checks each Japanese region against the existing annotation, and updates both batches. Source PNG hashes, WebP hashes, and decoded pixel hashes are retained for audit.

Assets live in `evaluation_assets/multilingual_comparison/`, outside the Pages artifact, and use the same local Vite/external production image routing as the single-system multilingual task. Commit that directory alongside the new JSON/template and UI code before deploying. Source runs are never modified. Re-running the packager reuses only cached conversions whose source and packaged hashes still match. The report beside the task JSON lists missing outputs, skipped regions, and asset sizes. Verify with `python -m unittest discover -s data_tools/tests -v` and `node --experimental-default-type=module --test data_tools/tests/test_multilingual_candidates.mjs` (Node 22).

### Prepare or refresh the manga data

From this repository, run the converter with its defaults:

```bash
python data_tools/prepare_manga_evaluation.py
```

The equivalent explicit command is:

```bash
python data_tools/prepare_manga_evaluation.py \
  --dataset-root ../data/manga/open-mantra-dataset \
  --rendered-results-root ../agent/manga_tryout/manga_agent/runs/fst_try/rendered_results \
  --results-root ../agent/manga_tryout/manga_agent/runs/fst_try \
  --run-id fst_try \
  --output-json public/data/demo/manga_translation.json \
  --assets-dir public/data/manga/fst_try
```

The converter matches pages by book and image filename stem using `annotation.json`; source filenames are zero-based while annotation page numbers are one-based. It preserves book order, ascending page numbers, and the exact Japanese and English reference text paired in annotation order. Empty Japanese annotations are preserved and shown as unavailable in the interface.

Generated text comes from the matched agent `result.json` files under `--results-root`, which defaults to the parent of `--rendered-results-root` when omitted. The converter validates matching page identities and rendered-image hashes before packaging the generated text. It uses valid agent reading-order information when present, otherwise the stored region order. Human references retain annotation order; neither list establishes independently verified manga reading order.

The current `fst_try` run produces **203 tasks across five manga**, with **1,501 human reference pairs** and **2,361 generated translation regions**. Eleven source pages have no rendered translation and are omitted. Five matched pages have no human reference text; four have no generated regions. Each list has its own empty state. The conversion report is saved beside the task JSON as `manga_translation.report.json`.

Matched originals and translated images are copied unchanged into `public/data/manga/fst_try/original/` and `translated/`, preserving their original image quality for evaluation. These public assets add approximately **204 MiB** and are bundled into the GitHub Pages build. Exported ratings retain page identity, image URLs, reference text, and metadata.

Run the converter checks with `python -m unittest discover -s data_tools/tests -v`.

The template enables `manga_evaluation: true` and `manga_text_evaluation: true`. Its root `scores` list defines only the two overall page scores. Task records contain `id`, `original_image`, `translated_image`, `reference_texts` (English), `reference_texts_ja` (Japanese, aligned by index), `metadata`, `fidelity_score`, `presentation_score`, and `translation_regions`.

Each `translation_regions` entry contains `id`, `source` (detected Japanese), `target` (generated translation), `bbox`, `kind`, nullable `quality_score` (displayed as Fidelity; retained for saved-file compatibility) and `presentation_score`, and `edits`. Span edits use the existing shape: `category: "strength"` or `"error"` (legacy `"okay"` annotations still load), a numeric `id`, `annotation: null`, and `output_idx` character ranges local to that region's `target`, measured in JavaScript UTF-16 offsets. The root `edits` list stays empty; text cards manage their own labeled spans. Older exports preserve quality ratings and highlights when uploaded; region presentation starts blank and must be completed before a page counts as fully rated.

Uploaded older exports recover missing Japanese references and generated-region arrays from the currently loaded dataset while preserving saved page scores and bookmarks. Template and dataset loads revalidate the browser cache so new deployments can supply updated task settings and data. Existing text annotation templates retain their current format and `overall_score` setting.

Original images and reference annotations come from [OpenMantra](https://github.com/mantra-inc/open-mantra-dataset), described in *Towards Fully Automated Manga Translation* by Ryota Hinami, Shonosuke Ishiwatari, Kazuhiko Yasuda, and Yusuke Matsui (AAAI 2021). The upstream **Creative Commons Attribution-NonCommercial 4.0 International** license is included with the copied assets as [LICENSE.md](./public/data/manga/fst_try/LICENSE.md). Translated pages are generated outputs from the `fst_try` manga-agent run.

## Getting Started with `thresh.tools`

### Overview
`thresh.tools` can be used to [***customize***](#customize) a fine-grained typology, [***deploy***](#deploy) an interface with co-authors, annotators or the research community and [***manage***](#manage) fine-grained annotations using Python. We support each step of the fine-grained annotation lifecycle:
<div align="center">
    <img src="./public/img/lifecycle.png" width="100%" style="max-width: 1000px" />
</div>

### Interface Customization Tutorials
These tutorials show how to customize an interface for annotation on `thresh.tools`. 

| feature | tutorial | documentation |
|:--- | :--: |  :-- | 
| Edit Types | [🔗](https://thresh.tools/?t=demo_edit_types) | [**Adding Edits**](#demo_edit_types)
| Recursive Question Trees | [🔗](https://thresh.tools/?t=demo_question_trees) | [**Annotating with Recursive Structure**](#demo_question_trees)
| Custom Instructions | [🔗](https://thresh.tools/?t=demo_instructions) | [**Add Instructions**](#demo_instructions)
| Paragraph-level Annotation | [🔗](https://thresh.tools/?t=demo_paragraph) | [**Paragraph-level Annotation**](#demo_paragraph)
| Adjudication | [🔗](https://thresh.tools/?t=demo_adjudication) | [**Multi-interface Adjudication**](#demo_adjudication)
| Disable Features | [🔗](https://thresh.tools/?t=demo_disable) | --
| Sub-word Selection | [🔗](https://thresh.tools/?t=demo_tokenization) | [**Sub-word Selection**](#demo_tokenization)
| Multi-lingual Annotation | [🔗](https://thresh.tools/?t=demo_multilingual) | [**Multi-lingual Annotation**](#demo_multilingual)
| Crowdsource Deployment | [🔗](https://thresh.tools/?t=demo_crowdsource) | [**Deploy to Crowdsource Platforms**](#demo_crowdsource)

### Deploy & Manage Annotation Tutorials
These notebook tutorials show broader usage of `thresh` for deploying to annoation platforms and managing annotations in Python:

| description | tutorial |
|:--- | :--: |
| Load data using the `thresh` library | [**load_data.ipynb**](./notebook_tutorials/load_data.ipynb) |
| Deploy an interface to the Prolific platform | [**deploy_to_prolific.ipynb**](./notebook_tutorials/deploy_to_prolific.ipynb) |
| Use `tokenizers` to pre-process your dataset | [**subword_annotation.ipynb**](./notebook_tutorials/subword_annotation.ipynb) |

<a id="customize"></a>

## Customize an Interface

All interfaces consists of two elements the *typology* and the *data*. The typology defines your interface and data defines the examples to be annotated.

`<typology>.yml`:

```yaml
template_name: my_template
template_label: My First thresh.tools Template!
edits:
    ...
```

`<data>.json`:
```json
{
    "source": "...",
    "target": "..."
}
```

<a id="demo_edit_types"></a>

### Adding Edits [↗️](https://thresh.tools/?t=demo_edit_types)

The `edits` command defines a list of edits. Each edit can be one of these types:

| ![](./public/img/docs/edit_input_output.png) | ![](./public/img/docs/edit_multispan.png) | ![](./public/img/docs/edit_composite.png) |
| :--: | :--: | :--: | 
| `type: single_span` | `type: multi_span` | `type: composite` |

Additionally, the `enable_input` and `enable_output` commands are used to enable selecting the span on the source or target sentences respectively.

| ![](./public/img/docs/edit_input.png) | ![](./public/img/docs/edit_output.png) | ![](./public/img/docs/edit_input_output.png) |
|:--: | :--: | :--: |
| `enable_input: true` | `enable_output: true` | `enable_input: true` & `enable_output: true` |

To style your edits, the `icon` is any [**Font Awesome icon**](http://fontawesome.com/search?o=r&m=free) and `color` is the associated edit color. 

```yaml
edits:
  - name: edit_with_annotation
    label: "Custom Annotation"
    icon: fa-<icon>
    color: <red|orange|yellow|green|teal|blue>
    type: <single_span|multi_span|composite>
    enable_input: <true|false>
    enable_output: <true|false>
    annotation: ...
```

<a id="demo_question_trees"></a>

### Annotating with Recursive Structure [↗️](https://thresh.tools/?t=demo_question_trees)

Within each edit, the `annotation` command is used to specify the annotation questions for each edit. Using the `options` command, you can specify the question type:

| ![](./public/img/docs/question_binary.png) | ![](./public/img/docs/question_likert.png) | ![](./public/img/docs/question_text.png) |
| :--: | :--: | :--: | 
| `options: binary` | `options: likert-3` | `options: textbox` & `options: textarea` |

Qustions are structured as a tree, so if you list sub-questions under the `options` field, they will appear after the user has selected a certain annotation.

| ![](./public/img/docs/question_custom.png) | ![](./public/img/docs/question_multi.png) | ![](./public/img/docs/question_children.png) |
|:--: | :--: | :--: |
| List of children in `options` | Multiple questions in `options` | Nested sub-children in `options` |

```yaml
edits:
  - name: edit_with_annotation
    ...
    annotation:
    - name: simple_question
      question: "Can you answer this question?"
      options: <likert-3|binary|textbox|textarea>
    - name: grandparent_question
      question: "Which subtype question is important"
      options:
      - name: parent_question_1
        label: "Custom Parent Question"
        question: "Which subchild would you like to select"
        options:
      - name: child_1
        label: "Custom Child Option 1"
      - name: child_2
        label: "Custom Child Option 2"
        ...
      - name: parent_question_2
        label: "Pre-defined Parent Question"
        question: "Can you rate the span on a scale of 1-3?"
        options: <likert-3|binary|textbox|textarea>
      ...
  ...
```

<a id="demo_instructions"></a>

### Add Instructions [↗️](https://thresh.tools/?t=demo_instructions)

Using the `instructions` flag, you can add an instructions modal, or prepend the text above the interface using the `prepend_instructions` flag. Instructions are fomatted with [**Markdown**](https://www.markdownguide.org/cheat-sheet/).

<div align="center">
    <img src="./public/img/docs/instructions.png" width="400" />
</div>

```yaml
prepend_instructions: <true|false>
instructions: |
  Your instruction text in markdown format.
```

<a id="demo_paragraph"></a>

### Paragraph-level Annotation [↗️](https://thresh.tools/?t=demo_paragraph)

To add text before or after the annotation, add the `context` and `_context_before` entries to your data JSON. The context field is formatted in [**Markdown**](https://www.markdownguide.org/cheat-sheet/), allowing for titles, subsections or code in your annotation context.

<div align="center">
    <img src="./public/img/docs/paragraph.png" width="400" />
</div>

```json
[
  {
    "context": "<context written in markdown>",
    "source_context_before": "...",
    "source": "<selectable text with context>",
    "source_context_after": "...",
    "target_context_before": "...",
    "target": "<selectable text with context>",
    "target_context_after": "...",
  }
]
```

Additionally, we have utilities under the `display` command to help with side-by-side or long-context annotations:
```yaml
display:
 - side-by-side         # shows text and editor next to each other
 - text-side-by-side    # shows source and target next to each other
 - disable-lines        # disables lines between annotations which can be distracting
 - hide-context         # hides the context by default, adding a "show context" button
```

<div align="center">
    <img src="./public/img/docs/paragraph_horizontal.png" width="600" />
</div>

<a id="demo_adjudication"></a>

### Multi-interface Adjudication [↗️](https://thresh.tools/?t=demo_adjudication)

To display multiple interfaces simultaneously, use the `adjudication` flag with the number of interfaces you want to show, and use `highlight_first_interface` to add a "Your Annotations" label on the first interface. 

<div align="center">
    <img src="./public/img/docs/adjudication.png" width="600" />
</div>

```yaml
adjudication: 2
highlight_first_interface: <true|false>
```

Unlike the traditional data loader (which uses the `d` parameter), you can specify multiple datasources with the `dX` parameter as such:

```
thresh.tools/?d1=<DATASET_1>&d2=<DATASET_2>
```

<a id="demo_tokenization"></a>

### Sub-word Selection [↗️](https://thresh.tools/?t=demo_tokenization)

To allow a smoother annotation experience, the span selection will "snap" to the closest word boundary. This boundary is `word` by default, but can also be defined as such:

<!-- TODO: ADD SCREENSHOT -->

For a guide on pre-processing your dataset, please see [**notebook_tutorials/subword_annotation.ipynb**](./notebook_tutorials/subword_annotation.ipynb).

```yaml
tokenization: <word|char|tokenized>
```

<a id="demo_multilingual"></a>

### Multi-lingual Annotation [↗️](https://thresh.tools/?t=demo_multilingual)

Any text in our interface can be overriden by specifying its source using the `interface_text` flag. We create templates for different languages which can be used the `language` flag.

For a full list of interface text overrides, please reference a [**langauage template**](./public/lang/en.yml).

```yaml
language: <zh|en|es|hi|pt|bn|ru|ja|vi|tr|ko|fr|ur>
interface_text:
  typology:
    source_label: "莎士比亚"
    target_label: "现代英语"
  ...
```

Looking to expand our language support? See our section on [**contributing**](#language_contribute).

<a id="deploy"></a>

## Deploy an Interface

Please reference the "Deploy" modal within [**the interface builder**](https://thresh.tools/) for more detail!

<div align="center">
    <img src="./public/img/docs/deploy.png" width="400" />
</div>

<a id="demo_database"></a>

### Deploy with a Database [↗️](https://thresh.tools/?t=demo_crowdsource)

Use the `database` command to specify a public database to save annotations after users click a "Submit" button. We currently support [**Firebase**](https://firebase.google.com/) for any deployment method (in-house or crowdsourcing). Please see [**notebook_tutorials/deploy_database_with_firebase.md**](./notebook_tutorials/deploy_database_with_firebase.md) for a full tutorial on connecting a Firebase database to Thresh.

```yml
crowdsource: "custom"
database: 
    type: firebase
    project_id: [your-project-id]
    url: https://[your-project-id].firebaseio.com/
    # collection: thresh     # (default: thresh) The database to use
    # document: annotation   # (default: annotation) The document to use
    field: annotation_set_1  # The document field to store annotations
```

<a id="demo_crowdsource"></a>

### Deploy to Crowdsource Platforms [↗️](https://thresh.tools/?t=demo_crowdsource)

Use the `crowdsource` command to specify a "Submit" button at the end of annotation. Please see [**notebook_tutorials/deploy_to_prolific.ipynb**](./notebook_tutorials/deploy_to_prolific.ipynb) for a full guide on deploying an interface programatically.

```yaml
crowdsource: <prolific>
prolific_completion_code: "XXXXXXX"
```

<a id="manage"></a>

## Manage Data with the `thresh` Library
```sh
pip install thresh
```

### Loading Annotations
To load annotations, simply load your JSON data and call `load_annotations`:

```python
from thresh import load_interface

# Serialize your typology into a class
YourInterface = load_interface(
    "<path_to_typology>.yml"
)

# Load & serialize data from <file_name>.json
thresh_data = YourInterface.load_annotations(
    "<file_name>.json"
)
```

For example, using the SALSA demo data:
```python
from thresh import load_interface

# Load SALSA data using the SALSA typology
Salsa = load_interface("salsa.yml")
salsa_data = Salsa.load_annotations("salsa.json")

print(salsa_data[0])
>> SalsaEntry(
>>   annotator: annotator_1, 
>>   system: new-wiki-1/Human-2-written, 
>>   source: "Further important aspects of Fungi ...", 
>>   target: "An important aspect of Fungi in Art is ...", 
>>   edits: [
>>     DeletionEdit(
>>       input_idx: [[259, 397]], 
>>       annotation: DeletionAnnotation(
>>         deletion_type: GoodDeletion(
>>           val: 3
>>         ), 
>>         coreference: False, 
>>         grammar_error: False
>>       ),
>>     ), 
>>     ...
>>   ]
>> )
```

To prepare a dataset for annotation, simply export your `List[Annotation]` object and call `export_data`:
```python
# Export data to <file_name>.json for annotation
YourInterface.export_data(
    data=thresh_data,
    output_filename="<file_name>.json"
)
```

For a full tutorial with examples and advanced usage, please see [**/notebook_tutorials/load_data.ipynb**](./notebook_tutorials/load_data.ipynb).

### Internal Data Classes
Our data loading code is backed by custom internal classes which are created based on your typology. You can access these classes directly:
```python
from thresh import get_entry_class

# Get the custom data class for the SALSA typology
Salsa = load_interface("salsa.yml")
SalsaEntry = Salsa.get_entry_class()

# Create a new entry
custom_entry = SalsaEntry(
    annotator = annotator_1, 
    system = new-wiki-1/GPT-3-zero-shot, 
    target = The film has made more than $552 million at the box office and is currently the eighth most successful movie of 2022., 
    source = The film has grossed over $552 million worldwide, becoming the eighth highest-grossing film of 2022.
)

print(custom_entry.system)
>> new-wiki-1/GPT-3-zero-shot
```

## Data Conversion
Our `thresh` data format is meant to be universal across fine-grained annotation tasks. To show this, we have created conversion scripts from exisitng fine-grained typologies. Use the `thresh` library to convert from existing data formats:

```sh
pip install thresh
```

To convert to our standardized data format, our library includes bi-directional conversion from existing fine-grained annotation typologies:

```python
from thresh import convert_dataset

# To convert to the thresh.tools standardized format:
thresh_data = convert_dataset(
    data_path="<path_to_original_data>", 
    output_path="<path_to_output_data>.json", # (Optional) Will save data locally
    dataset_name="<dataset_name>"
)

# To convert back to the original format:
original_data = convert_dataset(
    data_path="<path_to_original_data>.json", 
    output_path="<path_to_output_data>",
    dataset_name="<dataset_name>", 
    reverse=True
)
```

We support conversion for the following datasets:
```
frank, scarecrow, mqm, snac, fg-rlhf, propaganda, arxivedits
```

### Demo Data Sources

In the table below you can find all the original data for each interface. For our demo data, we randomly selected 50 annotations from each dataset. We include the file names of the specific datsets we use below, selecting from the test set when applicable:

| interface | data | implementation | file name |
|:--- | :--: | :--- | :---: |
| FRANK | [🔗](https://github.com/artidoro/frank) | [**thresh.tools/frank**](https://thresh.tools/frank) | `human_annotations.json` |
| Scarecrow | [🔗](https://yao-dou.github.io/scarecrow) | [**thresh.tools/scarecrow**](https://thresh.tools/scarecrow) | `grouped_data.csv` |
| MQM | [🔗](https://github.com/google/wmt-mqm-human-evaluation) | [**thresh.tools/mqm**](https://thresh.tools/mqm) | `mqm_newstest2020_ende.tsv` |
| SALSA | [🔗](https://github.com/davidheineman/salsa) | [**thresh.tools/salsa**](https://thresh.tools/salsa) | `salsa_test.json` |
| SNaC | [🔗](https://github.com/tagoyal/snac) | [**thresh.tools/snac**](https://thresh.tools/snac) | `SNaC_data.json` |
| arXivEdits | [🔗](https://github.com/chaojiang06/arXivEdits) | [**thresh.tools/arxivedits**](https://thresh.tools/arxivedits) | `test.json` |
| Wu et al., 2023 | [🔗](https://github.com/allenai/FineGrainedRLHF) | [**thresh.tools/fg-rlhf**](https://thresh.tools/fg-rlhf) | `dev_feedback.json` |
| Da San Martino et al., 2019 | [🔗](https://propaganda.qcri.org/) | [**thresh.tools/propaganda**](https://thresh.tools/propaganda) | `test/article<X>.labels.tsv` |

We do not create dataloaders for the following interfaces:

| interface | reason |
|:---: | :-- |
| MultiPIT | This is an inspection interface, examples are taken from Table 7 of the [**MultiPIT paper**](https://aclanthology.org/2022.emnlp-main.631). |
| CWZCC | The example is taken from App. B of the [**CWZCC paper**](https://aclanthology.org/2020.lrec-1.327). Full dataset is not publically available due to copyright and privacy concerns. |
| ERRANT | Our example data is taken from the annotations from the [**W&I+LOCNESS corpus**]() collected by [**Bryant et al., 2019**](https://aclanthology.org/W19-4406/) from original exerpts from [**Yannakoudakis et al., 2018**](https://www.tandfonline.com/doi/abs/10.1080/08957347.2018.1464447) and [**Granger, 1998**](https://www.learnercorpusassociation.org/resources/tools/locness-corpus/). The dataset was released as part of the [**Building Educational Applications 2019 Shared Task**](https://www.cl.cam.ac.uk/research/nl/bea2019st/#data). |

## Contributing

<a id="local"></a>

### Set Up `thresh.tools` Locally
Clone this repo: 
```sh
git clone https://github.com/davidheineman/thresh.git
```

Set up Vue: 
```sh
npm install
npm run dev     # To run a dev environment
npm run build   # To build a prod environment in ./build
npm run deploy  # Push to gh-pages
```

Deployment will create a `gh-pages` branch. You will need to go into GitHub Pages settings and set the source branch to `gh-pages`.

### Submit a New Typology
You do *not* need to do this if you want to use your interface (please see [**Deploy an Interface**](#deploy)). This will add your interface to the `thresh.tools` homepage!

<div align="left">
    <img src="./public/img/hosted-interface.png" width="300px" />
</div>

To make your interface available in the `thresh.tools` builder, please clone this repo and submit a pull request with the following:

1. Add your typology YML file to [**public/templates/**](./public/templates/).
2. Add your demo data JSON file to [**public/data/**](./public/data/). We encourage authors to submit a sample of 50 examples for their full dataset, but this is not required.
3. Modify [**src/main.js**](./src/main.js) to link to your dataset, by adding a line to `templates`:

    ```js
    const templates = [
        { name: "SALSA", path: "salsa", task: "Simplification", hosted: true },
        { name: "Scarecrow", path: "scarecrow", task: "Open-ended Generation", hosted: true },
        ...
        { name: "<display_name>", path: "<your_interface>", task: "<your_task>", hosted: true }
    ]
    ```
    In this case `<your_task>` will correspond to the task you are grouped with. *Note: You can preview your changes by setting up [**thresh.tools locally**](#local)!*
4. Submit a [**pull request**](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request) with your changes! Then we will merge with the `thresh.tools` main branch. Please reach out if you have any questions.

<a id="language_contribute"></a>

### Add Language Support
Multi-lingual deployment is core to `thresh.tools`, and we are actively working to add support for more languages. If you would like to add support for a new language (or revise our existing support), our language templates are located in [**public/lang/**](./public/lang/).
- To add support for a new language, simply create a new `.yml` using the structure of an [**existing language template**](./public/lang/en.yml).
- To revise an existing template, simply make changes within the template.

When you are finished, please submit a [**pull request**](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request) with your changes.

### Set Up the `thresh` Python Library
Clone this repo: 
```sh
git clone https://github.com/davidheineman/thresh.git
cd data_tools
```

Make any changes to the library and push to PyPi:
```sh
rm -r dist 
python -m build
python -m twine upload --repository pypi dist/*
```

## Cite `thresh.tools`
If you find our library helpful, please consider citing [**our work**](https://arxiv.org/abs/2308.06953):
```
@article{heineman2023thresh,
  title={Thresh: A Unified, Customizable and Deployable Platform for Fine-Grained Text Evaluation},
  author={Heineman, David and Dou, Yao and and Xu, Wei},
  journal={arXiv preprint arXiv:2308.06953},
  year={2023}
}
```

## Subtitle Translation Evaluation

The task compares five subtitle systems (`qwen27b`, `gemma31b`, `cohere`, `gpt`,
`translategemma27b`) on **50 selected Chinese-source clips per language**, in Arabic,
English, Spanish, Hindi, Georgian, Russian, Turkish, and Vietnamese. English and Vietnamese
also include a human-reference candidate (A–F). Turkish shows A–E when all systems
responded and A–D when one response is missing. The remaining systems keep their
relative order. Each batch contains 400 clip/language records. Batch 1 has 2,096
available videos (247 Turkish) and Batch 2 has 2,097 (249 Turkish).

Open [Subtitle Batch 1](https://guochry.github.io/translation_agent/?i=templates/demo/subtitle_multilingual.yml&d=data/demo/subtitle_multilingual.json)
or [Subtitle Batch 2](https://guochry.github.io/translation_agent/?i=templates/demo/subtitle_multilingual_batch2.yml&d=data/demo/subtitle_multilingual_batch2.json).
For local preview, run `npm run dev -- --host 0.0.0.0`, then open
`http://localhost:5173/?i=templates/demo/subtitle_multilingual.yml&d=data/demo/subtitle_multilingual.json`.

For a 15–20 minute calibration, have each language group independently rate
3–5 shared clips before comparing their scores and span marks. Use these examples
to discuss the rubric:

| Example | Expected judgment |
| --- | --- |
| The source says “I helped her,” but the subtitle says “She helped me.” | Fidelity below 60. Mark the reversed roles and give partial credit for meaning that survives. |
| An idiom meaning “be very careful” is translated as literally tapping a bridge. | Mark the lost idiomatic meaning. Reward a creative equivalent when it works in the full sentence. |
| A greeting is slightly formal but conveys the intended meaning in the scene. | Fidelity can pass at 60 or higher. Discuss whether the register needs correction or is a preference. |
| An accurate subtitle disappears before viewers can comfortably finish reading it. | Fidelity can be high while presentation falls below 60. |

Discuss any pass/fail split, opposing span labels, or candidate preference reversal.
Check the scene and dialogue before settling on a judgment. Then rate a fresh
shared set independently to check whether agreement improves. Finish candidate
ratings before writing optional post-edits. To measure whether post-edits improve
on the original candidates, render them and have another annotator compare them
under the same rubric with their origin hidden.

A minimum of **10 Chinese ideographs** per source is required (spaces and punctuation
do not count). The eligible clips are ranked by source text length, excluding
whitespace, and divided into three groups. With seed `20261119`, it randomly picks
16 short, 24 medium, and 40 long clips, then sorts the selected IDs by their actual
movie clip timestamps. Only the **first 50 clips in that ordered 80-clip sample**
are retained for annotation; this does not redraw a new random sample. The same
50 clips and order apply to every language; all
candidates for each selected clip are retained. The seed, length ranges, and
selected IDs are recorded in `public/data/demo/subtitle_multilingual_sample.report.json`.

Batch 2 samples 50 clips from the eligible pool after excluding the 50 published
in Batch 1. It uses seed `20261203` and the same source length weighting and movie
order. Its clip IDs are recorded in `public/data/demo/subtitle_multilingual_batch2.report.json`.

The complete 177-clip pool is kept outside the published website at
`data_tools/datasets/subtitle_multilingual_pool.json`. To refresh and resample:

```bash
python data_tools/prepare_subtitle_evaluation.py
python data_tools/prepare_subtitle_evaluation.py --append-turkish --runs /nethome/gguo37/subtitle_agent_turkish_20261218/runs
python data_tools/sample_subtitle_evaluation.py --count 80 --seed 20261119 --retain-first 50
python data_tools/sample_subtitle_evaluation.py --batch2
```

Preparation refreshes the pool, not the published selection; sampling writes the
50-clip annotation JSON. Resampling uses no inference calls or video copies.
The selection retains source IDs, candidate assignments, movie timestamps,
annotations, and post-edit provenance. `clip_index` is the position in the
50-clip selection; `metadata.movie_order_index` retains its position in the full
177-clip timeline. Q/E stops at the selection boundaries.

The Human reference panel on the left shows English references. Vietnamese tasks
show both Vietnamese and English references, with Vietnamese first. English
dialogue context follows the references. Chinese source text appears in
each subtitle's annotation card. The selected rendered video occupies the center.
The right panel contains Chinese source, its translation, Strength/Error
highlighting, and one **Fidelity / Presentation** score pair.
The optional **Flag a problem** control saves a category and short note per
candidate in `annotation_issue` in the annotation JSON. It supports omissions,
unclear source meaning, and other issues.
There are no separate clip scores or numbered heading for a single subtitle.
A separate playback bar below the video
provides play/pause, replay, seeking, time, volume, mute, and fullscreen. Fullscreen
also keeps the controls beneath the video, leaving the image and subtitles clear.
Each selected video automatically plays once, with no looping; scoring edits do
not restart it. Sound is on by default. If the browser blocks autoplay with sound,
the video waits for a Play click instead of automatically muting. Audio preferences carry across clips and candidates during the
session. Press **A** / **D**
for the previous / next candidate, wrapping at the ends. Press **Q** / **E**
for the previous / next video, stopping at the first and last clip. Video
navigation selects Translation A, matching the navigation buttons. Shortcuts
pause while entering scores.

Each clip/language has one optional **Post-edit** section below the video and
rating workspace, shared across all candidates. Annotators can combine strengths
and fix errors to write an improved reference translation. An expandable comparison
shows all candidate texts; **Use as starting draft** copies a candidate only while
the draft is empty, protecting an existing edit from replacement. Post-edits are
stored in the record's `post_edit` string, retained across navigation and language
switches, and included in download/upload. `post_edit_origin` records the starting
candidate as `{type: "candidate", candidate_id: "…", candidate_label: "Translation C"}`.
Direct typing/pasting into an empty draft records `{type: "manual"}` (no tracked
candidate start). Editing a candidate-based draft retains its original starting
point; clearing or resetting the draft clears the origin. Legacy nonempty drafts
without provenance are marked `{type: "unknown"}`, rather than guessing their
source. Candidate IDs/labels are validated on upload, and model identities stay
out of the annotation interface. Empty drafts in older exports are
supported. Post-editing does not affect rating completion counts. **Reset clip**
clears its draft along with its scores and highlights.

A collapsible Google Translate helper stays fixed at the bottom left. Open it,
paste text or choose **Use Chinese source**, then open Google Translate in a new
tab. Source/target selectors support the task languages; the target defaults to
the selected annotation language. The helper starts collapsed to keep scoring
controls clear. Its scratch text is separate from annotation exports, and
navigation shortcuts pause while typing in the helper. No translation API or
credentials are required.

**Fidelity** measures meaning, accuracy, completeness, linguistic style, tone, and
naturalness, including how well the translation fits the dialogue, action, and
situation in the video clip. **Presentation** measures comfortable reading during
playback: text length, reading time, line breaks, and natural speech flow.
Scores use 0–100 in steps of 5,
with 60 acceptable/pass. Choose Strength or Error before highlighting translated
words; acceptable wording stays unmarked. Cue times and text come directly from
SRT outputs. The current runs contain one subtitle cue per clip.
Human references support understanding of the general meaning and may contain
errors; the instructions point annotators to the Google Translate helper for
another interpretation when something seems odd.

Download saves all languages and candidates. Upload validates source, model IDs,
video version, timing, scores, and spans, and restores annotations onto canonical
content. Earlier exports from the same renders still restore subtitle ratings;
obsolete clip scores are discarded. Reset clears the current clip/language's
subtitle score pairs and highlights. A candidate is fully rated when both
subtitle scores are filled; a clip is complete once every available candidate is
rated. Missing candidates need no ratings. Download before closing and upload the
file to resume.

### Prepare and host subtitle media

```bash
python data_tools/prepare_subtitle_evaluation.py
```

Human-reference videos come from `runs/human_reference/en/` and
`runs/human_reference/vi/`. Their state provenance and rendered SRT text must match
the original dataset's `en` / `vi` reference field. No new translations are generated.
To add Spanish to a pool that only contains the original six languages, run
`python data_tools/prepare_subtitle_evaluation.py --append-spanish` and regenerate
both batches with the commands above. The Turkish step takes a separate runs
directory and accepts both original and recovered responses. It skips missing or
blank responses and checks the translated text against the rendered SRT.

This reads the existing run states, translated SRTs, and source dataset without
inference calls. It writes `data_tools/datasets/subtitle_multilingual_pool.json` and makes
ignored local video symlinks under `evaluation_assets/subtitle_evaluation/`.
Rendered videos are unchanged; no re-encoding or extra copies are needed for local
use. Vite serves videos with HTTP byte-range support for playback and seeking.
Use `--media-mode copy --media-dir /path/to/staging` to prepare real files instead
of symlinks for another machine or host. Use `--runs` and `--dataset` for a different
input location. Defaults point to the subtitle agent's `runs` folder and
`data/final/processed/monkey_king.json` in the shared project.

Dialogue context uses the existing **English reference subtitles** from the original
dataset's `data/monkey_king/subtitle_records.json`, not generated translations.
The packager matches each clip by source record ID and chronological position,
checks every neighboring Chinese context line, and attaches its paired English
reference in `context_before_en` / `context_after_en`. Use `--context-source` for
another subtitle-records file. Original Chinese context is retained in the JSON;
older annotation downloads still import, with English context supplied by the
current canonical dataset.

Hosted videos total approximately **11.49 GB**, including originals.
Only Turkish videos used by the two published batches are hosted. They are excluded
from Git and the Pages artifact, and hosted in the public
[Hugging Face media dataset](https://huggingface.co/datasets/geyang627/subtitle-translation-evaluation).
To upload or resume after preparing the media, with a configured Hugging Face login:

```bash
python data_tools/upload_subtitle_media.py --repo-id geyang627/subtitle-translation-evaluation
```

The uploader verifies remote file hashes and resumes in batches of 250 videos to
reduce API requests; temporary rate limits are retried automatically. Use
`--language es` to limit an upload to Spanish, or add `--verify-only` to check
public video hashes without uploading. Configure `subtitle_media_base`
in both subtitle templates to the dataset's
`https://huggingface.co/datasets/OWNER/REPO/resolve/REVISION/` URL; the relative
`original/` and model/language paths are retained. The current template pins a media
revision so subsequent uploads cannot change videos during annotation. The app does not need a token
for public playback. Never put Hugging Face credentials in the template or JSON.
Push app/config/data changes to the `deploy` remote's `main` branch to trigger the
existing GitHub Pages workflow.

Validation:

```bash
python -m unittest discover -s data_tools/tests -v
node --experimental-default-type=module --test data_tools/tests/test_subtitle_evaluation.mjs
npm run build
```

### Multilingual book translation evaluation

[Open the book evaluation](https://guochry.github.io/translation_agent/?i=templates/demo/book_multilingual.yml&d=data/demo/book_multilingual.json).
The task compares five baseline systems on the same 20 English Aesop fables in Arabic,
Spanish, Hindi, Georgian, Russian, Turkish, Vietnamese, and Simplified Chinese. Simplified Chinese
also includes the dataset's existing reference as a sixth anonymous candidate.
The English source stays beside the selected translation. Rate fidelity, mark
strengths and errors, flag issues, and optionally write a post-edit. A/D switch
translations and Q/E switch fables.

Regenerate the dataset with `python data_tools/prepare_book_evaluation.py`.
The script samples 20 of 197 fables with seed `20261125` and displays them in
source order. It reads model outputs from `runs/unwrapped`, checks the source
dataset hash, and joins outputs by their original story index. It retains
missing outputs as unavailable and keeps the model order for each story
across languages.

### Multilingual game dialogue evaluation

[Open the game dialogue evaluation](https://guochry.github.io/translation_agent/?i=templates/demo/game_dialogue_multilingual.yml&d=data/demo/game_dialogue_multilingual.json).
The task uses the same 50 English Wesnoth dialogue screenshots across Arabic,
Spanish, Hindi, Georgian, Russian, Turkish, Vietnamese, and Simplified Chinese. Annotators
compare five anonymous translations per screenshot using Fidelity and text spans.
A/D switch translations and Q/E switch screenshots.

Regenerate with `python data_tools/prepare_game_evaluation.py --turkish-runs ~/gaming_agent_turkish/runs` (requires Pillow).
This matches dialogue runs to the original screenshot index using the index
checksum and record IDs, then samples complete, single-screenshot dialogue
records with seed `20261210`. The original screenshots are converted to WebP
at their original dimensions and served from the site.
