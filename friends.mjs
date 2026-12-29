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
 function render(data){
   const {list,invites}=data,inbox=list.filter(f=>!f.accepted&&!f.sent),count=inbox.length+invites.length;
   button.textContent='Friends'+(count?' ('+count+')':'');
   const key=JSON.stringify(data);
   if(previous===key)return;
   previous=key;body.replaceChildren();
   function group(title,items,actions){
     if(!items.length)return;
     body.append(el('h3',title));
     for(const f of items){
       const row=el('div','');
       row.append(el('bdi',f.name+(f.tier?' · Tier '+(f.tier===1?'I':'II'):'')));
       for(const [label,action] of actions){
         const b=el('button',label);
         b.onclick=()=>{
           if(action==='play'){
             if(!steel){location.assign('./steelborn.html?v=friends1#friends');return}
             panel.close();challenge(f);return;
           }
           if(action==='remove'&&!confirm('Remove '+f.name+' from Friends?'))return;
           refresh({action,name:f.name,room:f.room});
         };
         row.append(b);
       }
       body.append(row);
     }
   }
   group("STEELBORN",invites,[[steel?"Accept":"Open game","play"],["Decline","declineInvite"]]);
   group("Requests",inbox,[["Accept","accept"],["Decline","decline"]]);
   group("My friends",list.filter(f=>f.accepted),[[steel?"Invite":"STEELBORN","play"],["Remove","remove"]]);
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
     const res=await fetch(api,options),data=await res.json();
     if(!res.ok)throw Error(data.error||'Try again.');
     if(command?.action==='send')form.reset();
     if(command||status.dataset.failed==='1')status.textContent=command?.action==='send'?'Request sent!':'';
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
