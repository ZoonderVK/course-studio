# Обновления, backup и восстановление

Для новой Windows-версии без аккаунтов: [LOCAL](LOCAL.md) и [OFFLINE_WORKSPACE](OFFLINE_WORKSPACE.md). Она использует общие файловые исходники, без MySQL. Разделы MySQL ниже относятся к серверу и исторической portable 1.2.0. Логический backup v2 поддерживает оба движка; SQLite backup требует поддерживаемой схемы и предварительного преобразования legacy BLOB. Desktop backup отмечается mode:files и не восстанавливается как серверная аккаунтная установка.

Код и данные хранить отдельно. MySQL database и MEDIA_DIR сохранять вместе; `.env` содержит секреты. TEMP_DIR — промежуточные файлы. Не коммитить data/.env/backups и не заменять данные пустой папкой. Переход с SQLite 1.1.x выполняется по [MYSQL_MIGRATION](MYSQL_MIGRATION.md), обычное обновление ниже — для MySQL-версий.

## Backup MySQL сервера

Из исходников: `npm run backup`. Docker: `docker compose exec studio node scripts/backup.mjs`. Историческая portable 1.2.0: `runtime\node.exe --env-file=.env app\scripts\backup.mjs` из корня установки. Для внешнего MySQL сервер должен работать; собственная portable MySQL запускается командой автоматически. Backup разрешён при работающем приложении.

Команда открывает InnoDB READ ONLY REPEATABLE READ consistent snapshot. Таблицы читаются построчно в `database.jsonl`, неизменяемые медиа копируются по ссылкам snapshot и проверяются SHA-256/размером. `backup.json` версии 2 содержит размер/хеш JSONL и количество/хеш каждой таблицы; записывается только после успеха. Папка без него незавершённая. Копируется локальный `.env` как environment.env, если есть. **Docker получает переменные без файла `.env` внутри — сохранить `.env` хоста отдельно.** Копии содержат аккаунты и материалы; доступ ограничить и хранить вторую копию на другом диске.

Backup, restore, migration и GC координируются maintenance lease. GC дополнительно требует остановленного приложения. Не удалять media вручную; копирование работающего MySQL data directory не заменяет согласованный backup.

Пример ежедневного cron:

```cron
0 2 * * * cd /opt/course-studio && docker compose exec -T studio node scripts/backup.mjs >> /var/log/course-studio-backup.log 2>&1
```

Настроить хранение/удаление старых копий, контроль свободного места и регулярно проверять восстановление на отдельной установке. При большой базе длительный snapshot удерживает версии строк InnoDB; предусмотреть запас диска.

## Восстановление MySQL backup v2

1. Остановить приложение. Сохранить текущую базу, медиа, `.env` и прежний тег отдельно.
2. Создать **новую пустую MySQL database**, выдать отдельному пользователю права на неё и указать её в MYSQL_* целевой `.env`. Не направлять restore в рабочую/непустую базу. Внешний MySQL должен работать; собственная portable MySQL запускается автоматически. Для исторической portable 1.2.0 в свежей папке сначала создать .env через runtime\node.exe app\scripts\init.mjs --local, затем выполнить restore до первого запуска конструктора/создания администратора. Новые MYSQL_DATA_DIR и MEDIA_DIR должны быть отдельными от старой установки.
3. Выбрать **новый пустой каталог** для восстановленных файлов:

```sh
npm run restore -- /path/backups/studio-TIMESTAMP /path/data-restored
```

Portable с установленным/работающим MySQL:

```bat
runtime\node.exe --env-file=.env app\scripts\restore.mjs "C:\backups\studio-TIMESTAMP" "C:\data-restored"
```

4. Команда проверяет manifest, хеш JSONL и все медиа до вставки, затем вставляет таблицы в одну транзакцию и сравнивает количество/хеши до commit. Чужая/занятая/непустая MySQL отвергается; существующие файлы не перезаписываются. При ошибке транзакция откатывается, подготовленный новый каталог может остаться для диагностики.
5. Указать MEDIA_DIR=/path/data-restored/media (и отдельный TEMP_DIR), проверить MYSQL_* и запустить приложение. environment.env не подставлять слепо: пути/домен/credentials могут отличаться. Проверить вход, список/историю курсов, файлы, preview и экспорт.

Для Docker: остановить studio, сохранить исходный volume; создать отдельную целевую базу/volume и новый каталог на хосте, отобразить его в контейнер и выполнить restore через `docker compose run --rm --no-deps studio node scripts/restore.mjs …`. Не использовать `down -v` как способ очистки. UID/GID приложения — 1000:1000.

## Старые SQLite backup v1

Команда restore по-прежнему проверяет и восстанавливает `studio.sqlite` + media в новый пустой каталог. После этого выполнить migrate:mysql с этим SQLite/каталогом медиа и пустой MySQL по MYSQL_MIGRATION. Исходная старая копия не меняется. Мигратор 1.2.0 также сохраняет оригинальный snapshot как original.sqlite до нормализации legacy BLOB.

## Обновление сервера MySQL

1. Дать авторам сохранить изменения; сделать backup базы/медиа и сохранить `.env`, записать старый тег.
2. `docker compose stop studio`.
3. Получить новый опубликованный тег и заменить код, сохранив `.env`, media/backups и MySQL volume.
4. `docker compose up --build -d`.
5. Проверить health, логи, вход, существующие курсы/медиа, историю, preview и экспорт.

Новая схема применяется при запуске под эксклюзивным database lease. MySQL DDL auto-commit: шаги restartable, версия записывается после всех statements; downgrade отвергается. При ошибке сохранить логи и данные. Для отката после изменения схемы вернуть **старый код и его проверенный логический backup в отдельную MySQL**; не править таблицу версий вручную. Обновление MySQL между LTS-ветками требует отдельной процедуры MySQL, не подмены файлов data directory. Portable — LOCAL.md. Commit/PR не обновляет production автоматически.

## Очистка диска

Удаление курса — архив 7 дней. После очистки архива метаданные удаляются, физические файлы остаются до офлайн GC. Остановить приложение, сделать backup; внешний MySQL оставить доступным, собственный runtime команда запустит сама:

```sh
npm run storage:gc
npm run storage:gc -- --apply
```

Первая команда — план, вторая удаляет только файлы без ссылок во всей assets. Если приложение/другая maintenance-операция держит lease, GC откажет. Docker: `docker compose stop studio`, затем `docker compose run --rm --no-deps studio node scripts/storage-gc.mjs`, после проверки — с --apply. Для собственной portable MySQL команда сама поднимет runtime; если конструктор держит writer lease, GC откажет. Остатки tmp после аварии можно убрать при остановленном приложении.

## Диагностика

413: лимит .env/proxy; для больших курсов ZIP. MySQL max_allowed_packet: увеличить настройку сервера вместе с JSON-лимитом. 403: APP_ORIGIN/HTTPS/cookie/CSRF. 409: конфликт ревизий/блокировок. 429: заняты сборщики/частые входы. Permission denied: права UID1000. Database already in use: остановить второй экземпляр; не обходить lease. Lease lost: восстановить доступность MySQL и перезапустить приложение. Existing SQLite detected: выполнить перенос, не удалять файл. Локальный mysqld не стартует: проверить MySQL-порт, место на диске, data/mysql/course-studio-mysql.log и Visual C++ x64. MySQL/Node не должны одновременно обслуживать один data directory из нескольких установок.
