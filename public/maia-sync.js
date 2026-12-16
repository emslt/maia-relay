(function(root){
'use strict';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function apply(state,tx){
 if(!tx||!Array.isArray(tx.changes)||!tx.changes.length||tx.changes.length>100)return {ok:false,reason:'Transaction invalide'};
 const next=structuredClone(state); const ids=new Set();
 for(const c of tx.changes){if(!c||typeof c.id!=='string'||!/^[-a-f0-9]{36}$/.test(c.id)||ids.has(c.id))return {ok:false,reason:'Identifiant invalide'};ids.add(c.id);
 const current=next[c.id]??null;if(!equal(current,c.before))return {ok:false,reason:'Conflit : tâche modifiée depuis votre lecture'};
 if(c.after===null)delete next[c.id];else {if(typeof c.after?.title!=='string'||!c.after.title.trim()||c.after.title.length>200||typeof c.after.done!=='boolean')return {ok:false,reason:'Tâche invalide'};next[c.id]={title:c.after.title,done:c.after.done};}}
 if(Object.keys(next).length>100)return {ok:false,reason:'Limite de 100 tâches'};return {ok:true,state:next};
}
const inverse=tx=>tx.changes.map(c=>({id:c.id,before:c.after,after:c.before}));
root.MaiaSync={apply,inverse};if(typeof module!=='undefined')module.exports=root.MaiaSync;
})(globalThis);
