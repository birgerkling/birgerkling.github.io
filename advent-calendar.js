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
    if (advent.claim(day)) {
      lastDay = 0;
      refresh('Lucka ' + day + ' öppnad! Du fick ' + advent.reward(day) + ' dubbelhopp till Obby.exe.');
    }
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
    button.disabled = day !== number || claimed;
    button.classList.toggle('opened', claimed);
    button.setAttribute('aria-label', 'Lucka ' + number + (claimed ? ', öppnad' : ''));
  });
  message.textContent = result || (opened ? 'Du har öppnat dagens lucka.' :
    day ? 'Öppna lucka ' + day + ' för dagens belöning.' : 'Julkalendern är öppen 1–24 december 2026.');
}
refresh();
addEventListener('pageshow', () => refresh());
addEventListener('storage', () => { lastDay = -1; refresh(); });
setInterval(refresh, 1000);