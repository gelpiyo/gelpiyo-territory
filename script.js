const EMPTY = 0;
const FIRST = 1;
const SECOND = -1;
const BLOCKED = 2;
const GRAY = 3;
const EVENT_BOARD_SIZE = 'event';
const EXTRA_BOARD_SIZE = 'extra';
const SUPPORTED_BOARD_SIZES = [9, 11, 13];
const SUPPORTED_AI_LEVELS = ['random', 'easy', 'normal', 'hard'];
const PIECE_IMAGE = {
    [FIRST]: 'images/unit_red_piece.png',
    [SECOND]: 'images/unit_blue_piece.png',
    [GRAY]: 'images/unit_gray_piece.png'
};

const boardElement = document.getElementById('board');
const currentPlayerElement = document.getElementById('current-player');
const blackScoreElement = document.getElementById('black-score');
const whiteScoreElement = document.getElementById('white-score');
const blackTerritoryElement = document.getElementById('black-territory');
const whiteTerritoryElement = document.getElementById('white-territory');
const boardSizeDisplayElement = document.getElementById('board-size-display');
const aiLevelDisplayElement = document.getElementById('ai-level-display');
const guideDisplayElement = document.getElementById('guide-display');
const passDisplayElement = document.getElementById('pass-display');
const modeDisplay = document.getElementById('mode-display');
const messageElement = document.getElementById('message');
const selectionStatusElement = document.getElementById('selection-status');
const resetButton = document.getElementById('reset-button');
const openSetupButton = document.getElementById('open-setup-button');
const clearSelectionButton = document.getElementById('clear-selection-button');
const setupOverlay = document.getElementById('setup-overlay');
const setupForm = document.getElementById('setup-form');
const aiLevelFieldset = document.getElementById('ai-level-fieldset');
const resultOverlay = document.getElementById('result-overlay');
const resultSummary = document.getElementById('result-summary');
const resultDetail = document.getElementById('result-detail');
const resultRestartButton = document.getElementById('result-restart-button');
const resultSetupButton = document.getElementById('result-setup-button');
const turnChip = document.getElementById('turn-chip');
const passChip = document.getElementById('pass-chip');
const boardArea = document.querySelector('.board-area');
const appElement = document.querySelector('.app');
const board3dElement = document.getElementById('board-3d');
const cursorInfoElement = document.getElementById('cursor-info');
const axisSideToggle = document.getElementById('axis-side-toggle');
const blackCubeElement = document.getElementById('black-cube');
const whiteCubeElement = document.getElementById('white-cube');
const themeButton = document.getElementById('theme-button');
const titleOverlay = document.getElementById('title-overlay');
const howtoOverlay = document.getElementById('howto-overlay');
const titleStartButton = document.getElementById('title-start-button');
const titleSkipButton = document.getElementById('title-skip-button');
const howtoBackButton = document.getElementById('howto-back-button');
const howtoNextButton = document.getElementById('howto-next-button');
const setupHowtoButton = document.getElementById('setup-howto-button');
const setupCancelButton = document.getElementById('setup-cancel-button');
const setupSubmitButton = document.getElementById('setup-submit-button');
const simpleSizeSelect = document.getElementById('simple-size-select');
const eventMapSelect = document.getElementById('event-map-select');
const boardKindNote = document.getElementById('board-kind-note');
const suspendButton = document.getElementById('suspend-button');
const showResultButton = document.getElementById('show-result-button');
const historyOverlay = document.getElementById('history-overlay');
const historyList = document.getElementById('history-list');
const historyCloseButton = document.getElementById('history-close-button');
const openHistoryButton = document.getElementById('open-history-button');
const titleHistoryButton = document.getElementById('title-history-button');
const resultHistoryButton = document.getElementById('result-history-button');
const titleResumeButton = document.getElementById('title-resume-button');
const titleResumeNote = document.getElementById('title-resume-note');
const titleRankingButton = document.getElementById('title-ranking-button');
const titlePlayerName = document.getElementById('title-player-name');
const titleNameButton = document.getElementById('title-name-button');
const resultRankingButton = document.getElementById('result-ranking-button');
const resultRankingNote = document.getElementById('result-ranking-note');
const resultRankingStatus = document.getElementById('result-ranking-status');
const accountOverlay = document.getElementById('account-overlay');
const accountGateText = document.getElementById('account-gate-text');
const accountForm = document.getElementById('account-form');
const accountNameInput = document.getElementById('account-name-input');
const accountNameError = document.getElementById('account-name-error');
const accountStatus = document.getElementById('account-status');
const accountGateBackButton = document.getElementById('account-gate-back-button');
const accountGateSkipButton = document.getElementById('account-gate-skip-button');
const accountCloseButton = document.getElementById('account-close-button');
const accountSubmitButton = document.getElementById('account-submit-button');
const accountCodeSection = document.getElementById('account-code-section');
const accountCodeValue = document.getElementById('account-code-value');
const accountCodeCopyButton = document.getElementById('account-code-copy-button');
const accountCodeReissueButton = document.getElementById('account-code-reissue-button');
const accountCodeNotice = document.getElementById('account-code-notice');
const recoverForm = document.getElementById('recover-form');
const recoverCodeInput = document.getElementById('recover-code-input');
const recoverButton = document.getElementById('recover-button');
const recoverNotice = document.getElementById('recover-notice');
const rankingOverlay = document.getElementById('ranking-overlay');
const rankingPlayerText = document.getElementById('ranking-player-text');
const rankingNameButton = document.getElementById('ranking-name-button');
const rankingMyBest = document.getElementById('ranking-my-best');
const rankingStatus = document.getElementById('ranking-status');
const rankingList = document.getElementById('ranking-list');
const rankingCloseButton = document.getElementById('ranking-close-button');

const THEME_STORAGE_KEY = 'gelpiyo-theme';
// 「中断」で保存した対局データ。1件だけ持ち、「つづきから」で再開すると消します。
const SAVE_STORAGE_KEY = 'gelpiyo-suspended-game';
const SAVE_VERSION = 1;
// 決着した対局の結果（結果画面の内容と決着した日時）。新しい順に直近5件だけ残します。
const HISTORY_STORAGE_KEY = 'gelpiyo-result-history';
const HISTORY_LIMIT = 5;
const SNAPSHOT_PLATFORM = 'web';
const SNAPSHOT_RESTORE_FAILED = 'この端末に控えを書き込めませんでした。';
const PIECE_EXIT_MS = 260;
const darkSchemeQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
// タイマーは呼ぶたびに window から引くので、テストでは window の側で差し替えられます。
const onlineTimer = { set: (callback, ms) => window.setTimeout(callback, ms), clear: id => window.clearTimeout(id) };
const online = window.GelpiyoOnline.create({
    api: window.GelpiyoServer.create(window.GelpiyoServerConfig, { timer: onlineTimer }),
    account: window.GelpiyoAccount,
    snapshot: { collect: () => collectSaveSnapshot(), restore: snapshot => restoreSaveSnapshot(snapshot) },
    platform: SNAPSHOT_PLATFORM,
    timer: onlineTimer
});

let cellNodes = [];
// 対局ごとに増やす番号。中断や「最初から」の後に、前の対局のAI処理が動かないようにします。
let gameSession = 0;
let renderedBoard = null;
let gameStarted = false;
let gameStartedAt = 0;
// 「つづきから」で再開した対局か。ランキングの記録に添えるため、その対局が終わるまで保ちます。
let gameResumed = false;
// 対局のランキングの札 {runId, startedAt, error}。中断データにも入れ、「つづきから」では取り直さずにそのまま使います。
let gameRanking = { ...window.GelpiyoOnline.NO_TICKET };
let currentScreen = '';
let activeMap = null;
let extraBoard = null;
let extraPlayer = FIRST;
let extraGameOver = false;
let extraAiThinking = false;
let extraPasses = 0;
let extraSelected = [];
let extraTerritories = null;
let extraMoveIndex = new Map();
let board = [];
let boardSize = 11;
let boardRows = 11;
let boardCols = 11;
let currentPlayer = FIRST;
let gameOver = false;
let aiThinking = false;
let consecutivePasses = 0;
let selectedCells = [];
let gameConfig = {
    opponent: 'ai',
    humanColor: FIRST,
    boardSize: 11,
    eventMapIndex: 0,
    aiLevel: 'normal',
    showGuide: true
};

function formatElapsed(ms) {
    const totalSeconds = Math.max(0, Math.round(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const parts = [];
    if (hours > 0) parts.push(`${hours}時間`);
    if (hours > 0 || minutes > 0) parts.push(`${minutes}分`);
    parts.push(`${seconds}秒`);
    return totalSeconds >= 60 ? `${parts.join('')}（${totalSeconds}秒）` : `${seconds}秒`;
}
function playMsSinceStart() {
    return gameStartedAt > 0 ? Date.now() - gameStartedAt : 0;
}
function elapsedSinceStart(playMs = playMsSinceStart()) {
    return gameStartedAt > 0 ? formatElapsed(playMs) : '-';
}
function playerName(player) {
    return player === FIRST ? '先攻' : '後攻';
}
function cellKey(row, col) {
    return `${row},${col}`;
}
function aiLevelLabel(level) {
    return level === 'hard' ? '強い' : level === 'normal' ? '普通' : level === 'random' ? '適当' : '弱い';
}
function guideLabel(showGuide) {
    return showGuide ? 'ON' : 'OFF';
}
function isAiMode() {
    return gameConfig.opponent === 'ai';
}
function isHumanTurn() {
    return !isAiMode() || currentPlayer === gameConfig.humanColor;
}
function inBounds(row, col) {
    return row >= 0 && row < boardRows && col >= 0 && col < boardCols;
}
function normalizeBoardSize(value) {
    if (value === EVENT_BOARD_SIZE) return EVENT_BOARD_SIZE;
    if (value === EXTRA_BOARD_SIZE) return EXTRA_BOARD_SIZE;
    const n = Number(value);
    return SUPPORTED_BOARD_SIZES.includes(n) ? n : 11;
}
function normalizeAiLevel(value) {
    return SUPPORTED_AI_LEVELS.includes(value) ? value : 'normal';
}
function normalizeGuide(value) {
    return value !== 'off';
}
function cloneBoard(source) {
    return source.map(row => [...row]);
}
function currentSetupOpponent() {
    return (setupForm.querySelector('input[name="opponent"]:checked')?.value) || 'ai';
}
function currentSetupBoardKind() {
    return (setupForm.querySelector('input[name="boardKind"]:checked')?.value) || 'simple';
}
function updateSetupFormVisibility() {
    aiLevelFieldset.hidden = currentSetupOpponent() !== 'ai';
    const kind = currentSetupBoardKind();
    const noMaps = kind === EVENT_BOARD_SIZE && getEventMaps().length === 0;
    const noExtra = kind === EXTRA_BOARD_SIZE && !isExtraReady();
    const blocked = noMaps || noExtra;
    boardKindNote.textContent = noMaps ? 'イベントの盤面パターンが読み込めません。map.js を確認してください。' : extraUnavailableMessage();
    boardKindNote.hidden = !blocked;
    setupSubmitButton.disabled = blocked;
}
function isExtraMode() {
    return gameConfig.boardSize === EXTRA_BOARD_SIZE;
}
function isExtraReady() {
    return Boolean(window.Extra3DRules && window.Extra3DView && window.Extra3DView.ready);
}
function extraUnavailableMessage() {
    if (!window.Extra3DRules) return 'エキストラ用の extra-rules.js を読み込めていません。index.html と同じフォルダに置いてください。';
    if (window.EXTRA_3D_ERROR) return window.EXTRA_3D_ERROR;
    return '3D表示を準備中です。数秒待ってからもう一度お試しください。';
}
function prefersReducedMotion() {
    return reducedMotionQuery ? reducedMotionQuery.matches : false;
}
function isDarkTheme() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === 'dark' || explicit === 'light') return explicit === 'dark';
    return darkSchemeQuery ? darkSchemeQuery.matches : false;
}
function applyTheme(theme) {
    if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
    const dark = isDarkTheme();
    themeButton.textContent = dark ? 'ダーク' : 'ライト';
    themeButton.setAttribute('aria-label', dark ? 'ライトテーマに切り替える' : 'ダークテーマに切り替える');
}
function readStoredTheme() {
    try {
        return localStorage.getItem(THEME_STORAGE_KEY);
    } catch (error) {
        return null;
    }
}
function toggleTheme() {
    const next = isDarkTheme() ? 'light' : 'dark';
    try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (error) {
        applyTheme(next);
        return;
    }
    applyTheme(next);
}
function fitBoard() {
    if (!boardArea) return;
    const area = boardArea.getBoundingClientRect();
    if (area.width <= 0 || area.height <= 0) return;
    const frame = 2 * (parseFloat(getComputedStyle(boardElement).borderLeftWidth) || 0);
    const innerWidth = Math.max(0, area.width - frame);
    const innerHeight = Math.max(0, area.height - frame);
    const width = Math.min(innerWidth, innerHeight * boardCols / boardRows);
    if (width <= 0) return;
    boardElement.style.width = `${Math.floor(width + frame)}px`;
    boardElement.style.height = `${Math.floor(width * boardRows / boardCols + frame)}px`;
}

function getConfigLabel() {
    return !isAiMode() ? '人間 vs 人間' : `AI対戦 / あなた: ${playerName(gameConfig.humanColor)} / ${aiLevelLabel(gameConfig.aiLevel)}`;
}
function applyBoardLayout() {
    boardElement.style.setProperty('--board-cols', String(boardCols));
    boardElement.style.setProperty('--board-rows', String(boardRows));
    applyBoardBackground(activeMap ? activeMap.background : getSimpleBackground());
    boardElement.setAttribute('aria-label', `${boardCols}x${boardRows} ゲルぴよ盤`);
    boardSizeDisplayElement.textContent = activeMap ? `${activeMap.name} ${boardCols} × ${boardRows}` : `シンプル ${boardSize} × ${boardSize}`;
    aiLevelDisplayElement.textContent = isAiMode() ? aiLevelLabel(gameConfig.aiLevel) : '対象外';
    guideDisplayElement.textContent = guideLabel(gameConfig.showGuide);
    passDisplayElement.textContent = consecutivePasses;
    passChip.classList.toggle('is-zero', consecutivePasses === 0);
    fitBoard();
}
function createInitialBoard() {
    boardRows = boardSize;
    boardCols = boardSize;
    const newBoard = Array.from({
        length: boardRows
    }, () => Array(boardCols).fill(EMPTY));
    const center = Math.floor(boardSize / 2);
    newBoard[center - 1][center - 1] = FIRST;
    newBoard[center + 1][center + 1] = SECOND;
    return newBoard;
}

function getSimpleBackground() {
    return typeof window.SIMPLE_BOARD_BACKGROUND === 'string' ? window.SIMPLE_BOARD_BACKGROUND : '';
}
function getEventMaps() {
    if (Array.isArray(window.EVENT_MAPS)) {
        return window.EVENT_MAPS.filter(map => map && Array.isArray(map.cells));
    }
    if (window.EVENT_MAP_DATA) {
        return [window.EVENT_MAP_DATA];
    }
    return [];
}
function eventMapName(map, index) {
    return (map && typeof map.name === 'string' && map.name.trim()) || `イベント${index + 1}`;
}
function normalizeEventMapIndex(value) {
    const maps = getEventMaps();
    const index = Number(value);
    return Number.isInteger(index) && index >= 0 && index < maps.length ? index : 0;
}
function populateEventMapOptions() {
    const maps = getEventMaps();
    const previous = eventMapSelect.value;
    eventMapSelect.innerHTML = '';
    maps.forEach((map, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = eventMapName(map, index);
        eventMapSelect.appendChild(option);
    });
    eventMapSelect.disabled = maps.length === 0;
    if (maps.length === 0) {
        const option = document.createElement('option');
        option.textContent = '読み込めません';
        eventMapSelect.appendChild(option);
        return;
    }
    eventMapSelect.value = previous && Number(previous) < maps.length ? previous : '0';
}
function applyBoardBackground(background) {
    const url = typeof background === 'string' ? background.trim() : '';
    boardElement.classList.toggle('has-background', url !== '');
    boardElement.style.backgroundImage = url === '' ? '' : `url("${url.replace(/["\\]/g, '\\$&')}")`;
}
function loadEventMap(index) {
    const maps = getEventMaps();
    if (maps.length === 0) {
        throw new Error('map.js が読み込まれていません。index.html と同じフォルダに map.js を配置してください。');
    }
    const chosen = maps[normalizeEventMapIndex(index)];
    return {
        name: eventMapName(chosen, normalizeEventMapIndex(index)),
        background: chosen.background,
        board: parseMapData(chosen)
    };
}
function parseMapData(data) {
    const rawRows = Array.isArray(data) ? data : data.cells;
    if (!Array.isArray(rawRows) || rawRows.length === 0) throw new Error('map.js が空、または cells がありません。');
    const expectedCols = rawRows[0].length;
    if (!expectedCols) throw new Error('map.js の列数が0です。');
    const parsed = rawRows.map((rowData, rowIndex) => {
        if (!Array.isArray(rowData)) throw new Error(`${rowIndex + 1}行目が配列ではありません。`);
        if (rowData.length !== expectedCols) throw new Error(`${rowIndex + 1}行目の列数が他の行と異なります。`);
        return rowData.map(value => {
            const code = String(value || '').charAt(0).toUpperCase();
            if (code === 'W') return EMPTY;
            if (code === 'X') return BLOCKED;
            if (code === 'R') return FIRST;
            if (code === 'B') return SECOND;
            if (code === 'G') return GRAY;
            throw new Error(`map.js に不正なマス種別があります: ${value}`);
        });
    });
    return parsed;
}
function countPieces(sourceBoard=board) {
    let first = 0
      , second = 0;
    for (const row of sourceBoard)
        for (const cell of row) {
            if (cell === FIRST)
                first += 1;
            if (cell === SECOND)
                second += 1;
        }
    return {
        first,
        second
    };
}
function getTerritoryRegions(sourceBoard=board) {
    const firstRegions = []
      , secondRegions = [];
    const cellsForFirst = new Set()
      , cellsForSecond = new Set();
    for (let row = 0; row <= boardRows - 3; row += 1)
        for (let col = 0; col <= boardCols - 3; col += 1) {
            const corners = [sourceBoard[row][col], sourceBoard[row][col + 2], sourceBoard[row + 2][col], sourceBoard[row + 2][col + 2]];
            if (corners.every(v => v === FIRST)) {
                firstRegions.push({
                    row,
                    col,
                    owner: FIRST
                });
                for (let r = row; r < row + 3; r += 1)
                    for (let c = col; c < col + 3; c += 1)
                        cellsForFirst.add(cellKey(r, c));
            }
            if (corners.every(v => v === SECOND)) {
                secondRegions.push({
                    row,
                    col,
                    owner: SECOND
                });
                for (let r = row; r < row + 3; r += 1)
                    for (let c = col; c < col + 3; c += 1)
                        cellsForSecond.add(cellKey(r, c));
            }
        }
    return {
        firstRegions,
        secondRegions,
        cellsForFirst,
        cellsForSecond,
        firstCount: firstRegions.length,
        secondCount: secondRegions.length
    };
}
function isInsideOpponentTerritory(sourceBoard, row, col, player) {
    const territories = getTerritoryRegions(sourceBoard);
    return player === FIRST ? territories.cellsForSecond.has(cellKey(row, col)) : territories.cellsForFirst.has(cellKey(row, col));
}
function purgeEnemyInsideTerritories(sourceBoard) {
    const nextBoard = cloneBoard(sourceBoard);
    const territories = getTerritoryRegions(nextBoard);
    let removed = 0;
    for (const region of territories.firstRegions)
        for (let r = region.row; r < region.row + 3; r += 1)
            for (let c = region.col; c < region.col + 3; c += 1)
                if (nextBoard[r][c] === SECOND || nextBoard[r][c] === GRAY) {
                    nextBoard[r][c] = EMPTY;
                    removed += 1;
                }
    for (const region of territories.secondRegions)
        for (let r = region.row; r < region.row + 3; r += 1)
            for (let c = region.col; c < region.col + 3; c += 1)
                if (nextBoard[r][c] === FIRST || nextBoard[r][c] === GRAY) {
                    nextBoard[r][c] = EMPTY;
                    removed += 1;
                }
    return {
        board: nextBoard,
        removed,
        territories: getTerritoryRegions(nextBoard)
    };
}
function isBlockedGapForPlayer(sourceBoard, row, col, player) {
    const opponent = -player;
    const blockedHorizontal = inBounds(row, col - 1) && inBounds(row, col + 1) && sourceBoard[row][col - 1] === opponent && sourceBoard[row][col + 1] === opponent;
    const blockedVertical = inBounds(row - 1, col) && inBounds(row + 1, col) && sourceBoard[row - 1][col] === opponent && sourceBoard[row + 1][col] === opponent;
    return blockedHorizontal || blockedVertical;
}
function collectCapturesOnBoard(sourceBoard, player) {
    const capturedKeys = new Set();
    for (let row = 0; row < boardRows; row += 1)
        for (let col = 0; col < boardCols; col += 1) {
            if (sourceBoard[row][col] !== -player)
                continue;
            const horizontal = inBounds(row, col - 1) && inBounds(row, col + 1) && sourceBoard[row][col - 1] === player && sourceBoard[row][col + 1] === player;
            const vertical = inBounds(row - 1, col) && inBounds(row + 1, col) && sourceBoard[row - 1][col] === player && sourceBoard[row + 1][col] === player;
            if (horizontal || vertical)
                capturedKeys.add(cellKey(row, col));
        }
    return Array.from(capturedKeys).map(key => key.split(',').map(Number));
}
function getMoveResultOnBoard(sourceBoard, firstCell, secondCell, player) {
    const [r1,c1] = firstCell;
    const [r2,c2] = secondCell;
    if (!inBounds(r1, c1) || !inBounds(r2, c2))
        return null;
    if (r1 === r2 && c1 === c2)
        return null;
    if (sourceBoard[r1][c1] !== EMPTY || sourceBoard[r2][c2] !== EMPTY)
        return null;
    if (isInsideOpponentTerritory(sourceBoard, r1, c1, player) || isInsideOpponentTerritory(sourceBoard, r2, c2, player))
        return null;
    if (isBlockedGapForPlayer(sourceBoard, r1, c1, player) || isBlockedGapForPlayer(sourceBoard, r2, c2, player))
        return null;
    let middle = null;
    if (r1 === r2 && Math.abs(c1 - c2) === 2)
        middle = [r1, (c1 + c2) / 2];
    else if (c1 === c2 && Math.abs(r1 - r2) === 2)
        middle = [(r1 + r2) / 2, c1];
    else
        return null;
    const [midR,midC] = middle;
    if (sourceBoard[midR][midC] !== -player)
        return null;
    const nextBoard = cloneBoard(sourceBoard);
    nextBoard[r1][c1] = player;
    nextBoard[r2][c2] = player;
    const captured = collectCapturesOnBoard(nextBoard, player);
    const includesPrimary = captured.some( ([r,c]) => r === midR && c === midC);
    if (!includesPrimary)
        return null;
    for (const [r,c] of captured)
        nextBoard[r][c] = EMPTY;
    const territoryPurge = purgeEnemyInsideTerritories(nextBoard);
    return {
        player,
        placements: [firstCell, secondCell],
        captured,
        territoryCleared: territoryPurge.removed,
        nextBoard: territoryPurge.board
    };
}
function getValidSecondPlacementsOnBoard(sourceBoard, player, firstCell) {
    const [row,col] = firstCell;
    const candidates = [[row, col - 2], [row, col + 2], [row - 2, col], [row + 2, col]];
    const results = [];
    for (const [r,c] of candidates) {
        const move = getMoveResultOnBoard(sourceBoard, firstCell, [r, c], player);
        if (move)
            results.push(move);
    }
    return results;
}
function getValidFirstPlacementsOnBoard(sourceBoard, player) {
    const map = new Map();
    for (let row = 0; row < boardRows; row += 1)
        for (let col = 0; col < boardCols; col += 1) {
            if (sourceBoard[row][col] !== EMPTY)
                continue;
            if (isInsideOpponentTerritory(sourceBoard, row, col, player))
                continue;
            if (isBlockedGapForPlayer(sourceBoard, row, col, player))
                continue;
            const firstCell = [row, col];
            const secondMoves = getValidSecondPlacementsOnBoard(sourceBoard, player, firstCell);
            if (secondMoves.length > 0)
                map.set(cellKey(row, col), secondMoves);
        }
    return map;
}
function getValidMovesOnBoard(sourceBoard, player) {
    const firstMap = getValidFirstPlacementsOnBoard(sourceBoard, player);
    const moves = [];
    const seen = new Set();
    for (const secondMoves of firstMap.values())
        for (const move of secondMoves) {
            const key = [cellKey(...move.placements[0]), cellKey(...move.placements[1])].sort().join('|');
            if (!seen.has(key)) {
                seen.add(key);
                moves.push(move);
            }
        }
    return moves;
}
function getValidMoves(player) {
    return getValidMovesOnBoard(board, player);
}
function getValidFirstPlacements(player) {
    return getValidFirstPlacementsOnBoard(board, player);
}
function getValidSecondPlacements(player, firstCell) {
    return getValidSecondPlacementsOnBoard(board, player, firstCell);
}
function evaluateBoard(sourceBoard, player) {
    const counts = countPieces(sourceBoard);
    const territories = getTerritoryRegions(sourceBoard);
    const pieceDiff = player === FIRST ? counts.first - counts.second : counts.second - counts.first;
    const mobilityDiff = getValidMovesOnBoard(sourceBoard, player).length - getValidMovesOnBoard(sourceBoard, -player).length;
    const territoryDiff = player === FIRST ? territories.firstCount - territories.secondCount : territories.secondCount - territories.firstCount;
    return pieceDiff * 6 + mobilityDiff * 2 + territoryDiff * 25;
}
function minimax(sourceBoard, playerToMove, rootPlayer, depth, maximizingPlayer) {
    const myMoves = getValidMovesOnBoard(sourceBoard, playerToMove);
    const oppMoves = getValidMovesOnBoard(sourceBoard, -playerToMove);
    if (depth === 0 || (myMoves.length === 0 && oppMoves.length === 0))
        return evaluateBoard(sourceBoard, rootPlayer);
    if (myMoves.length === 0)
        return minimax(sourceBoard, -playerToMove, rootPlayer, depth - 1, !maximizingPlayer);
    if (maximizingPlayer) {
        let best = -Infinity;
        for (const move of myMoves) {
            const value = minimax(move.nextBoard, -playerToMove, rootPlayer, depth - 1, false);
            if (value > best)
                best = value;
        }
        return best;
    }
    let best = Infinity;
    for (const move of myMoves) {
        const value = minimax(move.nextBoard, -playerToMove, rootPlayer, depth - 1, true);
        if (value < best)
            best = value;
    }
    return best;
}
function pickRandom(items) {
    return items[Math.floor(Math.random() * items.length)];
}
function chooseAiMove(player) {
    const moves = getValidMoves(player);
    if (moves.length === 0)
        return null;
    if (gameConfig.aiLevel === 'random')
        return pickRandom(moves);
    const simpleScore = move => {
        const counts = countPieces(move.nextBoard);
        const territories = getTerritoryRegions(move.nextBoard);
        const pieceGain = player === FIRST ? counts.first - counts.second : counts.second - counts.first;
        const territoryGain = player === FIRST ? territories.firstCount - territories.secondCount : territories.secondCount - territories.firstCount;
        return pieceGain * 8 + territoryGain * 30 + move.captured.length * 14 + move.territoryCleared * 10;
    }
    ;
    if (gameConfig.aiLevel === 'easy') {
        const ranked = moves.map(move => ({
            move,
            score: simpleScore(move)
        })).sort( (a, b) => b.score - a.score);
        const pool = ranked.slice(0, Math.min(4, ranked.length));
        return pickRandom(pool).move;
    }
    if (gameConfig.aiLevel === 'normal') {
        let bestMove = moves[0]
          , bestScore = simpleScore(bestMove);
        for (let i = 1; i < moves.length; i += 1) {
            const score = simpleScore(moves[i]);
            if (score > bestScore) {
                bestScore = score;
                bestMove = moves[i];
            }
        }
        return bestMove;
    }
    const depth = Math.max(boardRows, boardCols) >= 13 ? 2 : 3;
    let bestMove = moves[0]
      , bestScore = -Infinity;
    for (const move of moves) {
        const score = minimax(move.nextBoard, -player, player, depth - 1, false) + simpleScore(move) * 0.2;
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
}
function selectionToGuideSet() {
    if (!gameConfig.showGuide || gameOver || aiThinking || !isHumanTurn())
        return new Set();
    if (selectedCells.length === 0)
        return new Set(Array.from(getValidFirstPlacements(currentPlayer).keys()));
    const set = new Set();
    for (const move of getValidSecondPlacements(currentPlayer, selectedCells[0]))
        set.add(cellKey(...move.placements[1]));
    return set;
}
function buildBoardCells() {
    boardElement.innerHTML = '';
    cellNodes = [];
    const fragment = document.createDocumentFragment();
    for (let row = 0; row < boardRows; row += 1) {
        const rowNodes = [];
        for (let col = 0; col < boardCols; col += 1) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'cell';
            button.dataset.row = String(row);
            button.dataset.col = String(col);
            button.setAttribute('role', 'gridcell');
            button.setAttribute('aria-label', `${row + 1}行 ${col + 1}列`);
            rowNodes.push(button);
            fragment.appendChild(button);
        }
        cellNodes.push(rowNodes);
    }
    boardElement.appendChild(fragment);
    renderedBoard = null;
    fitBoard();
}
function setCellPiece(cell, value, previous, animate) {
    const existing = cell.querySelector('.piece:not(.piece-exit)');
    if (existing) {
        if (animate && previous !== EMPTY && previous !== BLOCKED) {
            existing.classList.add('piece-exit');
            window.setTimeout( () => existing.remove(), PIECE_EXIT_MS);
            cell.classList.add('cell-flash');
            window.setTimeout( () => cell.classList.remove('cell-flash'), PIECE_EXIT_MS + 180);
        } else {
            existing.remove();
        }
    }
    if (value !== FIRST && value !== SECOND && value !== GRAY)
        return;
    const wrap = document.createElement('div');
    wrap.className = value === GRAY ? 'piece piece--gray' : 'piece';
    if (animate)
        wrap.classList.add('piece-enter');
    const img = document.createElement('img');
    img.src = PIECE_IMAGE[value];
    img.alt = value === FIRST ? '先攻の駒' : value === SECOND ? '後攻の駒' : '灰色駒';
    wrap.appendChild(img);
    cell.appendChild(wrap);
}
function renderBoard() {
    if (cellNodes.length !== boardRows || !cellNodes[0] || cellNodes[0].length !== boardCols)
        buildBoardCells();
    const guideSet = selectionToGuideSet();
    const selectedSet = new Set(selectedCells.map( ([r,c]) => cellKey(r, c)));
    const territories = getTerritoryRegions(board);
    const animate = renderedBoard !== null && !prefersReducedMotion();
    const locked = gameOver || aiThinking || (isAiMode() && !isHumanTurn());
    clearSelectionButton.disabled = gameOver || aiThinking || selectedCells.length === 0;
    for (let row = 0; row < boardRows; row += 1)
        for (let col = 0; col < boardCols; col += 1) {
            const cell = cellNodes[row][col];
            const key = cellKey(row, col);
            const cellValue = board[row][col];
            const isBlockedCell = cellValue === BLOCKED;
            cell.disabled = locked || isBlockedCell;
            cell.classList.toggle('disabled', cell.disabled);
            cell.classList.toggle('blocked', isBlockedCell);
            cell.classList.toggle('selected', selectedSet.has(key));
            const isGuide = !isBlockedCell && guideSet.has(key);
            cell.classList.toggle('guide', isGuide);
            cell.classList.toggle('second-guide', isGuide && selectedCells.length > 0);
            cell.classList.toggle('territory-first', territories.cellsForFirst.has(key));
            cell.classList.toggle('territory-second', territories.cellsForSecond.has(key));
            const previous = renderedBoard ? renderedBoard[row][col] : null;
            if (previous !== cellValue)
                setCellPiece(cell, cellValue, previous, animate);
        }
    renderedBoard = cloneBoard(board);
}
function clearSelection(message='1手で2個の駒を選択してください。') {
    selectedCells = [];
    selectionStatusElement.textContent = message;
    renderBoard();
}
function applyMove(move) {
    board = move.nextBoard;
    currentPlayer *= -1;
    consecutivePasses = 0;
    selectedCells = [];
}
function formatMoveMessage(actor, move) {
    const parts = [`${actor}が 2個置いて ${move.captured.length} 個の相手駒を消しました`];
    if (move.territoryCleared > 0)
        parts.push(`陣内の相手駒・灰色駒 ${move.territoryCleared} 個も消えました`);
    return parts.join(' / ') + '。';
}
function handleCellClick(row, col) {
    if (gameOver || aiThinking || board[row][col] !== EMPTY || (isAiMode() && !isHumanTurn()))
        return;
    if (selectedCells.length === 0) {
        if (isInsideOpponentTerritory(board, row, col, currentPlayer)) {
            selectionStatusElement.textContent = 'そのマスは相手の陣の中なので、新しく駒を置けません。';
            renderBoard();
            return;
        }
        if (isBlockedGapForPlayer(board, row, col, currentPlayer)) {
            selectionStatusElement.textContent = 'その空白は相手の「相手 / 空白 / 相手」の間なので置けません。';
            renderBoard();
            return;
        }
        selectedCells = [[row, col]];
        const secondMoves = getValidSecondPlacements(currentPlayer, selectedCells[0]);
        if (secondMoves.length === 0) {
            selectedCells = [];
            selectionStatusElement.textContent = '2個目候補が0件だったため、1個目の選択を自動で解除しました。';
            renderBoard();
            return;
        }
        selectionStatusElement.textContent = `1個目: ${row + 1}行 ${col + 1}列。2個目候補: ${secondMoves.length} 箇所。`;
        renderBoard();
        return;
    }
    if (selectedCells.some( ([r,c]) => r === row && c === col)) {
        selectedCells = selectedCells.filter( ([r,c]) => !(r === row && c === col));
        selectionStatusElement.textContent = selectedCells.length === 0 ? '1手で2個の駒を選択してください。' : '2個目の駒を選んでください。';
        renderBoard();
        return;
    }
    const move = getMoveResultOnBoard(board, selectedCells[0], [row, col], currentPlayer);
    if (!move) {
        selectionStatusElement.textContent = 'その2個目では手が完成しません。';
        renderBoard();
        return;
    }
    const actor = playerName(currentPlayer);
    applyMove(move);
    handleTurnProgress(formatMoveMessage(actor, move));
}
function canCurrentPlayerMove() {
    return getValidMoves(currentPlayer).length > 0;
}
function performAutoPass() {
    const passedPlayer = currentPlayer;
    currentPlayer *= -1;
    consecutivePasses += 1;
    return `${playerName(passedPlayer)}は完成できる手がなくパスです。`;
}
function resolveForcedPasses(messages=[]) {
    let autoPassed = false;
    while (!gameOver && !canCurrentPlayerMove()) {
        autoPassed = true;
        messages.push(performAutoPass());
        if (consecutivePasses >= 2) {
            endGame();
            return {
                ended: true,
                autoPassed,
                message: messages.join(' / ')
            };
        }
    }
    if (!gameOver)
        updateUI(messages.join(' / '));
    selectionStatusElement.textContent = autoPassed ? '連続パスを判定しました。相手の自動パスの直後にこちらも自動パスなら対戦終了です。' : '1手で2個の駒を選択してください。';
    return {
        ended: false,
        autoPassed,
        message: messages.join(' / ')
    };
}
function endGame() {
    gameOver = true;
    aiThinking = false;
    selectedCells = [];
    const playMs = playMsSinceStart();
    const counts = countPieces();
    const territories = getTerritoryRegions();
    const firstTotal = counts.first + territories.firstCount * 3;
    const secondTotal = counts.second + territories.secondCount * 3;
    let summary = '引き分け';
    if (firstTotal > secondTotal)
        summary = '先攻の勝ち';
    if (secondTotal > firstTotal)
        summary = '後攻の勝ち';
    updateUI(`ゲーム終了。${summary}！`);
    const challenge = challengeResultFor(planeScore(counts.first, territories.firstCount, firstTotal), planeScore(counts.second, territories.secondCount, secondTotal), playMs);
    showResult(`${summary}！`, [
        ['盤面サイズ', `${boardCols} × ${boardRows}`],
        ['先攻の駒数', counts.first],
        ['後攻の駒数', counts.second],
        ['先攻の陣取り', territories.firstCount],
        ['後攻の陣取り', territories.secondCount],
        ['総合判定', `${firstTotal} vs ${secondTotal}`],
        ['対局時間', elapsedSinceStart(playMs)],
        ['対戦設定', getConfigLabel()],
        ['候補ガイド', guideLabel(gameConfig.showGuide)]
    ], challenge);
}
function updateUI(message='') {
    const counts = countPieces();
    const territories = getTerritoryRegions();
    const validFirstCount = gameOver ? 0 : getValidFirstPlacements(currentPlayer).size;
    blackScoreElement.textContent = counts.first;
    whiteScoreElement.textContent = counts.second;
    blackTerritoryElement.textContent = territories.firstCount;
    whiteTerritoryElement.textContent = territories.secondCount;
    modeDisplay.textContent = getConfigLabel();
    applyBoardLayout();
    currentPlayerElement.textContent = gameOver ? '終了' : playerName(currentPlayer);
    suspendButton.disabled = gameOver || !gameStarted;
    updateResultButton(gameOver);
    turnChip.classList.toggle('is-first', !gameOver && currentPlayer === FIRST);
    turnChip.classList.toggle('is-second', !gameOver && currentPlayer === SECOND);
    if (message)
        messageElement.textContent = message;
    else if (gameOver)
        messageElement.textContent = 'ゲーム終了';
    else if (isAiMode() && !isHumanTurn())
        messageElement.textContent = `AI（${playerName(currentPlayer)} / ${aiLevelLabel(gameConfig.aiLevel)}）が考えています...`;
    else
        messageElement.textContent = `${playerName(currentPlayer)}の番です。1個目候補: ${validFirstCount} 箇所。相手の自動パスの直後にこちらもパスなら終了します。`;
    renderBoard();
}
function scheduleAiTurn() {
    if (!isAiMode() || gameOver || isHumanTurn())
        return;
    aiThinking = true;
    updateUI();
    const session = gameSession;
    window.setTimeout( () => {
        if (session !== gameSession)
            return;
        const actor = `AI（${aiLevelLabel(gameConfig.aiLevel)}）`;
        const move = chooseAiMove(currentPlayer);
        aiThinking = false;
        if (!move) {
            const passResult = resolveForcedPasses([]);
            if (passResult.ended)
                return;
            scheduleAiTurn();
            return;
        }
        applyMove(move);
        handleTurnProgress(formatMoveMessage(actor, move));
    }
    , gameConfig.aiLevel === 'hard' ? 650 : 420);
}
function handleTurnProgress(message='') {
    const result = resolveForcedPasses(message ? [message] : []);
    if (result.ended)
        return;
    scheduleAiTurn();
}
function showScreen(name) {
    currentScreen = name;
    titleOverlay.classList.toggle('hidden', name !== 'title');
    howtoOverlay.classList.toggle('hidden', name !== 'howto');
    setupOverlay.classList.toggle('hidden', name !== 'setup');
    resultOverlay.classList.toggle('hidden', name !== 'result');
    historyOverlay.classList.toggle('hidden', name !== 'history');
    accountOverlay.classList.toggle('hidden', name !== 'account');
    rankingOverlay.classList.toggle('hidden', name !== 'ranking');
    prepareScreen(name);
}
function prepareScreen(name) {
    if (name === 'history') {
        renderHistory();
        historyOverlay.querySelector('.modal-card').scrollTop = 0;
    }
    if (name === 'ranking')
        prepareRankingScreen();
    if (name === 'account')
        prepareAccountScreen();
    if (name === 'title') {
        updateTitleResume();
        renderPlayerName();
    }
    if (name === 'setup') {
        updateSetupFormVisibility();
        setupCancelButton.hidden = !gameStarted;
    }
}
// --- 結果画面と対局の記録 ---------------------------------------------------
// 結果画面に勝敗と各項目を表示し、同じ内容を決着した日時と一緒に記録します（ランキングの注記と送った結果は記録しません）。
function showResult(summary, rows, challenge) {
    resultSummary.textContent = summary;
    renderResultRows(resultDetail, rows);
    resultRankingNote.textContent = challenge.note;
    recordResult(summary, rows);
    showScreen('result');
    startResultRanking(challenge);
    online.backup();
}
function setStatusLine(element, text) {
    element.textContent = text;
    element.hidden = text === '';
}
function onlineText(key, params) {
    return window.GelpiyoServer.formatText(key, params);
}
function startResultRanking(challenge) {
    const ticket = gameRanking;
    const plan = online.planResult(challenge, ticket);
    setStatusLine(resultRankingStatus, plan.text);
    if (plan.send)
        sendRankedResult(challenge, ticket, gameSession);
}
async function sendRankedResult(challenge, ticket, session) {
    try {
        const message = await online.finishResult(challenge, ticket);
        if (session === gameSession)
            setStatusLine(resultRankingStatus, message);
    } catch (error) {
        console.error('ランキングへ結果を送る処理で失敗しました。', error);
    }
}
// 項目は文字として入れます（記録を読み戻したときに HTML として解釈されないように）。
function renderResultRows(container, rows) {
    container.replaceChildren();
    for (const [label, value] of rows) {
        const row = document.createElement('div');
        row.className = 'result-row';
        const name = document.createElement('span');
        name.textContent = String(label);
        const text = document.createElement('strong');
        text.textContent = String(value);
        row.append(name, text);
        container.appendChild(row);
    }
}
function readResultHistory() {
    let list = null;
    try {
        list = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY));
    } catch (error) {
        return [];
    }
    if (!Array.isArray(list))
        return [];
    return list.filter(entry => entry && Number.isFinite(entry.finishedAt) && typeof entry.summary === 'string' && Array.isArray(entry.rows)
        && entry.rows.every(row => Array.isArray(row) && row.length === 2)).slice(0, HISTORY_LIMIT);
}
function recordResult(summary, rows) {
    const entry = {
        finishedAt: Date.now(),
        summary,
        rows: rows.map(([label, value]) => [String(label), String(value)])
    };
    const list = [entry, ...readResultHistory()].slice(0, HISTORY_LIMIT);
    try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
    } catch (error) {
        // 保存できない環境では記録だけ諦めます（結果画面はそのまま表示します）
    }
}
function formatHistoryTime(time) {
    const date = new Date(time);
    if (Number.isNaN(date.getTime()))
        return '';
    const pad = value => String(value).padStart(2, '0');
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function renderHistory() {
    historyList.replaceChildren();
    const list = readResultHistory();
    if (list.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'history-empty';
        empty.textContent = 'まだ記録がありません。対局が決着すると、ここに直近5件まで残ります。';
        historyList.appendChild(empty);
        return;
    }
    list.forEach((entry, index) => {
        const item = document.createElement('section');
        item.className = 'history-entry';
        const head = document.createElement('div');
        head.className = 'history-head';
        const time = document.createElement('span');
        time.className = 'history-time';
        time.textContent = `${index + 1}. ${formatHistoryTime(entry.finishedAt)} 決着`;
        const summary = document.createElement('span');
        summary.className = 'history-summary';
        summary.textContent = entry.summary;
        head.append(time, summary);
        const detail = document.createElement('div');
        detail.className = 'result-detail';
        renderResultRows(detail, entry.rows);
        item.append(head, detail);
        historyList.appendChild(item);
    });
}
// 対局の記録は、開いた画面（タイトル・対局・結果）に「閉じる」で戻ります。
let historyReturnScreen = 'game';
function openHistory(from) {
    historyReturnScreen = from;
    showScreen('history');
}
// 決着後は「中断」の代わりに「結果を見る」を出し、盤面を確認した後でも結果画面を開き直せるようにします。
function updateResultButton(over) {
    suspendButton.hidden = over;
    showResultButton.hidden = !over;
}
// --- ランキングとプレイヤー名 -------------------------------------------------
// self は人間側（AI戦では「あなたの手番」側）、opponent は AI 側です。
function buildChallengeInput(firstScore, secondScore, playMs) {
    const selfIsFirst = gameConfig.humanColor !== SECOND;
    return {
        vs: isAiMode() ? 'ai' : 'human',
        side: selfIsFirst ? 'first' : 'second',
        ai: gameConfig.aiLevel,
        ...challengeBoard(),
        guide: Boolean(gameConfig.showGuide),
        resumed: gameResumed,
        playMs,
        self: selfIsFirst ? firstScore : secondScore,
        opponent: selfIsFirst ? secondScore : firstScore
    };
}
function challengeBoard() {
    if (isExtraMode()) {
        const size = window.Extra3DRules.SIZE;
        return { mode: 'extra', board: `${size}x${size}x${size}` };
    }
    if (activeMap)
        return { mode: 'event', board: activeMap.name };
    return { mode: 'simple', board: `${boardCols}x${boardRows}` };
}
function planeScore(pieces, regions, total) {
    return { pieces, regions, cubes: 0, total };
}
function extraScore(score) {
    return { pieces: score.pieces, regions: score.planes, cubes: score.cubes, total: score.total };
}
function challengeResultFor(firstScore, secondScore, playMs) {
    return window.GelpiyoRanking.buildChallengeResult(buildChallengeInput(firstScore, secondScore, playMs));
}
function renderPlayerName() {
    const name = window.GelpiyoAccount.readAccount().name;
    titlePlayerName.textContent = name ? `プレイヤー名：${name}` : 'プレイヤー名：未登録';
    titleNameButton.textContent = name ? '名前を変える' : '名前を決める';
    rankingPlayerText.textContent = name ? `あなた：${name}` : '名前が未登録です。ランキングに参加するには名前を決めてください。';
    rankingNameButton.textContent = name ? '名前を変える' : '名前を決める';
}
function rankingRowTexts(row, isMine) {
    const name = String(row.name ?? '');
    return {
        rank: `${row.rank}位`,
        name: isMine ? `${name}（あなた）` : name,
        points: window.GelpiyoRanking.formatRankPoints(row.best)
    };
}
// 名前はほかの人が付けたものなので、必ず textContent で文字として入れます。
function rankingRow(row, myPlayerId) {
    const isMine = myPlayerId !== null && myPlayerId !== undefined && row.playerId === myPlayerId;
    const texts = rankingRowTexts(row, isMine);
    const item = document.createElement('li');
    item.className = isMine ? 'ranking-row is-me' : 'ranking-row';
    ['rank', 'name', 'points'].forEach(key => {
        const cell = document.createElement('span');
        cell.className = `ranking-${key}`;
        cell.textContent = texts[key];
        item.appendChild(cell);
    });
    return item;
}
// rows は窓口の上位の表の形 [{rank, playerId, name, title, frame, best}] です。
function renderRanking(rows, myPlayerId) {
    rankingList.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'ranking-empty';
        empty.textContent = 'まだ記録がありません。';
        rankingList.appendChild(empty);
        return;
    }
    rows.forEach(row => rankingList.appendChild(rankingRow(row, myPlayerId)));
}
let rankingRequest = 0;
function prepareRankingScreen() {
    renderPlayerName();
    rankingRequest += 1;
    rankingList.replaceChildren();
    setStatusLine(rankingStatus, onlineText('ranking.loading'));
    setStatusLine(rankingMyBest, '');
    rankingOverlay.querySelector('.modal-card').scrollTop = 0;
    refreshRanking(rankingRequest);
}
async function refreshRanking(request) {
    try {
        const view = await online.loadRanking();
        if (currentScreen === 'ranking' && request === rankingRequest)
            renderRankingView(view);
    } catch (error) {
        console.error('ランキングを読み込む処理で失敗しました。', error);
    }
}
function renderRankingView(view) {
    renderPlayerName();
    if (view.rows === null)
        rankingList.replaceChildren();
    else
        renderRanking(view.rows, view.playerId);
    setStatusLine(rankingStatus, view.status);
    setStatusLine(rankingMyBest, view.myBest);
}
let accountMode = 'normal';
let accountRequest = 0;
let gatedGameConfig = null;
let codeReissueArmed = false;
// 出し直した後に端末への保存が失敗しても、画面を閉じるまでは新しいコードを出し、「コピー」もそれを使います。
let shownTransferCode = null;
let recoverArmed = false;
function isAccountRequest(request) {
    return currentScreen === 'account' && request === accountRequest;
}
function prepareAccountScreen() {
    accountRequest += 1;
    accountNameInput.value = window.GelpiyoAccount.readAccount().name;
    showAccountError('');
    setStatusLine(accountStatus, '');
    setAccountBusy(false);
    renderAccountMode();
    renderTransferCode();
    recoverCodeInput.value = '';
    disarmRecover();
}
function renderAccountMode() {
    const gate = accountMode === 'gate';
    accountGateText.hidden = !gate;
    accountGateBackButton.hidden = !gate;
    accountGateSkipButton.hidden = !gate;
    accountCloseButton.hidden = gate;
    recoverForm.hidden = gate;
}
function renderTransferCode() {
    const account = window.GelpiyoAccount.readAccount();
    accountCodeSection.hidden = accountMode === 'gate' || !window.GelpiyoAccount.isRegistered(account);
    shownTransferCode = account.transferCode;
    accountCodeValue.textContent = shownTransferCode || onlineText('code.none');
    disarmReissue();
    setStatusLine(accountCodeNotice, '');
}
function setAccountBusy(busy) {
    [accountNameInput, accountSubmitButton, accountCloseButton, accountGateBackButton, accountGateSkipButton,
        accountCodeCopyButton, accountCodeReissueButton, recoverCodeInput, recoverButton].forEach(control => {
        control.disabled = busy;
    });
}
function showAccountError(message) {
    accountNameError.textContent = message;
    accountNameError.hidden = message === '';
}
function submitAccountName(event) {
    event.preventDefault();
    const checked = window.GelpiyoAccount.validateName(accountNameInput.value);
    const saved = checked.ok ? window.GelpiyoAccount.writeAccountName(checked.name) : checked;
    if (!saved.ok) {
        showAccountError(saved.message);
        return;
    }
    showAccountError('');
    renderPlayerName();
    if (accountMode === 'gate') {
        startGatedGame();
        return;
    }
    finishAccountSubmit();
}
function finishAccountSubmit() {
    if (online.isOffline() || !window.GelpiyoAccount.needsSync(window.GelpiyoAccount.readAccount())) {
        showScreen(accountReturnScreen);
        return;
    }
    syncFromAccountScreen(accountRequest);
}
async function syncFromAccountScreen(request) {
    setStatusLine(accountStatus, onlineText('account.sending'));
    setAccountBusy(true);
    try {
        const result = await syncCurrentName();
        renderPlayerName();
        if (isAccountRequest(request))
            showSyncResult(result);
    } catch (error) {
        console.error('名前をサーバーに送る処理で失敗しました。', error);
        if (isAccountRequest(request))
            setAccountBusy(false);
    }
}
// 裏で走っていた前の名前の同期に相乗りしたときは、終わってから今の名前でもう一度同期します。
async function syncCurrentName() {
    const first = await online.syncAccount();
    if (!first.ok || !window.GelpiyoAccount.needsSync(window.GelpiyoAccount.readAccount()))
        return first;
    const second = await online.syncAccount();
    return first.registered === true && second.ok ? first : second;
}
function showSyncResult(result) {
    setAccountBusy(false);
    if (result.ok && result.registered) {
        renderTransferCode();
        setStatusLine(accountStatus, onlineText('account.registered'));
        return;
    }
    if (result.ok) {
        showScreen(accountReturnScreen);
        return;
    }
    setStatusLine(accountStatus, onlineText('account.syncFailed', { reason: result.message }));
}
async function copyTransferCode(request) {
    const copied = await writeClipboard(shownTransferCode);
    if (isAccountRequest(request))
        setStatusLine(accountCodeNotice, onlineText(copied ? 'code.copied' : 'code.copyFailed'));
}
async function writeClipboard(text) {
    const clipboard = window.navigator && window.navigator.clipboard;
    if (typeof text !== 'string' || !clipboard || typeof clipboard.writeText !== 'function')
        return false;
    try {
        await clipboard.writeText(text);
        return true;
    } catch (error) {
        return false;
    }
}
function disarmReissue() {
    codeReissueArmed = false;
    accountCodeReissueButton.textContent = onlineText('code.reissue');
}
function onReissueClick() {
    if (codeReissueArmed) {
        reissueFromAccountScreen(accountRequest);
        return;
    }
    codeReissueArmed = true;
    accountCodeReissueButton.textContent = onlineText('code.reissueConfirm');
    setStatusLine(accountCodeNotice, onlineText('code.reissueWarn'));
}
async function reissueFromAccountScreen(request) {
    setAccountBusy(true);
    setStatusLine(accountCodeNotice, onlineText('account.sending'));
    try {
        const result = await online.reissueCode();
        if (isAccountRequest(request))
            showReissueResult(result);
    } catch (error) {
        console.error('引き継ぎコードを出し直す処理で失敗しました。', error);
        if (isAccountRequest(request))
            setAccountBusy(false);
    }
}
function showReissueResult(result) {
    setAccountBusy(false);
    disarmReissue();
    if (result.code !== null) {
        shownTransferCode = result.code;
        accountCodeValue.textContent = shownTransferCode;
    }
    setStatusLine(accountCodeNotice, result.message);
}
function disarmRecover() {
    recoverArmed = false;
    recoverButton.textContent = onlineText('recover.button');
    setStatusLine(recoverNotice, '');
}
function onRecoverSubmit(event) {
    event.preventDefault();
    const checked = window.GelpiyoAccount.normalizeTransferCode(recoverCodeInput.value);
    if (!checked.ok) {
        disarmRecover();
        setStatusLine(recoverNotice, checked.message);
        return;
    }
    if (recoverArmed) {
        recoverFromAccountScreen(checked.code, accountRequest);
        return;
    }
    recoverArmed = true;
    recoverButton.textContent = onlineText('recover.confirm');
    setStatusLine(recoverNotice, onlineText('recover.confirmText'));
}
async function recoverFromAccountScreen(code, request) {
    setAccountBusy(true);
    setStatusLine(recoverNotice, onlineText('account.sending'));
    try {
        const result = await online.recover(code);
        if (result.ok)
            renderPlayerName();
        if (isAccountRequest(request))
            showRecoverResult(result);
    } catch (error) {
        console.error('引き継ぎの処理で失敗しました。', error);
        if (isAccountRequest(request))
            setAccountBusy(false);
    }
}
function showRecoverResult(result) {
    setAccountBusy(false);
    disarmRecover();
    if (result.ok) {
        accountNameInput.value = window.GelpiyoAccount.readAccount().name;
        showAccountError('');
        setStatusLine(accountStatus, '');
        recoverCodeInput.value = '';
        renderTransferCode();
    }
    setStatusLine(recoverNotice, result.message);
}
// ランキングと名前の画面も、対局の記録と同じく開いた画面へ「閉じる」で戻ります（戻り先は画面ごとに別に持ちます）。
let rankingReturnScreen = 'title';
function openRanking(from) {
    rankingReturnScreen = from;
    showScreen('ranking');
}
let accountReturnScreen = 'title';
function openAccount(from) {
    accountReturnScreen = from;
    accountMode = 'normal';
    showScreen('account');
}
function openAccountGate(config) {
    gatedGameConfig = config;
    accountReturnScreen = 'setup';
    accountMode = 'gate';
    showScreen('account');
}
function cancelAccountGate() {
    gatedGameConfig = null;
    showScreen('setup');
}
function startGatedGame() {
    if (gatedGameConfig === null) {
        showScreen('setup');
        return;
    }
    gameConfig = gatedGameConfig;
    gatedGameConfig = null;
    startGameFromConfig();
}
function openSetup() {
    showScreen('setup');
}
function beginRankingTicket() {
    gameRanking = isAiMode() ? online.initialTicket() : { ...window.GelpiyoOnline.NO_TICKET };
    if (isAiMode() && gameRanking.error === null)
        requestRankingTicket(gameSession);
}
async function requestRankingTicket(session) {
    try {
        const ticket = await online.startTicket();
        if (session === gameSession)
            gameRanking = ticket;
    } catch (error) {
        console.error('ランキングの札を取りに行く処理で失敗しました。', error);
    }
}
async function startGameFromConfig() {
    gameSession += 1;
    try {
        gameConfig.aiLevel = normalizeAiLevel(gameConfig.aiLevel);
        gameConfig.showGuide = Boolean(gameConfig.showGuide);
        gameStartedAt = Date.now();
        gameResumed = false;
        if (gameConfig.boardSize === EXTRA_BOARD_SIZE) {
            if (!isExtraReady()) {
                showScreen('setup');
                updateSetupFormVisibility();
                return;
            }
            activeMap = null;
            gameStarted = true;
            beginRankingTicket();
            showScreen('game');
            startExtraGame();
            return;
        }
        appElement.classList.remove('mode-3d');
        if (window.Extra3DView && window.Extra3DView.ready)
            window.Extra3DView.stop();
        currentPlayer = FIRST;
        gameOver = false;
        aiThinking = false;
        consecutivePasses = 0;
        selectedCells = [];
        if (gameConfig.boardSize === EVENT_BOARD_SIZE) {
            const loaded = loadEventMap(gameConfig.eventMapIndex);
            activeMap = {
                name: loaded.name,
                background: loaded.background
            };
            board = loaded.board;
            boardRows = board.length;
            boardCols = board[0].length;
            boardSize = Math.max(boardRows, boardCols);
        } else {
            activeMap = null;
            boardSize = normalizeBoardSize(gameConfig.boardSize);
            boardRows = boardSize;
            boardCols = boardSize;
            board = createInitialBoard();
        }
        gameStarted = true;
        beginRankingTicket();
        showScreen('game');
        updateUI(activeMap ? `イベント「${activeMap.name}」を読み込みました。` : 'ゲーム開始！ 駒はアップロード画像を使用しています。');
        selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
        const result = resolveForcedPasses([]);
        if (!result.ended) scheduleAiTurn();
    } catch (error) {
        console.error(error);
        messageElement.textContent = error.message;
        alert(error.message);
    }
}
function isExtraHumanTurn() {
    return !isAiMode() || extraPlayer === gameConfig.humanColor;
}
// 操作用矢印の表示位置（左下 / 右下）を切り替えます。
function updateAxisSideToggle(side) {
    axisSideToggle.textContent = side === 'right' ? '矢印：右下' : '矢印：左下';
    axisSideToggle.setAttribute('aria-label', `操作用矢印は現在${side === 'right' ? '右下' : '左下'}です。${side === 'right' ? '左下' : '右下'}に移動します`);
}
function toggleAxisSide() {
    if (!window.Extra3DView || !window.Extra3DView.ready) return;
    const next = window.Extra3DView.axisSide === 'right' ? 'left' : 'right';
    updateAxisSideToggle(window.Extra3DView.setAxisSide(next));
}
function updateCursorInfo(point) {
    cursorInfoElement.textContent = `カーソル位置: (${point.x + 1}, ${point.y + 1}, ${point.z + 1})`;
}
function rebuildExtraMoves() {
    const rules = window.Extra3DRules;
    extraTerritories = rules.getTerritories(extraBoard);
    extraMoveIndex = new Map();
    if (extraGameOver) return;
    for (const move of rules.getValidMoves(extraBoard, extraPlayer))
        for (const cell of move.placements) {
            if (!extraMoveIndex.has(cell)) extraMoveIndex.set(cell, []);
            extraMoveIndex.get(cell).push({
                cell: move.placements[0] === cell ? move.placements[1] : move.placements[0],
                move
            });
        }
}
function extraGuideSets() {
    if (!gameConfig.showGuide || extraGameOver || extraAiThinking || !isExtraHumanTurn())
        return {
            guides: new Set(),
            secondGuides: new Set()
        };
    if (extraSelected.length === 0)
        return {
            guides: new Set(extraMoveIndex.keys()),
            secondGuides: new Set()
        };
    const options = extraMoveIndex.get(extraSelected[0]) || [];
    return {
        guides: new Set(),
        secondGuides: new Set(options.map(entry => entry.cell))
    };
}
function syncExtraView() {
    const sets = extraGuideSets();
    clearSelectionButton.disabled = extraGameOver || extraAiThinking || extraSelected.length === 0;
    window.Extra3DView.setState({
        board: extraBoard,
        guides: sets.guides,
        secondGuides: sets.secondGuides,
        selected: extraSelected,
        territories: extraTerritories,
        interactive: !extraGameOver && !extraAiThinking && isExtraHumanTurn()
    });
}
function updateExtraUI(message='') {
    const rules = window.Extra3DRules;
    rebuildExtraMoves();
    const first = rules.scoreOf(extraBoard, FIRST);
    const second = rules.scoreOf(extraBoard, SECOND);
    blackScoreElement.textContent = first.pieces;
    whiteScoreElement.textContent = second.pieces;
    blackTerritoryElement.textContent = first.planes;
    whiteTerritoryElement.textContent = second.planes;
    blackCubeElement.textContent = first.cubes;
    whiteCubeElement.textContent = second.cubes;
    modeDisplay.textContent = getConfigLabel();
    boardSizeDisplayElement.textContent = `エキストラ ${rules.SIZE} × ${rules.SIZE} × ${rules.SIZE}`;
    aiLevelDisplayElement.textContent = isAiMode() ? aiLevelLabel(gameConfig.aiLevel) : '対象外';
    guideDisplayElement.textContent = guideLabel(gameConfig.showGuide);
    passDisplayElement.textContent = extraPasses;
    passChip.classList.toggle('is-zero', extraPasses === 0);
    currentPlayerElement.textContent = extraGameOver ? '終了' : playerName(extraPlayer);
    suspendButton.disabled = extraGameOver || !gameStarted;
    updateResultButton(extraGameOver);
    turnChip.classList.toggle('is-first', !extraGameOver && extraPlayer === FIRST);
    turnChip.classList.toggle('is-second', !extraGameOver && extraPlayer === SECOND);
    if (message)
        messageElement.textContent = message;
    else if (extraGameOver)
        messageElement.textContent = 'ゲーム終了';
    else if (isAiMode() && !isExtraHumanTurn())
        messageElement.textContent = `AI（${playerName(extraPlayer)} / ${aiLevelLabel(gameConfig.aiLevel)}）が考えています...`;
    else
        messageElement.textContent = `${playerName(extraPlayer)}の番です。1個目候補: ${extraMoveIndex.size} 箇所。X・Y・Zどの向きでも挟めます。`;
    syncExtraView();
}
function formatExtraMoveMessage(actor, move) {
    const parts = [`${actor}が ${move.axisLabel}方向に2個置いて ${move.captured.length} 個の相手駒を消しました`];
    if (move.territoryCleared > 0)
        parts.push(`陣内の相手駒・灰色駒 ${move.territoryCleared} 個も消えました`);
    if (move.planesDissolved > 0)
        parts.push(`うち立方陣による平面陣の解体分 ${move.planesDissolved} 個`);
    return parts.join(' / ') + '。';
}
function applyExtraMove(move) {
    extraBoard = move.nextBoard;
    extraPlayer *= -1;
    extraPasses = 0;
    extraSelected = [];
}
function endExtraGame() {
    const rules = window.Extra3DRules;
    extraGameOver = true;
    extraAiThinking = false;
    extraSelected = [];
    const playMs = playMsSinceStart();
    const first = rules.scoreOf(extraBoard, FIRST);
    const second = rules.scoreOf(extraBoard, SECOND);
    let summary = '引き分け';
    if (first.total > second.total) summary = '先攻の勝ち';
    if (second.total > first.total) summary = '後攻の勝ち';
    updateExtraUI(`ゲーム終了。${summary}！`);
    showResult(`${summary}！`, [
        ['盤面', `エキストラ ${rules.SIZE} × ${rules.SIZE} × ${rules.SIZE}`],
        ['先攻の駒数', first.pieces],
        ['後攻の駒数', second.pieces],
        ['先攻の平面陣 / 立方陣', `${first.planes} / ${first.cubes}`],
        ['後攻の平面陣 / 立方陣', `${second.planes} / ${second.cubes}`],
        ['総合判定（駒＋面×3＋立×9）', `${first.total} vs ${second.total}`],
        ['対局時間', elapsedSinceStart(playMs)],
        ['対戦設定', getConfigLabel()]
    ], challengeResultFor(extraScore(first), extraScore(second), playMs));
}
function resolveExtraPasses(messages=[]) {
    const rules = window.Extra3DRules;
    let autoPassed = false;
    while (!extraGameOver && rules.getValidMoves(extraBoard, extraPlayer).length === 0) {
        autoPassed = true;
        const passedPlayer = extraPlayer;
        extraPlayer *= -1;
        extraPasses += 1;
        messages.push(`${playerName(passedPlayer)}は完成できる手がなくパスです。`);
        if (extraPasses >= 2) {
            endExtraGame();
            return {
                ended: true
            };
        }
    }
    if (!extraGameOver)
        updateExtraUI(messages.join(' / '));
    selectionStatusElement.textContent = autoPassed ? '連続パスを判定しました。' : '1手で2個の駒を選択してください。';
    return {
        ended: false
    };
}
function scheduleExtraAiTurn() {
    if (!isAiMode() || extraGameOver || isExtraHumanTurn())
        return;
    extraAiThinking = true;
    updateExtraUI();
    const session = gameSession;
    window.setTimeout( () => {
        if (session !== gameSession)
            return;
        const actor = `AI（${aiLevelLabel(gameConfig.aiLevel)}）`;
        const move = window.Extra3DRules.chooseAiMove(extraBoard, extraPlayer, gameConfig.aiLevel);
        extraAiThinking = false;
        if (!move) {
            const passResult = resolveExtraPasses([]);
            if (passResult.ended)
                return;
            scheduleExtraAiTurn();
            return;
        }
        applyExtraMove(move);
        handleExtraTurnProgress(formatExtraMoveMessage(actor, move));
    }
    , gameConfig.aiLevel === 'hard' ? 650 : 420);
}
function handleExtraTurnProgress(message='') {
    const result = resolveExtraPasses(message ? [message] : []);
    if (result.ended)
        return;
    scheduleExtraAiTurn();
}
function handleExtraSelect(cell) {
    if (extraGameOver || extraAiThinking || !isExtraHumanTurn())
        return;
    if (extraSelected.length === 0) {
        const options = extraMoveIndex.get(cell);
        if (!options) {
            selectionStatusElement.textContent = 'そのマスからは手が作れません。緑の候補から選んでください。';
            syncExtraView();
            return;
        }
        extraSelected = [cell];
        const point = window.Extra3DRules.decode(cell);
        selectionStatusElement.textContent = `1個目: (${point.x + 1}, ${point.y + 1}, ${point.z + 1})。2個目候補: ${options.length} 箇所。`;
        syncExtraView();
        return;
    }
    if (extraSelected[0] === cell) {
        extraSelected = [];
        selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
        syncExtraView();
        return;
    }
    const chosen = (extraMoveIndex.get(extraSelected[0]) || []).find(entry => entry.cell === cell);
    if (!chosen) {
        selectionStatusElement.textContent = 'その2個目では手が完成しません。';
        syncExtraView();
        return;
    }
    const actor = playerName(extraPlayer);
    applyExtraMove(chosen.move);
    handleExtraTurnProgress(formatExtraMoveMessage(actor, chosen.move));
}
function showExtraView() {
    appElement.classList.add('mode-3d');
    window.Extra3DView.init(board3dElement);
    window.Extra3DView.setOnSelect(handleExtraSelect);
    window.Extra3DView.setOnCursorChange(updateCursorInfo);
    updateAxisSideToggle(window.Extra3DView.axisSide);
    window.Extra3DView.start();
    window.Extra3DView.resize();
}
function startExtraGame() {
    extraBoard = window.Extra3DRules.createInitialBoard();
    extraPlayer = FIRST;
    extraGameOver = false;
    extraAiThinking = false;
    extraPasses = 0;
    extraSelected = [];
    showExtraView();
    updateExtraUI('エキストラ（3D）開始！ X・Y・Zのどの向きでも相手駒を挟めます。');
    selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
    const result = resolveExtraPasses([]);
    if (!result.ended)
        scheduleExtraAiTurn();
}
// --- 中断と再開 ---------------------------------------------------------
// 盤面・手番・パス回数・経過時間・対戦設定を localStorage に保存します。
// 選択途中の駒は保存せず、再開時はその手番の最初から選び直します。
function readSavedGame() {
    let data = null;
    try {
        data = JSON.parse(localStorage.getItem(SAVE_STORAGE_KEY));
    } catch (error) {
        return null;
    }
    return validateSavedGame(data);
}
function validateSavedGame(data) {
    if (!data || data.version !== SAVE_VERSION || !data.config)
        return null;
    if (data.mode === EXTRA_BOARD_SIZE)
        return Array.isArray(data.extraBoard) ? data : null;
    const valid = Array.isArray(data.board) && data.board.length > 0
        && data.board.every(row => Array.isArray(row) && row.length === data.board[0].length);
    return valid ? data : null;
}
function clearSavedGame() {
    try {
        localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch (error) {
        // 保存できない環境では何もしません
    }
}
function formatSavedAt(time) {
    const date = new Date(time);
    if (Number.isNaN(date.getTime()))
        return '';
    const pad = value => String(value).padStart(2, '0');
    return `${date.getMonth() + 1}/${date.getDate()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function savedGameLabel(data) {
    let board = `シンプル ${data.board ? data.board.length : ''} × ${data.board ? data.board.length : ''}`;
    if (data.mode === EXTRA_BOARD_SIZE)
        board = 'エキストラ（3D）';
    else if (data.activeMap)
        board = `イベント「${data.activeMap.name}」`;
    const opponent = data.config.opponent === 'human' ? '人間対戦' : `AI対戦（${aiLevelLabel(data.config.aiLevel)}）`;
    const player = data.mode === EXTRA_BOARD_SIZE ? data.extraPlayer : data.currentPlayer;
    return `${board}・${opponent}・${playerName(player)}の番・${formatSavedAt(data.savedAt)} 中断`;
}
function updateTitleResume() {
    const data = readSavedGame();
    titleResumeButton.hidden = !data;
    titleResumeNote.hidden = !data;
    titleResumeNote.textContent = data ? savedGameLabel(data) : '';
    // 中断データがあるときは「つづきから」を主ボタンにします
    titleStartButton.classList.toggle('primary', !data);
    titleStartButton.classList.toggle('ghost', Boolean(data));
}
function suspendGame() {
    const extra = isExtraMode() && extraBoard;
    if (!gameStarted || (extra ? extraGameOver : gameOver))
        return;
    if (readSavedGame() && !confirm('前回中断したゲームのデータがあります。上書きして中断しますか？'))
        return;
    const data = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        elapsedMs: Date.now() - gameStartedAt,
        config: { ...gameConfig },
        mode: extra ? EXTRA_BOARD_SIZE : '2d',
        ranking: { ...gameRanking }
    };
    if (extra) {
        data.extraBoard = Array.from(extraBoard);
        data.extraPlayer = extraPlayer;
        data.extraPasses = extraPasses;
        data.cursor = window.Extra3DView.cursor;
    } else {
        data.board = cloneBoard(board);
        data.activeMap = activeMap ? { name: activeMap.name, background: activeMap.background || '' } : null;
        data.boardSize = boardSize;
        data.currentPlayer = currentPlayer;
        data.consecutivePasses = consecutivePasses;
    }
    try {
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error(error);
        alert('このブラウザでは対局データを保存できないため、中断できません。');
        return;
    }
    gameSession += 1;
    gameStarted = false;
    aiThinking = false;
    extraAiThinking = false;
    selectedCells = [];
    extraSelected = [];
    if (window.Extra3DView && window.Extra3DView.ready)
        window.Extra3DView.stop();
    online.backup();
    showScreen('title');
}
function resumeSavedGame() {
    const data = readSavedGame();
    if (!data) {
        updateTitleResume();
        return;
    }
    if (data.mode === EXTRA_BOARD_SIZE && !isExtraReady()) {
        alert(extraUnavailableMessage());
        return;
    }
    gameSession += 1;
    gameConfig = {
        ...gameConfig,
        ...data.config,
        aiLevel: normalizeAiLevel(data.config.aiLevel),
        showGuide: Boolean(data.config.showGuide)
    };
    gameStartedAt = Date.now() - Math.max(0, Number(data.elapsedMs) || 0);
    gameStarted = true;
    gameResumed = true;
    gameRanking = window.GelpiyoOnline.normalizeTicket(data.ranking);
    clearSavedGame();
    const message = '中断したゲームを再開しました。';
    if (data.mode === EXTRA_BOARD_SIZE) {
        const rules = window.Extra3DRules;
        activeMap = null;
        extraBoard = Int8Array.from(data.extraBoard);
        extraPlayer = data.extraPlayer === SECOND ? SECOND : FIRST;
        extraPasses = Number(data.extraPasses) || 0;
        extraGameOver = false;
        extraAiThinking = false;
        extraSelected = [];
        showScreen('game');
        showExtraView();
        const cursor = data.cursor;
        if (cursor && [cursor.x, cursor.y, cursor.z].every(value => Number.isInteger(value) && value >= 0 && value < rules.SIZE))
            window.Extra3DView.focusCell((cursor.x * rules.SIZE + cursor.y) * rules.SIZE + cursor.z);
        updateExtraUI(message);
        selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
        scheduleExtraAiTurn();
        return;
    }
    appElement.classList.remove('mode-3d');
    if (window.Extra3DView && window.Extra3DView.ready)
        window.Extra3DView.stop();
    board = cloneBoard(data.board);
    boardRows = board.length;
    boardCols = board[0].length;
    boardSize = Number(data.boardSize) || Math.max(boardRows, boardCols);
    activeMap = data.activeMap ? { name: String(data.activeMap.name), background: data.activeMap.background || '' } : null;
    currentPlayer = data.currentPlayer === SECOND ? SECOND : FIRST;
    consecutivePasses = Number(data.consecutivePasses) || 0;
    gameOver = false;
    aiThinking = false;
    selectedCells = [];
    renderedBoard = null;
    showScreen('game');
    updateUI(message);
    selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
    scheduleAiTurn();
}
// --- セーブの控え ---------------------------------------------------------
// アカウントは控えに入れません。
function collectSaveSnapshot() {
    const account = window.GelpiyoAccount;
    return account.buildSaveSnapshot({
        platform: SNAPSHOT_PLATFORM,
        createdAt: Date.now(),
        theme: readStoredTheme(),
        history: readResultHistory().map(account.webHistoryToCommon),
        suspendedGame: readSavedGame()
    });
}
function replaceStoredItem(key, value) {
    if (value === null)
        localStorage.removeItem(key);
    else
        localStorage.setItem(key, value);
}
// 読み戻しは置き換えなので、控えに無いテーマ・記録・中断データは端末からも消します。
function snapshotStorageEntries(theme, history, game) {
    return [
        [THEME_STORAGE_KEY, theme],
        [HISTORY_STORAGE_KEY, history.length > 0 ? JSON.stringify(history) : null],
        [SAVE_STORAGE_KEY, game ? JSON.stringify(game) : null]
    ];
}
// 途中で失敗したら書いた分を元に戻し、端末のデータを半分だけ置き換えた状態にしません。
function replaceStoredItems(entries) {
    const previous = entries.map(([key]) => [key, localStorage.getItem(key)]);
    let writtenCount = 0;
    try {
        entries.forEach(([key, value]) => {
            replaceStoredItem(key, value);
            writtenCount += 1;
        });
    } catch (error) {
        rollbackStoredItems(previous.slice(0, writtenCount));
        throw error;
    }
    return previous;
}
function rollbackStoredItems(entries) {
    entries.forEach(([key, value]) => {
        try {
            replaceStoredItem(key, value);
        } catch (error) {
            console.error(`localStorage（${key}）を読み戻し前の値に戻せませんでした。`, error);
        }
    });
}
// null のときは、書いた分を replaceStoredItems が元に戻し済みです。
function writeSnapshotItems(entries) {
    try {
        return replaceStoredItems(entries);
    } catch (error) {
        console.error(`localStorage（${THEME_STORAGE_KEY} / ${HISTORY_STORAGE_KEY} / ${SAVE_STORAGE_KEY}）に控えを書き込めませんでした。`, error);
        return null;
    }
}
function restoreSaveSnapshot(snapshot) {
    const parsed = window.GelpiyoAccount.parseSaveSnapshot(snapshot, SNAPSHOT_PLATFORM);
    if (!parsed.ok)
        return { ok: false, message: parsed.message, suspendedDropped: false, suspendedRestored: false };
    const game = parsed.suspended ? validateSavedGame(parsed.suspended.game) : null;
    const previous = writeSnapshotItems(snapshotStorageEntries(parsed.theme, parsed.history.map(window.GelpiyoAccount.commonHistoryToWeb), game));
    if (previous === null)
        return { ok: false, message: SNAPSHOT_RESTORE_FAILED, suspendedDropped: false, suspendedRestored: false };
    applyTheme(parsed.theme);
    updateTitleResume();
    return { ok: true, message: '', suspendedDropped: parsed.suspendedDropped, suspendedRestored: game !== null, undo: () => undoSnapshotRestore(previous) };
}
function undoSnapshotRestore(previous) {
    rollbackStoredItems(previous);
    applyTheme(readStoredTheme());
    updateTitleResume();
}
setupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const boardKind = currentSetupBoardKind();
    const blocked = (boardKind === EXTRA_BOARD_SIZE && !isExtraReady()) || (boardKind === EVENT_BOARD_SIZE && getEventMaps().length === 0);
    if (blocked) {
        updateSetupFormVisibility();
        return;
    }
    const config = readSetupConfig(boardKind);
    if (shouldOfferName(config)) {
        openAccountGate(config);
        return;
    }
    gameConfig = config;
    startGameFromConfig();
}
);
// 名前の画面で「戻る」と対局中の設定が残るよう、ここでは gameConfig に入れずに返します。
function readSetupConfig(boardKind) {
    const formData = new FormData(setupForm);
    return {
        humanColor: formData.get('playerColor') === 'white' ? SECOND : FIRST,
        opponent: formData.get('opponent') === 'human' ? 'human' : 'ai',
        aiLevel: normalizeAiLevel(formData.get('aiLevel')),
        boardSize: boardKind === 'simple' ? normalizeBoardSize(simpleSizeSelect.value) : boardKind,
        eventMapIndex: normalizeEventMapIndex(eventMapSelect.value),
        showGuide: normalizeGuide(formData.get('showGuide'))
    };
}
function shouldOfferName(config) {
    return config.opponent === 'ai' && window.GelpiyoAccount.readAccount().name === '';
}
setupForm.querySelectorAll('input[name="opponent"]').forEach(input => input.addEventListener('change', updateSetupFormVisibility));
setupForm.querySelectorAll('input[name="boardKind"]').forEach(input => input.addEventListener('change', updateSetupFormVisibility));
function selectBoardKind(kind) {
    const radio = setupForm.querySelector(`input[name="boardKind"][value="${kind}"]`);
    if (radio)
        radio.checked = true;
    updateSetupFormVisibility();
}
simpleSizeSelect.addEventListener('change', () => selectBoardKind('simple'));
eventMapSelect.addEventListener('change', () => selectBoardKind(EVENT_BOARD_SIZE));
openSetupButton.addEventListener('click', openSetup);
suspendButton.addEventListener('click', suspendGame);
showResultButton.addEventListener('click', () => showScreen('result'));
openHistoryButton.addEventListener('click', () => openHistory('game'));
titleHistoryButton.addEventListener('click', () => openHistory('title'));
resultHistoryButton.addEventListener('click', () => openHistory('result'));
historyCloseButton.addEventListener('click', () => showScreen(historyReturnScreen));
titleRankingButton.addEventListener('click', () => openRanking('title'));
resultRankingButton.addEventListener('click', () => openRanking('result'));
rankingCloseButton.addEventListener('click', () => showScreen(rankingReturnScreen));
titleNameButton.addEventListener('click', () => openAccount('title'));
rankingNameButton.addEventListener('click', () => openAccount('ranking'));
accountCloseButton.addEventListener('click', () => showScreen(accountReturnScreen));
accountForm.addEventListener('submit', submitAccountName);
accountGateBackButton.addEventListener('click', cancelAccountGate);
accountGateSkipButton.addEventListener('click', startGatedGame);
accountCodeCopyButton.addEventListener('click', () => copyTransferCode(accountRequest));
accountCodeReissueButton.addEventListener('click', onReissueClick);
recoverForm.addEventListener('submit', onRecoverSubmit);
recoverCodeInput.addEventListener('input', disarmRecover);
titleResumeButton.addEventListener('click', resumeSavedGame);
axisSideToggle.addEventListener('click', toggleAxisSide);
clearSelectionButton.addEventListener('click', () => {
    if (isExtraMode() && extraBoard) {
        extraSelected = [];
        updateExtraUI();
        selectionStatusElement.textContent = '1手で2個の駒を選択してください。';
        return;
    }
    clearSelection();
}
);
resetButton.addEventListener('click', startGameFromConfig);
resultRestartButton.addEventListener('click', startGameFromConfig);
resultSetupButton.addEventListener('click', openSetup);
titleStartButton.addEventListener('click', () => showScreen('howto'));
titleSkipButton.addEventListener('click', () => showScreen('setup'));
howtoBackButton.addEventListener('click', () => showScreen('title'));
howtoNextButton.addEventListener('click', () => showScreen('setup'));
setupHowtoButton.addEventListener('click', () => showScreen('howto'));
setupCancelButton.addEventListener('click', () => showScreen('game'));
themeButton.addEventListener('click', toggleTheme);
boardElement.addEventListener('click', (event) => {
    const cell = event.target.closest('.cell');
    if (!cell || cell.disabled || !boardElement.contains(cell))
        return;
    handleCellClick(Number(cell.dataset.row), Number(cell.dataset.col));
}
);
function refitBoards() {
    fitBoard();
    if (window.Extra3DView && window.Extra3DView.ready)
        window.Extra3DView.resize();
}
window.addEventListener('resize', refitBoards);
window.addEventListener('orientationchange', refitBoards);
window.addEventListener('extra3d-ready', updateSetupFormVisibility);
document.querySelectorAll('details').forEach(node => node.addEventListener('toggle', refitBoards));
if (window.ResizeObserver && boardArea)
    new ResizeObserver(refitBoards).observe(boardArea);
if (darkSchemeQuery && darkSchemeQuery.addEventListener)
    darkSchemeQuery.addEventListener('change', () => applyTheme(document.documentElement.dataset.theme));
applyTheme(readStoredTheme());
board = createInitialBoard();
applyBoardLayout();
updateUI('「はじめる」から操作説明と設定に進みます。');
selectionStatusElement.textContent = '先攻は赤い駒、後攻は青い駒です。';
populateEventMapOptions();
updateSetupFormVisibility();
showScreen('title');
