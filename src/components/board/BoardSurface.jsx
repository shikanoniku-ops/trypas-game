import { memo } from 'react';
import { BOARD, GEOMETRY } from './projection';

/**
 * 平面の盤（WebGL が使えない機種のための、真上から見た絵）。
 * 濃紺の三角の板に、水色のネオンのふち・回路の線・コマ置きの輪を SVG で描く。
 * 立体の盤（3D）と同じ寸法・同じ色（盤＝濃紺、ふち＝手番の色）。色は board.css の変数。
 */

const geo = GEOMETRY.flat;
const TOP = geo.outlinePoints(BOARD.slabRadius);
const INNER = geo.outlinePoints(BOARD.slabRadius - 0.2);
const HALO = geo.outlinePoints(BOARD.slabRadius + 0.12);

// コマ置きどうしを結ぶ回路の線（となり合う場所）
const LINKS = [];
for (let row = 0, first = 0; row < 5; first += row + 1, row++) {
    for (let k = 0; k <= row; k++) {
        const i = first + k;
        if (k < row) LINKS.push([i, i + 1]);
        if (row < 4) {
            LINKS.push([i, i + row + 1]);
            LINKS.push([i, i + row + 2]);
        }
    }
}

const BoardSurface = () => (
    <svg
        className="board__surface"
        viewBox={`0 0 ${geo.frame.width} ${geo.frame.height}`}
        aria-hidden="true"
        focusable="false"
    >
        <defs>
            <linearGradient id="tp-slab-top" x1="0" y1="0" x2="0.3" y2="1">
                <stop offset="0%" stopColor="var(--slab-hi)" />
                <stop offset="100%" stopColor="var(--slab)" />
            </linearGradient>
            <radialGradient id="tp-socket" cx="50%" cy="42%" r="60%">
                <stop offset="0%" stopColor="var(--socket-deep)" />
                <stop offset="100%" stopColor="var(--socket-lip)" />
            </radialGradient>
            <filter id="tp-neon" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="1.1" />
            </filter>
        </defs>

        {/* ふちのネオンのにじみ */}
        <polygon className="board__halo" points={HALO} filter="url(#tp-neon)" />

        {/* 板の面 */}
        <polygon className="board__top" points={TOP} fill="url(#tp-slab-top)" />

        {/* 回路の線 */}
        <g className="board__circuit">
            {LINKS.map(([a, b]) => (
                <line
                    key={`${a}-${b}`}
                    x1={geo.spots[a].sx}
                    y1={geo.spots[a].sy}
                    x2={geo.spots[b].sx}
                    y2={geo.spots[b].sy}
                />
            ))}
        </g>

        {/* ふちの線（外＝ネオン、内＝細い線） */}
        <polygon className="board__inner" points={INNER} />
        <polygon className="board__rim" points={TOP} />

        {/* コマ置き */}
        {geo.spots.map((spot) => (
            <g key={spot.index}>
                <ellipse className="board__socket" cx={spot.sx} cy={spot.sy} rx={spot.rx} ry={spot.ry} fill="url(#tp-socket)" />
            </g>
        ))}
    </svg>
);

export default memo(BoardSurface);
