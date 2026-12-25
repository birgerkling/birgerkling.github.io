import assert from 'node:assert/strict';
import {Chess} from '../burgerchess-assets/chess.js';
import {engineLine,moveExplanation,gameRatingChange,ratingChange,automaticResult,claimOptions,rebuildCounts,addPosition,positionKey,canPossiblyMate,classify,reviewMetrics,BOTS} from '../burgerchess-assets/logic.js';
let n=0;
function test(name,fn){fn();n++;console.log('PASS',name)}
test('initial moves and pinned pieces',()=>{
 let c=new Chess();assert.equal(c.moves().length,20);
 c=new Chess('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1');
 assert(!c.moves({square:'e2',verbose:true}).some(m=>m.to==='d2'));
});
test('castling and attacked transit square',()=>{
 let c=new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
 assert(c.moves().includes('O-O'));assert(c.moves().includes('O-O-O'));
 c.move('O-O');assert.equal(c.get('f1').type,'r');
 c=new Chess('r3k2r/8/8/8/2b5/8/8/R3K2R w KQkq - 0 1');assert(!c.moves().includes('O-O'));
});
test('en passant and pinned en passant',()=>{
 let c=new Chess();for(const m of ['e4','a6','e5','d5','exd6'])c.move(m);assert.equal(c.get('d5'),undefined);
 c=new Chess('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');assert(!c.moves({square:'e5',verbose:true}).some(m=>m.to==='d6'));
});
test('all four promotions',()=>{
 for(const p of 'qrbn'){let c=new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');c.move({from:'a7',to:'a8',promotion:p});assert.equal(c.get('a8').type,p)}
});
test('checkmate and stalemate',()=>{
 let c=new Chess();for(const m of ['f3','e5','g4','Qh4#'])c.move(m);assert.equal(automaticResult(c,new Map()).reason,'Checkmate');
 c=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');assert.equal(automaticResult(c,new Map()).reason,'Stalemate');
});
test('threefold claim and fivefold automatic',()=>{
 let c=new Chess(),counts=rebuildCounts([]);
 for(let i=0;i<4;i++){for(const m of ['Nf3','Nf6','Ng1','Ng8']){c.move(m);addPosition(c,counts)}
 if(i===1){assert.equal(automaticResult(c,counts),null);assert(claimOptions(c,counts).some(x=>x.reason==='Threefold repetition'))}}
 assert.equal(counts.get(positionKey(c)),5);assert.equal(automaticResult(c,counts).reason,'Fivefold repetition');
});
test('50 move claim, intended move and 75 move automatic',()=>{
 let c=new Chess('7k/8/8/8/8/8/R7/K7 w - - 99 50');
 assert(claimOptions(c,new Map()).some(x=>x.reason==='50-move rule'&&x.move));
 c=new Chess('7k/8/8/8/8/8/R7/K7 w - - 100 51');assert(claimOptions(c,new Map()).some(x=>x.reason==='50-move rule'&&!x.move));
 c=new Chess('7k/8/8/8/8/8/R7/K7 w - - 150 76');assert.equal(automaticResult(c,new Map()).reason,'75-move rule');
});
test('dead material and time mating potential',()=>{
 let c=new Chess('7k/8/8/8/8/8/8/K7 w - - 0 1');assert.equal(automaticResult(c,new Map()).reason,'Dead position');assert(!canPossiblyMate(c,'w'));
 c=new Chess('7k/8/8/8/8/8/1N6/K7 w - - 0 1');assert(!canPossiblyMate(c,'w'));
 c=new Chess('7k/8/8/8/8/8/R7/K7 w - - 0 1');assert(canPossiblyMate(c,'w'));
});
test('rating intervals and Chef',()=>{
 assert.equal(ratingChange(0,50,0),20);
 for(const [opp,win] of [[0,2],[49,2],[50,5],[79,5],[80,8],[94,8],[95,10],[100,10],[105,10],[106,12],[120,12],[121,15],[150,15],[151,20]]) {
  assert.equal(ratingChange(100,opp,0),win,'opponent '+opp)
 }
 assert.deepEqual([0,1,2].map(x=>ratingChange(10000,1000,x,true)),[50,15,-1]);
 assert.equal(BOTS.length,8);
});
test('classification and review metrics',()=>{
 const base={best:{type:'cp',value:100},played:{type:'cp',value:100},bestMove:'e4',move:'e4',position:new Chess().fen()};
 assert.equal(classify(base),1);assert.equal(classify({...base,book:{name:'Open Game'}}),7);
 for(const [v,k] of [[80,2],[45,3],[0,4],[-100,5],[-300,6]])assert.equal(classify({...base,move:'d4',played:{type:'cp',value:v}}),k);
 let q=reviewMetrics([{...base,color:'w',classification:1,legalCount:20}],'w');assert.equal(q.quality,100);assert(q.performance<1000);
});
console.log(n+' rule suites passed');
test('frozen pawn wall and special brilliant move',()=>{
 let wall=new Chess('7k/p1p1p1p1/P1P1P1P1/8/8/8/8/K7 w - - 0 1');
 assert.equal(automaticResult(wall,new Map()).reason,'Dead position');
 const r=classify({best:{type:'cp',value:220},played:{type:'cp',value:220},second:{type:'cp',value:0},bestMove:'Qd3',move:'Qd3',position:'7k/8/8/8/4p3/8/8/K2Q4 w - - 0 1'});
 assert.equal(r,0);
});

test('local account rating and bot special rules',()=>{
 const local={mode:'local',playerColor:'b',localBR:{w:100,b:200},winner:'b'};
 assert.equal(gameRatingChange(200,local),5);
 assert.equal(gameRatingChange(200,{...local,winner:'w'}),-15);
 assert.equal(gameRatingChange(200,{...local,winner:'d'}),-3);
 assert.equal(gameRatingChange(0,{...local,winner:'b'}),20);
 assert.equal(gameRatingChange(900,{mode:'bot',playerColor:'w',winner:'d',botIndex:7,botBR:1000}),15);
 assert.throws(()=>gameRatingChange(100,{...local,localBR:{}}));
});

test('review explanations use legal engine lines and position facts',()=>{
 const fen=new Chess().fen();
 assert.deepEqual(engineLine(fen,['e2e4','e7e5','g1f3','a1a8']),['e4','e5','Nf3']);
 assert.deepEqual(engineLine(fen,['e2e5']),[]);
 const text=moveExplanation({position:'7k/8/8/8/8/8/1p6/KR6 w - - 0 1',move:'Rxb2',bestMove:'Rxb2',classification:1,bestLine:['Rxb2']});
 assert.match(text,/captures a pawn/);assert.match(text,/Engine line: Rxb2/);
});
