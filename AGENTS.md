# Course Studio — coding agent instructions

Read README.md, docs/ARCHITECTURE.md, docs/DEVELOPMENT.md. For storage/deploy changes read CONFIGURATION and OPERATIONS. Autonomous Node24+SQLite+browser ES modules; not original Cloudflare/Vinext hosting. Imports/builds must work without a parent repository.

- Use Node24, npm ci, npm run build, npm run check, npm test. No production secrets/data needed. Never commit .env/data/backups/releases/node_modules or user courses. New installation is empty.
- Rebuild after reader/model/CSS changes; editing source alone does not update SCORM. Regenerate schema and AI guide for format changes. Rerun tests after cleanup/import removal.
- Preserve JSON compatibility, UUID links, nested parts, linked/pinned questions, entry credits, progress and resume. Use shared model validation for frontend/backend.
- Store media on disk, stream upload/download/ZIP and enforce env limits. Do not reintroduce BLOB storage, fetch-all video Blob caches, whole-library buffers or zipSync server export. Preserve access checks and Range/HEAD.
- SQLite migrations append-only, transactional, reject downgrades; one process per database. Back up before updates, never reset user data to pass tests.
- Keep Origin/CSRF/session permissions, optimistic revisions, download capabilities, safe archive paths and sandbox isolation. Do not log passwords/tokens or expose storage folders.
- Russian UI, mobile controls, rich text and nested content remain usable. Do not put implementation details in user-facing flows.
- SCORM completion and success are separate; finalize on explicit course finish, not immediately after final test. Test seven question types, scores/statuses and resume; no universal-LMS/ADL-certification claims.
- Work in branches/PRs, update version/lockfile and CHANGELOG for release. Deployment is separate. Report unavailable Windows/Docker/browser/real-LMS verification honestly.
