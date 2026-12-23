import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { geometryFor } from './geometry';
import { stageStore } from './store';

/** 描き方：'3d'（WebGL の立体）／'flat'（WebGL が使えない機種の、平面の盤） */
export const useStageMode = () =>
    useSyncExternalStore(
        stageStore.subscribe,
        () => stageStore.get().mode,
        () => 'flat',
    );

/** 3D の絵が出せる状態か（読み込みが終わるまでは false） */
export const useStageReady = () =>
    useSyncExternalStore(
        stageStore.subscribe,
        () => stageStore.get().ready,
        () => false,
    );

/** メニューからゲームへ、3D のカメラが移っている最中か（その間は、盤を押せなくする） */
export const useStageSettling = () =>
    useSyncExternalStore(
        stageStore.subscribe,
        () => stageStore.get().settling,
        () => false,
    );

/**
 * 盤の形（箱の縦横比・コマ置きの位置など）。
 *   view … 'game'（ゲーム・チュートリアル）／'menu'（メニューの飾りの盤）
 * 返すものは src/stage/geometry.js の buildGeometry を参照（aspect・frame・spots・pieceSize・flatten）。
 */
export function useBoardGeometry(view = 'game') {
    return geometryFor(view, useStageMode());
}

/**
 * 盤（HTML の層）を 3D の舞台につなぐ。
 *   slotRef … 盤の箱（3D のカメラをこの箱に合わせる）
 *   view    … 'game'／'menu'
 *   state   … 盤の様子（作り直すと 3D の側へ送り直す。useMemo で持つこと）
 */
// 盤ごとの通し番号（舞台を使っている盤を見分けるしるし）
let ownerSeq = 0;
const nextOwner = () => ++ownerSeq;

export function useStageBoard(slotRef, view, state) {
    const [owner] = useState(nextOwner);

    useLayoutEffect(() => {
        stageStore.claim(owner, slotRef.current, view);
        return () => stageStore.release(owner);
    }, [owner, slotRef, view]);

    useLayoutEffect(() => {
        stageStore.setBoard(owner, state);
    }, [owner, state, view]);
}
