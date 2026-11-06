# Third-party notices

Course Studio — закрытый код владельца; данный файл не даёт права публичного распространения.

- fflate: MIT, public/vendor/fflate.js; полный текст public/vendor/fflate-LICENSE.txt.
- esbuild: MIT, build dependency pinned in package-lock.json.
- Node.js: Windows portable содержит официальный бинарный файл и полный runtime/LICENSE со всеми включёнными уведомлениями.
- SCORM/IMS schemas: public/scorm-schemas, исходные уведомления сохранены в XSD; источники в docs/SCORM.md.
- Внешние видеосервисы подключаются ссылками пользователя, не включены в приложение.

- mysql2 3.24.6 и включённые зависимости: локальный серверный bundle `src/vendor/mysql2.cjs`; полные лицензии зависимостей в `src/vendor/MYSQL2-LICENSES.txt`. Исходники драйвера: https://github.com/sidorares/node-mysql2; точные версии в package-lock.json.
- Windows portable содержит отдельный официальный MySQL Community Server 9.7.4 LTS; исходные LICENSE/README и остальные уведомления сохранены в mysql/. Дистрибутив закреплён официальным URL и SHA-256 в scripts/download-mysql.mjs. Исходный код соответствующей версии доступен у Oracle: https://cdn.mysql.com/Downloads/MySQL-9.7/mysql-9.7.4.tar.gz; условия MySQL применяются к самому серверу. Он запускается отдельным процессом.
- Microsoft Visual C++ Redistributable не включён: системная зависимость официального Windows MySQL; ссылка в LOCAL.md.
