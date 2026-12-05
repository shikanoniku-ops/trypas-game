import { memo } from 'react';
import woodBoard from '../../assets/textures/wood-board.webp';
import {
    SPOTS,
    CHANNELS,
    FRAME,
    SHAPE,
    SLAB_SIDE,
    FLATTEN,
    FRONT_Y,
    outlinePoints,
    frontEdge,
    tablePoint,
} from './projection';

/**
 * 盤の本体（動かない絵）。斜め上から見た、厚みのある三角の木の板。
 * 上面（木目）・手前の側面・彫った溝（コマ置きを結ぶ線）・コマ置き・真鍮の象嵌・手前の光の線を SVG で描く。
 * 木目の画像は盤と同じ遠近で作ってあるので、枠いっぱいに重ねて上面の形で切り抜くだけで合う
 * （作り方は tools/wood/make_wood.py）。
 * 盤のまわりの卓には、盤から伸びる細い光の線（卓に埋めた配線）を描く。枠の外へはみ出して伸びる。
 * 色は board.css と tokens.css の変数。いまの手番の色（--turn）で、光の線と卓への照り返しが変わる。
 */

const TOP = outlinePoints(SHAPE.slabRadius, 0);
const INLAY = outlinePoints(SHAPE.slabRadius - 2.3, 0);
// 卓に落ちる影（盤の底の形を少し広げて、手前へずらす）
const SHADOW = outlinePoints(SHAPE.slabRadius + 1.4, -SHAPE.slabDepth);
const LED = frontEdge(0.52, 4);
const LED_CORE = frontEdge(0.52, 9);

// コマ置きのまわりの真鍮の輪（コマ置きより少し外）
const RING = 1.05;

// 卓に埋めた光の線。盤のふちから出て、斜めに折れて、手前や左右へ伸びる（平面の上の座標。X は盤の中心が 0）。
// 左右は同じ形を鏡に映して使う。
const F = FRONT_Y + 0.3;
const FAR = 210;
// 光の線が消えていく範囲（枠の単位）。中心は盤の手前寄り。縦は squash で縮める。
const FADE = { cx: FRAME.width / 2, cy: FRAME.height * 0.8, r: FRAME.width * 1.25, squash: 0.7 };
const TRACE_HALF = [
    [[9, F], [9, F + 15], [21, F + 27], [21, FAR]],
    [[19, F], [19, F + 7], [39, F + 27], [39, FAR]],
    [[53.4, 27.7], [70, 27.7], [84, 41.7], [84, FAR]],
    [[52.6, 23], [78, 23], [92, 9], [330, 9]],
];
const TRACES = [
    [[0, F], [0, FAR]],
    ...TRACE_HALF,
    ...TRACE_HALF.map((line) => line.map(([X, Y]) => [-X, Y])),
].map((line) =>
    line
        .map(([X, Y]) => {
            const p = tablePoint(X, Y);
            return `${p.x},${p.y}`;
        })
        .join(' '),
);

const BoardSurface = () => (
    <svg
        className="board__surface"
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        aria-hidden="true"
        focusable="false"
    >
        <defs>
            {/* 上面に落ちる灯り（真ん中より少し手前が明るい） */}
            <radialGradient id="tp-slab-light" cx="50%" cy="60%" r="62%">
                <stop offset="0%" stopColor="var(--slab-light)" stopOpacity="0.26" />
                <stop offset="60%" stopColor="var(--slab-light)" stopOpacity="0.07" />
                <stop offset="100%" stopColor="var(--slab-light)" stopOpacity="0" />
            </radialGradient>
            {/* 上面のつや（ニスに映る斜めの淡い帯） */}
            <linearGradient id="tp-slab-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="28%" stopColor="var(--slab-light)" stopOpacity="0" />
                <stop offset="46%" stopColor="var(--slab-light)" stopOpacity="0.13" />
                <stop offset="57%" stopColor="var(--slab-light)" stopOpacity="0" />
            </linearGradient>
            {/* 奥（頂点の側）は少し暗く、手前は少し明るく：板が奥へ傾いて見える */}
            <linearGradient id="tp-slab-fall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--slab-shade)" stopOpacity="0.36" />
                <stop offset="48%" stopColor="var(--slab-shade)" stopOpacity="0" />
                <stop offset="100%" stopColor="var(--slab-light)" stopOpacity="0.07" />
            </linearGradient>
            {/* 手前の側面（木口） */}
            <linearGradient id="tp-slab-side" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--slab-side-top)" />
                <stop offset="100%" stopColor="var(--slab-side-bottom)" />
            </linearGradient>
            {/* 上面のふちの面取りに当たる光（奥は弱く、手前は強く） */}
            <linearGradient id="tp-slab-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--slab-light)" stopOpacity="0.3" />
                <stop offset="60%" stopColor="var(--slab-light)" stopOpacity="0.34" />
                <stop offset="100%" stopColor="var(--slab-light)" stopOpacity="0.78" />
            </linearGradient>
            {/* 真鍮の象嵌（左右で明るさが変わる） */}
            <linearGradient id="tp-brass" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--brass)" stopOpacity="0.5" />
                <stop offset="38%" stopColor="var(--brass)" stopOpacity="0.95" />
                <stop offset="62%" stopColor="var(--brass)" stopOpacity="0.7" />
                <stop offset="100%" stopColor="var(--brass)" stopOpacity="0.45" />
            </linearGradient>
            {/* 手前の光の線（両端で消える）。水平な線は箱の高さが0なので、座標は盤の単位で直に指定する */}
            <linearGradient id="tp-led" gradientUnits="userSpaceOnUse" x1={LED.x1} y1={LED.y1} x2={LED.x2} y2={LED.y2}>
                <stop offset="0%" stopColor="var(--turn)" stopOpacity="0" />
                <stop offset="16%" stopColor="var(--turn)" stopOpacity="1" />
                <stop offset="84%" stopColor="var(--turn)" stopOpacity="1" />
                <stop offset="100%" stopColor="var(--turn)" stopOpacity="0" />
            </linearGradient>
            {/* 卓への照り返し（光の線の色） */}
            <radialGradient id="tp-floor" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--turn)" stopOpacity="0.3" />
                <stop offset="55%" stopColor="var(--turn)" stopOpacity="0.09" />
                <stop offset="100%" stopColor="var(--turn)" stopOpacity="0" />
            </radialGradient>
            {/* コマ置き（彫ったくぼみ）。底は濃くして、下を通る溝の線が、空いたくぼみの中に「×」のように見えないようにする */}
            <radialGradient id="tp-socket" cx="50%" cy="40%" r="62%">
                <stop offset="0%" stopColor="var(--socket-deep)" stopOpacity="0.97" />
                <stop offset="68%" stopColor="var(--socket-deep)" stopOpacity="0.93" />
                <stop offset="100%" stopColor="var(--socket-lip)" stopOpacity="0.82" />
            </radialGradient>
            {/* くぼみのふち：上は影、下は灯りが当たる */}
            <linearGradient id="tp-socket-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--socket-deep)" stopOpacity="0.9" />
                <stop offset="55%" stopColor="var(--slab-light)" stopOpacity="0.06" />
                <stop offset="100%" stopColor="var(--slab-light)" stopOpacity="0.55" />
            </linearGradient>
            {/* 木口の細かい筋 */}
            <pattern id="tp-slab-grain" width="1.9" height="0.62" patternUnits="userSpaceOnUse">
                <line x1="0" y1="0.31" x2="1.9" y2="0.31" stroke="var(--slab-light)" strokeOpacity="0.07" strokeWidth="0.12" />
            </pattern>
            <filter id="tp-soft" x="-20%" y="-40%" width="140%" height="180%">
                <feGaussianBlur stdDeviation="1.7" />
            </filter>
            {/* 卓の光の線は、盤から離れるほど消えていく（左右へは長く、手前へは短く。下の操作の段に届く前に消える） */}
            <radialGradient
                id="tp-trace-fade"
                gradientUnits="userSpaceOnUse"
                cx={FADE.cx}
                cy={FADE.cy}
                r={FADE.r}
                gradientTransform={`translate(0 ${FADE.cy}) scale(1 ${FADE.squash}) translate(0 ${-FADE.cy})`}
            >
                <stop offset="0%" stopColor="#fff" stopOpacity="1" />
                <stop offset="30%" stopColor="#fff" stopOpacity="0.85" />
                <stop offset="72%" stopColor="#fff" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask
                id="tp-trace-mask"
                maskUnits="userSpaceOnUse"
                x={-FRAME.width * 1.5}
                y={-FRAME.height}
                width={FRAME.width * 4}
                height={FRAME.height * 4}
            >
                <rect
                    x={-FRAME.width * 1.5}
                    y={-FRAME.height}
                    width={FRAME.width * 4}
                    height={FRAME.height * 4}
                    fill="url(#tp-trace-fade)"
                />
            </mask>
            <clipPath id="tp-slab-clip">
                <polygon points={TOP} />
            </clipPath>
        </defs>

        {/* 卓に埋めた光の線（盤から外へ。細い溝・淡い光・ときどき走る光の粒） */}
        <g className="board__traces" mask="url(#tp-trace-mask)">
            {TRACES.map((points, i) => (
                <polyline key={`b-${i}`} className="board__trace-bed" points={points} />
            ))}
            {TRACES.map((points, i) => (
                <polyline key={`t-${i}`} className="board__trace" points={points} />
            ))}
            {TRACES.map((points, i) => (
                <polyline
                    key={`p-${i}`}
                    className="board__trace-pulse"
                    points={points}
                    pathLength="100"
                    style={{ animationDelay: `${-(i * 1.9) % 7}s` }}
                />
            ))}
        </g>

        {/* 卓に落ちる盤の影 */}
        <polygon className="board__shadow" points={SHADOW} transform="translate(0 1.5)" filter="url(#tp-soft)" />

        {/* 卓への照り返し（光の線の色） */}
        <ellipse
            className="board__floor"
            cx={FRAME.width / 2}
            cy={LED.y1 + 2.4}
            rx={FRAME.width * 0.46}
            ry={4.6}
            fill="url(#tp-floor)"
        />

        {/* 手前の側面（厚み） */}
        <g fill="url(#tp-slab-side)">
            <polygon points={SLAB_SIDE.bottom} />
            <polygon points={SLAB_SIDE.band} />
        </g>
        <polygon points={SLAB_SIDE.band} fill="url(#tp-slab-grain)" />

        {/* 手前の側面を走る光の線（彫った溝の中で光る） */}
        <line className="board__led-bed" x1={LED.x1} y1={LED.y1} x2={LED.x2} y2={LED.y2} />
        <line className="board__led-glow" x1={LED.x1} y1={LED.y1} x2={LED.x2} y2={LED.y2} stroke="url(#tp-led)" />
        <line
            className="board__led"
            x1={LED_CORE.x1}
            y1={LED_CORE.y1}
            x2={LED_CORE.x2}
            y2={LED_CORE.y2}
            stroke="url(#tp-led)"
        />

        {/* 上面（木目） */}
        <polygon className="board__top" points={TOP} />
        <g clipPath="url(#tp-slab-clip)">
            <image
                href={woodBoard}
                x="0"
                y="0"
                width={FRAME.width}
                height={FRAME.height}
                preserveAspectRatio="none"
            />
            <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill="url(#tp-slab-fall)" />
            <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill="url(#tp-slab-light)" />
            <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill="url(#tp-slab-sheen)" />
        </g>
        <polygon className="board__rim" points={TOP} stroke="url(#tp-slab-rim)" />

        {/* ふちの内側を一周する真鍮の象嵌 */}
        <polygon className="board__inlay-bed" points={INLAY} />
        <polygon className="board__inlay" points={INLAY} stroke="url(#tp-brass)" />

        {/* 溝（コマ置きを結ぶ線）：彫った溝・下のふちに当たる光・溝の底の細い線 */}
        <g className="board__channels">
            {CHANNELS.map(([a, b]) => (
                <line key={`g-${a}-${b}`} className="board__groove" x1={SPOTS[a].x} y1={SPOTS[a].y} x2={SPOTS[b].x} y2={SPOTS[b].y} />
            ))}
            <g transform="translate(0 0.62)">
                {CHANNELS.map(([a, b]) => (
                    <line key={`e-${a}-${b}`} className="board__groove-edge" x1={SPOTS[a].x} y1={SPOTS[a].y} x2={SPOTS[b].x} y2={SPOTS[b].y} />
                ))}
            </g>
            {CHANNELS.map(([a, b]) => (
                <line key={`v-${a}-${b}`} className="board__vein" x1={SPOTS[a].x} y1={SPOTS[a].y} x2={SPOTS[b].x} y2={SPOTS[b].y} />
            ))}
        </g>

        {/* コマ置き */}
        <g className="board__sockets">
            {SPOTS.map((spot) => (
                <g key={spot.index}>
                    <ellipse
                        className="board__socket-ring-bed"
                        cx={spot.x}
                        cy={spot.y}
                        rx={spot.rx + RING * spot.s}
                        ry={spot.ry + RING * spot.s * FLATTEN}
                    />
                    <ellipse
                        className="board__socket-ring"
                        cx={spot.x}
                        cy={spot.y}
                        rx={spot.rx + RING * spot.s}
                        ry={spot.ry + RING * spot.s * FLATTEN}
                    />
                    <ellipse
                        className="board__socket"
                        cx={spot.x}
                        cy={spot.y}
                        rx={spot.rx}
                        ry={spot.ry}
                        fill="url(#tp-socket)"
                        stroke="url(#tp-socket-rim)"
                    />
                </g>
            ))}
        </g>
    </svg>
);

export default memo(BoardSurface);
