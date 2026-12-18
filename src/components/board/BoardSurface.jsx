import { memo } from 'react';
import { SPOTS, FRAME, SHAPE, SLAB_SIDE, outlinePoints } from './projection';

/**
 * 盤の本体（動かない絵）。正面に近い角度から見た、厚みのある白い陶器の三角の板。
 * 紙の地に落ちる影・手前の厚み・上面（光の当たり方）・ふちのつや・コマ置きのくぼみを SVG で描く。
 * 色は board.css の変数。
 */

const TOP = outlinePoints(SHAPE.slabRadius, 0);
// 紙の地に落ちる影（盤の底の形を少し広げて、右下へずらす）
const SHADOW = outlinePoints(SHAPE.slabRadius + 1.2, -SHAPE.slabDepth);

const BoardSurface = () => (
    <svg
        className="board__surface"
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        aria-hidden="true"
        focusable="false"
    >
        <defs>
            {/* 上面：左上から日が当たり、右下へゆるく沈む */}
            <linearGradient id="tp-slab-top" x1="0" y1="0" x2="0.45" y2="1">
                <stop offset="0%" stopColor="var(--slab-hi)" />
                <stop offset="60%" stopColor="var(--slab)" />
                <stop offset="100%" stopColor="var(--slab-lo)" />
            </linearGradient>
            {/* 手前の厚み */}
            <linearGradient id="tp-slab-side" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--slab-side-top)" />
                <stop offset="100%" stopColor="var(--slab-side-bottom)" />
            </linearGradient>
            {/* コマ置き（浅いくぼみ。上のふちに影、下のふちに光） */}
            <radialGradient id="tp-socket" cx="50%" cy="38%" r="62%">
                <stop offset="0%" stopColor="var(--socket-deep)" />
                <stop offset="100%" stopColor="var(--socket-lip)" />
            </radialGradient>
            <linearGradient id="tp-socket-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--socket-shade)" stopOpacity="0.55" />
                <stop offset="55%" stopColor="var(--socket-shade)" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
            </linearGradient>
            <filter id="tp-soft" x="-20%" y="-30%" width="140%" height="170%">
                <feGaussianBlur stdDeviation="2.4" />
            </filter>
        </defs>

        {/* 紙の地に落ちる盤の影 */}
        <polygon className="board__shadow" points={SHADOW} transform="translate(2.2 3.2)" filter="url(#tp-soft)" />

        {/* 手前の厚み */}
        <g fill="url(#tp-slab-side)">
            <polygon points={SLAB_SIDE.bottom} />
            <polygon points={SLAB_SIDE.band} />
        </g>

        {/* 上面と、ふちのつや */}
        <polygon className="board__top" points={TOP} fill="url(#tp-slab-top)" />
        <polygon className="board__rim" points={TOP} />

        {/* コマ置き */}
        <g className="board__sockets">
            {SPOTS.map((spot) => (
                <ellipse
                    key={spot.index}
                    className="board__socket"
                    cx={spot.x}
                    cy={spot.y}
                    rx={spot.rx}
                    ry={spot.ry}
                    fill="url(#tp-socket)"
                    stroke="url(#tp-socket-rim)"
                />
            ))}
        </g>
    </svg>
);

export default memo(BoardSurface);
