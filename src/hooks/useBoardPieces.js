import { useState } from 'react';
import { ADJACENCY } from '../constants/rules';

/**
 * 盤面（色の配列）から、コマ1つずつに「変わらない id」を付けるフック。
 * 見た目のためだけの仕組みで、ルール（useGameLogic / useTutorial）には一切さわらない。
 *
 * 盤面が変わるたびに前の盤面と比べて、何が起きたかを読み取る：
 *   - jump    … 1つ飛んで、着地の手前の1つを取った（ふつうの1手）。飛んだコマは id を引き継ぐので、
 *               画面では「同じコマが飛んでいく」動きになる。
 *   - unjump  … その逆（リプレイの「戻る」）。
 *   - remove  … 最初の1個を取った。
 *   - restore … 取った1個が戻った（リプレイを最初まで戻した）。
 *   - deal    … 15個そろった盤に配り直した（新しいゲーム・同じ盤でもう一度・リプレイの開始）。
 *   - patch   … それ以外（同じ場所・同じ色のコマだけ id を引き継ぐ）。
 *
 * 返す pieces は id の順（盤に置かれた順）に並ぶ。コマが動いても並びは変わらない。
 */

// id は、盤に置かれた順の通し番号（あとから置かれたコマほど大きい）
let pieceSeq = 0;
const newId = () => ++pieceSeq;

const freshIds = (board) => board.map((color) => (color ? newId() : null));

const isFull = (board) => board.length > 0 && board.every(Boolean);

function reconcile(prev, board) {
    const prevBoard = prev.board;
    const prevIds = prev.ids;
    const seq = prev.seq + 1;

    if (!prevBoard || prevBoard.length !== board.length) {
        return { board, ids: freshIds(board), seq, event: { type: 'deal', seq } };
    }

    const lost = [];
    const gained = [];
    let recolored = 0;
    for (let i = 0; i < board.length; i++) {
        const before = prevBoard[i];
        const after = board[i];
        if (before === after) continue;
        if (before && !after) lost.push(i);
        else if (!before && after) gained.push(i);
        else recolored++;
    }

    // 中身は同じで、配列だけ新しくなった
    if (lost.length === 0 && gained.length === 0 && recolored === 0) {
        return { ...prev, board };
    }

    if (recolored === 0) {
        // ふつうの1手：1つ飛んで、着地のすぐ手前の1つを取る
        if (lost.length === 2 && gained.length === 1) {
            const end = gained[0];
            const start = lost.find((s) => prevBoard[s] === board[end] && !ADJACENCY[end].includes(s));
            const captured = lost.find((s) => s !== start);
            if (start !== undefined && captured !== undefined && ADJACENCY[end].includes(captured)) {
                const ids = [...prevIds];
                ids[end] = prevIds[start];
                ids[start] = null;
                ids[captured] = null;
                return {
                    board,
                    ids,
                    seq,
                    event: {
                        type: 'jump',
                        seq,
                        pieceId: ids[end],
                        from: start,
                        to: end,
                        captured: { spot: captured, color: prevBoard[captured] },
                    },
                };
            }
        }

        // リプレイの「戻る」：飛んだコマが元の場所へ戻り、取られたコマが盤に戻る
        if (lost.length === 1 && gained.length === 2) {
            const end = lost[0];
            const start = gained.find((s) => board[s] === prevBoard[end] && !ADJACENCY[end].includes(s));
            const restored = gained.find((s) => s !== start);
            if (start !== undefined && restored !== undefined && ADJACENCY[end].includes(restored)) {
                const ids = [...prevIds];
                ids[start] = prevIds[end];
                ids[end] = null;
                ids[restored] = newId();
                return {
                    board,
                    ids,
                    seq,
                    event: { type: 'unjump', seq, pieceId: ids[start], from: end, to: start },
                };
            }
        }

        // 最初の1個を取る
        if (lost.length === 1 && gained.length === 0) {
            const spot = lost[0];
            const ids = [...prevIds];
            ids[spot] = null;
            return {
                board,
                ids,
                seq,
                event: { type: 'remove', seq, captured: { spot, color: prevBoard[spot] } },
            };
        }

        // 取った1個が戻る（リプレイを最初まで戻したとき）
        if (lost.length === 0 && gained.length === 1) {
            const ids = [...prevIds];
            ids[gained[0]] = newId();
            return { board, ids, seq, event: { type: 'restore', seq } };
        }
    }

    // 15個そろった盤へ変わった＝配り直し。全部のコマを新しく置く
    if (isFull(board)) {
        return { board, ids: freshIds(board), seq, event: { type: 'deal', seq } };
    }

    // それ以外：同じ場所・同じ色のコマだけ引き継ぐ
    const ids = board.map((color, i) => {
        if (!color) return null;
        return prevBoard[i] === color && prevIds[i] ? prevIds[i] : newId();
    });
    return { board, ids, seq, event: { type: 'patch', seq } };
}

export function useBoardPieces(board) {
    const [snap, setSnap] = useState(() => ({
        board,
        ids: freshIds(board),
        seq: 0,
        event: { type: 'deal', seq: 0 },
    }));

    // 前の描画の値と比べて作り直す（React の「前の描画の情報を持つ」書き方）
    let current = snap;
    if (snap.board !== board) {
        current = reconcile(snap, board);
        setSnap(current);
    }

    const pieces = [];
    for (let spot = 0; spot < current.board.length; spot++) {
        const color = current.board[spot];
        const id = current.ids[spot];
        if (color && id) pieces.push({ id, color, spot });
    }

    // 並び順は「盤に置かれた順（id の順）」で固定する。
    // 場所の順に並べると、コマが動くたびに React が画面の中の並びを入れ替える。入れ替えられたコマは、
    // 跳ねている途中の動きが最初からやり直しになり、開発時（StrictMode）は表示の位置がずれることもある。
    // 重なりの前後は GameBoard が z-index で決めているので、並び順は見た目に関係しない。
    pieces.sort((a, b) => a.id - b.id);

    return { pieces, event: current.event };
}
