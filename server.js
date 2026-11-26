const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const rooms={};
const srv=http.createServer((q,r)=>{fs.readFile(path.join(__dirname,'index.html'),(e,d)=>{r.writeHead(e?500:200,{'Content-Type':'text/html; charset=utf-8'});r.end(e?'error':d)})});
const wss=new WebSocketServer({server:srv});
wss.on('connection',ws=>{
ws.id=Math.random().toString(36).slice(2,10);
ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch(e){return}
if(m.join){const code=String(m.join).slice(0,8);ws.room=code;const first=!rooms[code];(rooms[code]=rooms[code]||new Set()).add(ws);ws.send(JSON.stringify({sys:'joined',id:ws.id,host:first}));return}
const set=rooms[ws.room];if(!set)return;
const out=JSON.stringify({topic:m.topic,data:m.data,peer:ws.id});
set.forEach(c=>c.readyState===1&&c.send(out))});
ws.on('close',()=>{const set=rooms[ws.room];if(!set)return;set.delete(ws);
const out=JSON.stringify({topic:'act',data:{t:'leave'},peer:ws.id});
set.forEach(c=>c.readyState===1&&c.send(out));if(!set.size)delete rooms[ws.room]})});
srv.listen(process.env.PORT||3000);
