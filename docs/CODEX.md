# Codex

Подключите GitHub и выберите ZoonderVK/course-studio при создании окружения. Нужны Node24.x и отдельный тестовый MySQL 9.7 LTS (либо 8.4 LTS). TEST_MYSQL_URL с CREATE/DROP DATABASE использовать только для disposable сервера, не production. Подготовка: npm ci, npm run build, npm run check, npm test. Сохранить/опубликовать проверенную настройку окружения.

Start: npm run init, настроить MYSQL_* для dev-базы, npm run dev -- --host 0.0.0.0 --port 3000. Готовность: curl -fsS http://127.0.0.1:3000/api/health. Порт заменить на требуемый средой. Использовать dev data и свои временные аккаунты; production .env не передавать.

Приложению не нужны OpenAI API-ключи. Запущенный сервер не гарантирует интерактивный браузер во всех режимах Codex: средства preview/port forwarding зависят от окружения. В документации Codex Cloud на момент подготовки browser/computer use указан среди ограничений; для визуального просмотра можно использовать локальный Codex с обычным браузером или доступный механизм среды. Не обещать скриншоты без браузерного инструмента.

Официальная документация: https://learn.chatgpt.com/docs/environments/cloud-environments

Стартовый запрос:

> Прочитай AGENTS.md, README.md, docs/ARCHITECTURE.md и docs/DEVELOPMENT.md. Используй Node24 и отдельную dev-базу. Выполни npm ci/build/test, подними dev-сервер и проверь доступные возможности визуального просмотра. Задача: [описание]. Сохрани JSON/SCORM/импорт/прогресс; изменения в отдельной ветке и PR, сообщи проверки и ограничения.

Для локального Codex открыть checkout, выполнить команды DEVELOPMENT и открыть localhost. Рабочая portable/серверная установка обновляется отдельно после принятия PR; курсы не синхронизируются автоматически.
