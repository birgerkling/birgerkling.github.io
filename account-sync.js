(() => {
  'use strict';
  const api='https://burgerblox-accounts.birger-kling.chatgpt.site';
  const sessionKey='burgerblox:cloud-account:v1', syncKey='burgerblox:cloud-revision:v1', guestKey='burgerblox:guest-backup:v1';
  const displayKey='burgerblox:display-name';
  const steel='steelborn.tier1.v1';
  const panic=['panic.gold.v1','panic1','panicTutor.seen','panicTutor.complete','hopBest'];
  const game=!!document.querySelector('script[data-panic-sync]');
  const keys=[...panic,steel,'burgerblox:advent:2026','burgerblox:christmas-skins','burgerblox:bongo-progress:v1','burgerblox:bongo-settings:v1',
    'garden-defense.profile.v1','garden-defense.match.v1','garden-defense.cucumber-owned','garden-defense.juice-owned',
    'legend-of-bloo.accounts.v1','legend-of-bloo.seeds','legend-of-bloo.progress','gilowise.save','snackdown-save','snackdown-accounts-v1','burgerblox:advent:2026:snackdown:2'];
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
  const localSaves=()=>Object.fromEntries(keys.flatMap(key=>{const value=localStorage.getItem(key);return value===null?[]:[[key,value]]}));
  function installSaves(data) {
    // A recovery copy belongs to the same player as the primary save.
    localStorage.removeItem('panic.gold.v1.backup');
    if(data['panic.gold.v1'])localStorage.setItem('panic.gold.v1.backup',data['panic.gold.v1']);
    for(const key of keys){
      if(Object.hasOwn(data,key))localStorage.setItem(key,data[key]);
      else localStorage.removeItem(key);
    }
  }
  function diff(current,previous){
    return Object.fromEntries(keys.filter(key=>(current[key]??null)!==(previous[key]??null)).map(key=>[key,current[key]??null]));
  }
  const form=document.querySelector('#burger-name');
  const status=document.querySelector('#burger-name-status');
  function show(message){if(status){status.textContent=message;status.hidden=false;}}
  let session=read(sessionKey);
  let syncing=false;
  async function request(path,method='GET',body,token){
    const headers={};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(token)headers.Authorization='Bearer '+token;
    const response=await fetch(api+path,{method,headers,keepalive:method==='PATCH'&&JSON.stringify(body).length<12000,signal:globalThis.AbortSignal?.timeout?.(15000),...(body!==undefined?{body:JSON.stringify(body)}:{}),credentials:'omit'});
    const data=await response.json();
    if(!response.ok&&response.status!==409){
      if(response.status===401&&path==='/api/account'&&read(sessionKey)?.token===token){
        write('burgerblox:offline:'+session.name,localSaves());
        localStorage.removeItem(sessionKey);localStorage.removeItem(syncKey);
        installSaves(read(guestKey)||{});localStorage.removeItem(guestKey);location.reload();
      }
      throw Error(data.error||'Kontotjänsten svarade inte.');
    }
    return {ok:response.ok,data};
  }
  // Transactions since a common revision. If its anchor has expired, do not guess.
  const emptyGold=()=>({version:1,balance:0,owned:Array.from({length:57},(_,i)=>[0,3,6].includes(i)),single:Array(57).fill(0),packs:Array(8).fill(0),receipts:[]})
  const safe=n=>Number.isSafeInteger(n)&&n>=0
  function guard(ok){if(!ok)throw Error('Unverified save history')}
  function deltaLog(base,branch){
    const ops=branch.ops||[],anchor=base.ops?.at(-1)?.[0]
    let start=anchor?ops.findIndex(o=>o[0]===anchor)+1:0
    guard(anchor?start>0:!branch.trimmed)
    return ops.slice(start)
  }
  function applyOp(w,op){
    const [id,type,i,n,cost]=op
    guard(typeof id==='string'&&id.length<=110&&safe(n))
    if(type==='earn'){
      const old=w.receipts.find(r=>r[0]===i)?.[1]||0
      guard(typeof i==='string'&&i.length<=64)
      if(n>old){
        w.balance+=n-old
        w.receipts=[[i,n],...w.receipts.filter(r=>r[0]!==i)].slice(0,128)
      }
    }else{
      guard(safe(i)&&safe(cost)&&cost>0&&(n===1||n===5))
      if(type==='unlock'&&w.owned[i])return
      guard(w.balance>=cost)
      if(type==='unlock'){guard(i<57&&n===1);w.owned[i]=true}
      else if(type==='pack'){guard(i<8&&n===1);w.packs[i]++}
      else {guard(type==='extra'&&w.owned[i]);w.single[i]+=n}
      w.balance-=cost
    }
    guard(safe(w.balance))
  }
  function mergeGold(old,left,right){
    let base=old?JSON.parse(old):emptyGold(),local=JSON.parse(left),remote=JSON.parse(right)
    const economic=w=>JSON.stringify([w.balance,w.owned,w.single,w.packs])
    for(let w of [base,local,remote])guard(w.version===1&&safe(w.balance)&&w.owned.length===57&&w.single.length===57&&w.packs.length===8&&w.single.every(safe)&&w.packs.every(safe)&&w.owned.every(v=>typeof v==='boolean'))
    let added=deltaLog(base,local),others=deltaLog(base,remote)
    for(let [ops,branch] of [[added,local],[others,remote]]){
      const copy=structuredClone(base)
      for(let o of ops)applyOp(copy,o)
      guard(economic(copy)===economic(branch))
    }
    let ids=new Set((remote.ops||[]).map(o=>o[0]))
    for(let op of added)if(!ids.has(op[0])){
      applyOp(remote,op);ids.add(op[0]);(remote.ops??=[]).push(op)
    }
    if(remote.ops?.length>256){remote.trimmed=true;remote.ops=remote.ops.slice(-256)}
    const rightState=JSON.parse(right);remote.favorites=[]
    for(let i=0;i<57;i++){
      const has=w=>w.favorites?.includes(i)===true
      if(has(local)!==has(base)?has(local):has(rightState))remote.favorites.push(i)
    }

    return JSON.stringify(remote)
  }
  function mergeStats(old,left,right){
    const [opts,stats,meta={}]=JSON.parse(left),[cloud,total,history={}]=JSON.parse(right)
    const [original,initial,before={}]=old?JSON.parse(old):[[70,100,1,60,1,1,50,60],[Array(10).fill(0),Array(10).fill(0)]]
    let added=deltaLog(before,meta),others=deltaLog(before,history)
    function add(rows,[id,j,values]){
      guard(typeof id==='string'&&(j===0||j===1)&&values.length===10&&values.every(v=>Number.isFinite(v)&&v>=0))
      rows[j]=rows[j].map((n,k)=>k?n+values[k]:Math.max(n,values[k]))
    }
    for(let [ops,branch] of [[added,stats],[others,total]]){
      let copy=structuredClone(initial)
      for(let op of ops)add(copy,op)
      guard(JSON.stringify(copy)===JSON.stringify(branch))
    }
    for(let op of added)if(!history.ops?.some(o=>o[0]===op[0])){
      add(total,op);(history.ops??=[]).push(op)
    }
    if(history.ops?.length>128){history.trimmed=true;history.ops=history.ops.slice(-128)}
    for(let i=0;i<opts.length;i++)if(opts[i]!==original[i]){
      guard(cloud[i]===original[i]||cloud[i]===opts[i]);cloud[i]=opts[i]
    }
    return JSON.stringify([cloud,total,history])
  }
  function mergePanic(key,old,left,right){
    guard(left&&right)
    if(key===panic[0])return mergeGold(old,left,right)
    if(key==='panic1')return mergeStats(old,left,right)
    if(key==='hopBest')return String(Math.max(+left,+right))
    return '1'
  }
  const recoveryKey=()=> 'burgerblox:panic-recovery:'+session.name
  function backupConflict(local,cloud){
    let key=recoveryKey(),saved=read(key)||[]
    const subset=obj=>Object.fromEntries(panic.filter(k=>obj[k]!=null).map(k=>[k,obj[k]]))
    const pair={local:subset(local),cloud:subset(cloud)}
    if(!saved.some(v=>JSON.stringify(v.pair)===JSON.stringify(pair)))write(key,[{date:Date.now(),pair},...saved])
  }
  function offerRecovery(){
    if(!form||!session||!read(recoveryKey())?.length||document.getElementById('recover-panic'))return
    const button=document.createElement('button')
    button.id='recover-panic';button.type='button';button.textContent='Återställ POTATO PANIC'
    button.onclick=()=>{
      let saved=read(recoveryKey()),options=saved.map((v,i)=>(i+1)+' · '+new Date(v.date).toLocaleString()).join('\n')
      const pick=saved[Number(prompt('Välj säkerhetskopia. Återställningen skapar en lokal gästkopia. Kontot påverkas inte.\n'+options))-1]
      if(!pick||session?.token!==read(sessionKey)?.token)return
      const copy=confirm('OK för enhetens version, Avbryt för molnversionen.')?pick.pair.local:pick.pair.cloud
      if(!confirm('Återställ som gäst efter utloggning? Din tidigare gästkopia sparas.'))return
      let guest=read(guestKey)||{}
      backupConflict(guest,copy)
      for(let k of panic)delete guest[k]
      write(guestKey,{...guest,...copy});show('Kopian är klar. Logga ut för att öppna den som gäst.')
    }
    form.append(button)
  }
  async function sync(pull=false){
    if(syncing){sync.again=true;return false}if(sync.blocked||!session||read(sessionKey)?.token!==session.token)return false;
    syncing=true;
    try{
      const run=async()=>{
        if(read(sessionKey)?.token!==session.token)return false;
        let baseline=read(syncKey);
        if(!baseline||baseline.token!==session.token)return false;
        let current=localSaves(),changes=diff(current,baseline.saves);
        if(Object.keys(changes).length){
          for(let attempt=0;attempt<4;attempt++){
            const {ok,data}=await request('/api/account','PATCH',{revision:baseline.revision,changes},session.token);
            if(read(sessionKey)?.token!==session.token)return false;
            if(ok){
              // Remember what was uploaded. Local writes during the request remain dirty.
              const merged={...baseline.saves};
              for(const [key,value] of Object.entries(changes))if(value===null)delete merged[key];else merged[key]=value;
              write(syncKey,{token:session.token,revision:data.revision,saves:merged});
              if(form)show('Inloggad som '+session.name+' · Sparat i molnet');
              return true;
            }
            // Identical writes or independent changes from another device.
            for(const key of Object.keys(changes))if((data.saves[key]??null)===changes[key])delete changes[key];
            const conflicts=Object.keys(changes).filter(key=>(data.saves[key]??null)!==(baseline.saves[key]??null));
            // A friend may accept during a bot match. Apply only the new win
            // to the current inventory, never restore fighters already sent away.
            if(conflicts.length===1&&conflicts[0]===steel&&data.saves[steel]&&changes[steel]){
              const old=JSON.parse(baseline.saves[steel]||'{"coins":0,"owned":["knight"]}');
              const local=JSON.parse(changes[steel]),cloud=JSON.parse(data.saves[steel]);
              const gain=local.coins-old.coins;
              if(gain>0&&JSON.stringify(old.owned)===JSON.stringify(local.owned)&&localStorage.getItem(steel)===changes[steel]&&Number.isSafeInteger(cloud.coins+gain)){
                cloud.coins+=gain;
                changes[steel]=JSON.stringify(cloud);
                localStorage.setItem(steel,changes[steel]);
                baseline={token:session.token,revision:data.revision,saves:{...baseline.saves,[steel]:data.saves[steel]}};
                write(syncKey,baseline);
                window.dispatchEvent(new Event('storage'));
                continue;
              }
            }
            if(conflicts.includes(steel)&&!form){
              if(!window.steelWarned)alert('STEELBORN har olika sparningar här och på kontot. Din lokala sparning finns kvar. Öppna BurgerBlox-menyn för att kontrollera synkningen.');
              window.steelWarned=true;
            }
            if(conflicts.length&&conflicts.every(k=>panic.includes(k))){
              if(Object.keys(diff(localSaves(),current)).length)return false
              const combined={}
              try{
                for(let k of conflicts)combined[k]=mergePanic(k,baseline.saves[k],changes[k],data.saves[k])
              }catch{
                backupConflict(current,data.saves);offerRecovery()
                const useCloud=confirm(game?'Save conflict or insufficient shared balance. Both copies are backed up. Load the account save? Cancel keeps both separate. Recovery is available in BurgerBlox.':'Sparningarna kan inte kombineras säkert. Båda har säkerhetskopierats. Hämta kontots version? Avbryt behåller dem separat. Du kan återställa via BurgerBlox.')
                if(read(sessionKey)?.token!==session.token||!useCloud){sync.blocked=true;return false}
                for(let k of conflicts)combined[k]=data.saves[k]??null
              }
              for(const [k,v] of Object.entries(combined)){
                if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)
                if(k===panic[0])localStorage.removeItem(k+'.backup')
                if(v===(data.saves[k]??null))delete changes[k];else changes[k]=v
              }
              conflicts.length=0
            }
            if(conflicts.length){
              if(form)show('Kontot har nya sparningar från en annan enhet. Dina lokala sparningar finns kvar. Logga in igen för att hämta molnversionen.');
              return false;
            }
            for(const k of keys)if(!(k in changes)&&localStorage.getItem(k)===(baseline.saves[k]??null)){
              if(k in data.saves)localStorage.setItem(k,data.saves[k]);else localStorage.removeItem(k);
              if(k===panic[0])localStorage.removeItem(k+'.backup');
            }
            baseline={token:session.token,revision:data.revision,saves:data.saves};
            write(syncKey,baseline);
            current=localSaves()
            window.dispatchEvent(new Event('panicMerged'))
            if(!Object.keys(changes).length)return true;
          }
          return false;
        }
        if(pull){
          const {data}=await request('/api/account','GET',undefined,session.token);
          if(read(sessionKey)?.token!==session.token)return false;
          if(Object.keys(diff(localSaves(),baseline.saves)).length)return false;
          installSaves(data.saves);
          write(syncKey,{token:session.token,revision:data.revision,saves:data.saves});
          window.dispatchEvent(new Event('storage'));
        }
        if(form)show('Inloggad som '+session.name+' · Sparat i molnet');
        return true;
      };
      return navigator.locks?await navigator.locks.request('burgerblox:cloud-sync',run):await run();
    }catch(error){if(form)show('Kunde inte synka just nu. Sparningen finns kvar här. '+error.message);return false;}
    finally{syncing=false;if(sync.again){sync.again=false;setTimeout(()=>sync(),100)}}
  }
  if(form){
    const name=form.querySelector('#burger-name-input');
    const pin=form.querySelector('#burger-pin-input');
    const fields=form.querySelector('#burger-account-fields');
    const actions=form.querySelector('#burger-account-actions');
    const logout=form.querySelector('#burger-account-logout');
    const saveButton=form.querySelector('#burger-account-save');
    function render(){
      fields.hidden=actions.hidden=Boolean(session);
      logout.hidden=saveButton.hidden=!session;
      name.value=session?.name||localStorage.getItem(displayKey)||'';
      if(session)show('Inloggad som '+session.name);
    }
    render();offerRecovery();
    const edit=document.querySelector('#edit-profile'),panel=document.querySelector('#profile');
    if(edit&&panel&&session){
      const f=panel.querySelector('form'),msg=f.querySelector('[role=alert]');
      edit.hidden=false;
      edit.onclick=()=>{f.reset();f.elements.nextName.value=session.name;msg.textContent='';panel.showModal()};
      f.querySelector('[type=button]').onclick=()=>panel.close();
      panel.onclose=()=>f.reset();
      panel.oncancel=e=>{if(f.querySelector('button').disabled)e.preventDefault()};
      f.onsubmit=async e=>{
        e.preventDefault();
        const {nextName,currentPin,newPin,repeatPin}=f.elements;
        if(newPin.value!==repeatPin.value){msg.textContent='De nya koderna är olika.';return}
        if(nextName.value.trim()===session.name&&!newPin.value){msg.textContent='Välj ett nytt namn eller en ny kod.';return}
        const body={name:nextName.value.trim(),currentPin:currentPin.value,newPin:newPin.value};
        const busy=v=>f.querySelectorAll('button,input').forEach(b=>b.disabled=v);
        busy(true);msg.textContent='Sparar…';
        try{
          if(read(sessionKey)?.token!==session.token)throw Error('Logga in igen.');
          const {ok,data}=await request('/api/profile','POST',body,session.token);
          if(!ok)throw Error(data.error);
          if(read(sessionKey)?.token!==session.token){location.reload();return}
          session.name=data.name;write(sessionKey,session);localStorage.setItem(displayKey,data.name);
          panel.close();render();show('Ändringar sparade · Inloggad som '+data.name);
        }catch(error){msg.textContent=error.message}
        finally{busy(false)}
      };
    }
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(session)return;
      const accountName=name.value.trim(),code=pin.value;
      if(accountName.length<2||!/^\d{4}$/.test(code)){
        show('Skriv ett namn och exakt fyra siffror.');
        return;
      }
      const create=event.submitter?.value==='register';
      // Optional BongoBot Easter egg; not an account or security boundary.
      if(!create && accountName==='secretBONGOBOT' && code==='4645'){
        pin.value='';
        location.assign('./bongobot.html');
        return;
      }
      const buttons=[...actions.querySelectorAll('button')];
      buttons.forEach(button=>button.disabled=true);
      try{
        const body={name:accountName,pin:code};
        if(create)body.saves=localSaves();
        const {ok,data}=await request(create?'/api/register':'/api/login','POST',body);
        if(!ok)throw Error(data.error);
        const guest=localSaves();
        write(guestKey,guest);
        if(!create){
          const transfer=guest[steel]&&!data.saves[steel]&&confirm('Det finns en lokal STEELBORN-sparning på den här enheten. Vill du kopiera den till '+data.name+'?');
          const next={...data.saves};
          if(transfer)next[steel]=guest[steel];
          if(!panic.some(k=>k in next)&&panic.some(k=>k in guest)&&confirm('Vill du kopiera dina lokala POTATO PANIC-framsteg till '+data.name+'?')){
            for(const k of panic)if(k in guest)next[k]=guest[k];
          }
          installSaves(next);
        }
        session={name:data.name,token:data.token};
        write(sessionKey,session);
        write(syncKey,{token:session.token,revision:data.revision,saves:data.saves});
        localStorage.setItem(displayKey,data.name);
        // Keep a guest's launch order when setting up a new account.
        const orderKey='burgerblox.menu.recentGames',order=read(orderKey);
        if(create&&Array.isArray(order)){
          const known=new Set(Array.from(document.querySelectorAll('[data-game]'),el=>el.dataset.game));
          const times={},at=Date.now();
          [...new Set(order)].filter(id=>known.has(id)).forEach((id,j)=>times[id]=at-j);
          write(orderKey+'.account',{session:session.token.slice(-24),times,pending:{...times}});
        }
        pin.value='';
        location.reload();
      }catch(error){show(error.message||'Kontotjänsten är inte tillgänglig just nu.');}
      finally{buttons.forEach(button=>button.disabled=false);}
    });
    logout.onclick=async()=>{
      if(!session)return;
      const success=await sync();
      if(!success){show('Spara först. Din senaste sparning finns kvar på enheten.');return;}
      try{await request('/api/logout','POST',{},session.token);}catch{show('Kunde inte logga ut just nu.');return;}
      localStorage.removeItem(sessionKey);localStorage.removeItem(syncKey);
      installSaves(read(guestKey)||{});
      localStorage.removeItem(guestKey);
      session=null;location.reload();
    };
    saveButton.onclick=()=>{sync.blocked=false;void sync();};
    if(session)void sync(true);
  }
  if(!form){
    addEventListener('storage',event=>{
      if(event.key===sessionKey && read(sessionKey)?.token!==session?.token)location.reload();
    });
  }
  if(document.querySelector('script[data-steel-sync]')){
    window.steelReady=session?sync(true):Promise.resolve();
    window.steelSave=()=>{if(session)void sync()};
  }
  if(form||document.querySelector('script[data-steel-sync]')){
    window.reloadSteel=async()=>{
      for(let i=0;i<5&&syncing;i++)await new Promise(r=>setTimeout(r,200));
      if(!await sync(true))return false;
      return sync(true);
    };
  }
  if(game&&session){
    window.panicReady=sync(true);
    window.panicPush=()=>{void sync()};
    const recent='burgerblox.menu.recentGames.account',at=Date.now();
    const cache=read(recent);
    const c=cache?.session===session.token.slice(-24)?cache:{session:session.token.slice(-24),times:{},pending:{}};
    c.pending['potato-panic']=c.times['potato-panic']=at;
    write(recent,c);
    request('/api/recent','POST',{id:'potato-panic',at},session.token).then(({data})=>{
      const state=read(recent);
      if(read(sessionKey)?.token!==session.token||state?.session!==c.session||state.pending['potato-panic']!==at)return;
      delete state.pending['potato-panic'];
      state.times['potato-panic']=data.recent['potato-panic'];
      write(recent,state);
    }).catch(()=>{});
  }
  if(session){
    setInterval(()=>{void sync();},3000);
    addEventListener('visibilitychange',()=>{if(document.hidden)void sync();});
    addEventListener('pagehide',()=>{void sync();});
  }
})();



