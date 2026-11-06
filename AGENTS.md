# Course Studio — coding agent instructions

Read README.md, docs/ARCHITECTURE.md, docs/DEVELOPMENT.md. For storage/deploy changes read CONFIGURATION, MYSQL_MIGRATION and OPERATIONS. Autonomous Node24+MySQL+browser ES modules; not original Cloudflare/Vinext hosting. Imports/builds must work without a parent repository.

- Use Node24, MySQL 9.7 LTS (also test 8.4 LTS), npm ci, npm run build, npm run check, npm test. Integration tests require TEST_MYSQL_URL for a dedicated disposable MySQL server with database create/drop privileges, never production credentials. Never commit .env/data/backups/releases/node_modules or user courses. New installation is empty.
- MySQL is the only running application database. node:sqlite and the unchanged historical SQLite migrations are only for safe legacy import, old backups and compatibility tests. Never automatically fall back to SQLite or hide existing SQLite behind an empty MySQL library.
- Rebuild after reader/model/CSS changes; editing source alone does not update SCORM. Regenerate schema and AI guide for format changes. Rerun tests after cleanup/import removal. The bundled MySQL driver and licenses are generated, not hand edited.
- Preserve JSON compatibility, UUID links, nested parts, linked/pinned questions, entry credits, progress and resume. Use shared model validation for frontend/backend.
- Store media on disk, stream upload/download/ZIP and enforce env limits. Do not reintroduce BLOB storage, fetch-all video Blob caches, whole-library buffers or zipSync server export. Preserve access checks and Range/HEAD.
- MySQL schema migrations append-only and restartable (DDL implicitly commits); reject downgrades. Use InnoDB transactions, await every mutation, keep optimistic revisions and row locks for dependent changes. Hold the database writer lease; shared media still require one application process per database. Back up before updates, never reset user data to pass tests.
- SQLite-to-MySQL migration requires a stopped source, verified snapshot/media and an empty destination. Preserve source files and raw JSON/IDs; verify table counts and hashes before commit. Backup/restore and GC coordinate through database maintenance leases.
- Keep Origin/CSRF/session permissions, download capabilities, safe archive paths and sandbox isolation. Do not log passwords/tokens/SQL document values or expose storage folders. Verify TLS for remote MySQL.
- Russian UI, mobile controls, rich text and nested content remain usable. Do not put implementation details in user-facing flows.
- SCORM completion and success are separate; finalize on explicit course finish, not immediately after final test. Test seven question types, scores/statuses and resume; no universal-LMS/ADL-certification claims.
- Work in branches/PRs, update version/lockfile and CHANGELOG for release. Deployment is separate. Report unavailable Windows/Docker/browser/real-LMS verification honestly.
