# AREA Quote Library

This directory holds the curated public-domain and proverbial literary quotes displayed by the interactive Quote Book on the AREA Home page.

## File Structure
- `en.json`: English quotes array
- `ar.json`: Arabic quotes array

Both files are lazy-loaded via `src/data/quotes.ts` so initial page paint stays fast.

## Item Schema
Each entry must follow this JSON shape:

```json
{
  "id": "en-001",
  "text": "Reading maketh a full man; conference a ready man; and writing an exact man.",
  "author": "Francis Bacon",
  "work": "Essays: Of Studies",
  "lang": "en",
  "source": "Public domain (1625)",
  "verified": true
}
```

| Field | Required | Rules |
| --- | --- | --- |
| `id` | Yes | Unique across all quote files (e.g., `en-001`, `ar-001`). |
| `text` | Yes | Non-empty string, **<= 200 characters**, ideally 1–2 sentences on books, reading, knowledge, writing, learning, curiosity, libraries, or imagination. No duplicate texts. |
| `author` | Yes | Historical public-domain author, or `"Proverb"` / `"مثل عربي"` / `"مأثور عربي"`. |
| `work` | Yes | Specific work title, `"Proverb"`, or `"Attributed"`. |
| `lang` | Yes | `"en"` or `"ar"`. |
| `source` | Optional | Public-domain note or license citation. |
| `verified` | Yes | Boolean (`true` when directly verified against the named work or established proverb; `false` when traditional or uncertain attribution—UI renders `(attributed)` after the author). |

## Content & Attribution Rules
1. **Public domain only**: No modern/living authors or copyrighted material unless an explicit open license is documented in `source`.
2. **No fabrication**: Never invent a quote, author, or work title.
3. **Honest attribution**: Set `"verified": false` whenever attribution is traditional or uncertain. If unsure, omit the entry.

## Validation
Run the validator from `frontend/`:

```bash
npm run validate:quotes
```

The command fails on missing required fields, non-boolean `verified`, duplicate IDs, duplicate texts, quotes exceeding 200 characters, or unknown languages.
