/**
 * 盤（HTML の押せる層）と、3D の舞台（StageEngine）の受け渡し。
 *
 * React の外に置いた小さな入れ物。HTML の側（GameBoard）は「いまの盤の様子」をここへ置き、
 * 3D の側は毎フレームここを読んで絵を合わせる。3D の側から HTML へ返すのは、
 * 描き方（mode）と、描ける状態になったか（ready）だけ。
 *
 *   mode  … '3d'（WebGL で立体に描く）／'flat'（WebGL が使えない機種の、平面の盤）
 *   ready … 3D の絵が出せる状態か（読み込みが終わるまで・WebGL を失っているあいだは false）
 *   settling … メニューからゲームへ、カメラが移っている最中か（絵と押せる場所がずれるので、盤を押せなくする）
 *   owner … いま舞台を使っている盤のしるし（盤は画面に1つ。切り替えの途中だけ、前の盤が残る）
 *   slot  … その盤の箱（HTML の要素）。3D のカメラをこの箱に合わせる
 *   view  … 'menu'（メニューの飾りの盤）／'game'（ゲーム・チュートリアルの盤）
 *   board … 盤の様子 { pieces, event, selectedSpot, moves, takeSpots, guideSpots, isSetup }
 *   tone  … 手番の色 'ice'（先手）／'ember'（後手）
 */

/**
 * WebGL2 が使えるかを、小さなキャンバスで確かめる（確かめたあとは手放す）。
 * GPU が使えず、ソフトウェアで描くことになる機種は「使えない」に数える（立体の絵は重すぎるので、平面の盤にする）。
 */
function canUseWebGL() {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
        if (!gl) return false;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return true;
    } catch {
        return false;
    }
}

function initialMode() {
    if (typeof window === 'undefined') return 'flat';
    const params = new URLSearchParams(window.location.search);
    // 確かめ用：?flat で平面の盤、?3d で立体の盤にする
    if (params.has('flat')) return 'flat';
    if (params.has('3d')) return '3d';
    return canUseWebGL() ? '3d' : 'flat';
}

let state = {
    mode: initialMode(),
    ready: false,
    settling: false,
    owner: null,
    slot: null,
    view: 'menu',
    board: null,
    boardVersion: 0,
    tone: 'ice',
};

const listeners = new Set();
let settleTimer = 0;

function set(patch) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
}

export const stageStore = {
    get: () => state,
    subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    },

    /** 3D の側から：描ける状態になった／ならなくなった */
    setReady(ready) {
        if (state.ready !== ready) set({ ready });
    },

    /** 3D の側から：立体をあきらめて、平面の盤に切り替える（WebGL が使えない・途中で失って戻らない） */
    fallBackToFlat() {
        if (state.mode !== 'flat') set({ mode: 'flat', ready: false, settling: false });
    },

    /** 3D の側から：カメラが移っている最中か。万一戻し忘れても、2.5 秒で必ず戻す */
    setSettling(settling) {
        window.clearTimeout(settleTimer);
        if (settling) settleTimer = window.setTimeout(() => stageStore.setSettling(false), 2500);
        if (state.settling !== settling) set({ settling });
    },

    /** 盤の側から：舞台を使い始める */
    claim(owner, slot, view) {
        set({ owner, slot, view });
    },

    /** 盤の側から：舞台を返す。次の盤が来るまで、絵は最後の様子のまま残す */
    release(owner) {
        if (state.owner === owner) set({ owner: null, slot: null });
    },

    /** 盤の側から：盤の様子を置く（舞台を使っている盤だけ） */
    setBoard(owner, board) {
        if (state.owner !== owner) return;
        set({ board, boardVersion: state.boardVersion + 1 });
    },

    /** 手番の色 */
    setTone(tone) {
        if (state.tone !== tone) set({ tone });
    },
};
