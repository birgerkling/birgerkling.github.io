const api="https://burgerblox-accounts.birger-kling.chatgpt.site/api/friends";
const session=()=>{try{return JSON.parse(localStorage.getItem('burgerblox:cloud-account:v1'))?.token}catch{}};
const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
export function friends(button,challenge){
 const token=session(),steel=!!challenge;
 const panel=el('dialog','');panel.id='bb-friends';document.body.append(panel);
 panel.innerHTML='<header><strong>Friends</strong><button type="button" aria-label="Close">✕</button></header><form><input required minlength="2" maxlength="24" autocomplete="off" placeholder="BurgerBlox name" aria-label="BurgerBlox name"><button>Send request</button></form><small role="status"></small><section></section>';
 const form=panel.querySelector('form'),input=form.querySelector('input'),status=panel.querySelector('small'),body=panel.querySelector('section');
 panel.querySelector('button').onclick=()=>panel.close();
 let busy=false,previous='';
 function confirmAction(text,run){
   const check=el('dialog','');check.id='bb-review';
   const yes=el('button','Confirm'),no=el('button','Back');
   check.append(el('strong','Review'),el('p',text),no,yes);
   no.onclick=()=>check.close();
   yes.onclick=()=>{check.close();run()};
   check.onclose=()=>check.remove();
   document.body.append(check);check.showModal();
 }
 let stock,editing=false;
 const editor=el('article','');panel.insertBefore(editor,body);
 const summary=x=>[x.coins?x.coins+' Coins':'',...x.classes.map(c=>c==='sun'?'SUN WARRIOR':c.toUpperCase())].filter(Boolean).join(' + ')||'Nothing';
 function finishEdit(){
   editor.replaceChildren();editing=false;body.hidden=form.hidden=false;
   status.textContent='';
 }
 panel.addEventListener('close',()=>{if(editing)finishEdit()});
 function compose(friend,kind){
   editing=true;body.hidden=form.hidden=true;status.textContent='';
   editor.append(el('h3',(kind==='trade'?'Trade with ':'Give to ')+friend.name));
   function bundle(label,own){
     const field=el('fieldset',''),legend=el('legend',label);
     field.append(legend);
     const coins=el('input','');coins.type='number';coins.min=0;coins.step=1;coins.inputMode='numeric';
     coins.placeholder=own?'Coins · '+stock.coins+' available':'Coins';
     coins.setAttribute('aria-label',label+' Coins');
     if(own)coins.max=stock.coins;
     field.append(coins);
     for(const id of ['titan','volt','pharaoh','inferno','ogre','cyburai','warden','sun','colossus','death','chronos']){
       if(stock.owned.includes(id)!==own)continue;
       const b=el('button',id==='sun'?'SUN WARRIOR':id.toUpperCase());b.dataset.id=id;b.setAttribute('aria-pressed','false');
       b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
       field.append(b);
     }
     editor.append(field);
     return ()=>({coins:Number(coins.value),classes:[...field.querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.id)});
   }
   const give=bundle('You send',true),want=kind==='trade'?bundle('You receive',false):()=>({coins:0,classes:[]});
   const submit=el('button','Send request'),back=el('button','Back');
   submit.onclick=()=>{
     if([...editor.querySelectorAll('input')].some(i=>!i.reportValidity()))return;
     const g=give(),w=want();
     if(!g.coins&&!g.classes.length||kind==='trade'&&!w.coins&&!w.classes.length){status.textContent='Select fighters or Coins for each side.';return}
     if(g.coins&&w.coins){status.textContent='Only put Coins on one side.';return}
     confirmAction(friend.name+'\nYou send: '+summary(g)+'\nYou receive: '+summary(w)+'\nTransfers when accepted. Send request?',()=>{
     finishEdit();refresh({action:'offer',kind,name:friend.name,give:g,want:w});});
   };
   back.onclick=finishEdit;
   editor.append(el('p','Selected fighters leave your account when accepted. KNIGHT always stays.'),submit,back);
   panel.scrollTop=0;
 }
 function showOffers(offers){
   if(!offers.length)return;
   body.append(el('h3','Trades & gifts'));
   for(const {id,name,goods,sent} of offers){
     const row=el('div',''),send=summary(sent?goods.give:goods.want),receive=summary(sent?goods.want:goods.give);
     const text=(goods.kind==='give'?'Gift':'Trade')+(sent?' to ':' from ')+name+'\nYou send: '+send+'\nYou receive: '+receive;
     row.append(el('strong',text));
     for(const [label,action] of sent?[['Cancel','cancelOffer']]:[['Accept','acceptOffer'],['Decline','rejectOffer']]){
       const b=el('button',label);
       b.onclick=()=>{if(action==='acceptOffer')confirmAction(text+'\nAccept this transfer now?',()=>refresh({action,id}));else refresh({action,id})};
       row.append(b);
     }
     body.append(row);
   }
 }
 function render(data){
   const offers=data.offers||[];
   if(!editing)stock=data.inventory;
   const {list,invites}=data,inbox=list.filter(f=>!f.accepted&&!f.sent),count=inbox.length+invites.length+offers.filter(o=>!o.sent).length;
   button.textContent='Friends'+(count?' ('+count+')':'');
   const key=JSON.stringify(data);
   if(previous===key)return;
   previous=key;body.replaceChildren();
   function group(title,items,actions){
     if(!items.length)return;
     body.append(el('h3',title));
     for(const f of items){
       const row=el('div','');
       row.append(el('bdi',f.name+(f.tier?' · Tier '+('I'.repeat(f.tier)):'')));
       for(const [label,action] of actions){
         const b=el('button',label);
         b.onclick=()=>{
           if(action==='trade'||action==='give'){compose(f,action);return}
           if(action==='play'){
             if(!steel){location.assign('./steelborn.html?v=divine1#friends');return}
             panel.close();challenge(f);return;
           }
           if(action==='remove')return confirmAction('Remove '+f.name+' from Friends?',()=>refresh({action,name:f.name}));
           refresh({action,name:f.name,room:f.room});
         };
         row.append(b);
       }
       body.append(row);
     }
   }
   group("STEELBORN",invites,[[steel?"Accept":"Open game","play"],["Decline","declineInvite"]]);
   showOffers(offers);
   group("Requests",inbox,[["Accept","accept"],["Decline","decline"]]);
   group("My friends",list.filter(f=>f.accepted),[[steel?"Invite":"STEELBORN","play"],["Trade","trade"],["Give","give"],["Remove","remove"]]);
   group("Sent",list.filter(f=>!f.accepted&&f.sent),[["Cancel","cancel"]]);
   if(!list.length)body.append(el("p","Enter a friend's BurgerBlox name to get started."));
 }
 async function refresh(command){
   if(busy&&command){await new Promise(r=>setTimeout(r,150));return refresh(command)}
   if(busy||!token||token!==session())return;
   busy=true;
   try{
     const headers={Authorization:'Bearer '+token};
     const options={headers,signal:AbortSignal.timeout(8000),cache:'no-store'};
     if(command){panel.querySelectorAll('section button,form button').forEach(b=>b.disabled=true);status.textContent='…';options.method='POST';headers['Content-Type']='application/json';options.body=JSON.stringify(command)}
     if(command?.action==='acceptOffer'&&window.reloadSteel&&!await window.reloadSteel())throw Error('Sync your account before accepting.');
     const res=await fetch(api,options),data=await res.json();
     if(!res.ok)throw Error(data.error||'Try again.');
     if(command?.action==='send')form.reset();
     let note=command?.action==='acceptOffer'?'Transfer complete!':command?.action==='offer'||command?.action==='send'?'Request sent!':'';
     if(data.inventory&&window.reloadSteel){
       const local=JSON.parse(localStorage.getItem('steelborn.tier1.v1')||'{"coins":0,"owned":["knight"]}');
       if(local.coins!==data.inventory.coins||JSON.stringify(local.owned)!==JSON.stringify(data.inventory.owned)){
         if(!await window.reloadSteel())note='Refresh to sync your account.';
       }
     }
     if(command||note||status.dataset.failed==='1')status.textContent=note;
     status.dataset.failed='0';render(data);
   }catch(e){status.dataset.failed='1';status.textContent=e.message}
   finally{busy=false;if(command)panel.querySelectorAll('section button,form button').forEach(b=>b.disabled=false)}
 }
 form.onsubmit=e=>{e.preventDefault();refresh({action:'send',name:input.value})};
 button.onclick=()=>{
   if(!token){form.hidden=true;status.textContent='Log in on BurgerBlox to play with friends.'}
   else refresh();
   panel.showModal();
 };
 if(!token)return;
 refresh();
 if(steel&&location.hash==='#friends')button.click();
 setInterval(()=>{if(!document.hidden&&(panel.open||button.getClientRects().length))refresh()},6000);
}
const menu=document.querySelector('#burger-friends');
if(menu&&session()){menu.hidden=false;friends(menu)}
