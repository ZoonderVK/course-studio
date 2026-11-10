# Архитектура

Автономный Node.js24: сервер — MySQL 9.7 LTS (совместимость с 8.4 LTS), Windows desktop — общие файловые исходники и локальный SQLite-индекс. Frontend — браузерные ES modules/HTML/CSS, без React/Vue и обязательного CDN. Драйвер mysql2 и его зависимости собраны локально в src/vendor/mysql2.cjs; выполнение сервера не требует node_modules. esbuild нужен для пересборки. ZIP/XLSX/gzip — включённая fflate.

| Путь | Ответственность |
|---|---|
| src/server/index.js | Запуск и завершение сервера |
| src/server/app.js | HTTP/API, права, Origin/CSRF, ревизии |
| config.js | Проверяемые env-настройки и лимиты |
| store.js, mysql-schema.js | Асинхронный MySQL pool, InnoDB, lease и версии схемы |
| sqlite-store.js, migrations.js | Асинхронная очередь локальной SQLite, неизменённые миграции v1–4 |
| workspace-store.js | Независимые локальные индексы, общий immutable-журнал, writer lock и атомарный HEAD |
| workspace-import.js, offline-profile.js | Проверяемый перенос прежней SQLite и локальная подпись автора без аккаунта |
| database-transfer.js, backup-storage.js | Построчный перенос/хеши и проверка неизменяемых медиа |
| bootstrap.js, local-mysql.js | Управляемая локальная MySQL и первый перенос portable |
| media-store.js | Дисковая загрузка, SHA-256, GET/HEAD/Range |
| source-import.js | Приём/распаковка исходника, проверка и импорт |
| downloads.js, zip-file.js | Дисковая сборка JSON/ZIP/SCORM/HTML |
| public-read.js | Read-only shares и download tickets |
| process-lock.js | Защита остановленного источника SQLite при переносе |
| src/domain/course.js | Общий валидатор public/core.js |
| src/domain/package-resources.js | Чтение локальных ресурсов проигрывателя |
| public/core.js, *-model.js | Формат, фабрики, проверки, копирование/ссылки |
| public/app.js | Редактор автора и настройки |
| renderer.js, rich-text.js | Общая отрисовка и форматированный текст |
| course-player.js, course-learning.js | Прохождение, главы, обязательные блоки |
| check-test.js, exercise-* | Тесты/упражнения |
| simulation-model.js, simulation-author.js, simulation-player.js | Переносимый формат/состояние симуляций, редактор скриншотов и общий HTML/SCORM-проигрыватель |
| src/server/trainer-links.js | Доверенные связи диалогов/симуляций, атомарное обновление копий и их медиа |
| package-launch.js, scorm-* | Автономный проигрыватель и LMS |
| scripts/build-*.mjs | Генерация runtime и AI-контракта |
| tests/ | API, модели, DOM, переносы, LMS mock, хранение |

В courses.document — JSON с theme, chapters, blocks, assets, настройками. revisions хранит историю; сохранение с ожидаемой revision предотвращает тихую перезапись (409). users хранит scrypt-хеши паролей; sessions — хеши токенов, срок и CSRF. admin имеет доступ ко всем курсам, author — к собственным/выданным; роль курса owner/editor/viewer. settings — теги, архив, темы, ссылки и download tickets.

В assets только метаданные: id/course_id/name/mime/storage_key/sha256/size. Файлы неизменяемые, ключ <2 первых символа SHA>/<полный SHA>; совпадающие байты переиспользуются, права/имена/ID независимы. Имя пользователя не является путём. Удаление метаданных не удаляет общий файл, физическая очистка — офлайн GC.

Загрузка идёт чанками во временный файл с хешированием и лимитом фактических байтов, затем проверяется формат и сохраняется на диск. SVG проверяется целиком в пределах лимита. Видео отдаётся потоково с Range, браузер не собирает всё в Blob. ZIP-импорт распаковывает на диск с ограничением путей/количества/распакованного объёма; документ и все SHA проверяются до транзакции создания курса. JSON ограничен 40 МиБ и разбирается в памяти, включая вложенный base64.

Доставочные ZIP и исходники собираются последовательно в TEMP_DIR и затем выдаются потоком; вся библиотека не конкатенируется в RAM. Runtime/CSS/schema и ограниченный документ курса остаются в памяти. ZIP32/STORE, без ZIP64/архивов более4ГБ. Проверяются и итоговые байты ZIP, и сумма файлов. При ошибке staging удаляется; при аварии остатки tmp удаляют при остановке.

MySQL — InnoDB, utf8mb4_0900_bin, документы LONGTEXT сохраняют исходный JSON без нормализации. AsyncLocalStorage закрепляет одну pool connection за транзакцией; зависимые изменения используют блокировки строк, обычное сохранение — CAS по revision. Отдельное соединение держит GET_LOCK на database: один процесс приложения с общим файловым хранилищем. При потере lease приложение прекращает запросы до перезапуска.

MySQL DDL не является транзакционным: миграции append-only, шаги restartable, версия записывается после всех DDL, downgrade отвергается. На сервере SQLite читается только при переносе/восстановлении старой копии. В desktop она используется как локальный индекс; файловый журнал описан в OFFLINE_WORKSPACE. Мигратор делает согласованный snapshot, преобразует legacy BLOB только в копии, проверяет медиа и сравнивает количество/хеши всех таблиц внутри InnoDB-транзакции. Оригинал не меняется.

Backup MySQL — READ ONLY REPEATABLE READ consistent snapshot, построчный database.jsonl, проверенные файлы и manifest. Перед записью restore требует пустую отдельную базу и новое хранилище, проверяет хеши и откатывает неуспешную транзакцию. Maintenance lease координирует backup/restore/GC; онлайн-backup не блокирует обычные сохранения. GC и миграция требуют остановки приложения через writer lease.

В desktop нет аккаунтов: API привязан к loopback, проверяет локальный Host/клиента, Origin и случайный процессный CSRF; доступ к общей библиотеке определяется правами Windows на папку. Имя/идентификатор подписанта хранятся локально, технические строки users нужны только для исторических связей; парольного входа нет. В серверном режиме авторизация собственная: HttpOnly/SameSite, Secure для HTTPS, Origin/CSRF, проверка прав каждого файла/курса. Публичная ссылка — bearer capability, её может использовать получатель; отзыв отключает просмотр. Пользовательский HTML работает в sandbox. Встроенная защита копирования не DRM. Экспорт содержит материал и ключи правильных ответов, технически подготовленный пользователь может исследовать его.

SSO, S3/кластер, автоматическая синхронизация Windows-библиотеки с серверной MySQL и автоматический production deploy не реализованы. Приложение не вызывает OpenAI API: ИИ создаёт внешний JSON/ZIP, который импортирует пользователь.

## Windows recording bridge

The browser requests a revision-bound, expiring single-use upload capability. The desktop Node process starts the bundled .NET4.8 helper; server clients use an explicitly registered per-user URI protocol. Capture always occurs on the author’s Windows PC. The helper keeps a bounded pre-click screen buffer, PNG drafts and an explicit finish/upload step. Streamed recording ZIP import verifies paths, image hashes/dimensions and access, then appends standard simulation slides/assets and commits session completion in the same CAS transaction. Failed transfers remain recoverable locally. Transport format is separate from course schemaVersion1. [Recording](RECORDING.md).
