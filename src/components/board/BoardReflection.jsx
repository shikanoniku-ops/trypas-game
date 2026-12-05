import { memo } from 'react';
import { SPOTS, FRAME } from './projection';
import '../../styles/game.css';

/**
 * 盤の下の床に映るコマの灯り。飾りなので、押せない・読み上げない。
 * 手前の段ほど盤のすぐ下に強く映り、奥の段ほど遠く・淡くなる（逆さの三角に並ぶ）。
 * コマを取ると、その灯りも消える。
 */

// 奥行きの縮め方（1 で盤と同じ間隔）
const DEPTH = 0.42;
// 映り込みの始まり（盤の下の端から px）
const START = 12;

const FRONT_Y = SPOTS[SPOTS.length - 1].y;
const SPAN = FRONT_Y - SPOTS[0].y;

const LIGHTS = SPOTS.map((spot) => {
    const back = (FRONT_Y - spot.y) / SPAN; // 0 = いちばん手前の段、1 = 頂点
    return {
        index: spot.index,
        left: spot.left,
        // 盤の幅を 100 とした、床の上での奥行き（cqw）
        depth: ((FRONT_Y - spot.y) / FRAME.width) * 100 * DEPTH,
        alpha: 0.36 - back * 0.2,
    };
});

const BoardReflection = ({ board }) => (
    <div className="floor" aria-hidden="true">
        {LIGHTS.map((light) => (
            <span
                key={light.index}
                className="floor__light"
                data-color={board[light.index] || undefined}
                style={{
                    left: `${light.left}%`,
                    top: `calc(${START}px + ${light.depth.toFixed(2)}cqw)`,
                    '--a': light.alpha.toFixed(2),
                }}
            />
        ))}
    </div>
);

export default memo(BoardReflection);
