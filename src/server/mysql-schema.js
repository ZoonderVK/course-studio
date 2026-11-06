// MySQL DDL implicitly commits. Each statement is restartable; the version is
// recorded only after the complete step succeeds under the database lease.
export const mysqlMigrations=[{version:1,statements:[
 `CREATE TABLE IF NOT EXISTS users(id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,email VARCHAR(254) NOT NULL UNIQUE,name VARCHAR(120) NOT NULL,password_hash VARCHAR(256) NOT NULL,role VARCHAR(16) NOT NULL CHECK(role IN ('admin','author')),created_at VARCHAR(32) NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS sessions(token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,user_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,expires_at BIGINT NOT NULL,csrf CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,INDEX idx_sessions_expiry(expires_at))`,
 `CREATE TABLE IF NOT EXISTS courses(id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,owner_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,revision INT NOT NULL DEFAULT 1,document LONGTEXT NOT NULL,updated_at VARCHAR(32) NOT NULL,FOREIGN KEY(owner_id) REFERENCES users(id),INDEX idx_courses_owner(owner_id))`,
 `CREATE TABLE IF NOT EXISTS members(course_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,user_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,role VARCHAR(16) NOT NULL CHECK(role IN ('editor','viewer')),PRIMARY KEY(course_id,user_id),FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)`,
 `CREATE TABLE IF NOT EXISTS revisions(course_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,revision INT NOT NULL,document LONGTEXT NOT NULL,author_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,created_at VARCHAR(32) NOT NULL,PRIMARY KEY(course_id,revision),FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,FOREIGN KEY(author_id) REFERENCES users(id))`,
 `CREATE TABLE IF NOT EXISTS assets(id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,course_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,name VARCHAR(300) NOT NULL,mime VARCHAR(128) NOT NULL,storage_key VARCHAR(67) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,size BIGINT NOT NULL CHECK(size>=0),FOREIGN KEY(course_id) REFERENCES courses(id) ON DELETE CASCADE,INDEX idx_assets_course(course_id),INDEX idx_assets_hash(course_id,mime,sha256))`,
 `CREATE TABLE IF NOT EXISTS theme_presets(id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,user_id VARCHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,name VARCHAR(100) NOT NULL,theme LONGTEXT NOT NULL,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)`,
 'CREATE TABLE IF NOT EXISTS settings(`key` VARCHAR(768) NOT NULL PRIMARY KEY,value LONGTEXT NOT NULL)'
]}];
export async function runMysqlMigrations(db,steps=mysqlMigrations){
 await db.exec('CREATE TABLE IF NOT EXISTS mysql_migrations(version INT PRIMARY KEY,applied_at VARCHAR(32) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin');
 const known=(await db.all('SELECT version FROM mysql_migrations ORDER BY version')).map(r=>r.version);
 if(known.some(v=>!steps.some(s=>s.version===v)))throw Error('Database is newer than this application; downgrade refused.');
 for(const step of steps){if(known.includes(step.version))continue;
  for(const sql of step.statements)await db.exec(sql+' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin');
  await db.run('INSERT INTO mysql_migrations VALUES(?,?)',step.version,new Date().toISOString());
 }
}
