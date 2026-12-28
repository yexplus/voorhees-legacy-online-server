const http=require('http');
let rooms=new Map();
function send(res,obj){res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify(obj));}
http.createServer((req,res)=>{
  let body='';req.on('data',c=>body+=c);req.on('end',()=>{
    let data={};try{data=JSON.parse(body||'{}')}catch(e){}
    const now=Date.now();
    for(const [id,r] of rooms) if(now-r.updated>30000) rooms.delete(id);
    if(req.url==='/rooms'&&req.method==='GET') return send(res,{rooms:[...rooms.values()]});
    if(req.url==='/rooms'&&req.method==='POST'){
      const id=data.id||Math.random().toString(36).slice(2,10);
      for(const [oid,r] of rooms) if(oid!==id&&r.ip===((data.ip||(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress))&&r.port===(data.port||7777)) rooms.delete(oid);
      rooms.set(id,{id,name:data.name||'Public Room',host:data.host||'',steamId:String(data.steamId||'').replace(/\D/g,'').slice(0,20),roomName:String(data.roomName||'').replace(/["\\|]/g,'').slice(0,20)||'Public Room',ip:data.ip||(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress,port:data.port||7777,players:data.players||1,maxPlayers:data.maxPlayers||8,map:data.map||'',mode:data.mode||'Hunt',machine:data.machine||'',order:data.order||'',updated:now});
      return send(res,{ok:true,id});
    }
    if(req.url==='/heartbeat'&&req.method==='POST'){
      const r=rooms.get(data.id); if(r){r.players=data.players||r.players;r.maxPlayers=data.maxPlayers||r.maxPlayers;if(data.steamId)r.steamId=String(data.steamId).replace(/\D/g,'').slice(0,20);if(data.roomName!==undefined)r.roomName=String(data.roomName).replace(/["\\|]/g,'').slice(0,20)||'Public Room';r.updated=now;}
      return send(res,{ok:!!r});
    }
    send(res,{ok:true});
  });
}).listen(process.env.PORT||3000);
