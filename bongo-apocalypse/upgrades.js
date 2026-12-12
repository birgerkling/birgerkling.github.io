'use strict';
globalThis.bongoUpgrades = (() => {
  const list = [
    {id:'speed',icon:'⚡',name:'Speed Boost',values:[10,25,40],effect:'rörelsehastighet'},
    {id:'damage',icon:'💥',name:'Damage Boost',values:[15,30,50],effect:'skada med huvudvapnet'},
    {id:'health',icon:'❤️',name:'Health Boost',values:[20,45,75],effect:'max-HP och motsvarande aktuellt HP'},
    {id:'rate',icon:'⚔️',name:'Attack Speed',values:[15,35,60],effect:'attackhastighet med huvudvapnet'},
    {id:'ability',icon:'⏳',name:'Ability Boost',values:[20,30,45],effect:'kortare cooldown för båda förmågorna'},
    {id:'resist',icon:'🛡️',name:'Damage Resistance',values:[10,25,40],effect:'mindre inkommande skada'},
    {id:'steal',icon:'🧛',name:'Life Steal',values:[5,10,20],effect:'av huvudvapnets utdelade skada återfås som HP'},
    {id:'range',icon:'🎯',name:'Range Boost',values:[20,45,75],effect:'räckvidd med huvudvapnet'},
    {id:'crit',icon:'🍀',name:'Critical Hit',values:[10,25,40],effect:'chans till dubbel skada med huvudvapnet'},
    {id:'salami',icon:'🌭',name:'Salami Boost',values:[20,40,60],effect:'Salami per besegrad Bongo'},
    {id:'regeneration',icon:'💚',name:'Regeneration',values:[1,1,2],intervals:[2,1,1],effect:'HP-läkning'}
  ];
  const rarities = ['Common','Rare','Epic'];
  const roman = ['I','II','III'];
  const tickets = [60,25,15];
  function create() { return Object.fromEntries(list.map(item => [item.id,0])); }
  function bonus(levels,id) {
    return (list.find(item => item.id === id)?.values[levels[id]-1] ?? 0)/100;
  }
  function regeneration(levels) {
    const upgrade = list.find(item => item.id === 'regeneration');
    const index = (levels.regeneration ?? 0) - 1;
    return {amount:upgrade.values[index] ?? 1,interval:upgrade.intervals[index] ?? 3};
  }
  function offer(levels,random=Math.random,count=3) {
    const groups = [[],[],[]];
    for (const item of list) {
      const current = levels[item.id];
      if (current < 3) groups[current].push({...item,level:current+1,value:item.values[current],rarity:rarities[current],roman:roman[current]});
    }
    const result = [];
    while (result.length < count) {
      const total = groups.reduce((sum,group,i) => sum + (group.length ? tickets[i] : 0),0);
      if (!total) break;
      let ticket = random()*total;
      const index = groups.findIndex((group,i) => {
        if (!group.length) return false;
        ticket -= tickets[i];
        return ticket < 0;
      });
      const group = groups[index];
      result.push(...group.splice(Math.floor(random()*group.length),1));
    }
    return result;
  }
  function apply(levels,choice) {
    if (!choice || !Object.hasOwn(levels,choice.id) || levels[choice.id] >= 3 || choice.level !== levels[choice.id]+1) return false;
    levels[choice.id] = choice.level;
    return true;
  }
  return {create,bonus,regeneration,offer,apply};
})();
