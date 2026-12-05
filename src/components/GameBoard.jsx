import { AnimatePresence, useIsPresent } from 'framer-motion';
import { PIECE_SCORES } from '../constants/colors';
import { useBoardPieces } from '../hooks/useBoardPieces';
import Piece from './Piece';
import PresenceDiv from './ui/PresenceDiv';
import BoardSurface from './board/BoardSurface';
import { SPOTS, FRAME, BOARD_ASPECT, PIECE_SIZE, PIECE_RISE, FLATTEN, spotName } from './board/projection';
import './board/board.css';

const COLOR_NAMES = { RED: '赤', YELLOW: '黄', GREEN: '緑', BLUE: '青', WHITE: '白' };
const GLOW_COLORS = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE'];

// コマが飛ぶ時間（秒）。CSS の「跳ねる」動き（board.css の --hop-time）と同じにしてある
const HOP_TIME = 0.46;
const EASE_MOVE = [0.32, 0.02, 0.2, 1];

// コマの位置は、盤と同じ大きさの透明な台（.board-piece）を transform でずらして決める。
// 台の原点（左上）がコマの接する点になるので、拡大・縮小もその点を中心に起きる。
// 遠近の倍率（手前ほど大きい）は、内側の .board-piece__scale が受け持つ。
//
// 下の3つは、受け取る custom に場所（spot）が入っていないことがある。
// AnimatePresence に custom を渡していると、framer-motion は「いまの見た目から外れた値を元に戻す」ときに、
// コマ自身の custom（場所つき）ではなく AnimatePresence の custom（場所なし）で enter を呼ぶ。
// たとえば、取られて消えていく途中のコマがいるあいだに配り直し・リプレイの「戻る」が起きたとき。
// 場所が無いときは位置を返さない（位置は動かさない）。ここで落ちると、画面全体が消える。
const placeAt = (spot, lift = 0) =>
    SPOTS[spot] ? { x: `${SPOTS[spot].left}%`, y: `${SPOTS[spot].top - lift}%` } : {};

const pieceVariants = {
    // 盤に置かれるとき。配り直し（deal）は上の段から順にふわっと降りる
    enter: ({ spot, eventType } = {}) => ({
        ...placeAt(spot, eventType === 'deal' ? 4 : 0),
        scale: eventType === 'deal' ? 1 : 0.7,
        opacity: 0,
    }),
    rest: ({ spot, eventType } = {}) => ({
        ...placeAt(spot),
        scale: 1,
        opacity: 1,
        transition:
            eventType === 'deal'
                ? { duration: 0.42, delay: 0.05 + (spot ?? 0) * 0.024, ease: [0.2, 0.7, 0.2, 1] }
                : {
                      x: { duration: HOP_TIME, ease: EASE_MOVE },
                      y: { duration: HOP_TIME, ease: EASE_MOVE },
                      scale: { duration: 0.25 },
                      opacity: { duration: 0.25 },
                  },
    }),
    // 盤から消えるとき（消えるコマには AnimatePresence の custom が渡るので、場所は分からない）。
    // 取られたコマは、飛んできたコマが上を通るころに光って消える
    exit: ({ eventType } = {}) => {
        const taken = eventType === 'jump' || eventType === 'remove';
        return taken
            ? {
                  opacity: [1, 1, 0],
                  scale: [1, 1.14, 0.5],
                  filter: ['brightness(1)', 'brightness(1.8)', 'brightness(1.2)'],
                  transition: {
                      duration: 0.36,
                      times: [0, 0.4, 1],
                      delay: eventType === 'jump' ? HOP_TIME * 0.45 : 0,
                      ease: 'easeOut',
                  },
              }
            : { opacity: 0, transition: { duration: 0.18 } };
    },
};

/**
 * コマの押せる部分。
 * 盤から消えていく途中のコマ（取られたコマ・配り直しで下がるコマ）は、押しても何も起きないようにする。
 * 消えていくコマには「消える直前の盤」で作った操作が残っているので、そのまま押せると、
 * 最初に取ったコマの点がもう一度入る・もう無いコマを選べてしまう、といったことが起きる。
 */
const PieceHit = ({ onPress, children, ...rest }) => {
    const isPresent = useIsPresent();
    return (
        <button
            type="button"
            className="board-piece__hit"
            onClick={isPresent ? onPress : undefined}
            tabIndex={isPresent ? undefined : -1}
            style={isPresent ? undefined : { pointerEvents: 'none' }}
            {...rest}
        >
            {children}
        </button>
    );
};

/**
 * 盤。ルールの側から受け取るもの（board・onSpotClick・selectedSpot・validMoves・highlightSpots）は前と同じ。
 *   showGuideNumbers … チュートリアルで光っている場所に「3番」のような札を出す（案内文の番号と合わせる）
 *   children         … 盤の上に重ねるもの（凡例・タイマー・「TRYPAS!」の演出など）
 */
const GameBoard = ({
    board,
    onSpotClick,
    selectedSpot,
    validMoves,
    highlightSpots = [],
    showGuideNumbers = false,
    children,
}) => {
    const { pieces, event } = useBoardPieces(board);

    const hasSelection = selectedSpot !== null && selectedSpot !== undefined && Boolean(board[selectedSpot]);
    const targets = validMoves.map((move) => move.end);
    // 選んだコマが飛んだときに取るコマ（動かせる先ごとに1つ。チュートリアルの「ここへ動かす」には無い）
    const takeSpots = hasSelection
        ? validMoves
              .map((move) => (move.captured && move.captured.length ? move.captured[move.captured.length - 1] : null))
              .filter((spot) => spot !== null)
        : [];

    // コマが無くても押せる場所（動かせる先・チュートリアルで光っている場所）
    const openSpots = SPOTS.filter(
        (spot) => !board[spot.index] && (targets.includes(spot.index) || highlightSpots.includes(spot.index)),
    );

    const taken = (event.type === 'jump' || event.type === 'remove') && event.captured ? event.captured : null;

    return (
        <div className="board-fit">
            <div
                className="board"
                style={{
                    '--board-aspect': BOARD_ASPECT,
                    '--piece-size': `${PIECE_SIZE}%`,
                    '--piece-rise': `${PIECE_RISE}%`,
                    '--flatten': FLATTEN,
                }}
            >
                <BoardSurface />

                {/* 盤の上に描く目印（選んだコマ・動かせる先・道すじ）。コマより下 */}
                <svg
                    className="board__marks"
                    viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
                    aria-hidden="true"
                    focusable="false"
                >
                    <defs>
                        {GLOW_COLORS.map((color) => (
                            <radialGradient key={color} id={`tp-glow-${color}`}>
                                <stop offset="0%" stopColor={`var(--piece-${color.toLowerCase()})`} stopOpacity="0.4" />
                                <stop offset="55%" stopColor={`var(--piece-${color.toLowerCase()})`} stopOpacity="0.2" />
                                <stop offset="100%" stopColor={`var(--piece-${color.toLowerCase()})`} stopOpacity="0" />
                            </radialGradient>
                        ))}
                    </defs>
                    {/* コマの灯り：色ごとに1枚ずつ重ねておき、その色のコマがある場所だけ点ける */}
                    {SPOTS.map((spot) =>
                        GLOW_COLORS.map((color) => (
                            <ellipse
                                key={`glow-${spot.index}-${color}`}
                                className={`board__glow ${board[spot.index] === color ? 'is-lit' : ''}`}
                                cx={spot.x}
                                cy={spot.y}
                                rx={spot.rx * 1.8}
                                ry={spot.ry * 1.8}
                                fill={`url(#tp-glow-${color})`}
                            />
                        )),
                    )}
                    {hasSelection &&
                        targets.map((end) => (
                            <line
                                key={`path-${end}`}
                                className="board__path"
                                x1={SPOTS[selectedSpot].x}
                                y1={SPOTS[selectedSpot].y}
                                x2={SPOTS[end].x}
                                y2={SPOTS[end].y}
                            />
                        ))}
                    {hasSelection && (
                        <ellipse
                            className="board__selected"
                            cx={SPOTS[selectedSpot].x}
                            cy={SPOTS[selectedSpot].y}
                            rx={SPOTS[selectedSpot].rx}
                            ry={SPOTS[selectedSpot].ry}
                        />
                    )}
                    {openSpots.map((spot) => (
                        <g
                            key={`open-${spot.index}`}
                            className={`board__target ${targets.includes(spot.index) ? 'is-move' : 'is-guide'}`}
                        >
                            <ellipse className="board__target-pool" cx={spot.x} cy={spot.y} rx={spot.rx} ry={spot.ry} />
                            <ellipse className="board__target-ring" cx={spot.x} cy={spot.y} rx={spot.rx} ry={spot.ry} />
                            <ellipse
                                className="board__target-dot"
                                cx={spot.x}
                                cy={spot.y}
                                rx={spot.rx * 0.26}
                                ry={spot.ry * 0.26}
                            />
                        </g>
                    ))}
                </svg>

                {/* コマが無い場所のボタン（動かせる先・チュートリアルの案内） */}
                {openSpots.map((spot) => (
                    <button
                        key={`spot-${spot.index}`}
                        type="button"
                        className="board__spot"
                        style={{ left: `${spot.left}%`, top: `${spot.top}%`, '--s': spot.s }}
                        onClick={() => onSpotClick(spot.index)}
                        aria-label={`${spotName(spot.index)}へ動かす`}
                        data-spot={spot.index}
                    />
                ))}

                {/* コマ */}
                <div className="board__pieces">
                    <AnimatePresence custom={{ eventType: event.type }}>
                        {pieces.map((piece) => {
                            const isSelected = selectedSpot === piece.spot;
                            const isMoving =
                                (event.type === 'jump' || event.type === 'unjump') && event.pieceId === piece.id;
                            const isGuided = highlightSpots.includes(piece.spot);
                            const isTake = takeSpots.includes(piece.spot);
                            const custom = { spot: piece.spot, eventType: event.type };
                            return (
                                <PresenceDiv
                                    key={piece.id}
                                    className={[
                                        'board-piece',
                                        isSelected ? 'is-selected' : '',
                                        isMoving ? 'is-moving' : '',
                                        isGuided ? 'is-guided' : '',
                                        isTake ? 'is-take' : '',
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                    style={{ originX: 0, originY: 0, zIndex: isSelected || isMoving ? 60 : 10 + piece.spot }}
                                    custom={custom}
                                    variants={pieceVariants}
                                    initial="enter"
                                    animate="rest"
                                    exit="exit"
                                >
                                    <div className="board-piece__scale" style={{ '--s': SPOTS[piece.spot].s }}>
                                        <PieceHit
                                            onPress={() => onSpotClick(piece.spot)}
                                            aria-label={`${COLOR_NAMES[piece.color]}のコマ・${PIECE_SCORES[piece.color]}点（${spotName(piece.spot)}）`}
                                            aria-pressed={isSelected}
                                            data-spot={piece.spot}
                                            data-color={piece.color}
                                        >
                                            {/* key を変えると、跳ねる動き（影と本体）が最初から再生される */}
                                            <span
                                                className="board-piece__inner"
                                                key={isMoving ? `hop-${event.seq}` : 'rest'}
                                            >
                                                <span className="board-piece__shadow" />
                                                <span className="board-piece__body">
                                                    <Piece color={piece.color} />
                                                </span>
                                            </span>
                                        </PieceHit>
                                    </div>
                                </PresenceDiv>
                            );
                        })}
                    </AnimatePresence>
                </div>

                {/* チュートリアルの案内の番号札（「3番をタップ」の 3番） */}
                {showGuideNumbers && (
                    <div className="board__tags" aria-hidden="true">
                        {highlightSpots.map((index) => (
                            <span
                                key={`tag-${index}`}
                                className="board__tag"
                                style={{ left: `${SPOTS[index].left}%`, top: `${SPOTS[index].top}%` }}
                            >
                                {index}番
                            </span>
                        ))}
                    </div>
                )}

                {/* 取ったときの演出（光の輪と「+点数」）。key が変わるたびに1回だけ再生される */}
                <div className="board__fx" aria-hidden="true">
                    {taken && (
                        <span
                            key={`fx-${event.seq}`}
                            className={`board-fx ${event.type === 'jump' ? 'is-jump' : ''}`}
                            data-color={taken.color}
                            style={{ left: `${SPOTS[taken.spot].left}%`, top: `${SPOTS[taken.spot].top}%` }}
                        >
                            <span className="board-fx__ring" />
                            <span className="board-fx__score">+{PIECE_SCORES[taken.color]}</span>
                        </span>
                    )}
                </div>

                {children}
            </div>
        </div>
    );
};

export default GameBoard;
