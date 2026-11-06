# Безопасность

Закрытый продукт для доверенных авторов. HTTPS, временное ограничение доступа к setup по IP, создание admin и удаление SETUP_TOKEN. Не коммитить реальные .env/data/backups; сообщать об уязвимостях владельцу приватно. Backup содержит аккаунты и материалы, хранить закрыто.

Авторский HTML проверять перед публикацией, sandbox не отменяет риски внешних сервисов. Экспорт содержит материал/ключи ответов; интерфейсная защита копирования не шифрование и не DRM. Держать Node/зависимости обновлёнными, тестировать изменения до production.

Windows desktop 1.3 uses no accounts: its API is loopback-only with Host, Origin and CSRF checks. Everyone with write access to a selected shared folder can read and edit its full library. Author names identify signatures, not authenticated identities. Do not publish this no-account endpoint through a reverse proxy. Server installs continue to require MySQL accounts and permissions. Shared filesystem journals must not be manually edited or automatically unlocked by timeouts; see docs/OFFLINE_WORKSPACE.md.
