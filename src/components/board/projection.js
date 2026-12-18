import { SPOT_COORDINATES, ADJACENCY } from '../../constants/rules';

/**
 * 盤を「斜め上から見た立体」に描くための計算（見た目だけ）。
 *
 * ルールの座標（SPOT_COORDINATES）は読むだけで、変えない。
 * ブラウザの 3D 変形は使わず、ここで画面上の位置を計算して 2D で描く
 * （文字がにじまない・押せる範囲がずれない・機種ごとの差が出ない）。
 *
 * 単位：盤の上では SPOT_COORDINATES の x と同じ（横幅が 100）。
 */

const DEG = Math.PI / 180;

/** 見え方の設定。ここを変えると盤全体の傾きと奥行きが変わる。 */
export const VIEW = {
    tilt: 16,        // 盤を奥へ倒す角度（0 = 真上から）。陶器の版は正面に近く、手前の厚みが少し見える角度
    distance: 900,   // 目の距離。小さいほど遠近が強い
    rowScale: 0.866, // 行の間隔（正三角形の並びにする）
    pivot: 58,       // 傾きの軸にする y（SPOT_COORDINATES の単位）
};

/** 盤の形（盤の上の単位） */
export const SHAPE = {
    slabRadius: 14.6,   // 角のコマ置きの中心から盤のふちまで
    slabDepth: 4.2,     // 盤の厚み
    socketRadius: 7.9,  // コマ置きの半径
    pieceRadius: 7.3,   // コマの半径
    headroom: 7,        // 持ち上げたコマのための上の余白
};

const sinT = Math.sin(VIEW.tilt * DEG);
const cosT = Math.cos(VIEW.tilt * DEG);

/** 盤の上の点を、平面の上の座標（縦横が同じ単位）にする */
const toPlane = (x, y) => ({ X: x - 50, Y: (y - VIEW.pivot) * VIEW.rowScale });

/** 平面の上の点（X, Y）と高さ h を、画面の点（まだ寄せていない）にする */
function projectPlane(X, Y, h = 0) {
    const sy = Y * cosT - h * sinT;
    const z = Y * sinT + h * cosT;
    const s = VIEW.distance / (VIEW.distance - z);
    return { x: X * s, y: sy * s, s };
}

/** 角を丸めた三角形の輪郭（コマ置きの三角形を rho だけ外へ広げた形）を、平面の上の点の列で返す */
function outlinePlane(rho, steps = 14) {
    const A = toPlane(SPOT_COORDINATES[0].x, SPOT_COORDINATES[0].y);   // 頂点
    const B = toPlane(SPOT_COORDINATES[14].x, SPOT_COORDINATES[14].y); // 右下
    const C = toPlane(SPOT_COORDINATES[10].x, SPOT_COORDINATES[10].y); // 左下
    const arcs = [
        { c: A, from: 210, to: 330 },
        { c: B, from: -30, to: 90 },
        { c: C, from: 90, to: 210 },
    ];
    const pts = [];
    for (const { c, from, to } of arcs) {
        for (let i = 0; i <= steps; i++) {
            const a = (from + ((to - from) * i) / steps) * DEG;
            pts.push({ X: c.X + rho * Math.cos(a), Y: c.Y + rho * Math.sin(a) });
        }
    }
    return pts;
}

// ---- まず寄せる前の座標で全体の大きさを測る ----
const rawTop = outlinePlane(SHAPE.slabRadius).map((p) => projectPlane(p.X, p.Y, 0));
const rawBottom = outlinePlane(SHAPE.slabRadius).map((p) => projectPlane(p.X, p.Y, -SHAPE.slabDepth));
const rawAll = [...rawTop, ...rawBottom];
const minX = Math.min(...rawAll.map((p) => p.x));
const maxX = Math.max(...rawAll.map((p) => p.x));
const minY = Math.min(...rawTop.map((p) => p.y)) - SHAPE.headroom;
const maxY = Math.max(...rawBottom.map((p) => p.y)) + 1.5;

/** 描く枠（SVG の viewBox と同じ）。幅と高さは盤の上の単位。 */
export const FRAME = { width: maxX - minX, height: maxY - minY };

/** 盤の縦横比（幅 ÷ 高さ） */
export const BOARD_ASPECT = FRAME.width / FRAME.height;

const place = (p) => ({ x: p.x - minX, y: p.y - minY, s: p.s });

/** 盤の上の点（SPOT_COORDINATES と同じ単位）と高さを、枠の中の点にする */
export function project(x, y, h = 0) {
    const { X, Y } = toPlane(x, y);
    return place(projectPlane(X, Y, h));
}

const fmt = (n) => Math.round(n * 100) / 100;
const toPoints = (pts) => pts.map((p) => `${fmt(p.x)},${fmt(p.y)}`).join(' ');

/** 角を丸めた三角形の輪郭を、SVG の points の文字列で返す（rho＝広げる幅、h＝高さ） */
export function outlinePoints(rho, h = 0) {
    return toPoints(outlinePlane(rho).map((p) => place(projectPlane(p.X, p.Y, h))));
}

/** 盤の手前のふちの位置（平面の上の座標。X は盤の中心が 0、Y は手前が＋） */
export const FRONT_Y = (SPOT_COORDINATES[10].y - VIEW.pivot) * VIEW.rowScale + SHAPE.slabRadius;

/** 卓の上（盤の底の高さ）の点を、枠の中の点にする。X・Y は平面の上の座標（枠の外にはみ出してよい） */
export function tablePoint(X, Y) {
    const p = place(projectPlane(X, Y, -SHAPE.slabDepth));
    return { x: fmt(p.x), y: fmt(p.y) };
}

/** 盤の側面（手前に見える厚み）。上の面の左右の端から下の面の左右の端までの帯と、下の面。 */
function buildSide() {
    const top = outlinePlane(SHAPE.slabRadius).map((p) => place(projectPlane(p.X, p.Y, 0)));
    const bottom = outlinePlane(SHAPE.slabRadius).map((p) => place(projectPlane(p.X, p.Y, -SHAPE.slabDepth)));
    const extreme = (pts, pick) => pts.reduce((best, p) => (pick(p, best) ? p : best), pts[0]);
    const tl = extreme(top, (p, b) => p.x < b.x);
    const tr = extreme(top, (p, b) => p.x > b.x);
    const bl = extreme(bottom, (p, b) => p.x < b.x);
    const br = extreme(bottom, (p, b) => p.x > b.x);
    return {
        band: toPoints([tl, tr, br, bl]),
        bottom: toPoints(bottom),
    };
}

export const SLAB_SIDE = buildSide();

/** 手前の側面を走る光の線（左下の角から右下の角まで）の両端。h は盤の上面からの深さ。 */
export function frontEdge(depthRatio = 0.5, inset = 0) {
    const y = SPOT_COORDINATES[10].y;
    const { X: lx, Y } = toPlane(SPOT_COORDINATES[10].x, y);
    const { X: rx } = toPlane(SPOT_COORDINATES[14].x, y);
    const h = -SHAPE.slabDepth * depthRatio;
    const a = place(projectPlane(lx + inset, Y + SHAPE.slabRadius, h));
    const b = place(projectPlane(rx - inset, Y + SHAPE.slabRadius, h));
    return { x1: fmt(a.x), y1: fmt(a.y), x2: fmt(b.x), y2: fmt(b.y) };
}

/**
 * コマ置き15か所の画面上の位置。
 *   x, y … 枠の中の位置（盤に接する点）
 *   s    … 遠近の倍率（手前ほど大きい）
 *   left, top … 盤の箱に対する割合（%）。HTML の要素を重ねるときに使う
 *   rx, ry … コマ置き（円）を斜めから見たときの楕円の半径
 */
export const SPOTS = SPOT_COORDINATES.map(({ x, y }, index) => {
    const p = project(x, y, 0);
    return {
        index,
        x: fmt(p.x),
        y: fmt(p.y),
        s: p.s,
        left: (p.x / FRAME.width) * 100,
        top: (p.y / FRAME.height) * 100,
        rx: fmt(SHAPE.socketRadius * p.s),
        ry: fmt(SHAPE.socketRadius * p.s * cosT),
    };
});

/** 隣り合うコマ置きを結ぶ線（30本）。ADJACENCY から作る。 */
export const CHANNELS = ADJACENCY.flatMap((neighbours, a) =>
    neighbours.filter((b) => b > a).map((b) => [a, b]),
);

/** コマの直径（盤の幅に対する %。遠近の倍率を掛ける前） */
export const PIECE_SIZE = ((SHAPE.pieceRadius * 2) / FRAME.width) * 100;

/** 球の中心は盤から半径ぶん浮いている。画面では、接する点からコマの直径の何 % 上に見えるか */
export const PIECE_RISE = (sinT / 2) * 100;

/** 斜めから見たときの縦のつぶれ（影やコマ置きの楕円に使う） */
export const FLATTEN = cosT;

/** n 段目・左から k 番目（読み上げ用） */
export function spotName(index) {
    let row = 0;
    let first = 0;
    while (index >= first + row + 1) {
        first += row + 1;
        row++;
    }
    return `${row + 1}段目・左から${index - first + 1}番目`;
}
