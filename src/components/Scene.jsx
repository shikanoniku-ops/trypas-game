import '../styles/scene.css';

/**
 * 画面の奥の空間（全画面で共通の背景）。
 * 日の差す明るい部屋の、生成りの紙の地。隅に淡い青の丸、窓から差す光の帯と、葉の影がうっすら落ちる。
 * 色を強く使わず、盤とコマを引き立てる。
 */

// 葉の影：枝に沿って葉を互い違いに並べる（毎回同じ形）
const LEAVES = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    const x = 20 + t * 200;
    const y = 80 + Math.sin(t * 5) * 26;
    const side = i % 2 ? 1 : -1;
    return { x, y: y + side * 16, r: side * 35 };
});

const LeafShadow = ({ className }) => (
    <svg className={`scene__leaves ${className}`} viewBox="0 0 240 160" aria-hidden="true">
        <path d="M10,80 C72,48 144,112 230,72" stroke="currentColor" strokeWidth="3" fill="none" />
        {LEAVES.map((l, i) => (
            <ellipse key={i} cx={l.x} cy={l.y} rx="22" ry="8" transform={`rotate(${l.r} ${l.x} ${l.y})`} fill="currentColor" />
        ))}
    </svg>
);

const Scene = () => (
    <div className="scene" aria-hidden="true">
        <div className="scene__blob scene__blob--tl" />
        <div className="scene__blob scene__blob--br" />
        <LeafShadow className="scene__leaves--a" />
        <LeafShadow className="scene__leaves--b" />
        <div className="scene__sun" />
        <div className="scene__grain" />
    </div>
);

export default Scene;
