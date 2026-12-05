import { PIECE_NUMBERS } from '../constants/colors';
import '../styles/piece.css';

const TONE = { RED: 'red', YELLOW: 'yellow', GREEN: 'green', BLUE: 'blue', WHITE: 'white' };

/**
 * コマ（ガラスの玉）。置かれた箱いっぱいに描く（大きさは親が決める）。
 * 数字は点数と同じ（PIECE_NUMBERS）。盤の上でも、凡例やルールの説明でも同じ見た目で使う。
 *   bare … 数字を出さない（凡例の小さな玉など、数字が読めない大きさのとき）
 */
const Piece = ({ color, bare = false, className = '' }) => {
    const tone = TONE[color];
    if (!tone) return null;
    return (
        <span className={`tp-piece tp-piece--${tone} ${className}`.trim()}>
            {!bare && (
                <svg className="tp-piece__num" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <text x="50" y="51" dy="0.36em" textAnchor="middle">
                        {PIECE_NUMBERS[color]}
                    </text>
                </svg>
            )}
        </span>
    );
};

export default Piece;
