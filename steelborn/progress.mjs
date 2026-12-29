import {roster} from './data.mjs?v=divine1';
import {levels} from './ai.mjs?v=divine1';
const key="steelborn.tier1.v1";
export const prize=(level,tier=1)=>Math.round(levels[level].reward*(tier===3?2:tier===2?1.5:1));
export class Progress{
 constructor(){
 this.coins=0;this.owned=["knight"];this.saved=true;
 try{
 const v=JSON.parse(localStorage.getItem(key));
 if(v&&Number.isSafeInteger(v.coins)&&v.coins>=0&&Array.isArray(v.owned)){
 this.coins=v.coins;this.owned=[...new Set(["knight",...v.owned])];
 }
 }catch{this.saved=false}
 }
 save(){
 try{localStorage.setItem(key,JSON.stringify({coins:this.coins,owned:this.owned}));this.saved=true;globalThis.steelSave?.()}catch{this.saved=false}
 }
 win(mode,result,level,tier=1){
 if(mode!=="bot"||result!==0)return 0;
 const n=prize(level,tier);this.coins+=n;this.save();return n
 }
 purchased(tier){
 return this.owned.filter(id=>roster[id]?.tier===tier&&roster[id].price>0).length;
 }
 canBuyTier(tier){
 return tier===1||this.purchased(tier-1)>=2;
 }
 buy(id){
 const price=roster[id]?.price;
 if(!price||!this.canBuyTier(roster[id].tier)||this.owned.includes(id)||price>this.coins)return false;
 this.coins-=price;this.owned.push(id);this.save();return true
 }
}
