'use strict';
const $=id=>document.getElementById(id);
let socket,joined=false,key,room,epoch=0;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function log(s){$('log').textContent+=new Date().toLocaleTimeString()+' '+s+'\n';$('log').scrollTop=$('log').scrollHeight}
function state(s){$('status').textContent=s;$('send').disabled=!joined}
async function setup(fresh=false){
 const e=++epoch;socket?.disconnect();joined=false;key=null;state('Initialisation…');$('connect').disabled=true;$('new').disabled=true;
 try{
 if(!crypto.subtle)throw Error('HTTPS ou localhost requis');
 let secret=location.hash.slice(1);
 if(fresh||!secret)secret=hex(crypto.getRandomValues(new Uint8Array(32)));
 if(!/^[a-f0-9]{64}$/.test(secret))throw Error('Lien incompatible : créer une nouvelle session 0.2');
 const material=await crypto.subtle.importKey('raw',bytes(secret),'HKDF',false,['deriveKey','deriveBits']);
 const params=info=>({name:'HKDF',hash:'SHA-256',salt:enc.encode('maia-relay-v0.2'),info:enc.encode(info)});
 const k=await crypto.subtle.deriveKey(params('message-key'),material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const r=hex(await crypto.subtle.deriveBits(params('room-id'),material,256));
 if(e!==epoch)return;key=k;room=r;location.hash=secret;$('invite').value=location.href;$('messages').replaceChildren();$('cryptoStatus').textContent='AES-256-GCM actif — clé locale';log('Clé et identifiant de session dérivés localement');connect();
 }catch(err){state('Session indisponible');$('cryptoStatus').textContent=err.message;log(err.message)}finally{if(e===epoch){$('connect').disabled=!key;$('new').disabled=false}}
}
function connect(){if(!key)return;socket?.disconnect();joined=false;state('Connexion…');const mode=$('mode').value;const s=socket=io({transports:mode==='auto'?['polling','websocket']:[mode],reconnection:true});
 s.on('connect',()=>{if(s!==socket)return;log('Connecté : '+s.io.engine.transport.name);s.io.engine.on('upgrade',t=>{if(s!==socket)return;log('Transport changé : '+t.name);if(joined)state('Connecté — '+t.name)});s.timeout(5000).emit('join',room,(err,r)=>{if(s!==socket||!s.connected)return;joined=!err&&!!r?.ok;state(joined?'Connecté — '+s.io.engine.transport.name:'Session refusée');log(joined?'Session rejointe':'Échec session')})});
 s.on('disconnect',r=>{if(s!==socket)return;joined=false;state('Déconnecté');log('Déconnexion : '+r)});s.on('connect_error',e=>{if(s!==socket)return;joined=false;state('Échec de connexion');log(e.message)});s.io.on('reconnect_attempt',n=>{if(s===socket)log('Tentative de reconnexion '+n)});
 const seen=new Set();let queue=Promise.resolve();s.on('message',m=>{queue=queue.then(async()=>{if(s!==socket||!key)return;try{if(seen.has(m.iv))return;const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(m.iv),additionalData:enc.encode(room)},key,un64(m.data));if(s!==socket)return;seen.add(m.iv);if(seen.size>5000)seen.delete(seen.values().next().value);const p=document.createElement('p');p.textContent=new Date(m.time).toLocaleTimeString()+' '+(m.sender===s.id?'Moi':'Participant')+' : '+dec.decode(plain);$('messages').append(p);$('messages').scrollTop=$('messages').scrollHeight;log('Message chiffré reçu et authentifié')}catch{log('Message rejeté : authentification cryptographique échouée')}})});
}
$('connect').onclick=connect;$('disconnect').onclick=()=>socket?.disconnect();$('new').onclick=()=>setup(true);
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('invite').value);log('Lien copié')}catch{$('invite').select()}};
$('copylog').onclick=async()=>{try{await navigator.clipboard.writeText($('log').textContent)}catch{log('Copier manuellement le diagnostic')}};
$('form').onsubmit=async e=>{e.preventDefault();if(!joined)return;const s=socket,msg=$('msg').value;if(!msg.trim())return;$('send').disabled=true;try{const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(room)},key,enc.encode(msg));if(s!==socket||!joined)return;s.timeout(5000).emit('message',{iv:hex(iv),data:b64(data)},(err,r)=>{if(s!==socket)return;if(!err&&r?.ok){if($('msg').value===msg)$('msg').value='';log('Enveloppe chiffrée transmise')}else log('Envoi non confirmé');$('send').disabled=!joined})}catch{log('Échec du chiffrement ou de l’envoi');$('send').disabled=!joined}};
setup();
