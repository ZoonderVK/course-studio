# Установка на сервер

Этот вариант использует MySQL и аккаунты. Для локального Windows EXE без аккаунтов и с общей папкой см. [LOCAL](LOCAL.md); MySQL в Windows-архив не входит.

## Требования

Linux, Docker Engine + Compose v2, закрытый доступ к GitHub, отдельный домен, HTTPS proxy Nginx/Caddy. Стартовый ориентир — 2 CPU, 4 ГБ RAM и SSD с запасом под медиа; нагрузочную ёмкость проверять отдельно. Один процесс Node, MySQL 9.7.4 LTS/InnoDB и дисковое хранилище медиа. Compose поднимает отдельный MySQL с постоянным volume; его порт не публикуется. Авторизация собственная; SSO пока нет.

Docker установить по официальной инструкции https://docs.docker.com/engine/install/. Настроить SSH-ключ программиста в GitHub, не сохранять его в проекте.

```sh
git clone git@github.com:ZoonderVK/course-studio.git
cd course-studio
git checkout v1.3.0
bash scripts/init.sh
sudo chown -R 1000:1000 data backups
```

Выбирать существующий тег из Releases. До появления первого релиза можно использовать проверенный commit main. Исходники из source ZIP также подходят.

В `.env` сохранить SETUP_TOKEN и настроить:

```dotenv
DB_ENGINE=mysql
STUDIO_MODE=server
APP_ORIGIN=https://courses.example.com
COOKIE_SECURE=true
BIND_ADDRESS=127.0.0.1
PORT=3000
```

Ограничьте доступ к первоначальной настройке по IP до создания администратора. Запуск:

```sh
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:3000/api/health
docker compose logs --tail=100 studio
```

Ожидается status=ok. Контейнер приложения работает без root (UID 1000). data/backups — постоянные каталоги хоста; MySQL использует mysql-data. Не выполнять docker compose down -v при обновлении. При permission denied проверить владельца/SELinux. restart:unless-stopped сохраняет запуск после перезагрузки.

## HTTPS

Поднимите отдельный домен, DNS на сервер и сертификат. Caddy:

```caddy
courses.example.com {
  reverse_proxy 127.0.0.1:3000
}
```

Nginx: внутри настроенного HTTPS server с вашим сертификатом:

```nginx
server_name courses.example.com;
client_max_body_size 500m;
client_body_timeout 600s;
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_request_buffering off;
  proxy_buffering off;
  proxy_read_timeout 600s;
  proxy_send_timeout 600s;
}
```

Проверить nginx -t, затем штатно reload. Не убирать заголовок Range. Установка в корень домена, размещение в подпапке другого сайта не поддерживается. При увеличении лимитов повысить ограничения всех proxy/CDN.

Откройте HTTPS-адрес, введите SETUP_TOKEN из .env, создайте admin с паролем от 12 символов. Удалите SETUP_TOKEN и выполните docker compose up -d. При новой установке библиотека пустая. Для существующей SQLite сначала выполнить MYSQL_MIGRATION.md; новый admin вместо переноса создавать не нужно. Добавьте авторов через «Пользователи».

Приёмка: создать курс, загрузить картинку/видео/файл, открыть preview, экспортировать HTML/SCORM и ZIP-исходник, импортировать копию, перезапустить контейнер и проверить данные. SCORM проверить в целевой LMS с продолжением. Настроить backup по OPERATIONS.md.

## Без Docker

Node 24.x, MySQL 9.7 LTS/8.4 LTS, непривилегированный пользователь. Администратор MySQL создаёт отдельную базу/учётную запись (пароль заменить):

```sql
CREATE DATABASE course_studio CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
CREATE USER 'studio'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_LONG_RANDOM_PASSWORD';
GRANT ALL PRIVILEGES ON `course\_studio`.* TO 'studio'@'127.0.0.1';
```

Пример рассчитан на стандартное partial_revokes=OFF; при partial_revokes=ON имя в GRANT указывается буквально, без backslash. На удалённом сервере ограничить host пользователя адресом приложения и включить TLS. Пользователю приложения нужны права на таблицы/DDL только собственной базы, глобальные права и root не требуются. max_allowed_packet=64M или больше (см. CONFIGURATION).

Выполнить npm run init, настроить MYSQL_* в .env, при старой SQLite — npm run migrate:mysql, затем npm start. Для systemd: WorkingDirectory=каталог проекта, User=сервисный пользователь, ExecStart=абсолютный путь к node --env-file=.env src/server/index.js, Restart=on-failure. Proxy такой же. Для готовой поставки npm install не нужен; для изменений — npm ci и npm run build.

Для внешнего MySQL в Docker используйте собственный Compose override: MYSQL_HOST/PORT/SSL, удалите depends_on:mysql, сервис mysql и его volume из итоговой конфигурации. Проверять docker compose config локально, не публиковать вывод с паролями. Одновременный запуск нескольких приложений на одной базе/медиапапке блокируется database lease.

## Сжатие медиа

В Docker пересоберите образ. При запуске из репозитория установите FFmpeg с libx264, libwebp, PNG и MJPEG и обеспечьте доступ к команде `ffmpeg` через PATH для пользователя службы. В Debian и Ubuntu подойдёт `sudo apt install ffmpeg`. Проверьте `ffmpeg -encoders` и перезапустите Course Studio. При отсутствии FFmpeg доступен экспорт без сжатия.

Для SCORM и HTML уровень выбирается при подготовке архива. Лёгкий и средний уровни сохраняют разрешение, PNG оптимизируется без потерь. Сильное сжатие ограничивает длинную сторону видео до 1280 пикселей и фотографий до 1600 пикселей. Изображения и видео могут потерять детализацию. Проверьте мелкий текст в готовом курсе. Сжатие касается загруженных JPEG, PNG, статических WebP и MP4. Внешние материалы, GIF, SVG, анимированные PNG и WebP остаются исходными. Если файл не удалось обработать или он стал больше, используется оригинал.

Сжатие требует свободного места в TEMP_DIR под ZIP и временную копию одного материала на сборку. MAX_CONCURRENT_EXPORTS ограничивает число одновременных сборок. Готовая ссылка на сжатый пакет действует до 10 минут в том же процессе, пока сохраняется ревизия курса. После перезапуска подготовьте пакет заново.
