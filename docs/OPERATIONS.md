# Обновления, backup и восстановление

Код и данные хранить отдельно. DB_FILE и MEDIA_DIR сохранять вместе; .env содержит секреты. TEMP_DIR — промежуточные файлы. Не коммитить data/.env/backups, не заменять их новой пустой папкой при обновлении.

## Backup

Из исходников: `npm run backup`. Docker: `docker compose exec studio node scripts/backup.mjs`. Portable: команда из LOCAL.md.

Команда делает согласованный SQLite snapshot через backup API (включая WAL), затем копирует неизменяемые медиа по ссылкам snapshot и проверяет SHA-256. В конце пишет backup.json; папка без него считается незавершённой. Копируется локальный .env как environment.env, если есть. **Docker получает env-переменные без файла .env внутри — сохранить .env хоста отдельно.** Копии содержат аккаунты и материалы, ограничить доступ, хранить вторую копию на другом диске.

Пример ежедневного cron (путь заменить):

```cron
0 2 * * * cd /opt/course-studio && docker compose exec -T studio node scripts/backup.mjs >> /var/log/course-studio-backup.log 2>&1
```

Настроить хранение/удаление старых копий и контроль свободного места. Проверять восстановление на отдельной установке. Не запускать GC одновременно с backup.

## Восстановление

Остановить программу. Восстановление только в новую пустую папку:

```sh
npm run restore -- /path/backups/studio-TIMESTAMP /path/data-restored
```

Portable:

```bat
runtime\node.exe app\scripts\restore.mjs "C:\CourseStudio\backups\studio-TIMESTAMP" "C:\CourseStudio\data-restored"
```

Проверяются хеши, размеры, integrity_check и соответствие файлов базе. Сохранить прежнюю data отдельно, переименовать data-restored в data, проверить .env и запустить соответствующую версию. Для Docker удобно выполнить restore через Node24 на хосте, затем выставить UID/GID 1000:1000. Альтернатива — docker compose run --rm --no-deps studio node scripts/restore.mjs /app/backups/studio-TIMESTAMP /app/data/restored, после чего при остановленном сервисе перенести результат в новую data на хосте.

Не копировать только работающий studio.sqlite: незаписанные страницы могут находиться в WAL. Использовать backup API или копирование всей data после остановки. environment.env не подставлять слепо: пути/домен могут отличаться.

## Обновление сервера

1. Дать авторам сохранить изменения, создать backup и сохранить .env; запомнить старый тег.
2. docker compose stop.
3. git fetch --tags, git checkout <опубликованный тег>. При source ZIP заменить код, сохранив .env/data/backups.
4. docker compose up --build -d.
5. Проверить health, логи, вход, существующие курсы/медиа, preview и экспорт.

Миграции применяются автоматически. При ошибке остановить сервис, сохранить логи. Для отката после изменения схемы вернуть **старый код и backup данных**: программа отказывается от более новой БД. Portable обновляется по LOCAL.md. Commit/PR не выкатывает production автоматически.

## Очистка диска

Удаление курса — архив 7 дней. После очистки архива метаданные удаляются, но физические файлы остаются до офлайн GC, чтобы общие файлы и backup не ломались. Остановить приложение, сделать backup:

```sh
npm run storage:gc
npm run storage:gc -- --apply
```

Первая команда — только план; вторая безвозвратно удаляет файлы без ссылок во всей assets. Docker при остановленном сервисе: docker compose run --rm --no-deps studio node scripts/storage-gc.mjs (затем --apply после проверки). Не очищать media вручную. Остатки tmp после аварии можно убрать при остановленном сервере; нормальные запросы очищают свои staging-файлы сами.

## Диагностика

413: лимит .env/proxy, для большого JSON использовать ZIP. 403: APP_ORIGIN/HTTPS/cookie/CSRF. 409: конфликт ревизий. 429: заняты сборщики или частые входы. Permission denied: права UID1000. Lock после аварии: проверить, что сервер остановлен; приложение удаляет lock несуществующего процесса, при занятом другим процессом PID нужна ручная проверка перед удалением studio.sqlite.lock. MP4 не перекодируется сервером: проверять H.264/AAC/faststart и устройства. SCORM resume зависит и от настроек попыток/проигрывателя LMS.
