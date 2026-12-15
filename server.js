const express=require('express');
const {createServer}=require('node:http');
const {Server}=require('socket.io');
const app=express(); const server=createServer(app);
const io=new Server(server,{maxHttpBufferSize:8192});
app.use(express.static(__dirname+'/public'));
app.get('/health',(_,res)=>res.json({ok:true}));
io.on('connection',socket=>{
 let room; let last=0;
 socket.on('join',(id,ack)=>{
 if(typeof ack!=='function')return;
 if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return ack({ok:false});
 if(room)socket.leave(room); room=id; socket.join(room); ack({ok:true});
 });
 socket.on('message',(msg,ack)=>{
 if(typeof ack!=='function')return;
 if(!room||typeof msg!=='string'||!msg.trim()||msg.length>1000||Date.now()-last<250)return ack({ok:false});
 last=Date.now(); io.to(room).emit('message',{text:msg,sender:socket.id,time:Date.now()}); ack({ok:true});
 });
});
server.listen(process.env.PORT||3000,'0.0.0.0');
