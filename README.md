# Search Service (BM25)

A small full-text search engine written from scratch: inverted index, BM25 ranking with field boosts, typo tolerance via edit distance, prefix matching, filters, facets and snippet highlighting.

**Live demo:** https://princ09.github.io/search-service-bm25/

```bash
npm test
npm start   # GET /search?q=kubernets&category=devops
```

## Honest limits
- In-memory index over 18 sample articles. No persistence, no sharding, no stemming or synonyms.
- Fuzzy expansion scans the whole vocabulary, fine for thousands of terms, not millions (real engines use an FST or n-gram index).
- This is not Elasticsearch; it shows how BM25 and fuzzy matching work. For semantic search see the sibling project `insurance-rag-chatbot`, which uses multilingual embeddings.
