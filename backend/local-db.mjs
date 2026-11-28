import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
export function openLocalDatabase(directory='.local'){
 mkdirSync(directory,{recursive:true});const db=new DatabaseSync(directory+'/feedback.sqlite');db.exec('PRAGMA journal_mode = WAL');
 db.exec('CREATE TABLE IF NOT EXISTS local_migrations (tag TEXT PRIMARY KEY)');
 const journal=JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json',import.meta.url),'utf8'));
 for(const entry of journal.entries){if(db.prepare('SELECT tag FROM local_migrations WHERE tag = ?').get(entry.tag))continue;const sql=readFileSync(new URL('../drizzle/'+entry.tag+'.sql',import.meta.url),'utf8');db.exec('BEGIN');try{db.exec(sql);db.prepare('INSERT INTO local_migrations (tag) VALUES (?)').run(entry.tag);db.exec('COMMIT')}catch(error){db.exec('ROLLBACK');throw error}}
 return {prepare(sql){let values=[];const stmt=db.prepare(sql),api={bind(...args){values=args;return api},async first(){return stmt.get(...values)||null},async run(){return stmt.run(...values)}};return api},close(){db.close()}};
}
