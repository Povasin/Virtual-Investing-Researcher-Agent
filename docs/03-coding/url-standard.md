# VIRA URL standard

Status: adopted for the React web application. API contracts are versioned separately and are not changed by this migration.

## Rules

- Use normal navigable URLs and anchor elements (`a[href]`), not hash-based routing. Use the History API for SPA navigation and browser back/forward.
- Application path segments use lowercase ASCII (`a-z`, `0-9`), meaningful English names, and hyphens between words. Do not use Cyrillic, spaces, underscores, or opaque internal IDs when a stable readable identifier exists.
- All page paths end in `/`. Files use lowercase names with hyphens and their normal extensions. Avoid `index.html` in shared page links.
- Resource identifiers belong in the path. Stable instrument slugs are stored in `src/model.ts`, not derived from translated UI names.
- Optional view parameters are query strings (`key=value&key=value`). Use fixed parameter order, allowlisted values and omit defaults. Do not put credentials, account identifiers, or user input in URL parameters.
- A valid direct URL must work after reload and without prior client navigation. Missing resource paths must return HTTP 404; don't serve the portfolio as the response to an unknown path.
- Generate internal page links via `appHref(route)` (`src/navigation.ts`) and `routePath(route)` (`src/model.ts`). Never construct a hash path by hand.

## Routes

| Page | Canonical examples |
| --- | --- |
| Portfolio | `/portfolio/`, `/portfolio/?days=7` |
| Instrument | `/instruments/svtx/`, `/instruments/city-finance-01/?tab=book` |
| Compare | `/compare/`, `/compare/?mode=review&days=7&purpose=risk` |
| Scenario report | `/reports/add/`, `/reports/reduce/?purpose=risk` |
| Assistant | `/assistant/` |
| Lab | `/lab/` |
| Feed | `/feed/` |
| Trailer | `/vira-trailer.mp4` |

Allowed view parameters: `mode=review` (default: top-up), `days=1|7|21|63|126` (default: 21), `tab=history|scenarios|book` on instrument cards (default: history), and `purpose=risk` on comparisons and reports (default: ordinary comparison). Report options are restricted to valid scenario combinations.

`/` and old hash bookmarks are normalized via `history.replaceState`; new in-app navigation uses `history.pushState`. The old fragment parser exists only for migration. UI filters, temporary inputs and personal state that do not identify a shareable view stay out of URLs.

## Deployment

- Vite builds with an absolute deployment base (`/` locally and in Docker). `VIRA_BASE_PATH` overrides it for subdirectory hosting. GitHub Pages uses the existing repository prefix, which is not an application route segment.
- `apps/web/scripts/generate-route-pages.mjs` generates directory entry points for the finite demo routes. This permits clean links on GitHub Pages without a 404 redirect trick. When adding a route, update the route manifest and tests. Dynamic production resources will require a routing-aware server.
- Python and Nginx serve known page directory entry points and return 404 on missing paths. The old trailer URL permanently redirects on local Python/Nginx; GitHub Pages has no configurable server redirects. Use the new media URL in all links.
- SEO indexing is a separate concern: the application is a login-gated demo, not a public index of financial instruments. Clean links alone do not ensure indexing.

## References

- Google Search Central: [URL structure best practices](https://developers.google.com/search/docs/crawling-indexing/url-structure)
- Google Search Central: [JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- Google Search Central: [Link best practices](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)

ASCII-only and trailing slashes are VIRA conventions, not universal Google requirements.
