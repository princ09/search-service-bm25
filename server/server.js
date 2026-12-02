import http from 'node:http';
import { SearchIndex } from '../docs/search.js';
import { DOCS } from '../docs/data.js';
export const idx = new SearchIndex(); DOCS.forEach(d => idx.add(d));
export const server = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); const j = (c, o) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/search') return j(200, idx.search(u.searchParams.get('q') || '', { facets: ['category'], filter: u.searchParams.get('category') ? { category: u.searchParams.get('category') } : {} }));
  j(404, { error: 'not found' }); });
if (process.argv[1].endsWith('server.js')) server.listen(process.env.PORT || 3000);
