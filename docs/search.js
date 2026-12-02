// Search engine: inverted index, BM25 ranking, field boosts, fuzzy (Levenshtein) matching, prefix search, facets, highlighting.
const STOP = new Set('a an the and or of to in is are for on with'.split(' '));
export const tokenize = (s) => (String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(t => !STOP.has(t));
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let rowMin = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); rowMin = Math.min(rowMin, cur[j]); } if (rowMin > max) return max + 1; prev = cur; }
  return prev[b.length];
}
export class SearchIndex {
  constructor({ fields = { title: 2, body: 1 }, k1 = 1.2, b = 0.75 } = {}) { this.fields = fields; this.k1 = k1; this.b = b; this.docs = new Map(); this.inv = new Map(); this.len = new Map(); this.totalLen = 0; }
  add(doc) { if (this.docs.has(doc.id)) this.remove(doc.id); this.docs.set(doc.id, doc); let L = 0;
    for (const [f, w] of Object.entries(this.fields)) for (const t of tokenize(doc[f] || '')) { L++; let m = this.inv.get(t); if (!m) this.inv.set(t, m = new Map()); const e = m.get(doc.id) || {}; e[f] = (e[f] || 0) + 1; m.set(doc.id, e); }
    this.len.set(doc.id, L); this.totalLen += L; }
  remove(id) { if (!this.docs.has(id)) return false; this.totalLen -= this.len.get(id); this.len.delete(id); this.docs.delete(id); for (const [t, m] of this.inv) { m.delete(id); if (!m.size) this.inv.delete(t); } return true; }
  _expand(term, fuzzy) { const out = new Map([[term, 1]]); if (!this.inv.size) return out;
    for (const t of this.inv.keys()) { if (t === term) continue; if (term.length >= 3 && t.startsWith(term)) out.set(t, 0.7); else if (fuzzy && term.length >= 4 && editDistance(term, t, term.length > 7 ? 2 : 1) <= (term.length > 7 ? 2 : 1)) out.set(t, 0.5); } return out; }
  search(q, { fuzzy = true, filter = {}, limit = 10, facets = [] } = {}) {
    const N = this.docs.size, avg = this.totalLen / (N || 1), scores = new Map(), terms = tokenize(q);
    for (const term of terms) for (const [t, wt] of this._expand(term, fuzzy)) { const m = this.inv.get(t); if (!m) continue; const idf = Math.log(1 + (N - m.size + 0.5) / (m.size + 0.5));
      for (const [id, e] of m) { let tf = 0; for (const [f, c] of Object.entries(e)) tf += c * this.fields[f]; const norm = tf * (this.k1 + 1) / (tf + this.k1 * (1 - this.b + this.b * this.len.get(id) / avg)); scores.set(id, (scores.get(id) || 0) + idf * norm * wt); } }
    let hits = [...scores].map(([id, score]) => ({ id, score, doc: this.docs.get(id) })).filter(h => Object.entries(filter).every(([k, v]) => h.doc[k] === v));
    hits.sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
    const fc = {}; for (const f of facets) { fc[f] = {}; for (const h of hits) { const v = h.doc[f]; if (v !== undefined) fc[f][v] = (fc[f][v] || 0) + 1; } }
    return { total: hits.length, hits: hits.slice(0, limit).map(h => ({ ...h, snippet: highlight(h.doc.body || '', terms) })), facets: fc };
  }
}
export function highlight(text, terms) { const re = new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'); if (!terms.length) return text.slice(0, 120); const i = text.search(re); const s = text.slice(Math.max(0, i - 40), Math.max(0, i) + 100); return s.replace(re, '<mark>$1</mark>'); }
