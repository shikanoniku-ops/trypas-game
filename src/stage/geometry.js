import layout from '../assets/cyber/layout.json';

/**
 * 盤の「画面の上での形」を計算する（見た目だけ。three.js は使わない）。
 *
 * 3D の絵は、Blender で決めたカメラ（layout.json の camera）から見たものをそのまま使う。
 * カメラの位置と向きは変えず、画面のどこに・どの大きさで出すかだけを変える（StageEngine の fit）。
 * そうすると遠近の付き方は変わらないので、コマ置き15か所は「盤の箱」の中のいつも同じ場所（%）に来る。
 * ここではその場所を計算で出して、HTML の押せるボタンを 3D のコマの真上に重ねる。
 *
 * 種類（kind）：
 *   game … ゲーム画面のカメラ（斜め上から見下ろす）
 *   menu … メニューのカメラ（盤を立てて、ロゴと三角の光と一緒に見る）
 *   flat … WebGL が使えないときの平面の盤（真上から見た形）
 *
 * 座標は three.js と同じ（x 右・y 上・z 手前）。ゲームの座標 10 ＝ 1。
 */

const DEG = Math.PI / 180;

// ---- ベクトルの小さな道具 ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return [a[0] / l, a[1] / l, a[2] / l];
};

/** 盤の寸法（Blender の kit.py と同じ） */
export const BOARD = {
    slabRadius: 1.46, // 角のコマ置きの中心から盤のふちまで
    slabDepth: 0.55, // 盤の厚み
    socketRadius: 0.79,
    socketY: layout.spots[0][1], // コマ置きの底（コマの底が乗る高さ）
    pieceRadius: layout.piece.radius,
    pieceHeight: layout.piece.height,
};

/** コマ置き15か所の位置（盤の上の座標。番号は rules.js の SPOT_COORDINATES と同じ） */
export const SPOT_POSITIONS = layout.spots;

/** カメラ（位置・見る先・縦の視野角）と、そこから作った向きの3本の軸 */
function makeCamera({ position, target, fov }) {
    const f = norm(sub(target, position));
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    return { position, target, fov, f, r, u };
}

export const CAMERAS = {
    game: makeCamera(layout.camera.game),
    menu: makeCamera(layout.camera.menu),
};

/** 盤の置き方（位置・X 軸まわりの傾き・大きさ） */
export const POSES = {
    game: { position: [0, 0, 0], rotX: 0, scale: 1 },
    menu: {
        position: layout.menu.board_position.map((v) => v + 0), // -0 を 0 にする
        rotX: layout.menu.board_rotation_x_deg * DEG,
        scale: layout.menu.board_scale,
    },
};

/** メニューの飾り（三角の光・ロゴ）の置き場所 */
export const MENU_PROPS = {
    halo: { position: layout.menu.halo_position },
    logo: { position: layout.menu.logo_position, scale: layout.menu.logo_scale },
};

/** 盤の上の点を、置き方（pose）に合わせて世界の座標にする */
export function applyPose(pose, p) {
    const c = Math.cos(pose.rotX);
    const s = Math.sin(pose.rotX);
    const x = p[0] * pose.scale;
    const y = (p[1] * c - p[2] * s) * pose.scale;
    const z = (p[1] * s + p[2] * c) * pose.scale;
    return [x + pose.position[0], y + pose.position[1], z + pose.position[2]];
}

/**
 * 世界の点を、カメラから見た「傾きの座標」にする。
 * x・y は、カメラの正面を 0 として、奥行き 1 あたりどれだけ右・上にあるか。depth は奥行き。
 */
export function toTan(camera, p) {
    const d = sub(p, camera.position);
    const depth = dot(d, camera.f);
    return { x: dot(d, camera.r) / depth, y: dot(d, camera.u) / depth, depth };
}

/** 角を丸めた三角形の輪郭（コマ置きの三角形を rho だけ外へ広げた形）。盤の上の x・z の点の列 */
function outlineXZ(rho, steps = 14) {
    const A = SPOT_POSITIONS[0]; // 頂点（奥）
    const B = SPOT_POSITIONS[14]; // 右手前
    const C = SPOT_POSITIONS[10]; // 左手前
    const arcs = [
        { c: A, from: 210, to: 330 },
        { c: B, from: -30, to: 90 },
        { c: C, from: 90, to: 210 },
    ];
    const pts = [];
    for (const { c, from, to } of arcs) {
        for (let i = 0; i <= steps; i++) {
            const a = (from + ((to - from) * i) / steps) * DEG;
            pts.push([c[0] + rho * Math.cos(a), c[2] + rho * Math.sin(a)]);
        }
    }
    return pts;
}

const fmt = (n) => Math.round(n * 100) / 100;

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

/**
 * 1つの見え方（kind）の形をまとめて作る。
 *   aspect … 盤の箱の縦横比（幅 ÷ 高さ）
 *   frame  … SVG の viewBox（幅 100）
 *   spots  … コマ置きごとの { index, x, y（frame の単位）, left, top（箱に対する %）, s（遠近の倍率）, rx, ry }
 *   pieceSize … コマの直径（箱の幅に対する %。s を掛ける前）
 *   flatten   … 円を斜めから見たときの縦のつぶれ（押せる範囲の縦横比に使う）
 *   tan       … 箱が、カメラの傾きの座標でどこからどこまでか（3D のカメラ合わせに使う。flat には無い）
 *   project(p) … 盤の上の点 [x, y, z] を frame の単位の { x, y, s } にする
 */
function buildGeometry(kind) {
    const is3d = kind !== 'flat';
    const camera = is3d ? CAMERAS[kind] : null;
    const pose = is3d ? POSES[kind] : POSES.game;

    // 盤の上の点 → 平面（右が＋x、下が＋y）と、遠近の倍率
    const raw = is3d
        ? (p) => {
              const t = toTan(camera, applyPose(pose, p));
              return { x: t.x, y: -t.y, k: pose.scale / t.depth };
          }
        : (p) => ({ x: p[0], y: p[2], k: 1 });

    // ---- 箱に入れる範囲を測る ----
    const pts = [];
    const add = (p) => pts.push(raw(p));
    if (kind === 'menu') {
        // 盤（立てた姿）・三角の光・ロゴが入る範囲。三角の光とロゴは世界の座標にそのまま置いてある
        for (const [x, z] of outlineXZ(BOARD.slabRadius)) add([x, 0, z]);
        const world = (p) => {
            const t = toTan(camera, p);
            pts.push({ x: t.x, y: -t.y, k: 1 / t.depth });
        };
        const [hx, hy, hz] = MENU_PROPS.halo.position;
        for (const [dx, dy] of [[-4.09, 2.59], [4.09, 2.59], [0, -4.59]]) world([hx + dx, hy + dy, hz]);
        const [lx, ly, lz] = MENU_PROPS.logo.position;
        const ls = MENU_PROPS.logo.scale;
        for (const [dx, dy] of [[-3.62, 0.6], [3.62, 0.6], [-3.62, -0.6], [3.62, -0.6]]) {
            world([lx + dx * ls, ly + dy * ls, lz + 0.32 * ls]);
        }
    } else {
        for (const [x, z] of outlineXZ(BOARD.slabRadius)) {
            add([x, 0, z]);
            add([x, -BOARD.slabDepth - 0.06, z]);
        }
        if (is3d) {
            // 持ち上げたコマのための、上の余白（奥のコマの少し上まで）
            add([0, BOARD.pieceHeight + 0.75, SPOT_POSITIONS[0][2]]);
        }
    }
    const pad = kind === 'flat' ? 0.5 : 0; // 平面の盤は、ふちの光の分だけ余白を足す
    const xMin = Math.min(...pts.map((p) => p.x)) - pad;
    const xMax = Math.max(...pts.map((p) => p.x)) + pad;
    const yMin = Math.min(...pts.map((p) => p.y)) - pad;
    const yMax = Math.max(...pts.map((p) => p.y)) + pad;
    // 左右は盤の中心（x = 0）でそろえる
    const half = Math.max(-xMin, xMax);
    const width = half * 2;
    const height = yMax - yMin;
    const unit = 100 / width; // frame の単位（幅 100）への倍率

    const project = (p) => {
        const q = raw(p);
        return { x: (q.x + half) * unit, y: (q.y - yMin) * unit, s: q.k * unit };
    };
    const frame = { width: 100, height: height * unit };

    // 基準の倍率：盤の真ん中（4番）のコマ置き
    const mid = SPOT_POSITIONS[4];
    const baseK = project([mid[0], BOARD.socketY, mid[2]]).s;
    // 円を斜めから見たときの縦のつぶれ（カメラの見下ろす角度。平面は 1）
    const flatten = is3d ? Math.abs(Math.cos(pose.rotX) * camera.f[1] + Math.sin(pose.rotX) * camera.f[2]) : 1;

    const spots = SPOT_POSITIONS.map((p, index) => {
        // 押せる範囲の中心は、コマの厚みの真ん中に合わせる
        const c = project([p[0], BOARD.socketY + BOARD.pieceHeight / 2, p[2]]);
        const socket = project([p[0], BOARD.socketY, p[2]]);
        return {
            index,
            x: fmt(c.x),
            y: fmt(c.y),
            left: (c.x / frame.width) * 100,
            top: (c.y / frame.height) * 100,
            s: c.s / baseK,
            // コマ置き（くぼみ）の位置と、斜めから見た楕円の半径
            sx: fmt(socket.x),
            sy: fmt(socket.y),
            rx: fmt(BOARD.socketRadius * socket.s),
            ry: fmt(BOARD.socketRadius * socket.s * flatten),
        };
    });

    // メニューの飾り（ロゴ・ひとこと）を HTML で重ねるための位置（箱に対する %）
    let anchors = null;
    if (kind === 'menu') {
        const pct = (p) => {
            const t = toTan(camera, p);
            return { left: ((t.x + half) / width) * 100, top: ((-t.y - yMin) / height) * 100 };
        };
        const [lx, ly, lz] = MENU_PROPS.logo.position;
        const ls = MENU_PROPS.logo.scale;
        const logoTop = pct([lx, ly + 0.6 * ls, lz]).top;
        const logoBottom = pct([lx, ly - 0.6 * ls, lz]).top;
        const [hx, hy, hz] = MENU_PROPS.halo.position;
        const haloTop = pct([hx, hy + 2.59, hz]).top;
        anchors = {
            logo: {
                top: logoTop,
                bottom: logoBottom,
                left: pct([lx - 3.62 * ls, ly, lz]).left,
                right: pct([lx + 3.62 * ls, ly, lz]).left,
            },
            // ロゴの下から、三角の光の上のふちまでの空き（ここに「トライパス」とひとことを置く）
            gap: { top: logoBottom, bottom: haloTop },
        };
    }

    // 押せる範囲（コマ1つ分）。となりのコマ置きと重ならない大きさの楕円。
    // 幅は、横の並び（間隔 2）の 95%。高さは場所ごとに決める（下の hitAspectAt）
    const hitWidth = 1.9 * baseK;
    const hitAspect = 1 / (0.866 * flatten);

    // 場所ごとの縦横比（幅 ÷ 高さ）：斜め上下のとなりの楕円と触れない範囲で、いちばん高く取る。
    // 斜めから見ると奥の行ほど行の間隔が詰まるので、行ごとに使える高さが違う（行の間隔どおりの高さでは、指で押しにくい）。
    // 2つの楕円がちょうど触れる高さを組ごとに求め、その 93% までを、遠近の倍率（s）の比で分け合う
    const HIT_FILL = 0.93;
    spots.forEach((spot) => {
        const a = (hitWidth * spot.s) / 2; // 自分の楕円の横の半径（frame の単位）
        let half = Infinity;
        for (const other of spots) {
            if (other.index === spot.index) continue;
            const dx = Math.abs(other.x - spot.x);
            const dy = Math.abs(other.y - spot.y);
            if (dy < 0.01) continue; // 同じ行は、幅の側で離してある
            const aMean = (a + (hitWidth * other.s) / 2) / 2;
            const k = dx / 2 / aMean;
            if (k >= 0.98) continue; // 横に十分離れている相手とは、どの高さでも触れない
            // 同じ大きさの楕円どうしが触れるときの縦の半径（2つの中点が、両方のふちに乗る）
            const touch = dy / 2 / Math.sqrt(1 - k * k);
            half = Math.min(half, touch * HIT_FILL * (spot.s / ((spot.s + other.s) / 2)));
        }
        const aspect = Number.isFinite(half) ? a / half : hitAspect;
        // 丸より縦長にはしない（平面の盤では、行の間隔に余裕がある）
        spot.ha = fmt(Math.max(aspect, 1));
    });

    return {
        kind,
        is3d,
        aspect: width / height,
        frame,
        spots,
        pieceSize: BOARD.pieceRadius * 2 * baseK, // frame の幅が 100 なので、そのまま %
        hitWidth, // 押せる範囲の幅（%。s を掛ける前）
        hitAspect: Math.min(hitAspect, 1.5), // 押せる範囲の縦横比（幅 ÷ 高さ）
        flatten,
        anchors,
        tan: is3d ? { xMin: -half, xMax: half, yTop: -yMin, yBottom: -yMax } : null,
        project,
        /** 角を丸めた三角形の輪郭を、SVG の points の文字列で返す（rho＝広げる幅、y＝高さ） */
        outlinePoints: (rho, y = 0) =>
            outlineXZ(rho)
                .map(([x, z]) => {
                    const q = project([x, y, z]);
                    return `${fmt(q.x)},${fmt(q.y)}`;
                })
                .join(' '),
    };
}

export const GEOMETRY = {
    game: buildGeometry('game'),
    menu: buildGeometry('menu'),
    flat: buildGeometry('flat'),
};

/** 画面の種類（view：'game'／'menu'）と、描き方（mode：'3d'／'flat'）から、使う形を選ぶ */
export function geometryFor(view, mode) {
    if (mode === 'flat') return GEOMETRY.flat;
    return view === 'menu' ? GEOMETRY.menu : GEOMETRY.game;
}
