import test from "node:test";
import assert from "node:assert/strict";
import {TYPES, square, coordinate, newGame, legalMoves, protectedAt, playMove, outcome, resign, saveGame, loadGame, STORAGE_KEY} from "./engine.mjs";
const at=(s)=>square(s);
const blank=()=>Array(100).fill(null);
const put=(b,s,type,side="blue")=>b[at(s)]={type,side};
const dest=(b,s)=>legalMoves(b,at(s)).map(m=>coordinate(m.to));
const expected={
 blue:{soldier:["B2","C2","E2","F2","H2","I2","B1","I1"],elite:["D3","G3"],medic:["D1","G1"],tank:["D2","G2"],truck:["E1","F1"],artillery:["C1","H1"]},
 red:{soldier:["B10","I10","B9","C9","E9","F9","H9","I9"],elite:["D8","G8"],medic:["D10","G10"],tank:["D9","G9"],truck:["E10","F10"],artillery:["C10","H10"]}
};
test("board and exact opening",()=>{
 const g=newGame();assert.equal(g.board.length,100);assert.equal(g.turn,"blue");
 for(const side of ["blue","red"]){
  assert.equal(g.board.filter(p=>p?.side===side).length,18);
  for(const type of TYPES){
   const actual=g.board.flatMap((p,i)=>p?.side===side&&p.type===type?[coordinate(i)]:[]);
   assert.deepEqual(actual.sort(),expected[side][type].sort());
  }
 }
 for(let i=0;i<100;i++)assert.equal(at(coordinate(i)),i);
});
test("all movement patterns and orientation",()=>{
 const counts={soldier:6,elite:24,medic:7,tank:12,truck:13,artillery:5};
 for(const [type,count] of Object.entries(counts))for(const side of ["blue","red"]){
  const b=blank(),origin=side==="blue"?"E5":"E6";put(b,origin,type,side);
  assert.equal(dest(b,origin).length,count,type+" "+side);
  if(type==="soldier")assert.ok(dest(b,origin).includes(side==="blue"?"E7":"E4"));
 }
});
test("blockers stop movement and capture cannot land on allies",()=>{
 for(const type of ["soldier","elite","tank","truck","medic"]){
  const b=blank();put(b,"E4",type);put(b,"E5","soldier");put(b,"E6","soldier","red");
  assert.ok(!dest(b,"E4").includes("E5"));assert.ok(!dest(b,"E4").includes("E6"));
  if(type==="medic")assert.ok(!dest(b,"E4").includes("F6"));
 }
});
test("artillery range, blind zone and shots over pieces",()=>{
 const b=blank();put(b,"A1","artillery");put(b,"A2","soldier");put(b,"A3","tank","red");
 put(b,"A4","elite","red");put(b,"A9","tank","red");put(b,"A10","soldier","red");put(b,"B4","soldier","red");
 const moves=legalMoves(b,at("A1")).filter(m=>m.attack).map(m=>coordinate(m.to));
 assert.ok(!moves.includes("A3"));assert.ok(!moves.includes("B4"));
 for(const s of ["A4","A9","A10"])assert.ok(moves.includes(s));
 const state={version:1,board:b,turn:"blue",history:[],last:null,result:null};
 const next=playMove(state,at("A1"),at("A10"));
 assert.equal(next.board[at("A1")].type,"artillery");assert.equal(next.board[at("A10")],null);assert.equal(next.turn,"red");
 assert.equal(next.last.shot,true);
});
test("Medic protection in eight directions, excludes Medics and updates",()=>{
 const b=blank();put(b,"E5","medic");
 for(const s of ["D4","E4","F4","D5","F5","D6","E6","F6"])put(b,s,"soldier");
 for(const s of ["D4","E4","F4","D5","F5","D6","E6","F6"])assert.equal(protectedAt(b,at(s)),true);
 put(b,"F5","medic");assert.equal(protectedAt(b,at("E5")),false);assert.equal(protectedAt(b,at("F5")),false);
 b[at("E5")]=null;assert.equal(protectedAt(b,at("D4")),false);assert.equal(protectedAt(b,at("F6")),true);
 put(b,"A1","artillery","red");put(b,"A4","soldier");put(b,"B4","medic");
 assert.ok(!legalMoves(b,at("A1")).some(m=>m.to===at("A4")));
});
test("win, draw, resignation and save replay",()=>{
 const b=blank();put(b,"A1","soldier");put(b,"A2","soldier","red");
 const s={version:1,board:b,turn:"blue",history:[],last:null,result:null};
 assert.equal(playMove(s,at("A1"),at("A2")).result.winner,"blue");
 const draw=blank();put(draw,"A10","soldier");put(draw,"B10","tank","red");put(draw,"C10","medic","red");
 assert.equal(outcome(draw,"blue").reason,"No legal moves");
 assert.equal(resign(newGame()).result.winner,"red");
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 let g=newGame();const m=legalMoves(g.board,at("B2"))[0];g=playMove(g,m.from,m.to);
 assert.equal(saveGame(storage,g),true);assert.deepEqual(loadGame(storage),g);
 assert.equal(memory.size,1);assert.ok(memory.has(STORAGE_KEY));
 storage.setItem(STORAGE_KEY,"{bad");assert.equal(loadGame(storage),null);
});
