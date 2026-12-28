import {roster} from './data.mjs?v=four1';
import {levels} from './ai.mjs?v=four1';
const key="steelborn.tier1.v1";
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
 try{localStorage.setItem(key,JSON.stringify({coins:this.coins,owned:this.owned}));this.saved=true}catch{this.saved=false}
 }
 win(mode,result,level){
 if(mode!=="bot"||result!==0)return 0;
 const n=levels[level].reward;this.coins+=n;this.save();return n
 }
 buy(id){
 const price=roster[id]?.price;
 if(!price||this.owned.includes(id)||price>this.coins)return false;
 this.coins-=price;this.owned.push(id);this.save();return true
 }
}
