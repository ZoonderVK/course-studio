# Разработка и выпуски

Node24.x, npm, Git, MySQL 9.7 LTS или 8.4 LTS. npm ci → npm run build → npm run check → npm test. npm run init создаёт серверный MySQL .env; npm run init -- --sqlite — явный SQLite dev .env, npm run dev запускает сервер. npm run dev -- --host 0.0.0.0 --port 4173 — для port forwarding среды; не публиковать dev без необходимости. Использовать отдельные тестовые данные. TEST_MYSQL_URL должен указывать на выделенный одноразовый MySQL с CREATE/DROP DATABASE; тесты создают случайные studio_test_* и удаляют только их. Настройки production/.env тесты не используют.

```sh
# Пример только для отдельного локального тестового сервера:
TEST_MYSQL_URL=mysql://root:TEST_PASSWORD@127.0.0.1:3306 npm test
```

Обычный npm test без TEST_MYSQL_URL проверяет SQLite с временными данными; TEST_DB_ENGINE=sqlite фиксирует этот выбор. При TEST_MYSQL_URL полный API проверяется на выделенной MySQL, без fallback при её ошибке. Дополнительные MySQL-специфичные тесты явно пропускаются только без настроенного тестового сервера. На Windows CI scripts/test-windows-mysql.mjs поднимает отдельный disposable MySQL. TEST_MYSQL_BIN включает дополнительную проверку управляемой локальной базы/переноса/перезапуска.

Исходники редактора в public. Но HTML/SCORM использует собранный public/package-runtime.js: после reader/model/CSS изменений обязателен npm run build. Он обновляет runtime/sandbox и AI guide/validator/examples. src/domain/package-resources.js читает только локальные public runtime/styles/textures/scorm-schemas. Не требует родительского репозитория. Генерируемые файлы не править вручную.

При изменении формата: node scripts/generate-schema.mjs, npm run build, проверка старых исходников. JSON version=1 менять только с планом миграции. Новые MySQL миграции добавлять в mysql-schema.js, старые не переписывать. DDL auto-commit: шаг должен переживать повтор после сбоя. Исторические SQLite migrations.js не менять.

Новый блок: фабрика/validator/model → editor/settings/renderer → media enumeration/remap/copy → learner completion/resume → schema/AI guide/export → тесты. Вложенные фрагменты проверить в аккордеоне, ЕТП, шагах, обеих сторонах flip. Новый тип вопроса работает во всех тестах, XLSX/JSON, банке/связях, входном зачёте и SCORM interactions.

Проверки включают API-права, CSRF/ревизии, модели, DOM, переносы, JSON/ZIP, strict SCORM mocks, resume и дисковое хранение/backup. Это не браузерная проверка всех устройств и не ADL-сертификация. Чистый release извлечь в отдельный каталог, проверить npm ci/build/test без соседнего public, затем запуск без node_modules с отдельным MySQL. Самостоятельный Windows runtime проверяется на переносе старой SQLite, независимых процессах и повторном запуске без аккаунтов. Release job собирает EXE через .NET csc, извлекает настоящий ZIP в путь с кириллицей/пробелами и повторяет сценарий через mapped SMB. Локальный кеш SQLite должен находиться вне SMB. MySQL 9.7/8.4, Windows с официальным runtime и Docker проверяет CI; смотреть конкретный run.

Ветки/релизы: отдельная ветка → PR → проверки/ревью → bump package.json version и npm install --package-lock-only → CHANGELOG → merge main. Workflow Release срабатывает на package.json или вручную Actions→Release→Run workflow. Собирает source и portable ZIP с SHA256; существующий vX.Y.Z не перезаписывается. Ошибку до публикации можно исправить и повторить run; после публикации использовать новый номер.

Локальная сборка npm run release. Portable: node scripts/release.mjs --windows --node-runtime <официальный Node win-x64 с node.exe и LICENSE>. Перед portable выполнить npm run launcher:build на Windows; в Windows ZIP включены Node и EXE, MySQL не включена. Отдельный Windows MySQL CI использует scripts/download-mysql.mjs с закреплёнными URL/SHA-256 для проверки серверной совместимости. Пересборка npm run build также генерирует локальный mysql2 driver и его лицензии. releases не входят в Git; .env/data/backups/node_modules не входят в поставку. Источники брать по тегу, production обновляется отдельно по OPERATIONS.

Для PR workflow Release собирает source и Windows portable только по явной метке `build-release`: выполняет проверки и прикладывает ZIP/SHA-256 к run как release-files. Без метки задание сборки пропускается, включая PR с обновлением версии. Обычный Checks продолжает работать автоматически. Публикация стабильного GitHub Release выполняется только из main после слияния PR или ручного запуска на main. До слияния можно публиковать отдельный prerelease-кандидат с явным суффиксом rc; стабильный тег vX.Y.Z не следует создавать из ветки PR.

Для кандидата из ветки: Actions → Release → Run workflow, выбрать ветку и publish_candidate=true. Разрешена только версия с суффиксом (например 1.3.0-rc.1); workflow заново собирает/проверяет Windows ZIP, EXE и SMB, затем публикует prerelease с контрольными суммами. PR-запуски не получают прав публикации. Стабильный релиз из ветки блокируется.

Desktop: `npm run desktop -- --workspace "folder"`. Аккаунтов нет; профиль автора хранится вне выбранной общей папки. Общий журнал — отдельный формат хранилища версии 1, не изменение JSON/schemaVersion курса. Проверять сбой до HEAD, rollback, целостность SHA, CAS, конфликт из двух процессов, legacy BLOB/UUID/историю, media EXDEV и выключение остальных экземпляров. Не вводить автоматическое снятие межкомпьютерной блокировки по времени. Обновление Windows должно начинаться с backup.

Запись Windows: `npm run recorder:build` пересобирает C#5/.NET4.8 EXE и ZIP в public/recorder с хешами. `npm run recorder:test` требует интерактивного Windows и проверяет pre-click capture на синтетическом окне. Подробности: [RECORDING](RECORDING.md). CI повторяет нативный тест и проверку переносимой поставки. Публикация релиза теперь повторно собирает пакет в отдельном Windows job с contents:write и загружает ZIP прямо в GitHub Releases; она не зависит от квоты Actions artifacts. PR job остаётся contents:read, сохранение его artifacts необязательное.
