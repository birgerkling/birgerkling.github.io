'use strict';
globalThis.burgerAdvent = (() => {
  const key = 'burgerblox:advent:2026';
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const reward = day => day === 1 ? 3 : day === 13 || day === 24 ? 5 : 0;
  function today(now = new Date()) {
    const parts = Object.fromEntries(date.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
    return parts.year === 2026 && parts.month === 12 && parts.day <= 24 ? parts.day : 0;
  }
  function read() {
    try {
      const state = JSON.parse(localStorage.getItem(key));
      return state && Array.isArray(state.days) && Number.isInteger(state.spent) ? state : { days: [], spent: 0 };
    } catch {
      return { days: [], spent: 0 };
    }
  }
  function save(state) {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function remaining(state = read()) {
    return Math.max(0, state.days.reduce((total, day) => total + reward(day), 0) - state.spent);
  }
  const available = day => Number.isInteger(day) && day >= 1 && day <= today();
  const eliteDefenders = ['bengan','ossy','skrutt','kattis','pelle','albus','hannie'];
  const challengeDays = [13,20];
  const bongoClasses = ['boxer','builder','janitor','tank','trapper','engineer','caveman'];
  function availableClasses(){
    try{
      const progress=JSON.parse(localStorage.getItem('burgerblox:bongo-progress:v1'));
      return bongoClasses.filter(id=>!progress?.[id]);
    }catch{return [...bongoClasses];}
  }
  function completeChallenge(day){
    if(!challengeDays.includes(day)||!available(day))return false;
    const state=read();
    if(state.days.includes(day))return true;
    state.days.push(day);
    return save(state);
  }
  function claim(day, defender) {
    const state = read();
    if (day === 6 || challengeDays.includes(day) || !available(day) || state.days.includes(day)) return false;
    if (day === 4) {
      if (defender !== 'hannie' && defender !== 'jeff') return false;
      state.gardenDefender = defender;
    }
    if (day === 17) {
      if (!eliteDefenders.includes(defender)) return false;
      state.gardenElite = defender;
    }
    if(day===24){
      const classes=availableClasses();
      if(classes.length&&!classes.includes(defender))return false;
      state.grandBongoClass=classes.length?defender:null;
    }
    state.days.push(day);
    return save(state);
  }
  function spend() {
    const state = read();
    if (!remaining(state)) return false;
    state.spent++;
    return save(state);
  }
  const speedPotionRemaining = (state = read()) => state.days.includes(7) && state.speedPotionSpent !== true ? 1 : 0;
  function spendSpeedPotion() {
    const state = read();
    if (!speedPotionRemaining(state)) return false;
    state.speedPotionSpent = true;
    return save(state);
  }
  const doorItemFields = {reveal:'revealSpent',wings:'wingsSpent'};
  function itemRemaining(id,state=read()){
    if(!Object.hasOwn(doorItemFields,id))return 0;
    const days=state.days;
    const total=id==='reveal'
      ? Number(days.includes(14))*2+Number(days.includes(24))*5
      : Number(days.includes(19))+Number(days.includes(20))*3+Number(days.includes(24))*5;
    return Math.max(0,total-(state[doorItemFields[id]]??0));
  }
  function spendItem(id){
    const state=read();
    if(!itemRemaining(id,state))return false;
    const key=doorItemFields[id];
    state[key]=(state[key]??0)+1;
    return save(state);
  }
  const christmasAvailable = () => today() >= 6;
  const christmasCompleted = () => read().operationChristmas === true;
  function completeChristmas() {
    const state = read();
    if (state.operationChristmas === true) return true;
    if (!christmasAvailable()) return false;
    state.operationChristmas = true;
    if (!state.days.includes(6)) state.days.push(6);
    return save(state);
  }
  return { itemRemaining, spendItem, christmasAvailable, christmasCompleted, completeChristmas, today, available, challengeDays, completeChallenge, availableClasses, eliteDefenders, reward, remaining, claim, spend, speedPotionRemaining, spendSpeedPotion, defender: () => read().gardenDefender, opened: day => read().days.includes(day) };
})();

