export const migrations=[{version:1,sql:`
  CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','author')),created_at TEXT NOT NULL);
  CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL,csrf TEXT NOT NULL);
  CREATE TABLE courses(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES users(id),revision INTEGER NOT NULL DEFAULT 1,document TEXT NOT NULL,updated_at TEXT NOT NULL);
  CREATE TABLE members(course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('editor','viewer')),PRIMARY KEY(course_id,user_id));
  CREATE TABLE revisions(course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,revision INTEGER NOT NULL,document TEXT NOT NULL,author_id TEXT NOT NULL REFERENCES users(id),created_at TEXT NOT NULL,PRIMARY KEY(course_id,revision));
  CREATE TABLE assets(id TEXT PRIMARY KEY,course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,name TEXT NOT NULL,mime TEXT NOT NULL,bytes BLOB NOT NULL);
  CREATE INDEX idx_sessions_expiry ON sessions(expires_at);
`},{version:2,sql:'CREATE TABLE theme_presets(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,name TEXT NOT NULL,theme TEXT NOT NULL);'},{version:3,sql:'CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);'},{version:4,sql:`ALTER TABLE assets RENAME TO legacy_assets; CREATE TABLE assets(id TEXT PRIMARY KEY,course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,name TEXT NOT NULL,mime TEXT NOT NULL,storage_key TEXT NOT NULL,sha256 TEXT NOT NULL,size INTEGER NOT NULL CHECK(size>=0)); CREATE INDEX idx_assets_course ON assets(course_id); CREATE INDEX idx_assets_hash ON assets(course_id,mime,sha256);` }];
export function runMigrations(db,steps=migrations){
  db.exec('CREATE TABLE IF NOT EXISTS migrations(version INTEGER PRIMARY KEY,applied_at TEXT NOT NULL)');
  const known=db.prepare('SELECT version FROM migrations ORDER BY version').all().map(r=>r.version);
  if(known.some(v=>!steps.some(s=>s.version===v)))throw new Error('Database is newer than this application; downgrade refused.');
  for(const step of steps){if(known.includes(step.version))continue;
    db.exec('BEGIN IMMEDIATE');try{
      // Check again under a write lock in case two startup processes overlap.
      if(!db.prepare('SELECT 1 FROM migrations WHERE version=?').get(step.version)){
        db.exec(step.sql);db.prepare('INSERT INTO migrations VALUES(?,?)').run(step.version,new Date().toISOString());
      }
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e;}
  }
}
