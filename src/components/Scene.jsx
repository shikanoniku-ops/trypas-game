import '../styles/scene.css';

/**
 * 画面の奥の空間（全画面で共通の背景）。
 * 木の卓を斜め上から見下ろしている。真ん中をあたたかい灯りが照らし、まわりは静かに暗く落ちる。
 * 卓の端には、外の街の灯り（青緑と桃色）がごく淡く映る。色を強く使わず、盤を引き立てる。
 */

// 灯りの中を漂うほこり（毎回同じ。x・y は %、s は大きさ px、d は一周の秒、w は始まりのずれ）
const MOTES = [
    { x: 12, y: 22, s: 2, d: 26, w: -3 },
    { x: 82, y: 14, s: 1.5, d: 31, w: -11 },
    { x: 68, y: 38, s: 2.5, d: 24, w: -7 },
    { x: 24, y: 58, s: 1.5, d: 34, w: -19 },
    { x: 90, y: 64, s: 2, d: 28, w: -5 },
    { x: 46, y: 12, s: 1.5, d: 37, w: -23 },
    { x: 8, y: 82, s: 2.5, d: 30, w: -14 },
    { x: 58, y: 86, s: 1.5, d: 33, w: -9 },
    { x: 36, y: 34, s: 1, d: 29, w: -17 },
    { x: 76, y: 90, s: 2, d: 36, w: -27 },
];

const Scene = () => (
    <div className="scene" aria-hidden="true">
        <div className="scene__table" />
        <div className="scene__lamp" />
        <div className="scene__city" />
        <div className="scene__motes">
            {MOTES.map((m, i) => (
                <span
                    key={i}
                    className="scene__mote"
                    style={{
                        left: `${m.x}%`,
                        top: `${m.y}%`,
                        width: m.s,
                        height: m.s,
                        animationDuration: `${m.d}s`,
                        animationDelay: `${m.w}s`,
                    }}
                />
            ))}
        </div>
        <div className="scene__shade" />
        <div className="scene__grain" />
    </div>
);

export default Scene;
