## Compact Instructions
When compressing, preserve in priority order:
1. Architecture decisions and their rationale
2. Current task and sub-tasks
3. Constraints and prohibitions
4. File structure conventions

## Source of truth
- **This repo is the only source for kitt.ai.kr.** Edit the static HTML here and push to `main`; Vercel auto-deploys.
- `kitt-ai-com/kitthome` (the old Eleventy source) is archived and stale since 2026-06-22. Never build it and copy its output over this repo — that would wipe FAQ/legal pages, tracking, SEO/AEO work and the products revamp.
- `/assets/*` is served with a one-year immutable cache: when changing a CSS file bump its `?v=` query in every page that links it; when changing an image, ship it under a new filename.
- Product names on the site: GrowKitt · WorkKitt · ScopeKitt · ECKitt · RankKitt · SellKitt (prefix + "Kitt", no space). Korean names only in JSON-LD `alternateName` / meta keywords. URLs and ids stay lowercase.
