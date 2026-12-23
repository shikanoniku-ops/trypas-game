import { PIECE_NUMBERS } from '../constants/colors';
import red from '../assets/cyber/images/piece_red.webp';
import yellow from '../assets/cyber/images/piece_yellow.webp';
import green from '../assets/cyber/images/piece_green.webp';
import blue from '../assets/cyber/images/piece_blue.webp';
import white from '../assets/cyber/images/piece_white.webp';
import '../styles/piece.css';

const TONE = { RED: 'red', YELLOW: 'yellow', GREEN: 'green', BLUE: 'blue', WHITE: 'white' };
const IMAGE = { RED: red, YELLOW: yellow, GREEN: green, BLUE: blue, WHITE: white };

/**
 * コマ（数字の入ったチップ）。置かれた箱いっぱいに描く（大きさは親が決める）。
 * 絵は、立体の盤（3D）のコマを真上から見た画像（数字つき）。凡例・取ったコマ・ルールの説明・平面の盤で使う。
 * 数字は点数と同じ（PIECE_NUMBERS）。
 *   bare … 数字を出さない（凡例の小さな玉など、数字が読めない大きさのとき）。色だけの丸にする
 */
const Piece = ({ color, bare = false, className = '' }) => {
    const tone = TONE[color];
    if (!tone) return null;
    if (bare) return <span className={`tp-piece tp-piece--bare tp-piece--${tone} ${className}`.trim()} />;
    return (
        <span className={`tp-piece tp-piece--${tone} ${className}`.trim()} data-number={PIECE_NUMBERS[color]}>
            <img className="tp-piece__img" src={IMAGE[color]} alt="" draggable="false" decoding="async" />
        </span>
    );
};

export default Piece;
