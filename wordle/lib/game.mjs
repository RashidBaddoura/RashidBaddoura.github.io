export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function nextMidnight(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
}

export function dayNumber(date) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.UTC(2021, 5, 19)) / 86400000);
}

export const SECRET = 'rashid';
export const PREFIX = SECRET.slice(0, 5);

export function puzzleForDate(date = localDate()) {
  return { date, id: `rashid-v1:${date}`, number: dayNumber(date), solution: SECRET };
}

export function outcome(guesses, answer = SECRET) {
  const won = guesses.at(-1) === answer;
  return { won, finished: won || guesses.length >= 6 };
}

export function editGuess(game, key, mode = 'rashid') {
  if (game.finished) return false;
  if (key === 'Backspace' || key === 'Delete') {
    if (!game.current) return false;
    game.current = game.current.slice(0, -1);
    return true;
  }
  if (!/^[a-z]$/i.test(key)) return false;
  const letter = key.toLowerCase();
  if (game.guesses.length >= 6) return false;
  if (mode === 'rashid' && game.current === PREFIX && letter === 'd') {
    game.current = SECRET;
    return true;
  }
  if (game.current.length >= 5) return false;
  game.current += letter;
  return true;
}

export function selectDailyPuzzle(feed, date = localDate()) {
  const puzzle = feed?.puzzles?.[date];
  return puzzle && puzzle.date === date && /^[a-z]{5}$/.test(puzzle.solution) && Number.isInteger(puzzle.number) ? puzzle : null;
}

export function acceptsGuess(word, dictionary, puzzle, mode) {
  if (mode === 'rashid' && (word === PREFIX || word === SECRET)) return true;
  return /^[a-z]{5}$/.test(word) && (dictionary.has(word) || word === puzzle.solution);
}

export function migrateRecords(saved = {}) {
  const result = { normal: {}, rashid: {} };
  for (const [date, game] of Object.entries(saved.records || {})) {
    if (!game || !Array.isArray(game.guesses)) continue;
    const mode = String(game.puzzleId).startsWith('rashid-v1:') ? 'rashid' : 'normal';
    result[mode][date] = game;
  }
  return result;
}

export function score(guess, answer) {
  const result = Array(guess.length).fill('absent');
  const remaining = {};
  for (let i = 0; i < answer.length; i++) {
    if (guess[i] === answer[i]) result[i] = 'correct';
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] !== 'correct' && remaining[guess[i]] > 0) {
      result[i] = 'present';
      remaining[guess[i]]--;
    }
  }
  return result;
}

export function hardModeError(guess, guesses, answer) {
  const ordinal = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  for (const previous of guesses) {
    const clues = score(previous, answer);
    const counts = {};
    for (let i = 0; i < previous.length; i++) {
      if (clues[i] === 'correct' && guess[i] !== previous[i]) return `${ordinal[i]} letter must be ${previous[i].toUpperCase()}`;
      if (clues[i] !== 'absent') counts[previous[i]] = (counts[previous[i]] || 0) + 1;
    }
    for (const [letter, count] of Object.entries(counts)) {
      if ([...guess].filter(c => c === letter).length < count) return count > 1 ? `Guess must contain ${count} ${letter.toUpperCase()}s` : `Guess must contain ${letter.toUpperCase()}`;
    }
  }
  return '';
}

export function statistics(records, today = localDate()) {
  const finished = Object.entries(records).filter(([date, game]) => date <= today && game.finished).sort(([a], [b]) => a.localeCompare(b));
  let current = 0, max = 0, lastDay = null, wins = 0;
  const distribution = Array(6).fill(0);
  for (const [date, game] of finished) {
    const day = dayNumber(date);
    if (game.won) {
      wins++;
      distribution[game.guesses.length - 1]++;
      current = lastDay === day - 1 ? current + 1 : 1;
      max = Math.max(max, current);
    } else current = 0;
    lastDay = day;
  }
  if (lastDay === null || lastDay < dayNumber(today) - 1) current = 0;
  return { played: finished.length, winPercent: finished.length ? Math.round(wins / finished.length * 100) : 0, current, max, distribution };
}

export function shareText(puzzle, game, contrast = false, dark = false) {
  const emoji = { correct: contrast ? '🟧' : '🟩', present: contrast ? '🟦' : '🟨', absent: dark ? '⬛' : '⬜' };
  return `Wordle${puzzle.mode === 'rashid' ? ' (Rashid mode)' : ''} ${puzzle.number} ${game.won ? game.guesses.length : 'X'}/6${game.hard ? '*' : ''}\n\n${game.guesses.map(guess => score(guess, puzzle.solution).map(state => emoji[state]).join('')).join('\n')}`;
}
