import { memo } from 'react';
import { SPOTS, CHANNELS, FRAME, SHAPE, SLAB_SIDE, outlinePoints, frontEdge } from './projection';

/**
 * 盤の本体（動かない絵）。斜め上から見た、厚みのある三角の板。
 * 上面・手前の側面・溝（コマ置きを結ぶ線）・コマ置き・手前の光の線を SVG で描く。
 * 色は tokens.css の変数。いまの手番の色（--turn）で、手前の光と床の照り返しが変わる。
 */

const TOP = outlinePoints(SHAPE.slabRadius, 0);
const TOP_INNER = outlinePoints(SHAPE.slabRadius - 2.1, 0);
const LED = frontEdge(0.52, 4);
const LED_CORE = frontEdge(0.52, 9);

const BoardSurface = () => (
    <svg
        className="board__surface"
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        aria-hidden="true"
        focusable="false"
    >
        <defs>
            {/* 上面：真ん中を上からの灯りが照らしている */}
            <radialGradient id="tp-slab-top" cx="50%" cy="46%" r="62%">
                <stop offset="0%" stopColor="var(--slab-lit)" />
                <stop offset="58%" stopColor="var(--slab)" />
                <stop offset="100%" stopColor="var(--slab-far)" />
            </radialGradient>
            {/* 上面のつや（斜めの淡い帯） */}
            <linearGradient id="tp-slab-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="30%" stopColor="#fff" stopOpacity="0" />
                <stop offset="47%" stopColor="#fff" stopOpacity="0.055" />
                <stop offset="56%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            {/* 手前の側面 */}
            <linearGradient id="tp-slab-side" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--slab-side-top)" />
                <stop offset="100%" stopColor="var(--slab-side-bottom)" />
            </linearGradient>
            {/* 上面のふちの光（上は明るく、手前は暗く） */}
            <linearGradient id="tp-slab-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff" stopOpacity="0.34" />
                <stop offset="55%" stopColor="#fff" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0.2" />
            </linearGradient>
            {/* 手前の光の線（両端で消える）。水平な線は箱の高さが0なので、座標は盤の単位で直に指定する */}
            <linearGradient id="tp-led" gradientUnits="userSpaceOnUse" x1={LED.x1} y1={LED.y1} x2={LED.x2} y2={LED.y2}>
                <stop offset="0%" stopColor="var(--turn)" stopOpacity="0" />
                <stop offset="18%" stopColor="var(--turn)" stopOpacity="1" />
                <stop offset="82%" stopColor="var(--turn)" stopOpacity="1" />
                <stop offset="100%" stopColor="var(--turn)" stopOpacity="0" />
            </linearGradient>
            {/* 床の照り返し */}
            <radialGradient id="tp-floor" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--turn)" stopOpacity="0.3" />
                <stop offset="55%" stopColor="var(--turn)" stopOpacity="0.08" />
                <stop offset="100%" stopColor="var(--turn)" stopOpacity="0" />
            </radialGradient>
            {/* コマ置き（浅いくぼみ） */}
            <radialGradient id="tp-socket" cx="50%" cy="38%" r="62%">
                <stop offset="0%" stopColor="var(--socket-deep)" />
                <stop offset="70%" stopColor="var(--socket)" />
                <stop offset="100%" stopColor="var(--socket-lip)" />
            </radialGradient>
            <linearGradient id="tp-socket-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#000" stopOpacity="0.75" />
                <stop offset="60%" stopColor="#fff" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0.3" />
            </linearGradient>
            {/* 上面の細かい筋（磨いた金属の目）。ごく淡く */}
            <pattern id="tp-slab-grain" width="1.3" height="1.3" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0.65" x2="1.3" y2="0.65" stroke="#fff" strokeOpacity="0.035" strokeWidth="0.14" />
            </pattern>
            {/* 奥（頂点の側）から手前へ落ちる淡い影：板が奥へ傾いて見える */}
            <linearGradient id="tp-slab-fall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#000" stopOpacity="0.34" />
                <stop offset="45%" stopColor="#000" stopOpacity="0" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0.05" />
            </linearGradient>
            <clipPath id="tp-slab-clip">
                <polygon points={TOP} />
            </clipPath>
        </defs>

        {/* 床に落ちる光 */}
        <ellipse
            className="board__floor"
            cx={FRAME.width / 2}
            cy={LED.y1 + 1.2}
            rx={FRAME.width * 0.47}
            ry={5.4}
            fill="url(#tp-floor)"
        />

        {/* 手前の側面（厚み） */}
        <g fill="url(#tp-slab-side)">
            <polygon points={SLAB_SIDE.bottom} />
            <polygon points={SLAB_SIDE.band} />
        </g>

        {/* 手前の側面を走る光の線 */}
        <line className="board__led-glow" x1={LED.x1} y1={LED.y1} x2={LED.x2} y2={LED.y2} stroke="url(#tp-led)" />
        <line
            className="board__led"
            x1={LED_CORE.x1}
            y1={LED_CORE.y1}
            x2={LED_CORE.x2}
            y2={LED_CORE.y2}
            stroke="url(#tp-led)"
        />

        {/* 上面 */}
        <polygon points={TOP} fill="url(#tp-slab-top)" />
        <rect
            x="0"
            y="0"
            width={FRAME.width}
            height={FRAME.height}
            fill="url(#tp-slab-sheen)"
            clipPath="url(#tp-slab-clip)"
        />
        <g clipPath="url(#tp-slab-clip)">
            <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill="url(#tp-slab-grain)" />
            <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill="url(#tp-slab-fall)" />
        </g>
        <polygon className="board__inlay" points={TOP_INNER} />
        <polygon className="board__rim" points={TOP} stroke="url(#tp-slab-rim)" />

        {/* 溝（コマ置きを結ぶ線） */}
        <g className="board__channels">
            {CHANNELS.map(([a, b]) => (
                <line key={`g-${a}-${b}`} className="board__groove" x1={SPOTS[a].x} y1={SPOTS[a].y} x2={SPOTS[b].x} y2={SPOTS[b].y} />
            ))}
            {CHANNELS.map(([a, b]) => (
                <line key={`l-${a}-${b}`} className="board__glass" x1={SPOTS[a].x} y1={SPOTS[a].y} x2={SPOTS[b].x} y2={SPOTS[b].y} />
            ))}
        </g>

        {/* コマ置き */}
        <g className="board__sockets">
            {SPOTS.map((spot) => (
                <ellipse
                    key={spot.index}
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
