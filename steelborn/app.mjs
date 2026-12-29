import {heavens,avatar,burst,clearSky} from "./pantheon.mjs?v=divine1";
import {friends} from "../friends.mjs?v=divine1";
import {connect} from "./online.mjs?v=trade1";
import {status} from "./visuals.mjs?v=divine1";
import { Duel } from "./combat.mjs?v=divine1";
import { dt } from "./physics.mjs?v=divine1";
import { arena, X, F, U, brush } from "./arena.mjs";
import {actor,field} from "./art.mjs?v=divine1";
import {roster,classes,opponent} from "./data.mjs?v=divine1";
import {Progress,prize} from "./progress.mjs?v=divine1";
import {giant,timeWarp} from "./powers.mjs?v=divine1";
import { Effects } from "./effects.mjs?v=trade1";
import { audio, play, settings } from "./audio.mjs?v=divine1";
import { bind, keys, actions, names, short } from "./controls.mjs?v=divine1";
import { think, levels } from "./ai.mjs?v=divine1";
const $ = (s) => document.querySelector(s),
  c = $("canvas").getContext("2d"),
  modal = $("dialog");
c.imageSmoothingEnabled = false;
const touch =
  matchMedia("(any-pointer:coarse)").matches || navigator.maxTouchPoints > 0;
let game,
  mode,
  fx,
  paused = false,
  brain,
  delay = 0,
  ended = 0,
  last = 0,
  acc = 0,
  clock = 0,
  ready = 0;
function dialog(title, body, buttons) {
  modal.innerHTML = "<h2>" + title + "</h2>" + body;
  for (const [text, callback] of buttons) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => {
      modal.close();
      callback();
    };
    modal.append(b);
  }
  modal.showModal();
}
let net=null;
function search(invite){
 let token;
 try{token=JSON.parse(localStorage.getItem('burgerblox:cloud-account:v1'))?.token}catch{}
 if(!token){dialog("Online","<p>Log in to your BurgerBlox account first.</p>",[["BurgerBlox",()=>window.top.location.href='https://burgerblox.se/'],["Back",home]]);return}
 const fighter=picks[0];
 dialog(invite?"Friend match":"Searching for players…","<p>"+roster[fighter].name+" · Tier "+"I".repeat(roster[fighter].tier)+"</p><small>Same Tier · 50 Coins for a verified win. Both players must compete.</small>",[["Cancel",()=>net?.close()]]);
 if(invite)modal.querySelector("p").prepend(document.createTextNode(invite.name+" · "));
 net=connect(fighter,token,[...actions,"escape"],(side,opponent)=>{
   modal.close();
   picks[side]=fighter;picks[1-side]=opponent;
   start("online");
   let seed=812293;
   game.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   return game;
 },message=>{
   net=null;modal.close();home();
   if(message)dialog(message,"",[["Main menu",home]]);
 },invite);
}
addEventListener('pagehide',()=>net?.close());
function leaveOnline(){
 if(modal.open)return;
 resetInputs();
 dialog("Leave match?","<p>Online matches keep running.</p>",[["Keep playing",()=>{}],["Leave",()=>net?.close()]]);
}
function pause(event) {
  if(net?.started){
    if(game.result!==null)return;
    if(event?.type && event.type!=="click"){resetInputs();return}
    return leaveOnline();
  }
  if (!game || paused || game.result !== null) return;
  resetInputs();
  paused = true;
  for (const p of game.p) {
    p.keys.clear();
    p.guard = false;
    p.queue = p.motion = null;
  }
  dialog("Paused", "", [
    ["Resume", () => (paused = false)],
    ["Controls", help],
    ["Settings", options],
    ["Restart", () => start(mode)],
    ["Main menu", home],
  ]);
}
function back() {
  if (game) {
    paused = false;
    pause();
  }
}
modal.oncancel = (e) => {
  if(net&&!net.started){e.preventDefault();net.close();return}
  if (game) {
    e.preventDefault();
    if (game.result === null) {
      modal.close();
      paused = false;
    }
  }
};
function options() {
  dialog(
    "Settings",
    ["music", "sound", "shake"]
      .map(
        (k, i) =>
          "<label>" +
          ["Music", "Sound effects", "Screen shake"][i] +
          '<input type="checkbox" ' +
          (settings[k] ? "checked" : "") +
          "></label>",
      )
      .join(""),
    [["Done", back]],
  );
  modal.querySelectorAll("input").forEach(
    (el, i) =>
      (el.onchange = () => {
        settings[["music", "sound", "shake"][i]] = el.checked;
        try {
          localStorage.steelborn1 = JSON.stringify(settings);
        } catch {}
        audio();
      }),
  );
}
function help() {
  const key = (i, j) =>
    keys[i][j]
      .replace(/Key|Arrow|Left(?=Shift)/g, "")
      .replace("ShiftLeft", "Shift")
      .replace("ControlRight", "R Ctrl")
      .replace("Numpad", "Num ");
  dialog(
    "Controls",
    '<div class="control"><b>Action</b><b>Keys</b><b>Alt</b></div>' +
      names
        .map(
          (n, j) =>
            '<div class="control"><span>' +
            (j>=7?["Ability 1","Ability 2","Ultimate"][j-7]:n) +
            "</span><span>" +
            key(0, j) +
            "</span><span>" +
            key(1, j) +
            "</span></div>",
        )
        .join("") +
      '<small id="controller-status">Press a button on your controller to connect.</small>' +
      "<small>DualShock 4 · Left stick or D-pad to move, ✕ Jump, □ Light, △ Heavy, ○ Dash, L1 Block, R1 Ultimate, L2 Ability 1, R2 Ability 2, OPTIONS Pause / Resume. If the controller is blocked in the embedded game, <a href='https://birgerkling.github.io/steelborn.html' target='_top'>open Steelborn directly</a>.</small>" +
      "<small>Alternate keys · / for dash and 7 8 9 0 − for attacks. Press Esc to pause. Slide the joystick left or right to move. Push up to jump, or diagonally to jump while moving. Return to center before jumping again.</small><small>Hold block to stop light attacks. After five hits, press E, R3 or ESCAPE within 0.5 s to push your opponent back 2 CL. Activate your Ultimate on the ground when ready.</small><small>Training · Guard holds block. Spar repeats heavy strikes up close. Duel fights back. Reset restores both fighters.</small>",
    [["Back", back]],
  );
}
function home() {
  resetInputs();
  game = null;
  mode = null;
  paused = false;
  document.body.className = "";
  for (const s of ["#pause", "#hud", "#training", "#pads"]) $(s).hidden = true;
  $("#menu").hidden = false;
  $("#hint").textContent = "";
}
let difficulty = "Medium";
await window.steelReady;
window.addEventListener("storage",e=>{
  if(!e.key||e.key==="steelborn.tier1.v1"){Object.assign(account,new Progress());balance()}
});
const account=new Progress(), picks=["knight","knight"];
let reward=0;
document.fonts?.load("18px Hiero").catch(()=>{});
function balance(){
 $("#shop").textContent="Character Shop · "+account.coins+" ◈";
}
balance();
friends($("#steel-friends"),f=>choose("online",0,f.tier||1,f));
function choose(m,i=0,tier=i?roster[picks[0]].tier:1,invite){
 const locked=m==="shop"&&!account.canBuyTier(tier);
 const shop=m==="shop",cpu=i===1;
 dialog(shop?"Character Shop":cpu?"Choose opponent":"Player "+(i+1)+" · Choose fighter",
 '<div class="tier">'+account.coins+' Coins'+(locked?' · Tier '+"I".repeat(tier)+' locked · Buy 2 Tier '+"I".repeat(tier-1)+' fighters ('+account.purchased(tier-1)+'/2)':'')+'</div><div class="tiers"><button data-tier="1">Tier I</button><button data-tier="2">Tier II</button><button data-tier="3">Tier III</button></div><div class="fighters"></div>'+
 (account.saved?"":"<small>Storage unavailable. Progress is temporary.</small>"),
 [[shop?"Done":"Back",()=>{if(i)choose(m)}]]);
 if(invite)modal.querySelector('h2').textContent=(invite.room?'Play against ':'Invite ')+invite.name;
 for(const tab of modal.querySelectorAll("[data-tier]")){
   tab.disabled=!!invite?.room&&tier!==+tab.dataset.tier||cpu&&((roster[picks[0]].tier===3)!==(+tab.dataset.tier===3));
   tab.setAttribute("aria-pressed",String(+tab.dataset.tier===tier));
   tab.onclick=()=>{modal.close();choose(m,i,+tab.dataset.tier,invite)};
 }
 modal.scrollTop=0;
 for(const [id,f] of Object.entries(roster)){
 if(f.tier!==tier)continue;
 const owned=account.owned.includes(id), selectable=m==="training"||owned, b=document.createElement("button");
 b.className="fighter";b.style.setProperty("--accent",classes[f.type]);
 b.innerHTML='<img class="portrait" alt="" src="steelborn/'+id+(f.tier===3||id==="knight"?".png":".webp")+'"><strong>'+f.name+'</strong><small>'+f.type+' · '+f.hp+' HP</small><span>'+(f.passive?'<em>'+f.passive+'</em>':'')+f.skills.join("<br>")+'</span><b>'+(shop?owned?"Owned · "+f.price:"Locked · "+f.price+" Coins":selectable?"Select":"Locked · "+f.price)+'</b>';
 b.disabled=shop?locked||owned||account.coins<f.price:!selectable;
 b.onclick=()=>{
 modal.close();
 if(shop){dialog("Unlock "+f.name+"?","<p>"+f.price+" Coins · Tier "+"I".repeat(tier)+"</p>",[["Unlock",()=>{account.buy(id);balance();choose("shop",0,tier)}],["Cancel",()=>choose("shop",0,tier)]]);return}
 picks[i]=id;
 if(m==="online")search(invite);else if(m==="bot")pickLevel();else if(!i)choose(m,1);else start(m);
 };
 $(".fighters").append(b);
 }
}
$("#shop").onclick=()=>choose("shop");
function pickLevel(){
 dialog("Bot difficulty","<small>Random opponent · Tier "+"I".repeat(roster[picks[0]].tier)+" · Coins awarded per victory</small>",[
 ...Object.entries(levels).map(([level,v])=>[level+" · "+prize(level,roster[picks[0]].tier)+" ◈",()=>{difficulty=level;start("bot")}]),
 ["Back",()=>choose("bot",0,roster[picks[0]].tier)]]);
}
for(const level of ["Super Easy","Super Hard","Nightmare"]){
 const o=new Option("Duel · "+level,"Duel");o.dataset.level=level;$("select").add(o);
}
function start(m) {
  if(m==="bot"){
    picks[1]=opponent(picks[0]);
  }
  resetInputs();
  mode = m;
  brain = { next: 0.25, level: difficulty };
  paused = false;
  ended = 0;
  acc = 0;
  delay = m === "training" ? 0 : 1.35;
  ready = 0;
  fx = new Effects();clearSky();
  reward=0;
  game = new Duel((e) => {
    if(e.type==="end"&&!reward){reward=account.win(mode,e.id,difficulty,roster[picks[0]].tier);balance()}
    fx.add(e);burst(e,clock);
    play(
      e.type === "end"
        ? e.id === (net?.side??0)
          ? "win"
          : "lose"
        : e.type,
    );
  },...picks.map(id=>roster[id]));
  for(const p of game.p){
    $(".p"+p.id+" .fighter-name").textContent=p.c.name;
    p.c.skills.forEach((name,j)=>{
      const k=actions[j+7],btn=document.querySelector('[data-press="'+(net?p.id^net.side:p.id)+':'+k+'"]');
      btn.textContent=j===2?"Ult":name.split(" ").at(-1).slice(0,5);
      btn.setAttribute("aria-label",name);
      $(".p"+p.id+" .skills").children[j+1].title=name;
    })
  }
  if (mode === "training") {
    game.p[0].x = 4.7;
    game.p[1].x = 5.7;
    game.p[0].charge = game.p[0].c.ult.need;
  }
  $("#menu").hidden = true;
  $("#pause").hidden = $("#hud").hidden = false;
  $("#training").hidden = m !== "training";
  $("#pads").hidden = !touch;
  $(".pad:nth-child(2)").hidden = true;
  document.body.className = (touch ? "touch " : "") + m;
  $("#hint").textContent = "";
  hud();
}
function icon(k) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 20;
  const { box, line, poly } = brush(canvas.getContext("2d"));
  const gold = "#ffe1a0",
    white = "#ffefdc",
    red = "#ff3658";
  if (k === "rise") {
    line(4, 14, 14, 4, white, 2);
    line(7, 15, 16, 6, red);
    line(3, 10, 9, 16, gold, 2);
    line(4, 14, 2, 17, gold);
    poly(
      [
        [11, 4],
        [18, 1],
        [16, 8],
      ],
      white,
    );
  } else if (k === "storm") {
    for (let j = 0; j < 5; j++) {
      let y = 4 + j * 3;
      line(1 + j * 2, y, 18 - j * 2, y - 2, j % 2 ? white : red, 2);
    }
  } else if (k === "ult") {
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      line(10, 10, 10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9, red);
    }
    poly(
      [
        [10, 1],
        [16, 12],
        [10, 18],
        [4, 12],
      ],
      red,
    );
    poly(
      [
        [10, 4],
        [13, 11],
        [10, 15],
        [7, 11],
      ],
      gold,
    );
  } else
    for (const x of [3, 10]) {
      line(x, 4, x + 5, 9, white, 3);
      line(x, 14, x + 5, 9, gold, 3);
    }
  return '<img class="icon" alt="" src="' + canvas.toDataURL() + '">';
}
const skills = ["dash", "rise", "storm", "ult"];
$("#hud").innerHTML = [0, 1]
  .map(
    (i) =>
      '<div class="player p' +
      i +
      '"><div class="title"><span class="tag"></span><span class="fighter-name"></span> <span class="hp"></span></div><div class="track"><i></i></div><div class="track charge"><i></i></div><div class="skills">' +
      skills
        .map(
          (k) =>
            '<b title="' +
            names[actions.indexOf(k)] +
            '">' +
            icon(k) +
            "<span></span></b>",
        )
        .join("") +
      '</div><div class="combo"></div></div>',
  )
  .join("");
function set(el, v) {
  if (el.textContent !== v) el.textContent = v;
}
function hud() {
  for (const p of game.p) {
    const el = $(".p" + p.id),
      tag = net ? (p.id===net.side?"YOU":"FOE") : !p.id
        ? "P1"

          : mode === "training"
            ? "CPU"
            : difficulty;
    set(el.querySelector(".tag"), tag);
    set(el.querySelector(".hp"), (p.c.id==="death"?"◆".repeat(p.souls)+"◇".repeat(5-p.souls)+" ":"")+Math.ceil(p.hp-1e-7) + " / " + p.c.hp);
    el.querySelector(".track i").style.width = (100 * p.hp) / p.c.hp + "%";
    el.querySelector(".charge i").style.width =
      100 *
        (p.wind ? 1 : p.ult ? p.ult / p.c.ult.time : p.charge / p.c.ult.need) +
      "%";
    el.querySelectorAll(".skills b").forEach((item, i) => {
      const v = Math.max(p.cd[skills[i]]||0,p.c.id==="chronos"&&i===2?3-game.frame/600:0);
      const active = p.wind || p.ult || p.charge >= p.c.ult.need;
      const text =
        i === 3
          ? p.wind
            ? "AWAKEN"
            : p.ult
              ? p.ult.toFixed(1) + "s"
              : active
                ? "READY"
                : Math.floor((100 * p.charge) / p.c.ult.need) + "%"
          : v
            ? Math.ceil(v * 10) / 10 + "s"
            : short[actions.indexOf(skills[i])];
      const ability=i===1||i===2;
      item.classList.toggle("sealed",!!(ability&&p.curse));
      set(item.lastChild,!i&&p.chain?"LOCK":ability&&p.curse?"𓋹":ability&&p.busy[skills[i]]?"ON":ability&&!v?"A"+i:text);
      item.classList.toggle("charged", i === 3 && !!active);
    });
    if (p.streak >= 2 && game.t<=p.linkUntil)
      p.readout = {
        until: game.t + 0.75,
        text: p.streak + " HITS · " + Number(p.streakDamage.toFixed(2)) + " DMG",
      };
    set(
      el.querySelector(".combo"),
      p.readout?.until > game.t ? p.readout.text : "",
    );
  }
}
$("#pads").innerHTML = [0, 1]
  .map(
    (i) =>
      `<div class="pad"><div class="stick" data-stick="${i}" role="group" aria-label="P${i + 1} joystick"><i></i></div>` +
      actions
        .map((k, j) =>
          j < 3
            ? ""
            : '<button data-press="' +
              i +
              ":" +
              k +
              '" aria-label="P' +
              (i + 1) +
              " " +
              names[j] +
              '">' +
              short[j] +
              "</button>",
        )
        .join("") +
      "</div>",
  )
  .join("");
const { reset: resetInputs, pollPads } = bind((i, k, d) => {
  if (!game || paused || i) return false;
  if(net)return modal.open&&d?false:net.input(k,d);
  if (!delay || !d || ["left", "right", "guard"].includes(k)) game.key(i, k, d);
  return true;
}, pause);
$("#pause").onclick = pause;
$("#help").onclick = help;
$("#options").onclick = options;
document
  .querySelectorAll("[data-mode]")
  .forEach(
    (b) =>
      (b.onclick = () =>
        choose(b.dataset.mode)),
  );
$("#fill").onclick = () => {
  const p = game.p[0];
  if (!p.ult && !p.wind) p.charge = p.c.ult.need;
};
$("#reset").onclick = () => start("training");
$("select").onchange = () => {
  $("select").blur();
  start("training");
};
window.addEventListener("blur", pause);
window.addEventListener("orientationchange",pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause({type:"hidden"});
  audio();
});
document.addEventListener("pointerdown", audio, { once: true });
document.addEventListener("keydown", audio, { once: true });
function controllerOptions() {
  if (!modal.open) pause();
  else if (paused && modal.querySelector("h2")?.textContent === "Paused") {
    modal.close();
    paused = false;
  }
}
const escapeButton=$("#escape");
function triggerEscape(){
 if(!game||paused||!game.p[net?.side??0].escapeTicks)return;
 if(net){net.input("escape",true);net.input("escape",false)}
 else game.tap(0,"escape");
 escapeButton.hidden=true;
}
escapeButton.onpointerdown=e=>{e.preventDefault();triggerEscape()};
escapeButton.onclick=e=>{if(!e.detail)triggerEscape()};
function frame(now) {
  const controllerStatus = pollPads(game && !paused && !modal.open ? 1 : 0, controllerOptions);
  const controllerHelp = $("#controller-status");
  if (controllerHelp) set(controllerHelp, controllerStatus);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!paused) clock += elapsed;
  if (!game) {
    escapeButton.hidden=true;
    c.canvas.style.filter="";arena(c, clock, false);
    requestAnimationFrame(frame);
    return;
  }
  if (!paused) {
    if (delay) {
      delay = Math.max(0, delay - elapsed);
      set($("#hint"), delay > 0.45 ? "READY" : "FIGHT");
      if (!delay) set($("#hint"), "");
    } else if (game.result !== null) {
      ended += elapsed;
      if (ended > 0.9) {
        paused = true;
        if(net){
          modal.close();
          const match=net,won=game.result===net.side;
          dialog(won?"Victory":"Defeat","<p>Reviewing match…</p>",[]);
          match.review().then(async r=>{
            let note=r.reason==='inactive'?'0 Coins · Too little active play detected':r.reason?'Result could not be verified':won?'+50 Coins':'0 Coins';
            if(won&&r.coins===50){
              const ok=await window.reloadSteel?.().catch(()=>false);
              if(ok){Object.assign(account,new Progress());balance()}
              else note+=' · Saved online. Refresh to sync.';
            }
            if(net!==match)return;
            modal.close();
            dialog(won?"Victory":"Defeat","<p>"+note+"</p>",[["Main menu",()=>match.close()]]);
          });
        }else if (mode === "training") start("training");
        else
          dialog(
            game.result
                ? "Defeat"
                : "Victory",
            mode==="bot"?"<p>+"+reward+" Coins · Balance "+account.coins+"</p>"+(account.saved?"":"Storage unavailable"):"",
            [
              ["Rematch", () => start(mode)],
              ["Main menu", home],
            ],
          );
      }
    } else if(net){
      net.advance(elapsed);
    } else {
      acc += elapsed;
      while (acc >= dt) {
        if (!game.stop) {
          const opponent = mode === "bot" ? "bot" : $("select").value;
          if (mode === "training")
            brain.level = $("select").selectedOptions[0].dataset.level;
          think(game, opponent, brain);
        }
        game.tick();
        acc -= dt;
      }
      if (mode === "training" && game.result === null)
        for (const p of game.p)
          if (!p.stun && !game.army.length && !game.p.some(v=>v.c.id==="chronos"&&v.ult) && game.t - game.p[1 - p.id].last > 1.5) p.hp = p.c.hp;
    }
    hud();
  }
  const remaining=game.p[net?.side??0].escapeTicks;
  escapeButton.hidden=paused||game.result!==null||!remaining||net?.requested===game.p[net?.side??0].escapeId;
  if(!escapeButton.hidden)escapeButton.style.setProperty("--time",remaining/300);
  const blood = game.p.some((p) => p.ult&&p.c===roster.knight);
  c.save();
  if (fx.shake && settings.shake && !paused) {
    const a = fx.shake;
    c.translate(
      Math.round((Math.random() * 2 - 1) * a),
      Math.round((Math.random() * 2 - 1) * a),
    );
  }
  if(settings.shake&&!paused&&game.p.some(giant))c.translate(0,Math.round(Math.sin(game.t*24)));
  arena(c, clock, blood);field(c,game,clock);heavens(c,game,clock);
  for (const p of game.p) {
    p.grey=timeWarp(game.p[1-p.id]);if(p.c.tier===3)avatar(c,p,clock);else actor(c,p,game.t+ended,game.result);status(c,p,game.t);
    c.fillStyle = p.id ? "#71d9ff" : "#ff5380";
    c.textAlign = "center";
    c.font = "bold 7px monospace";
    c.fillText(
      net ? (p.id===net.side?"YOU":"FOE") : p.id ? "CPU" : "P1",
      X(p.x),
      F - p.y * U - (giant(p)?114:p.c.tier===3?89:p.c.tier===2?76:58),
    );
  }
  fx.draw(c, game, clock, paused ? 0 : elapsed);
  c.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


