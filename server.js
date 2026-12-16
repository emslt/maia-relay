const express=require('express');
const {createServer}=require('node:http');
const {Server}=require('socket.io');
const app=express(), server=createServer(app);
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set({'Referrer-Policy':'no-referrer','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});next()});
const io=new Server(server,{maxHttpBufferSize:262144});
app.use(express.static(__dirname+'/public'));
app.get('/health',(_,res)=>res.json({ok:true,version:'0.3.0'}));
io.on('connection',socket=>{
 let room,last=0,lastJoin=0;
 socket.on('join',(id,ack)=>{
 if(typeof ack!=='function')return;
 if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||Date.now()-lastJoin<500)return ack({ok:false});
 lastJoin=Date.now(); if(room)socket.leave(room);room=id;socket.join(room);ack({ok:true});
 });
 socket.on('message',(msg,ack)=>{
 if(typeof ack!=='function')return;
 if(!room||!msg||typeof msg!=='object'||typeof msg.iv!=='string'||!/^[a-f0-9]{24}$/.test(msg.iv)||typeof msg.data!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(msg.data)||msg.data.length>240000||Date.now()-last<20)return ack({ok:false});
 last=Date.now();io.to(room).emit('message',{iv:msg.iv,data:msg.data,sender:socket.id,time:Date.now()});ack({ok:true});
 });
});
server.listen(process.env.PORT||3000,'0.0.0.0');
