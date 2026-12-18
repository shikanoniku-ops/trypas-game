import { PIECE_SCORES } from '../constants/colors';
import Piece from './Piece';
import '../styles/ui.css';
import '../styles/game.css';

// 点数の低い順
const ORDER = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE'];
const NAME = { RED: '赤', YELLOW: '黄', GREEN: '緑', BLUE: '青', WHITE: '白' };

/** 凡例（コマの色と点数）。数字がそのまま点数なので、数字入りのコマを横1列に並べる */
const Legend = ({ className = '' }) => (
    <ul className={`legend ${className}`.trim()} aria-label="コマの点数（数字がそのまま点数）">
        {ORDER.map((color) => (
            <li key={color} className="legend__item" aria-label={`${NAME[color]}・${PIECE_SCORES[color]}点`}>
                <span className="legend__dot">
                    <Piece color={color} />
                </span>
            </li>
        ))}
    </ul>
);

export default Legend;
