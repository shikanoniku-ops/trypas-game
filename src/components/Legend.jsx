import { PIECE_SCORES } from '../constants/colors';
import Piece from './Piece';
import '../styles/ui.css';
import '../styles/game.css';

// 点数の低い順
const ORDER = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE'];

/** 凡例（コマの色と点数）。横1列に並べる */
const Legend = ({ className = '' }) => (
    <ul className={`legend ${className}`.trim()} aria-label="コマの点数">
        {ORDER.map((color) => (
            <li key={color} className="legend__item">
                <span className="legend__dot">
                    <Piece color={color} bare />
                </span>
                <span>
                    {PIECE_SCORES[color]}
                    <span className="legend__unit">点</span>
                </span>
            </li>
        ))}
    </ul>
);

export default Legend;
