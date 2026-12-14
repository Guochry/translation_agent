const normalized = text => (text || '').replace(/\s+/g, '');

export function mangaPostEditRows(hit) {
    const rows = (hit.reference_texts_ja || []).map((source, index) => ({
        id: `reference-${index}`, source, options: [],
    })).filter(row => normalized(row.source));
    const exact = new Map();
    for (const candidate of hit.candidates) {
        for (const region of candidate.translation_regions || []) {
            if (region.source_alignment === 'exact_annotation' && normalized(region.source))
                exact.set(region.id, region.source);
        }
    }
    const exactRows = new Map();
    for (const [id, source] of exact) {
        const matches = rows.filter(row => normalized(row.source) === normalized(source));
        const unique = [...exact.values()].filter(text => normalized(text) === normalized(source)).length === 1;
        const row = matches.length === 1 && unique ? matches[0] : { id: `region-${id}`, source, options: [] };
        exactRows.set(id, row);
    }
    for (const row of exactRows.values()) if (!rows.includes(row)) rows.push(row);
    for (const [index, candidate] of hit.candidates.entries()) {
        if (candidate.available === false) continue;
        const matches = new Map();
        for (const region of candidate.translation_regions || []) {
            if (!region.target?.trim()) continue;
            let row = region.source_alignment === 'exact_annotation' ? exactRows.get(region.id) : null;
            const indices = region.source_reference_indices;
            if (region.source_alignment === 'matched' && !region.uncertain && indices?.length === 1) {
                row = rows.find(item => item.id === `reference-${indices[0]}`
                    && normalized(item.source) === normalized(region.source));
            }
            if (!row) continue;
            const options = matches.get(row) || [];
            options.push({
                text: region.target, candidate_id: candidate.id, region_id: region.id,
                candidate_label: `Translation ${String.fromCharCode(65 + index)}`,
            });
            matches.set(row, options);
        }
        for (const [row, options] of matches) if (options.length === 1) row.options.push(options[0]);
    }
    return rows;
}

export function mangaPostEditOrigin(option) {
    const { candidate_id, candidate_label, region_id } = option;
    return { candidate_id, candidate_label, region_id };
}

export function mangaPostEditDraft(rows, saved) {
    if (!Array.isArray(saved)) throw new Error('Region post-edits must be a list.');
    const byId = new Map();
    const seen = new Set();
    for (const entry of saved) {
        const row = rows.find(r => r.id === entry?.source_id);
        if (!row || seen.has(row.id) || typeof entry.text !== 'string')
            throw new Error('Invalid or duplicate post-edit region.');
        seen.add(row.id);
        const option = entry.origin == null ? null : row.options.find(o =>
            o.candidate_id === entry.origin.candidate_id && o.region_id === entry.origin.region_id);
        if (entry.origin != null && !option) throw new Error('A post-edit starting line does not match this region.');
        if (entry.text.trim()) byId.set(row.id, {
            source_id: row.id, text: entry.text, origin: option ? mangaPostEditOrigin(option) : null,
        });
    }
    const post_edit_regions = rows.flatMap(row => byId.has(row.id) ? [byId.get(row.id)] : []);
    return { post_edit_regions, post_edit: post_edit_regions.map(entry => entry.text).join('\n'), post_edit_origin: null };
}
