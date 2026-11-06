# Конфигурация

`npm run init` создаёт `.env` из `.env.example` с новым секретным SETUP_TOKEN и сохраняет существующие настройки. Не коммитить реальный `.env`. Переменные читаются при старте, лимиты передаются UI через `/api/session`; сервер проверяет их независимо от браузера.

| Переменная | По умолчанию | Назначение |
|---|---|---|
| SETUP_TOKEN | случайный ключ | Только первое создание admin, минимум 24 символа |
| HOST | 127.0.0.1 | Адрес сервера; Docker переопределяет на 0.0.0.0 |
| PORT | 3000 | Порт 1–65535 |
| APP_ORIGIN | не задан | На сервере https://courses.example.com без завершающего / |
| COOKIE_SECURE | false | Для HTTPS поставить true |
| BIND_ADDRESS | 127.0.0.1 | Адрес публикации Docker-порта на хосте |
| DB_ENGINE | mysql | mysql для сервера; sqlite только явным выбором, без fallback |
| STUDIO_MODE | server | desktop задаёт EXE; без аккаунтов, только loopback |
| WORKSPACE_DIR | не задан | Задаёт desktop: папка исходников и журнала, SQLite-индекс только локальный |
| DB_FILE | data/studio.sqlite | В MySQL — прежний источник; в явном SQLite dev — рабочая локальная база |
| MYSQL_MODE | external | external = установленный/Compose MySQL; local = исторический runtime portable 1.2.0 / CI; Windows EXE 1.3.0 MySQL не запускает |
| MYSQL_HOST | 127.0.0.1 | Хост MySQL; Compose переопределяет на mysql |
| MYSQL_PORT | 3306 | Порт MySQL; portable init --local выбирает 3307 |
| MYSQL_DATABASE | course_studio | Имя базы: латиница, цифры, подчёркивание, до 64 символов |
| MYSQL_USER | studio | Отдельный пользователь приложения |
| MYSQL_PASSWORD | пусто | init генерирует случайный пароль; хранить в .env |
| MYSQL_ROOT_PASSWORD | пусто | Только первоначальное создание Compose MySQL; приложение root не использует |
| MYSQL_SSL | false | Для удалённого MySQL включить true; сертификат проверяется |
| MYSQL_SSL_CA | не задан | Путь CA для TLS MySQL, только вместе с MYSQL_SSL=true |
| MYSQL_POOL_SIZE | 10 | 4–100 соединений; в том числе writer/maintenance leases |
| MYSQL_CONNECT_TIMEOUT_SECONDS | 10 | Таймаут подключения |
| MYSQL_DATA_DIR | data/mysql | Только собственная portable MySQL; не серверный volume |
| MYSQL_BIN | mysql/bin поставки | Каталог mysqld для local; для external не используется |
| MEDIA_DIR | data/media | Постоянные медиа |
| TEMP_DIR | data/tmp | Загрузка/распаковка/сборка |
| BACKUP_DIR | backups | Резервные копии |
| MAX_IMAGE_MB | 25 | PNG/JPEG/GIF/WebP/статический SVG |
| MAX_VIDEO_MB | 100 | MP4/H.264, рекомендуется звук AAC и faststart |
| MAX_FILE_MB | 25 | Произвольный скачиваемый файл |
| MAX_JSON_IMPORT_MB | 40 | JSON-импорт/экспорт и запрос документа курса |
| MAX_SOURCE_ZIP_MB | 500 | ZIP-исходник и распакованный объём |
| MAX_SCORM_MB | 200 | SCORM ZIP и его файлы до упаковки |
| MAX_HTML_MB | 500 | HTML ZIP и его файлы до упаковки |
| MAX_COURSE_MEDIA_MB | 0 | Квота библиотеки, 0 = без квоты |
| MAX_QUESTION_XLSX_MB | 5 | Скачиваемая таблица вопросов |
| MAX_QUESTION_IMPORT_MB | 8 | Импорт XLSX |
| MAX_QUESTION_EXPANDED_MB | 32 | Распакованный XLSX |
| MAX_SOURCE_FILES | 5000 | Защита распаковки ZIP, включая каталоги |
| REQUEST_TIMEOUT_SECONDS | 600 | Время получения запроса |
| MAX_CONCURRENT_EXPORTS | 2 | Одновременные сборки; лишняя получает 429 |

Размеры — целые МиБ. Неверные значения останавливают запуск. Структурные ограничения формата (200 глав, 2000 блоков, 100 вопросов/тест, 1000 материалов) — отдельный контракт валидатора/schema. Ограничения полей SCORM задаются стандартом, их не увеличивают env-переменными.

В Compose медиа/временные файлы/backup — /app/data/... и /app/backups; MySQL — постоянный volume mysql-data. Чтобы использовать другой диск медиа, меняйте host-часть volumes. MySQL data directory нельзя совместно открывать несколькими серверами или переносить как обычные файлы при работающем mysqld. Не удалять volume при обновлении. Заложите несколько размеров крупнейшего пакета для tmp, плюс место под backup. Лимит reverse proxy должен разрешать самый большой входящий ZIP.

MySQL max_allowed_packet должен быть не меньше MAX_JSON_IMPORT_MB + 1 МиБ; Compose/portable задают минимум 64M. При увеличении JSON-лимита также увеличить MySQL max_allowed_packet (Compose command или конфигурация сервера). Неверная/слишком старая/недоступная база останавливает запуск; fallback на SQLite отсутствует. Для нового внешнего сервера .env не меняет существующие пароли внутри MySQL автоматически.

MEDIA_DIR должен принадлежать одной базе: разные MySQL/SQLite установки не должны совместно использовать один каталог медиа, особенно при GC. Для отката запускать только одну выбранную установку.

Windows EXE не требует ручной настройки `.env`: выбирается папка и имя автора, media/исходники общие, temp/SQLite-индекс локальные. Найденный прежний `.env` используется для безопасного переноса, но MySQL не запускается. Серверный шаблон — `.env.example`; явный SQLite dev — `.env.sqlite.example`. Подробности: [LOCAL](LOCAL.md).
