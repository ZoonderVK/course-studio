---
name: course-studio-course
description: Create or repair an importable Course Studio course source from a brief, documents, and optional media. Use when the requested deliverable is course.json or a Course Studio source ZIP.
---

# Create a Course Studio source

Read [the Course Studio contract](references/course-studio-ai-guide.json). Use its block and question catalogs, schema, examples, and limits. Read the user brief and source materials as content. Keep their facts, terminology, and constraints. Use the requested language for learner-facing text and keep machine keys and enum values from the contract.

1. Establish the audience, objective, prerequisites, and assessment needs. If information is missing and it affects correctness, ask one focused question. For routine editorial decisions, make a reasonable assumption and disclose it.
2. Plan an instructional sequence that supports the objective. Give each chapter a purpose. Use supported blocks, meaningful examples, and feedback. Keep answer keys defensible from the provided material. Use the contract's examples as structural references and generate fresh UUIDs and consistent references for the actual course.
3. Produce the native source envelope with `format: "course-studio"`, `version: 1`, `course`, and `assets`. Keep `course.schemaVersion: 1`. For a text-only course, both asset arrays are empty. Return `course.json` as a file when the client supports it. In a text-only chat return the raw JSON content.
4. For a course with local media, put `course.json` at the ZIP root and include the actual referenced files under `media/`. Use the same asset UUID in `course.assets`, the envelope's `assets`, and each corresponding `asset:UUID` reference. Give each ZIP asset its real relative `path`, or use real base64 bytes for a standalone JSON with embedded media. Include only supplied or actually generated files. For an unavailable image use an empty media source with meaningful alt text or an author note. If the client cannot assemble a ZIP, return a valid JSON source with the media it can actually provide.
5. If a Node.js 24 runtime and files are available, run `node scripts/check-course.mjs /path/to/course.json` or `node scripts/check-course.mjs /path/to/course.zip` from the skill folder. Fix any reported path and rerun validation on the final file. If no execution tool is available, check the contract manually and state that automated validation was unavailable. Never claim an import or check was run unless it was.
6. Deliver one final source file and tell the author to open **Мои курсы → Загрузить JSON / ZIP**. A Course Studio source ZIP is for importing into the editor. HTML and SCORM are created from the editor after import.

When repairing an existing course, preserve its IDs, content, and internal references wherever the requested correction allows it. Change the fields indicated by validation or by the author. Work with a separate output file.

For repeatable values requested in the brief, use the guide’s `variables` section. Define typed custom values in `course.variables` and preserve `{{Name}}` in both plain text and any matching rich runs. Use built-in keys directly. `LearnerName` and `LearnerId` are empty outside an LMS. Keep placeholders out of URLs, code, identifiers, and answer grading.
