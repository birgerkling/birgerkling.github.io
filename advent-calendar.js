'use strict';
const advent = globalThis.burgerAdvent;
const doors = [
  [210,70,181,107],[507,81,73,98],[1105,81,76,98],[1204,75,185,104],
  [205,221,164,101],[511,234,139,97],[733,229,212,98],[1093,229,242,99],
  [178,400,137,88],[477,399,147,92],[871,398,138,93],[1138,395,218,96],
  [171,534,184,86],[497,530,181,91],[744,530,272,92],[1129,530,187,94],
  [250,666,167,93],[540,660,90,90],[823,660,113,89],[1142,661,210,93],
  [202,800,184,91],[549,799,211,97],[875,800,266,92],[1285,805,186,88]
];
const board = document.querySelector('#advent-board');
const message = document.querySelector('#advent-message');
const rewardDialog = document.querySelector('#advent-reward');
const rewardTitle = document.querySelector('#advent-reward-name');
const rewardInfo = document.querySelector('#advent-reward-info');
const claimButton = document.querySelector('#advent-claim');
const gameLink = document.querySelector('#advent-game');
let selectedDay = 0;
const defenderChoice = document.querySelector('#advent-defender-choice');
const defenderSelect = document.querySelector('#advent-defender');
defenderSelect.addEventListener('change', () => { claimButton.disabled = !defenderChoice.hidden && !defenderSelect.value; });

function showReward(day) {
  selectedDay = day;
  document.querySelector("#advent-jacket-art").hidden = day !== 3;
  document.querySelector("#advent-gem").hidden = day === 3;
  const later = document.querySelector('#advent-later');
  const challenge = day===6 || advent.challengeDays.includes(day);
  later.hidden = !challenge;
  if (challenge) {
    rewardTitle.textContent = day===6 ? 'Operation Christmas' : day===13 ? 'Operation Snowball' : 'Operation Sleigh Race';
    const won=day===6?advent.christmasCompleted():advent.opened(day);
    rewardInfo.textContent=won?'Avklarad! Alla fem belöningar är upplåsta.':day===6?'Leverera tre julklappar och lås upp fem exklusiva julskins.':
      day===13?'Vinn snöbollskriget och få Salami, Cores, Ice Shield, Diamonds och dubbelhopp.':'Kom topp tre och få Salami, Purple Shards, Seeds, Diamonds och Wings.';
    gameLink.href = day===6?'./operation-christmas/':'./advent-challenges/?mode='+(day===13?'snowball':'race');
    gameLink.textContent = won ? 'Play Again' : 'Play Now';
    gameLink.hidden = false;
    defenderChoice.hidden = claimButton.hidden = true;
    rewardDialog.showModal();
    gameLink.focus();
    return;
  }
  const gifts = {
    2: ['50 Purple Shards','Snackdown','./snackdown/'],
    3: ['Santas Jacket (överkropp)','The Legend of Bloo','./the-legend-of-bloo-key-art-dfcb411.html?build=jacket-items'],
    4: ['Välj Hannie eller Jeff','Garden Defence','./garden-defence.html?gift=legendary'],
    5: ['Santa · ny klass','Bongo Apocalypse','./bongo-apocalypse/?build=santa-class'],
    7: ['Speed Potion','DOOR.EXE','./door.exe.html?gift=speed-potion'],
    8: ['30 Seeds','The Legend of Bloo','./the-legend-of-bloo-key-art-dfcb411.html?build=advent-seeds'],
    9: ['Den stora salamisäcken · 200 Salami','Bongo Apocalypse','./bongo-apocalypse/?build=advent-salami'],
    10: ['Christmas Mystery Gift','Snackdown','./snackdown/?advent=10'],
    11: ['50 Diamonds','Garden Defence','./garden-defence.html?advent=11'],
    12: ['Candy Cane Sword','The Legend of Bloo','./the-legend-of-bloo-key-art-dfcb411.html?advent=12'],
    18: ['1 Medkit','The Legend of Bloo','./the-legend-of-bloo-key-art-dfcb411.html?advent=18'],
    15: ['Double Salami Booster','Bongo Apocalypse','./bongo-apocalypse/?advent=15'],
    21: ['Mega Upgrade Choice · tre val med åtta kort','Bongo Apocalypse','./bongo-apocalypse/?advent=21'],
    14: ['2 Reveals','DOOR.EXE','./door.exe.html?advent=14'],
    19: ['Wings · fri flygning i 30 sekunder','DOOR.EXE','./door.exe.html?advent=19'],
    16: ['300 Green Shards','Snackdown','./snackdown/?advent=16'],
    17: ['Välj en Elite-försvarare','Garden Defence','./garden-defence.html?advent=17'],
    22: ['500 Red Shards','Snackdown','./snackdown/?advent=22'],
    23: ['100 Diamonds','Garden Defence','./garden-defence.html?advent=23'],
    24: ['The Grand Christmas Gift','alla fem spelen','./#games']
  };
  const [title, game, link] = gifts[day] ?? [advent.reward(day) + ' dubbelhopp','door.exe','./door.exe.html'];
  rewardTitle.textContent = title;
  rewardInfo.textContent = 'Lucka ' + day + ' · ' + game;
  gameLink.href = link;
  gameLink.textContent = 'Öppna ' + game;
  gameLink.hidden = true;
  const classes=day===24?advent.availableClasses():[];
  if(day===24){
    rewardInfo.textContent='En gratis Bongo-klass, 10 Legendary Cores, 500 Seeds, 300 Diamonds och 5 vardera av Wings, Reveals och dubbelhopp.';
    gameLink.textContent='Till spelen';
  }
  const choosing = [4,17].includes(day)||classes.length>0;
  defenderChoice.hidden = !choosing;
  if (choosing) {
    const options = day === 4 ? ['hannie','jeff'] : day===17?advent.eliteDefenders:classes;
    defenderSelect.replaceChildren(new Option(day===24?'Välj din Bongo-klass':'Välj en försvarare',''), ...options.map(id => new Option(id[0].toUpperCase()+id.slice(1),id)));
  }
  claimButton.hidden = false;
  claimButton.disabled = choosing;
  rewardDialog.showModal();
}
document.querySelector('#advent-later').onclick = () => rewardDialog.close();
rewardDialog.querySelector('.advent-close').addEventListener('click', () => rewardDialog.close());
claimButton.addEventListener('click', async () => {
  const day=selectedDay, choice=defenderSelect.value;
  claimButton.disabled=true;
  const claim=()=>advent.claim(day,choice);
  const claimed = navigator.locks ? await navigator.locks.request('burgerblox:advent:2026:claim',claim).catch(()=>false) : claim();
  if (day!==selectedDay || !rewardDialog.open) {
    lastDay=-1; refresh();
    return;
  }
  if (!claimed && !advent.opened(day)) {
    claimButton.disabled=false;
    rewardInfo.textContent = 'Belöningen kunde inte hämtas. Försök igen.';
    return;
  }
  claimButton.hidden = true;
  defenderChoice.hidden = true;
  gameLink.hidden = false;
  rewardInfo.textContent = selectedDay === 2 ? 'Hämtad! Dina shards läggs till när du öppnar Snackdown.' : selectedDay === 3 ? 'Hämtad! Santas Jacket läggs i Items när det finns en ledig plats.' : selectedDay === 4 ? 'Hämtad! ' + (advent.defender() === 'jeff' ? 'Jeff' : 'Hannie') + ' läggs till när du öppnar Garden Defence.' : selectedDay === 5 ? 'Santa är upplåst! Spelbar 1–25 december varje år.' : selectedDay === 7 ? 'Hämtad! Aktivera din Speed Potion i DOOR.EXE när du vill springa 50 % snabbare i 8 sekunder.' : selectedDay === 8 ? 'Hämtad! Dina 30 Seeds läggs till när du öppnar The Legend of Bloo.' : selectedDay === 9 ? 'Hämtad! Dina 200 Salami läggs till när du öppnar Bongo Apocalypse.' : selectedDay >= 10 ? 'Hämtad! Öppna spelet för att få belöningen.' : 'Hämtad till door.exe!';
  refresh('Lucka ' + selectedDay + ' öppnad. Belöningen är hämtad.');
  gameLink.focus();
});

const buttons = doors.map(([x, y, w, h], index) => {
  const day = index + 1;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = day;
  Object.assign(button.style, {
    left: x / 1672 * 100 + '%', top: y / 941 * 100 + '%',
    width: w / 1672 * 100 + '%', height: h / 941 * 100 + '%'
  });
  button.addEventListener('click', () => {
    showReward(day);
  });
  board.append(button);
  return button;
});
let lastDay = -1;
let lastOpened = false;
function refresh(result) {
  const day = advent.today();
  const opened = day > 0 && advent.opened(day);
  if (!result && day === lastDay && opened === lastOpened) return;
  lastDay = day;
  lastOpened = opened;
  buttons.forEach((button, index) => {
    const number = index + 1;
    const claimed = advent.opened(number);
    button.disabled = number===6 ? !advent.christmasAvailable() : !advent.available(number) || (claimed && !advent.challengeDays.includes(number));
    button.classList.toggle('opened', claimed);
    button.setAttribute('aria-label', 'Lucka ' + number + (claimed ? ', öppnad' : ''));
  });
  message.textContent = result || (day ? 'Du kan öppna dagens lucka och tidigare luckor du har missat.' : 'Julkalendern är öppen 1–24 december 2026.');
}
refresh();
addEventListener('pageshow', () => { lastDay = -1; refresh(); });
addEventListener('storage', () => { lastDay = -1; refresh(); });
setInterval(refresh, 1000);

