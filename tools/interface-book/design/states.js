// ---- The states a screen can be opened in, besides the one it starts with. ----
// A screen has kinds of states, such as who is looking or how many places there are, and each kind has one choice: [its name,
// what it is as the screen opens, [the words of the address, what it is called]..., { not: kinds it doesn't go with }]. Choices of
// different kinds go together, unless `not` or `alone` says that the game can't show them at once. The book offers them
// under the screen in its list. check.js draws each, and each pair, and wants them to differ.
const STATE_KINDS = {
  launcher: [
    ['Page', 'Play: custom games', ['mm', 'Matchmaking'], ['tr', 'Training'], ['lan', 'LAN'], ['chat', 'Chat'], ['lb', 'Leaderboards'], ['rp', 'Replays'], ['vault', 'Vault: maps'], ['vault/vt1', 'Vault: mods'], ['units', 'Units'], ['set', 'Settings'], ['news', 'News']],
    ['On the Play page', 'Games as cards', ['list', 'Games as a list'], ['filters', 'Filters open'], ['sort', 'Sorting open'], ['hov2', 'A game under the pointer'], ['host', 'Hosting a game'], { not: ['Page', 'Window or menu'] }],
    ['Window or menu', 'None', ['bug', 'Reporting a bug'], ['downloads', 'Downloads'], ['acct', 'Account menu'], ['bell', 'Notifications'], ['srv', 'Server menu'], ['watch', 'The battle alone', 'alone']],
    ['You are', 'In FAF’s lobby', ['hosted', 'In a room of your own'], ['paused', 'Away from FAF’s lobby'], { not: ['On the Play page', 'Window or menu'] }],
    ['Look', 'Metal', ['modern', 'Modern']]],
  lobby: [
    ['Who is looking', 'The host', ['guest', 'A guest'], ['guest/rdy', 'A guest who is ready'], ['observer', 'An observer'], ['empty', 'The host, still alone', 'alone']],
    ['Places', 'Eight', ['sixteen', 'Sixteen']],
    ['What the host opens', 'Nothing', ['menu3', 'A player’s menu'], ['pick0', 'Choosing a colour'], ['swap1', 'Swapping two players'], { not: ['Who is looking', 'Shown'] }],
    ['Shown', 'Nothing more', ['hot3', 'A player under the pointer'], ['tipr2', 'A rating explained'], ['legend', 'What the name colours mean'], ['steam', 'Inviting Steam friends']],
    ['Game', 'A battle', ['surv', 'Survival', 'alone']]],
  room: [['Page', 'Map', ['opt', 'Game options'], ['mod', 'Mods'], ['pre', 'Presets']]],
  skirmish: [['Game', 'A battle', ['surv', 'Survival']]],
  patchnotes: [['Coloured by', 'Up or down', ['better', 'Better or worse']], ['Scrolled', 'To the top', ['card4', 'Further down']]],
  rejoin: [['The game runs', 'On a server', ['p2p', 'Between players']], ['Moment', 'The question', ['back1', 'Coming back: 1 of 3'], ['back2', 'Coming back: 2 of 3', 'alone'], ['back3', 'Coming back: 3 of 3', 'alone'], ['late', 'Almost too late'], ['out', 'Too late'], ['cant', 'It can’t be rejoined', 'alone']]],
  fafreturn: [['Moment', 'The question', ['ffkept', 'Put off for later']]],
  hud: [['FPS graph', 'Closed', ['perf', 'Open']]],
  transmission: [['Picture', 'Small', ['big', 'Large']]],
  netgraph: [['Connection', 'Between players', ['cs', 'On a game server'], ['steam', 'Over Steam']], ['Level', '2', ['l0', '0'], ['l1', '1'], ['l3', '3']], ['Moment', 'All is well', ['stall', 'A player lags']]],
  options: [['Tab', 'Gameplay', ['tab1', 'Interface'], ['tab2', 'Video'], ['tab3', 'Sound']]],
  confirm: [['Buttons', 'Two', ['b1', 'One'], ['b3', 'Three']]],
  desync: [['Seen in', 'A game', ['inreplay', 'A replay']]],
  survhud: [['Moment', 'Building', ['wave', 'A wave is here'], ['closing', 'The last seconds before a wave']]],
  end: [['Page', 'Graph', ['page0', 'Standard'], ['page1', 'Chart'], ['page3', 'Dual'], ['dd', 'Graph: choosing a statistic']]],
  replay: [['Events view', 'Closed', ['exp', 'Open'], ['exp/graph', 'Open, with the graph']], ['What is to come', 'Shown as it is read', ['nospoil', 'Hidden'], ['scan', 'All of it read ahead']]],
};
const kindsOf = screen => (STATE_KINDS[screen] || []).map(([name, first, ...rest]) => ({ name, first, not: rest.at(-1).not || [], choices: rest.filter(Array.isArray).map(([words, called, alone]) => ({ words, name: called, alone: !!alone })) }));
// Each state by itself: [its words, what it is called].
const statesOf = screen => kindsOf(screen).flatMap(kind => kind.choices.map(c => [c.words, c.name, kind.name]));
// What the words of an address choose: for each kind its choice or null. A choice made with `last` drops what it doesn't go with.
function chosenOf(screen, words, last = null) {
  const kinds = kindsOf(screen), given = new Set(words.split('/'));
  const chosen = kinds.map(kind => kind.choices.filter(c => c.words.split('/').every(w => given.has(w))).sort((a, b) => b.words.length - a.words.length)[0] || null);
  if (last) chosen[last.kind] = last.choice;
  const apart = (i, j) => chosen[i].alone || chosen[j].alone || kinds[i].not.includes(kinds[j].name) || kinds[j].not.includes(kinds[i].name);
  const order = kinds.map((_, i) => i).sort((a, b) => (b === last?.kind) - (a === last?.kind)), stays = [];
  for (const i of order) if (chosen[i]) { if (stays.some(j => apart(i, j))) chosen[i] = null; else stays.push(i); }
  return chosen;
}
const wordsOfState = chosen => chosen.filter(Boolean).map(c => c.words).join('/');
// What the book shows under a screen: each kind with its choices, the one that is on, and the words that choosing one leads to.
function stateMenu(screen, words = '') {
  const now = chosenOf(screen, words);
  return kindsOf(screen).map((kind, i) => ({ name: kind.name, choices: [null, ...kind.choices].map(c => ({ name: c ? c.name : kind.first, on: now[i]?.words === c?.words, words: wordsOfState(chosenOf(screen, wordsOfState(now), { kind: i, choice: c })) })) }));
}
// Every two states that go together, as the words of an address.
const pairsOf = screen => [...new Set(statesOf(screen).flatMap(([words]) => stateMenu(screen, words).flatMap(kind => kind.choices.map(c => c.words))))].filter(words => chosenOf(screen, words).filter(Boolean).length === 2);
