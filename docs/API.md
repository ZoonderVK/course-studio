# HTTP API · v1.0

Префикс `/api`. Все изменения требуют Origin, совпадающий с APP_ORIGIN (или текущим origin), и X-CSRF-Token из `/session`, кроме setup/login. Авторизация — серверная cookie; CORS для сторонних сайтов не открыт.

| Метод | Путь | Назначение |
|---|---|---|
| GET | /health | Готовность сервера/БД |
| GET | /session | Сеанс, CSRF, необходимость первого запуска |
| POST | /setup | Первый администратор: setupToken/name/email/password |
| POST | /login | email/password |
| POST | /logout | Завершение сеанса |
| POST | /password | oldPassword/newPassword; новые cookie и CSRF |
| GET/POST | /users | Администратор: список / создание name/email/password/role |
| GET/POST | /courses | Список доступных / создание из {course,assets} или {demo:true} |
| GET | /courses/:id | {course,revision,canEdit,canManage} |
| PUT | /courses/:id | {course,revision}; 409 при конфликте |
| DELETE | /courses/:id | {revision}; только владелец/администратор |
| GET | /courses/:id/export | Полный нативный JSON-пакет |
| GET | /courses/:id/history | Последние 50 ревизий, без документов |
| POST | /courses/:id/restore | {revision,targetRevision}; создаёт новую ревизию |
| GET | /courses/:id/members | Участники; владелец/администратор |
| POST | /courses/:id/members | {email,role:editor/viewer/remove} |
| POST | /courses/:id/assets | Бинарный файл по MIME, Content-Type, X-File-Name (encodeURIComponent) |
| GET/HEAD | /assets/:id | Материал с проверкой доступа к курсу |

Ошибки: `{error,details?}`. 400 неверный запрос, 401 вход, 403 права/CSRF, 404 нет ресурса/доступа, 409 конфликт, 413 размер, 415 тип изображения, 422 структура документа, 429 число попыток.

Создание курса/импорт всегда создаёт новые идентификаторы. `/assets` создаёт материал, затем автор добавляет его метаданные в `course.assets` и сохраняет документ. Неиспользованные загруженные материалы пока не очищаются автоматически.

Не публикуйте автоматизацию поверх admin-cookie. Отдельные API-токены/MCP пока отсутствуют; этот API — внутренняя основа для следующего этапа.

POST /source-import: raw application/json или application/zip, новый курс после проверки. GET /session включает limits (байты). /assets поддерживает одиночные bytes Range,206/416, HEAD. Медиа — дисковые файлы, а не BLOB. POST export-link {format:json|source-zip}; POST package-link {format:html|scorm2004,revision}; GET /downloads/:token. Share/read-only пути остаются capability-ссылками; пересылать только доверенным получателям.
