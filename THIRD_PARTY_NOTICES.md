# Third-party notices

Course Studio — закрытый код владельца; данный файл не даёт права публичного распространения.

- fflate: MIT, public/vendor/fflate.js; полный текст public/vendor/fflate-LICENSE.txt.
- esbuild: MIT, build dependency pinned in package-lock.json.
- Node.js: Windows portable содержит официальный бинарный файл и полный runtime/LICENSE со всеми включёнными уведомлениями.
- SCORM/IMS schemas: public/scorm-schemas, исходные уведомления сохранены в XSD; источники в docs/SCORM.md.
- Внешние видеосервисы подключаются ссылками пользователя, не включены в приложение.

- mysql2 3.24.6 и включённые зависимости: локальный серверный bundle `src/vendor/mysql2.cjs`; полные лицензии зависимостей в `src/vendor/MYSQL2-LICENSES.txt`. Исходники драйвера: https://github.com/sidorares/node-mysql2; точные версии в package-lock.json.
- Историческая Windows portable 1.2.0 содержала отдельный официальный MySQL Community Server 9.7.4 LTS с его LICENSE/README. С 1.3.0 Windows ZIP не включает MySQL; scripts/download-mysql.mjs используется отдельно в проверках серверного режима. Дистрибутив закреплён официальным URL и SHA-256 в scripts/download-mysql.mjs. Исходный код соответствующей версии доступен у Oracle: https://cdn.mysql.com/Downloads/MySQL-9.7/mysql-9.7.4.tar.gz; условия MySQL применяются к самому серверу. Он запускается отдельным процессом.
- Microsoft Visual C++ Redistributable не включён; нужен только при отдельном использовании официального Windows MySQL. Windows launcher использует установленный системный .NET Framework 4.x/WinForms.

## FFmpeg

Windows portable bundles the unmodified FFmpeg 9.1 executable from the [Gyan Windows essentials build](https://github.com/GyanD/codexffmpeg/releases/tag/9.1), distributed separately from the application under the GNU GPL. See runtime/FFmpeg-LICENSE and runtime/FFmpeg-README.txt. [FFmpeg source](https://github.com/FFmpeg/FFmpeg/tree/n9.1) and [build information and sources](https://www.gyan.dev/ffmpeg/builds/). Docker uses Debian's ffmpeg package.
