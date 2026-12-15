import test from 'node:test';
import assert from 'node:assert/strict';
import { localDate, nextMidnight, score, hardModeError, puzzleForDate, outcome, editGuess, statistics, shareText, selectDailyPuzzle, acceptsGuess, migrateRecords } from '../wordle/lib/game.mjs';

test('duplicate letters consume only available answer letters, with greens first',()=>{
  assert.deepEqual(score('allee','apple'),['correct','present','absent','absent','correct']);
  assert.deepEqual(score('eerie','serve'),['absent','correct','correct','absent','correct']);
  assert.deepEqual(score('sissy','sissy'),Array(5).fill('correct'));
});
test('hard mode preserves positions and the minimum count of duplicate hints',()=>{
  assert.equal(hardModeError('crane',['apple'],'ample'),'1st letter must be A');
  assert.match(hardModeError('about',['eerie'],'serve'),/letter must be E/);
  assert.match(hardModeError('spear',['eerie'],'serve'),/letter must be E/);
  assert.equal(hardModeError('ample',['apple'],'ample'),'');
  assert.equal(hardModeError('cared',['array'],'rarer'),'Guess must contain 2 Rs');
});
test('every date has the secret answer and a separate saved puzzle ID',()=>{
  assert.equal(puzzleForDate('2026-12-06').solution,'rashid');
  assert.equal(puzzleForDate('2030-01-01').solution,'rashid');
  assert.notEqual(puzzleForDate('2026-12-06').id,puzzleForDate('2026-12-07').id);
});
test('RASHI is all green but only RASHID wins; six failed guesses still lose',()=>{
  assert.deepEqual(score('rashi','rashid'),Array(5).fill('correct'));
  assert.deepEqual(outcome(['rashi']),{won:false,finished:false});
  assert.deepEqual(outcome(Array(6).fill('rashi')),{won:false,finished:true});
  assert.deepEqual(score('rashid','rashid'),Array(6).fill('correct'));
  assert.deepEqual(outcome(['rashi','rashid']),{won:true,finished:true});
  assert.deepEqual(score('darts','rashid'),['present','correct','present','absent','present']);
});
test('only D after the exact RASHI draft reveals a sixth letter',()=>{
  for(const word of ['rashi','crane','rashy']) {
    for(const letter of 'abcdefghijklmnopqrstuvwxyz') {
      const game={guesses:[],current:word,finished:false};
      const unlocked=editGuess(game,letter);
      assert.equal(unlocked,word==='rashi'&&letter==='d');
      assert.equal(game.current,unlocked?'rashid':word);
    }
  }
  const game={guesses:[],current:'rashi',finished:false};
  assert.equal(editGuess(game,'D'),true);
  assert.equal(editGuess(game,'x'),false);
  assert.equal(editGuess(game,'Backspace'),true);
  assert.equal(game.current,'rashi');
  assert.equal(editGuess(game,'Backspace'),true);
  assert.equal(game.current,'rash');
  assert.equal(editGuess(game,'D'),true);
  assert.equal(game.current,'rashd');
});
test('D after submitted RASHI starts the next guess and never reopens a row',()=>{
  const game={guesses:['rashi'],current:'',finished:false};
  editGuess(game,'D');
  assert.equal(game.current,'d');
  assert.deepEqual(game.guesses,['rashi']);
  const lost={guesses:Array(6).fill('rashi'),current:'',finished:true};
  assert.equal(editGuess(lost,'D'),false);
  assert.equal(lost.guesses.length,6);
});
test('the secret can be entered on the sixth guess and shared with six squares',()=>{
  const game={guesses:Array(5).fill('crane'),current:'rashi',finished:false};
  editGuess(game,'d');
  game.guesses.push(game.current);
  Object.assign(game,outcome(game.guesses));
  assert.equal(game.won,true);
  assert.equal(shareText(puzzleForDate('2026-12-06'),game).split('\n').at(-1),'🟩🟩🟩🟩🟩🟩');
});
test('local midnight follows the local calendar in all tested timezones, including DST',()=>{
  const oldTZ = process.env.TZ;
  try {
    for (const zone of ['America/New_York','Pacific/Kiritimati','Pacific/Honolulu','Asia/Kolkata']) {
      process.env.TZ=zone;
      const before = new Date(2026,9,24,23,59,59);
      assert.equal(localDate(before),'2026-10-24');
      assert.equal(nextMidnight(before)-before.getTime(),1000);
      assert.equal(localDate(new Date(nextMidnight(before))),'2026-10-25');
    }
    process.env.TZ='America/New_York';
    const spring = new Date(2026,2,8), fall = new Date(2026,10,1);
    assert.equal(nextMidnight(spring)-spring.getTime(),23*3600000);
    assert.equal(nextMidnight(fall)-fall.getTime(),25*3600000);
  } finally { if(oldTZ===undefined) delete process.env.TZ; else process.env.TZ=oldTZ; }
});
test('stats handle skipped days, loss, current streak and finished games only',()=>{
  const win = n=>({finished:true,won:true,guesses:Array(n).fill('apple')});
  const records = {'2026-10-20':win(2),'2026-10-21':win(3),'2026-10-23':win(1),'2026-10-24':{finished:false,guesses:[]}};
  assert.deepEqual(statistics(records,'2026-10-24'),{played:3,winPercent:100,current:1,max:2,distribution:[1,1,1,0,0,0]});
  assert.equal(statistics(records,'2026-10-25').current,0);
  records['2026-10-24']={finished:true,won:false,guesses:Array(6).fill('crane')};
  assert.equal(statistics(records,'2026-10-24').current,0);
  assert.equal(statistics(records,'2026-10-24').winPercent,75);
});
test('sharing reveals colors, not answer text, and includes hard mode',()=>{
  assert.equal(shareText({number:1953,solution:'apple'},{won:true,hard:true,guesses:['apple']}),'Wordle 1953 1/6*\n\n🟩🟩🟩🟩🟩');
});

test('normal mode has a strict five-letter draft and wins only on its daily answer',()=>{
  const game={guesses:[],current:'rashi',finished:false};
  assert.equal(editGuess(game,'d','normal'),false);
  assert.equal(game.current,'rashi');
  assert.deepEqual(outcome(['rashi'],'crane'),{won:false,finished:false});
  assert.deepEqual(outcome(['crane'],'crane'),{won:true,finished:true});
  assert.deepEqual(outcome(['rashid'],'crane'),{won:false,finished:false});
});

test('only Rashid mode accepts the extra name guesses',()=>{
  const dictionary=new Set(['crane','adieu']);
  const puzzle={solution:'crane'};
  for(const word of ['rashi','rashid']) {
    assert.equal(acceptsGuess(word,dictionary,puzzle,'normal'),false);
    assert.equal(acceptsGuess(word,dictionary,puzzle,'rashid'),true);
  }
  for(const mode of ['normal','rashid']) {
    assert.equal(acceptsGuess('adieu',dictionary,puzzle,mode),true);
    assert.equal(acceptsGuess('zzzzz',dictionary,puzzle,mode),false);
    assert.equal(acceptsGuess('planets',dictionary,puzzle,mode),false);
  }
});

test('daily mode selects only the current local date and validates the answer',()=>{
  const puzzle={date:'2026-12-15',id:100,number:2005,solution:'crane'};
  const feed={puzzles:{'2026-12-15':puzzle}};
  assert.equal(selectDailyPuzzle(feed,'2026-12-15'),puzzle);
  assert.equal(selectDailyPuzzle(feed,'2026-12-16'),null);
  assert.equal(selectDailyPuzzle(feed,'2026-12-14'),null);
  assert.equal(selectDailyPuzzle({puzzles:{'2026-12-15':{...puzzle,solution:'rashid'}}},'2026-12-15'),null);
});

test('legacy progress and statistics migrate into their correct modes',()=>{
  const normal={puzzleId:100,guesses:['crane'],won:true,finished:true};
  const rashid={puzzleId:'rashid-v1:2026-12-15',guesses:['rashi','rashid'],won:true,finished:true};
  const modes=migrateRecords({records:{'2026-12-14':normal,'2026-12-15':rashid}});
  assert.equal(modes.normal['2026-12-14'],normal);
  assert.equal(modes.rashid['2026-12-15'],rashid);
  assert.equal(modes.normal['2026-12-15'],undefined);
  assert.equal(modes.rashid['2026-12-14'],undefined);
  assert.equal(statistics(modes.normal,'2026-12-15').played,1);
  assert.equal(statistics(modes.rashid,'2026-12-15').distribution[1],1);
});

test('Rashid-mode shares are labeled separately from daily Wordle',()=>{
  const puzzle={...puzzleForDate('2026-12-15'),mode:'rashid'};
  const game={won:true,guesses:['rashid']};
  assert.match(shareText(puzzle,game),/^Wordle \(Rashid mode\)/);
});
