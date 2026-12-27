import {newGame as legacyNewGame, playMove as legacyPlayMove} from "./legacy-v1.mjs";
export const TYPES = ["soldier", "elite", "medic", "tank", "truck", "artillery"];
export const LABELS = {soldier:"Soldier", elite:"Elite", medic:"Medic", tank:"Tank", truck:"Truck", artillery:"Artillery"};
export const STORAGE_KEY = "burgerchess.military.v1";
const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const opening = {
  blue: {soldier:["B2","C2","E2","F2","H2","I2","B1","I1"], elite:["D3","G3"], medic:["D1","G1"], tank:["D2","G2"], truck:["E1","F1"], artillery:["C1","H1"]},
  red: {soldier:["B10","I10","B9","C9","E9","F9","H9","I9"], elite:["D8","G8"], medic:["D10","G10"], tank:["D9","G9"], truck:["E10","F10"], artillery:["C10","H10"]}
};
export function square(name) {
  if (typeof name !== "string" || !/^[A-J](10|[1-9])$/.test(name)) return -1;
  return (Number(name.slice(1))-1)*10 + name.charCodeAt(0)-65;
}
export function coordinate(index) {
  return String.fromCharCode(65 + index%10) + (Math.floor(index/10)+1);
}
function indexAt(x,y) { return x>=0 && x<10 && y>=0 && y<10 ? y*10+x : -1; }
export function newGame() {
  const board = Array(100).fill(null);
  for (const side of ["blue","red"]) for (const type of TYPES) {
    for (const name of opening[side][type]) board[square(name)] = {side,type};
  }
  return {version:2, legacyCount:0, board, turn:"blue", history:[], last:null, result:null};
}
export function protectedAt(board, index) {
  const piece = board[index];
  if (!piece || piece.type === "medic") return false;
  const x = index%10, y = Math.floor(index/10);
  return directions.some(([dx,dy]) => {
    const neighbor = board[indexAt(x+dx,y+dy)];
    return neighbor?.side === piece.side && neighbor.type === "medic";
  });
}
export function legalMoves(board, from) {
  const piece = board[from];
  if (!piece) return [];
  const x = from%10, y = Math.floor(from/10), forward = piece.side === "blue" ? 1 : -1;
  const moves = [];
  function target(dx,dy, kind = "both") {
    const to = indexAt(x+dx,y+dy);
    if (to < 0) return false;
    const occupant = board[to];
    if (!occupant && kind !== "attack") moves.push({from,to,attack:false});
    if (occupant && occupant.side !== piece.side && kind !== "move" && !protectedAt(board,to)) {
      moves.push({from,to,attack:true});
    }
    return !occupant;
  }
  function ray(dx,dy,limit) {
    for (let n=1;n<=limit;n++) {
      if (!target(dx*n,dy*n)) break;
    }
  }
  switch (piece.type) {
    case "soldier":
      if (target(0,forward)) target(0,2*forward);
      for (const dx of [-1,1]) { target(dx,forward); target(dx,0); }
      break;
    case "elite":
      for (const [dx,dy] of directions) ray(dx,dy,3);
      break;
    case "medic":
      if (target(0,forward)) {
        target(0,2*forward);
        target(-1,2*forward);
        target(1,2*forward);
      }
      target(-1,0); target(1,0); target(0,-forward);
      break;
    case "tank":
      ray(0,forward,5);
      target(0,-forward); target(-1,0); target(1,0);
      for (const dx of [-1,1]) for (const dy of [-1,1]) target(dx,dy);
      break;
    case "truck":
      ray(-1,0,5); ray(1,0,5); ray(0,forward,2); ray(0,-forward,2);
      break;
    case "artillery":
      for (const dx of [-1,0,1]) ray(dx,forward,9);
      for (const [dx,dy] of [[-1,0],[1,0],[0,-forward],[-1,-forward],[1,-forward]]) target(dx,dy);
      break;
  }
  return moves;
}
export function outcome(board, turn) {
  const other = turn === "blue" ? "red" : "blue";
  if (!board.some(p => p?.side === other)) return {winner:turn, reason:"Elimination"};
  if (!board.some(p => p?.side === turn)) return {winner:other, reason:"Elimination"};
  if (!board.some((p,i) => p?.side === turn && legalMoves(board,i).length)) return {winner:null, reason:"No legal moves"};
  return null;
}
export function playMove(state, from, to) {
  if (state.result || state.board[from]?.side !== state.turn) return null;
  const move = legalMoves(state.board,from).find(m => m.to === to);
  if (!move) return null;
  const board = state.board.slice(), piece = board[from], captured = board[to];
  board[to] = piece; board[from] = null;
  const turn = state.turn === "blue" ? "red" : "blue";
  const entry = {from,to,side:state.turn,type:piece.type,captured:captured?.type ?? null};
  return {...state, board, turn, history:[...state.history,entry], last:entry, result:outcome(board,turn)};
}
export function resign(state,side=state.turn) {
  if (state.result) return state;
  return {...state,result:{winner:side === "blue" ? "red" : "blue",reason:"Resignation"}};
}
export function loadGame(storage) {
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY));
    if (!value || ![1,2].includes(value.version) || !Array.isArray(value.history) || value.history.length > 10000) return null;
    const legacyCount=value.version===1?value.history.length:value.legacyCount;
    if (!Number.isInteger(legacyCount) || legacyCount<0 || legacyCount>value.history.length) return null;
    let state = legacyCount ? legacyNewGame() : newGame();
    for (let i=0;i<value.history.length;i++) {
      if(i===legacyCount) state={...state,version:2,legacyCount};
      const move=value.history[i];
      if (!Number.isInteger(move.from) || !Number.isInteger(move.to)) return null;
      state = (i<legacyCount?legacyPlayMove:playMove)(state,move.from,move.to);
      if (!state) return null;
    }
    state={...state,version:2,legacyCount};
    if (value.result?.reason === "Resignation" && ["blue","red"].includes(value.result.winner))
      state = resign(state,value.result.winner === "blue" ? "red" : "blue");
    return state;
  } catch { return null; }
}
export function saveGame(storage,state) {
  try { storage.setItem(STORAGE_KEY,JSON.stringify(state)); return true; } catch { return false; }
}

