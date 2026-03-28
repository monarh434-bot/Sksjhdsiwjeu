const state = {
  balance: 1250,
  turnover: 0,
  lastWin: 0,
  currentScreen: 'home',
  spinning: false
};

const symbols = [
  { key: 'gem', icon: 'gem.svg', weight: 24, type: 'normal' },
  { key: 'candy', icon: 'candy.svg', weight: 24, type: 'normal' },
  { key: 'heart', icon: 'heart.svg', weight: 18, type: 'normal' },
  { key: 'ring', icon: 'ring.svg', weight: 14, type: 'normal' },
  { key: 'bomb2', icon: 'bomb.svg', weight: 8, type: 'bomb', multi: 2 },
  { key: 'bomb5', icon: 'bomb.svg', weight: 6, type: 'bomb', multi: 5 },
  { key: 'bomb10', icon: 'bomb.svg', weight: 4, type: 'bomb', multi: 10 },
  { key: 'bomb25', icon: 'bomb.svg', weight: 2, type: 'bomb', multi: 25 },
  { key: 'bomb50', icon: 'bomb.svg', weight: 1, type: 'bomb', multi: 50 },
  { key: 'bomb100', icon: 'bomb.svg', weight: 1, type: 'bomb', multi: 100 }
];

const reelsEl = document.getElementById('reels');
const balanceHomeEl = document.getElementById('balanceHome');
const walletBalanceEl = document.getElementById('walletBalance');
const turnoverEl = document.getElementById('turnoverValue');
const lastWinEl = document.getElementById('lastWin');
const walletLastWinEl = document.getElementById('walletLastWin');
const bombTotalEl = document.getElementById('bombTotal');
const bombSummaryEl = document.getElementById('bombSummary');
const roundMultiplierEl = document.getElementById('roundMultiplier');
const betInput = document.getElementById('betInput');
const spinBtn = document.getElementById('spinBtn');
const minusBet = document.getElementById('minusBet');
const plusBet = document.getElementById('plusBet');
const infoModal = document.getElementById('infoModal');

function weightedPick() {
  const total = symbols.reduce((s, item) => s + item.weight, 0);
  let rand = Math.random() * total;
  for (const item of symbols) {
    rand -= item.weight;
    if (rand <= 0) return item;
  }
  return symbols[0];
}

function createReels() {
  reelsEl.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const reel = document.createElement('div');
    reel.className = 'reel';
    const track = document.createElement('div');
    track.className = 'reel-track';
    for (let j = 0; j < 9; j++) {
      track.appendChild(createCell(weightedPick()));
    }
    reel.appendChild(track);
    reelsEl.appendChild(reel);
  }
}

function createCell(symbol) {
  const cell = document.createElement('div');
  cell.className = 'cell';
  const img = document.createElement('img');
  img.src = symbol.icon;
  img.alt = symbol.key;
  cell.appendChild(img);
  if (symbol.type === 'bomb') {
    const tag = document.createElement('div');
    tag.className = 'multi-tag';
    tag.textContent = `${symbol.multi}x`;
    cell.appendChild(tag);
  }
  return cell;
}

function getBet() {
  const value = Number(betInput.value || 20);
  return Math.min(500, Math.max(1, value));
}

function setScreen(name) {
  state.currentScreen = name;
  document.querySelectorAll('.screen').forEach(el => el.classList.toggle('active', el.dataset.screen === name));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.screenTarget === name));
}

function updateUi() {
  const balanceText = `${state.balance.toFixed(2)} USDT`;
  balanceHomeEl.textContent = balanceText;
  walletBalanceEl.textContent = balanceText;
  turnoverEl.textContent = `${state.turnover.toFixed(2)} USDT`;
  lastWinEl.textContent = state.lastWin.toFixed(2);
  walletLastWinEl.textContent = `${state.lastWin.toFixed(2)} USDT`;
}

function buildGuaranteedResult() {
  const bet = getBet();
  const result = [];
  let bombTotal = 0;
  let normalMatches = 0;

  for (let i = 0; i < 15; i++) {
    const picked = weightedPick();
    result.push(picked);
    if (picked.type === 'bomb') bombTotal += picked.multi;
    else normalMatches += picked.key === 'gem' || picked.key === 'candy' ? 1 : 0;
  }

  if (bombTotal === 0) {
    const guaranteedBomb = { key: 'bomb2', icon: 'bomb.svg', type: 'bomb', multi: 2 };
    result[14] = guaranteedBomb;
    bombTotal = 2;
  }

  let symbolMulti = 0;
  if (normalMatches >= 8) symbolMulti = 12;
  else if (normalMatches >= 6) symbolMulti = 8;
  else if (normalMatches >= 4) symbolMulti = 4;
  else symbolMulti = 1;

  let totalMulti = Math.min(3000, bombTotal + symbolMulti);
  if (totalMulti < 1) totalMulti = 1;
  const win = bet * totalMulti;
  return { result, bombTotal, symbolMulti, totalMulti, win };
}

function animateSpin(outcome) {
  const reels = [...document.querySelectorAll('.reel-track')];
  const columns = [outcome.result.slice(0,3), outcome.result.slice(3,6), outcome.result.slice(6,9), outcome.result.slice(9,12), outcome.result.slice(12,15)];

  reels.forEach((track, index) => {
    track.innerHTML = '';
    const sequence = [];
    for (let i = 0; i < 12; i++) sequence.push(weightedPick());
    sequence.push(...columns[index]);
    sequence.forEach(sym => track.appendChild(createCell(sym)));
    requestAnimationFrame(() => {
      const cellHeight = track.children[0].getBoundingClientRect().height + 8;
      track.style.transform = `translateY(-${(sequence.length - 3) * cellHeight}px)`;
    });
  });

  setTimeout(() => {
    reels.forEach((track, index) => {
      track.innerHTML = '';
      columns[index].forEach(sym => track.appendChild(createCell(sym)));
      track.style.transform = 'translateY(0px)';
      [...track.children].forEach((child, i) => setTimeout(() => child.classList.add('win-flash'), i * 60));
    });
  }, 1450);
}

function handleSpin() {
  if (state.spinning) return;
  state.spinning = true;
  spinBtn.textContent = 'Крутится...';
  const outcome = buildGuaranteedResult();
  animateSpin(outcome);
  setTimeout(() => {
    state.balance += outcome.win - getBet();
    state.turnover += getBet();
    state.lastWin = outcome.win;
    bombTotalEl.textContent = `${outcome.bombTotal}x`;
    bombSummaryEl.textContent = `${outcome.bombTotal}x`;
    roundMultiplierEl.textContent = `${outcome.totalMulti}x`;
    updateUi();
    spinBtn.textContent = 'Крутить';
    state.spinning = false;
  }, 1600);
}

createReels();
updateUi();

document.querySelectorAll('[data-screen-target]').forEach(btn => btn.addEventListener('click', () => setScreen(btn.dataset.screenTarget)));
document.querySelector('.open-slot').addEventListener('click', () => setScreen('slot'));
document.getElementById('openWalletFromSlot').addEventListener('click', () => setScreen('wallet'));
spinBtn.addEventListener('click', handleSpin);
minusBet.addEventListener('click', () => { betInput.value = Math.max(1, getBet() - 1); });
plusBet.addEventListener('click', () => { betInput.value = Math.min(500, getBet() + 1); });
['infoBtn','slotInfoBtn'].forEach(id => document.getElementById(id).addEventListener('click', () => infoModal.hidden = false));
document.getElementById('closeInfoBtn').addEventListener('click', () => infoModal.hidden = true);
infoModal.addEventListener('click', (e) => { if (e.target === infoModal) infoModal.hidden = true; });
