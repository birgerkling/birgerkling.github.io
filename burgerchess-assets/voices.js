// Approved BurgerChess voice lines.
export const VOICES={
 'MINI POTATO':{
  start:['Hiiiiiii!! 🥺','Potato is readyyyy!', "Let's playyy! YAY!"],
  check:['HUHHHH?! 😳','Wait wait wait!!','OH NOOOO!'],
  capture:['YUMMY!!','I got ittt!','Nom nom nom!'],
  normal:["WAIT... I'M SMART?!",'Hehehe, clever potato!','I did a brain thing!!'],
  loss:['Potato sad...','Noooo... my little pieces...','Can we play again? 🥺'],
  win:['I WONNN?! YAAAAAAAAAY!! 🥹','POTATO DID IT ALL BY ITSELF! 🥹',"I'm the CHAMPION POTATOOOO! 🥔✨"],
  mate:['potato... is... gone... 🥺','Wait... why is everything dark...', "I don't wanna be a mashed potatooo... 😭"]
 },
 'CHEESE':{
  start:['Hiiii! Cheese is here!', "Let's have some fun!",'Ready, ready, ready!'],
  check:['Oh cheeseballs!','Eeeek! 😳','That was close!'],
  capture:['Nom nom!','Got a little snack!','Ooooh, tasty!'],
  normal:['Ooh! That was clever!','I did it!','Big brain moment!'],
  loss:['Awwww, good game!',"I'll try again!",'My little cheese heart...'],
  win:['YAYYY! CHEESE WINS!','WE DID ITTT!','That was so much fun!'],
  mate:["Oh... I'm toast...",'Good game, friend!','Well, that was cheesy...']
 },
 'BROCCO':{
  start:['Oh! Hello there!', "I've prepared a strategy!", "Hmmmm... let's begin!"],
  check:['Oh! Interesting...', "Wait, that's dangerous!",'Eeeek!'],
  capture:['Aha! Got it!','One piece less!','Fascinating!'],
  normal:['According to my calculations...','Ooh! That worked!','SCIENCE!'],
  loss:['Oh well... good game!', "I'll study harder!",'My calculations...'],
  win:['I DID IT?!','HOORAY! My strategy worked!','A PERFECT RESULT!'],
  mate:['Oh... checkmate...','I should have seen that...','My poor little brain...']
 },
 'BUN':{
  start:["Ooooooh yeah! Let's go, bro!","What's up, everybody?",'Ready to roll, bro!'],
  check:['Whoa, bro!', "Ooooooh, that's close!",'Chill chill chill!'],
  capture:['BOOM! Gotcha, bro!','Ooooooh yeah!','Nice snack!'],
  normal:['Smooth move, bro!', "I'm just that good!",'Ooooooh, calculated!'],
  loss:["Ahhh, it's all good, bro.",'Good game, dude!', "We'll get 'em next time!"],
  win:['OHHHH YEAHHHH!', "THAT'S HOW WE ROLL, BRO!",'Too smooth!'],
  mate:['Wait... WHAT, BRO?!','Nooooo way...',"Well... that's toasted."]
 },
 'BEEF':{
  start:["LET'S GO, BRO!",'These muscles were made for chess!','Time for some heavyweight chess!'],
  normal:['LIGHTWEIGHT!',"That's pure brain power!",'I train my tactics every day!','Feel the beef power!','One move stronger!','My strategy is BULKING!'],
  capture:['BEEF SMASH!','PUMPED AND CAPTURED!',"That's one less opponent, bro!"],
  opponentGood:["Okay, you've been training!",'Whoa! That was heavy!',"Respect, bro. That's a strong move!"],
  check:['YOUR KING IS SWEATING!','CHECK! No rest days!'],
  win:['THE BEEF IS UNDEFEATED!','VICTORY GAINS, BRO!'],
  loss:['I need more tactical training…',"Good game, bro. I'll be back stronger!"]
 },
 'BACON':{
  start:['Welcome to the bacon trap!',"Let's see how many traps you fall for!", "Good luck. You'll need it!"],
  normal:['Totally not a trap. Hehehe…','Trust me, bro.','What could possibly go wrong?', "I'm cooking something!",'Go on, take it. I dare you!','Nothing suspicious here!'],
  capture:['Oops! You fell for it again!','HAHA! Thanks for the donation!','Finders keepers!'],
  opponentGood:["Wait, you're actually thinking?!","Hey! That's MY trick!",'Okay, that was annoyingly clever.'],
  check:["Knock knock! It's your king!",'Run, little king, run!'],
  win:["You've officially been cooked!",'GG! G stands for GET TRAPPED!'],
  loss:['I demand a recount!','I LET YOU WIN! …Probably.']
 },
 'SENSEI CABBAGE':{
  start:['Welcome, young pawn.','Let us find harmony on the board.','The journey begins with a single move.'],
  normal:['Patience, young pawn.','A calm mind sees further.','Be one with the board.','Even a cabbage has many layers of wisdom.','Do not rush. Wisdom takes time.','Hmmmm… fascinating.'],
  capture:['Everything must come to an end.','Another leaf falls.','Let go of your attachments.'],
  opponentGood:['Ah… you are learning.','The student grows wiser.','Beautiful. Truly beautiful.'],
  check:['Your king has lost his inner peace.','Even kings must face their fears.'],
  win:['Breathe in… breathe out… checkmate.','Wisdom has prevailed.'],
  loss:['Even the master remains a student.','You may defeat the cabbage, but never its inner peace.']
 },
 'CHEF':{
  start:['Bonjour! Welcome to my kitchen.','You defeated my ingredients. Now face the Chef.','Let me show you the recipe for victory.'],
  normal:['Magnifique!','A little strategy, a pinch of genius!','Perfection cannot be rushed.','Oui, oui… everything is going according to my recipe.','Chess is an art, mon ami.','Something smells like victory!'],
  capture:['Merci! Another ingredient!','Delicious!','That piece was undercooked!'],
  opponentGood:['Oh là là! Impressive!','Perhaps you belong in my kitchen after all.','Mon Dieu! You actually surprised me!'],
  check:['Your king is on the menu!','Things are getting hot in the kitchen!'],
  win:['Checkmate! Bon appétit!','Never underestimate the Chef!'],
  loss:['SACREBLEU! My perfect recipe!','I must admit… you are a master chef.']
 }
};
export const CLASS_ICONS={'Chef’s Kiss':'icons/chefs-kiss.svg','Grilled':'icons/grilled.svg','Yummy':'icons/yummy.svg','Tasty':'icons/tasty.svg','Raw':'icons/raw.svg','Overcooked':'icons/overcooked.svg','Burnt':'icons/burnt.svg','Recipe':'icons/recipe.svg'};
export const VOICE_PROFILES=[
 {pitch:1.7,rate:1.05},{pitch:1.35,rate:1},{pitch:1.2,rate:1},
 {pitch:1.05,rate:.92},{pitch:.72,rate:.9},{pitch:1.3,rate:1.12},
 {pitch:.75,rate:.76},{pitch:.85,rate:.86,lang:'fr-FR'}
];
