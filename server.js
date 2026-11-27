const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const rooms={};
const T={'/':['index.html','text/html; charset=utf-8'],'/index.html':['index.html','text/html; charset=utf-8'],'/manifest.json':['manifest.json','application/manifest+json'],'/sw.js':['sw.js','text/javascript'],'/icon-192.png':['icon-192.png','image/png'],'/icon-512.png':['icon-512.png','image/png']};
const srv=http.createServer((q,r)=>{const t=T[q.url.split('?')[0]];if(!t){r.writeHead(404);return r.end('not found')}fs.readFile(path.join(__dirname,t[0]),(e,d)=>{r.writeHead(e?500:200,{'Content-Type':t[1]});r.end(e?'error':d)})});
const wss=new WebSocketServer({server:srv});
const send=(c,o)=>{if(c.readyState===1)c.send(JSON.stringify(o))};
wss.on('connection',ws=>{
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
if(m.join){
const code=String(m.join).slice(0,8),uid=String(m.uid||Math.random().toString(36).slice(2,10)).slice(0,24);
let r=rooms[code];
if(m.host){
if(r&&r.host&&r.host!==uid&&[...r.set].some(c=>c.id===r.host))return send(ws,{sys:'denied',why:'taken'});
if(!r)r=rooms[code]={set:new Set(),host:uid};
r.host=uid}
else if(!r||!r.host)return send(ws,{sys:'denied',why:'none'});
[...r.set].forEach(c=>{if(c.id===uid){c.room=null;r.set.delete(c);try{c.close()}catch(e){}}});
ws.id=uid;ws.room=code;r.set.add(ws);send(ws,{sys:'joined',id:uid});return}
const r=rooms[ws.room];if(!r)return;
const out=JSON.stringify({topic:m.topic,data:m.data,peer:ws.id});
r.set.forEach(c=>{if(c.readyState===1)c.send(out)})});
ws.on('close',()=>{const code=ws.room,r=rooms[code];if(!r||!r.set.has(ws))return;r.set.delete(ws);
const out=JSON.stringify({topic:'act',data:{t:'leave'},peer:ws.id});
r.set.forEach(c=>{if(c.readyState===1)c.send(out)});
if(!r.set.size)setTimeout(()=>{if(rooms[code]===r&&!r.set.size)delete rooms[code]},120000)})});
srv.listen(process.env.PORT||3000);
