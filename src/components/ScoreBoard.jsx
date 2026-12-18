import { motion } from 'framer-motion';
import Piece from './Piece';
import '../styles/ui.css';
import '../styles/game.css';

/**
 * スコア1つ分（丸い札に、名前と点数）。手番の側だけ淡い青の札になる。
 *   side  … 'left'／'right'
 *   tone  … 'ice'（先手）／'ember'（後手）
 *   taken … 取ったコマの色（取った順）。渡すと、札の中の下の段に小さな玉で並ぶ
 */
export const ScoreBlock = ({ side = 'left', label, score, isActive = false, tone = 'ice', taken }) => (
    <div
        className={['score', `score--${tone}`, side === 'right' ? 'score--right' : '', isActive ? 'is-active' : '']
            .filter(Boolean)
            .join(' ')}
    >
        <span className="score__label">{label}</span>
        <span className="score__value" aria-label={`${score}点`}>
            {score}
        </span>
        {taken && (
            <ul className="score__taken" aria-label={`取ったコマ ${taken.length}個`}>
                {taken.map((color, i) => (
                    <motion.li
                        key={i}
                        className="score__bead"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 26, delay: 0.32 }}
                    >
                        <Piece color={color} bare />
                    </motion.li>
                ))}
            </ul>
        )}
    </div>
);

/** 盤の空いた角に重ねて置くスコア（チュートリアルで使う。GameBoard の中に置く） */
export const ScoreCorner = ({ side = 'left', ...rest }) => (
    <div className={`board-corner board-corner--${side}`}>
        <ScoreBlock side={side} {...rest} />
    </div>
);

/**
 * スコアの帯（盤のすぐ上に置く）。
 *   CPU戦：YOU と CPU／2人：P1 と P2／ソロ：点数 の1つだけ（常に点灯）
 *   taken … { p1: [色…], p2: [色…] }
 */
const ScoreBoard = ({ scores, turn, gameMode, taken }) => {
    const isCPUMode = gameMode?.startsWith('CPU_');
    const isSoloMode = gameMode === 'SOLO';

    return (
        <div className="scores">
            <ScoreBlock
                side="left"
                label={isSoloMode ? '点数' : isCPUMode ? 'YOU' : 'P1'}
                score={scores.p1}
                isActive={turn === 1 || isSoloMode}
                tone="ice"
                taken={taken?.p1}
            />
            {!isSoloMode && (
                <ScoreBlock
                    side="right"
                    label={isCPUMode ? 'CPU' : 'P2'}
                    score={scores.p2}
                    isActive={turn === 2}
                    tone="ember"
                    taken={taken?.p2}
                />
            )}
        </div>
    );
};

export default ScoreBoard;
