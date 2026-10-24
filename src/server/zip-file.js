import {open,unlink} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
const fail=message=>Object.assign(Error(message),{status:413});
export async function writeZipFile(target,entries,{maxBytes=Infinity}={}){
 const file=await open(target,'wx',0o600),central=[],names=new Set();let offset=0,expanded=0;
 async function write(bytes){if(offset+bytes.length>maxBytes||offset+bytes.length>0xffffffff)throw fail('Пакет превышает лимит '+maxBytes/1048576+' МБ');let n=0;while(n<bytes.length)n+=(await file.write(bytes,n,bytes.length-n)).bytesWritten;offset+=bytes.length;}
 try{for await(const entry of entries){if(names.has(entry.name)||names.size>=65534)throw Error('Duplicate ZIP entry');names.add(entry.name);const name=Buffer.from(entry.name),start=offset,h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x808,6);h.writeUInt16LE(name.length,26);await write(h);await write(name);let crc=0xffffffff,size=0;
 for await(const bytes of entry.path?createReadStream(entry.path,{highWaterMark:65536}):[typeof entry.bytes==='string'?Buffer.from(entry.bytes):entry.bytes]){size+=bytes.length;expanded+=bytes.length;if(expanded>maxBytes)throw fail('Распакованный пакет превышает лимит');for(const b of bytes)crc=table[(crc^b)&255]^(crc>>>8);await write(bytes);}crc=(crc^0xffffffff)>>>0;const d=Buffer.alloc(16);d.writeUInt32LE(0x08074b50);d.writeUInt32LE(crc,4);d.writeUInt32LE(size,8);d.writeUInt32LE(size,12);await write(d);const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x808,8);c.writeUInt32LE(crc,16);c.writeUInt32LE(size,20);c.writeUInt32LE(size,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(start,42);central.push(c,name);}
 const start=offset;for(const b of central)await write(b);const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(names.size,8);end.writeUInt16LE(names.size,10);end.writeUInt32LE(offset-start,12);end.writeUInt32LE(start,16);await write(end);await file.sync();return offset;
 }catch(e){await file.close();await unlink(target).catch(()=>{});throw e;}finally{await file.close().catch(()=>{});}
}
