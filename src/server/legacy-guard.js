import {existsSync} from 'node:fs';
import {assertStopped} from './process-lock.js';
export async function assertLegacyMigrated(db,config){
 if(db.dialect!=='mysql'||!existsSync(config.dbFile))return;
 assertStopped(config.dbFile);
 if(!await db.get('SELECT 1 FROM settings WHERE `key`=?','storage:sqlite-migration'))throw Error('Existing SQLite database detected. Stop the old server and run npm run migrate:mysql before starting MySQL or storage maintenance. SQLite has not been changed.');
}
