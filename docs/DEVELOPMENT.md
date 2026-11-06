# Разработка и выпуски

Node24.x, npm, Git, MySQL 9.7 LTS или 8.4 LTS. npm ci → npm run build → npm run check → npm test. npm run init создаёт dev .env, npm run dev запускает сервер. npm run dev -- --host 0.0.0.0 --port 4173 — для port forwarding среды; не публиковать dev без необходимости. Использовать отдельные тестовые данные. TEST_MYSQL_URL должен указывать на выделенный одноразовый MySQL с CREATE/DROP DATABASE; тесты создают случайные studio_test_* и удаляют только их. Настройки production/.env тесты не используют.

```sh
# Пример только для отдельного локального тестового сервера:
TEST_MYSQL_URL=mysql://root:TEST_PASSWORD@127.0.0.1:3306 npm test
```

Без TEST_MYSQL_URL интеграционные тесты явно откажут, а не переключатся на SQLite. На Windows CI scripts/test-windows-mysql.mjs поднимает отдельный disposable MySQL. TEST_MYSQL_BIN включает дополнительную проверку управляемой локальной базы/переноса/перезапуска.

Исходники редактора в public. Но HTML/SCORM использует собранный public/package-runtime.js: после reader/model/CSS изменений обязателен npm run build. Он обновляет runtime/sandbox и AI guide/validator/examples. src/domain/package-resources.js читает только локальные public runtime/styles/textures/scorm-schemas. Не требует родительского репозитория. Генерируемые файлы не править вручную.

При изменении формата: node scripts/generate-schema.mjs, npm run build, проверка старых исходников. JSON version=1 менять только с планом миграции. Новые MySQL миграции добавлять в mysql-schema.js, старые не переписывать. DDL auto-commit: шаг должен переживать повтор после сбоя. Исторические SQLite migrations.js не менять.

Новый блок: фабрика/validator/model → editor/settings/renderer → media enumeration/remap/copy → learner completion/resume → schema/AI guide/export → тесты. Вложенные фрагменты проверить в аккордеоне, ЕТП, шагах, обеих сторонах flip. Новый тип вопроса работает во всех тестах, XLSX/JSON, банке/связях, входном зачёте и SCORM interactions.

Проверки включают API-права, CSRF/ревизии, модели, DOM, переносы, JSON/ZIP, strict SCORM mocks, resume и дисковое хранение/backup. Это не браузерная проверка всех устройств и не ADL-сертификация. Чистый release извлечь в отдельный каталог, проверить npm ci/build/test без соседнего public, затем запуск без node_modules с отдельным MySQL. Самостоятельный Windows runtime дополнительно проверяется на переносе старой SQLite и повторном запуске. MySQL 9.7/8.4, Windows с официальным runtime и Docker проверяет CI; смотреть конкретный run.

Ветки/релизы: отдельная ветка → PR → проверки/ревью → bump package.json version и npm install --package-lock-only → CHANGELOG → merge main. Workflow Release срабатывает на package.json или вручную Actions→Release→Run workflow. Собирает source и portable ZIP с SHA256; существующий vX.Y.Z не перезаписывается. Ошибку до публикации можно исправить и повторить run; после публикации использовать новый номер.

Локальная сборка npm run release. Portable: node scripts/release.mjs --windows --node-runtime <официальный Node win-x64 с node.exe и LICENSE> --mysql-runtime <верифицированный каталог MySQL>. Windows CI использует Node setup-node и scripts/download-mysql.mjs: официальный MySQL ZIP закреплён версией/URL/SHA-256. В portable сохраняются все лицензии MySQL. Пересборка npm run build также генерирует локальный mysql2 driver и его лицензии. releases не входят в Git; .env/data/backups/node_modules не входят в поставку. Источники брать по тегу, production обновляется отдельно по OPERATIONS.

При PR с обновлением версии workflow Release заранее собирает source и Windows portable, выполняет проверки и прикладывает ZIP/SHA-256 к run как release-files. Публикация стабильного GitHub Release выполняется только из main после слияния PR или ручного запуска на main. До слияния можно публиковать отдельный prerelease-кандидат с явным суффиксом rc; стабильный тег vX.Y.Z не следует создавать из ветки PR.
