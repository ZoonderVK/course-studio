import {resolve,dirname} from 'node:path';
import {readFileSync} from 'node:fs';
export const version=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url))).version;
export function loadConfig(env=process.env){
 const num=(key,n,zero=false)=>{const s=env[key]??String(n),v=Number(s);if(!/^\d+$/.test(s)||!Number.isSafeInteger(v)||v<(zero?0:1)||v>1048576)throw Error('Invalid '+key);return v;};
 const mb=(key,n,zero=false)=>num(key,n,zero)*1048576,dbFile=env.DB_FILE||'data/studio.sqlite',base=dirname(resolve(dbFile===':memory:'?'data/studio.sqlite':dbFile)),port=num('PORT',3000);if(port>65535)throw Error('Invalid PORT');
 if(env.APP_ORIGIN&&new URL(env.APP_ORIGIN).origin!==env.APP_ORIGIN)throw Error('APP_ORIGIN must be an origin without trailing slash');
 const dbEngine=env.DB_ENGINE||'mysql';if(!['sqlite','mysql'].includes(dbEngine))throw Error('Invalid DB_ENGINE: sqlite or mysql');
 const offline=env.STUDIO_MODE==='desktop';if(env.STUDIO_MODE&&!['desktop','server'].includes(env.STUDIO_MODE))throw Error('Invalid STUDIO_MODE');if(offline&&(dbEngine!=='sqlite'||!['127.0.0.1','::1'].includes(env.HOST||'127.0.0.1')))throw Error('Desktop mode requires SQLite and a loopback HOST');
 const mysqlPort=num('MYSQL_PORT',3306),poolSize=num('MYSQL_POOL_SIZE',10),database=env.MYSQL_DATABASE||'course_studio';
 if(mysqlPort>65535||poolSize<4||poolSize>100)throw Error('Invalid MYSQL_PORT or MYSQL_POOL_SIZE (4–100)');
 if(!/^[A-Za-z0-9_]{1,64}$/.test(database))throw Error('Invalid MYSQL_DATABASE');
 if(env.MYSQL_SSL!==undefined&&!['true','false'].includes(env.MYSQL_SSL))throw Error('Invalid MYSQL_SSL');
 if(env.MYSQL_SSL_CA&&env.MYSQL_SSL!=='true')throw Error('MYSQL_SSL_CA requires MYSQL_SSL=true');
 const mysql={host:env.MYSQL_HOST||'127.0.0.1',port:mysqlPort,database,user:env.MYSQL_USER||'studio',password:env.MYSQL_PASSWORD||'',poolSize,ssl:env.MYSQL_SSL==='true',caFile:env.MYSQL_SSL_CA?resolve(env.MYSQL_SSL_CA):null,connectTimeout:num('MYSQL_CONNECT_TIMEOUT_SECONDS',10)*1000};
 const mysqlMode=env.MYSQL_MODE||'external';if(!['external','local'].includes(mysqlMode))throw Error('Invalid MYSQL_MODE');
 return {version,dbEngine,dbFile,offline,environmentFile:env===process.env?resolve('.env'):null,workspaceDir:env.WORKSPACE_DIR?resolve(env.WORKSPACE_DIR):null,serverName:env.STUDIO_SERVER_NAME||'',appOrigin:env.APP_ORIGIN||'',workspaceId:env.STUDIO_WORKSPACE_ID||'',mysql,mysqlMode,mysqlDataDir:resolve(env.MYSQL_DATA_DIR||resolve(base,'mysql')),mysqlBin:env.MYSQL_BIN?resolve(env.MYSQL_BIN):null,port,host:env.HOST||'127.0.0.1',mediaDir:resolve(env.MEDIA_DIR||resolve(base,'media')),tempDir:resolve(env.TEMP_DIR||resolve(base,'tmp')),backupDir:resolve(env.BACKUP_DIR||'backups'),timeout:num('REQUEST_TIMEOUT_SECONDS',600)*1000,maxExports:num('MAX_CONCURRENT_EXPORTS',2),limits:{imageBytes:mb('MAX_IMAGE_MB',25),videoBytes:mb('MAX_VIDEO_MB',100),fileBytes:mb('MAX_FILE_MB',25),jsonBytes:mb('MAX_JSON_IMPORT_MB',40),sourceZipBytes:mb('MAX_SOURCE_ZIP_MB',500),scormBytes:mb('MAX_SCORM_MB',200),htmlBytes:mb('MAX_HTML_MB',500),totalAssets:mb('MAX_COURSE_MEDIA_MB',0,true),questionBytes:mb('MAX_QUESTION_XLSX_MB',5),questionImportBytes:mb('MAX_QUESTION_IMPORT_MB',8),questionExpandedBytes:mb('MAX_QUESTION_EXPANDED_MB',32),sourceFileCount:num('MAX_SOURCE_FILES',5000)}};
}
export const assetLimit=(mime,limits)=>mime?.startsWith('image/')?limits.imageBytes:mime==='video/mp4'?limits.videoBytes:limits.fileBytes;
