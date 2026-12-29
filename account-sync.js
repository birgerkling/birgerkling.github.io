(() => {
  'use strict';
  const api='https://burgerblox-accounts.birger-kling.chatgpt.site';
  const sessionKey='burgerblox:cloud-account:v1', syncKey='burgerblox:cloud-revision:v1', guestKey='burgerblox:guest-backup:v1';
  const displayKey='burgerblox:display-name';
  const steel='steelborn.tier1.v1';
  const keys=[steel,'burgerblox:advent:2026','burgerblox:christmas-skins','burgerblox:bongo-progress:v1','burgerblox:bongo-settings:v1',
    'garden-defense.profile.v1','garden-defense.match.v1','garden-defense.cucumber-owned','garden-defense.juice-owned',
    'legend-of-bloo.accounts.v1','legend-of-bloo.seeds','legend-of-bloo.progress','gilowise.save','snackdown-save','snackdown-accounts-v1','burgerblox:advent:2026:snackdown:2'];
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
  const localSaves=()=>Object.fromEntries(keys.flatMap(key=>{const value=localStorage.getItem(key);return value===null?[]:[[key,value]]}));
  function installSaves(data) {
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
  async function sync(pull=false){
    if(syncing||!session||read(sessionKey)?.token!==session.token)return false;
    syncing=true;
    try{
      const run=async()=>{
        if(read(sessionKey)?.token!==session.token)return false;
        let baseline=read(syncKey);
        if(!baseline||baseline.token!==session.token)return false;
        let current=localSaves(),changes=diff(current,baseline.saves);
        if(Object.keys(changes).length){
          for(let attempt=0;attempt<2;attempt++){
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
            if(conflicts.length){
              if(form)show('Kontot har nya sparningar från en annan enhet. Dina lokala sparningar finns kvar. Logga in igen för att hämta molnversionen.');
              return false;
            }
            baseline={token:session.token,revision:data.revision,saves:baseline.saves};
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
    finally{syncing=false;}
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
    render();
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
          installSaves(transfer?{...data.saves,[steel]:guest[steel]}:data.saves);
        }
        session={name:data.name,token:data.token};
        write(sessionKey,session);
        write(syncKey,{token:session.token,revision:data.revision,saves:data.saves});
        localStorage.setItem(displayKey,data.name);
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
    saveButton.onclick=()=>{void sync();};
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
  if(session){
    setInterval(()=>{void sync();},3000);
    addEventListener('visibilitychange',()=>{if(document.hidden)void sync();});
    addEventListener('pagehide',()=>{void sync();});
  }
})();


