import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, useIsPresent } from 'framer-motion';
import { PIECE_SCORES } from '../constants/colors';
import { useBoardPieces } from '../hooks/useBoardPieces';
import { useBoardGeometry, useStageBoard, useStageReady, useStageSettling } from '../stage/useStage';
import Piece from './Piece';
import PresenceDiv from './ui/PresenceDiv';
import BoardSurface from './board/BoardSurface';
import { spotName } from './board/projection';
import './board/board.css';

const COLOR_NAMES = { RED: '赤', YELLOW: '黄', GREEN: '緑', BLUE: '青', WHITE: '白' };
const NO_SPOTS = [];

// コマが飛ぶ時間（秒）。CSS の「跳ねる」動き（board.css の --hop-time）と、3D の側（StageEngine の HOP_TIME）と同じにしてある
const HOP_TIME = 0.46;
const EASE_MOVE = [0.32, 0.02, 0.2, 1];

// この盤は、絵を2通りに描く（src/stage）。
//   3D   … 盤・コマ・目印は WebGL が描く。ここ（HTML）は、その真上に重ねた透明な「押せる層」と、
//           番号札・「+点数」だけを受け持つ。押す・読み上げる・キーボードで選ぶは、いつも HTML のボタン。
//   flat … WebGL が使えない機種。盤（SVG）・コマ（画像）・目印（SVG）を、ここで真上からの絵として描く。
// どちらも、コマ1つ＝ボタン1つで、位置と動きの仕組みは同じ。
//
// コマの位置は、盤と同じ大きさの透明な台（.board-piece）を transform でずらして決める。
// 台の原点（左上）がコマの中心になるので、拡大・縮小もその点を中心に起きる。
// 遠近の倍率（手前ほど大きい）は、内側の .board-piece__scale が受け持つ。
//
// 下の動き（enter・rest・exit）は、受け取る custom に場所（at）が入っていないことがある。
// AnimatePresence に custom を渡していると、framer-motion は「いまの見た目から外れた値を元に戻す」ときに、
// コマ自身の custom（場所つき）ではなく AnimatePresence の custom（場所なし）で enter を呼ぶ。
// 場所が無いときは位置を返さない（位置は動かさない）。ここで落ちると、画面全体が消える。
const placeAt = (at, lift = 0) => (at ? { x: `${at.left}%`, y: `${at.top - lift}%` } : {});

// コマ1つ分の動き（置かれる・動く・消える）を作る。コマごとに1回だけ作り、消えるまで同じものを使う。
//
// 消え方は、消え始めたときの出来事で一度だけ決めて、そのあと出来事が変わっても変えない。
// 消えていく途中のコマは、盤の出来事が変わるたびに exit を呼び直される。そこで返す値が変わると、
// framer-motion は消える動きを最初からやり直し、先に始めた動きの「終わった」が届かなくなる。
// AnimatePresence は、消えていくコマが全部終わるまでどれも片づけないので、1つでも届かないと、
// 見えなくなったコマが画面の裏に残り続ける（例：コマを取った直後に RESET・リプレイの「送る」の直後に「戻る」）。
const makePieceVariants = () => {
    let leaving = null; // 'jump'・'remove'（取られて消える）／'sweep'（配り直しなどで下がる）

    return {
        // 盤に置かれるとき。配り直し（deal）は上の段から順にふわっと降りる
        enter: ({ at, eventType } = {}) => ({
            ...placeAt(at, eventType === 'deal' ? 4 : 0),
            scale: eventType === 'deal' ? 1 : 0.7,
            opacity: 0,
        }),
        rest: ({ at, eventType } = {}) => ({
            ...placeAt(at),
            scale: 1,
            opacity: 1,
            transition:
                eventType === 'deal'
                    ? { duration: 0.42, delay: 0.05 + (at?.index ?? 0) * 0.024, ease: [0.2, 0.7, 0.2, 1] }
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
            if (leaving === null) {
                leaving = eventType === 'jump' || eventType === 'remove' ? eventType : 'sweep';
            }
            return leaving === 'sweep'
                ? { opacity: 0, transition: { duration: 0.18 } }
                : {
                      opacity: [1, 1, 0],
                      scale: [1, 1.14, 0.5],
                      filter: ['brightness(1)', 'brightness(1.8)', 'brightness(1.2)'],
                      transition: {
                          duration: 0.36,
                          times: [0, 0.4, 1],
                          delay: leaving === 'jump' ? HOP_TIME * 0.45 : 0,
                          ease: 'easeOut',
                      },
                  };
        },
    };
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
 * 盤の上のコマ1つ。
 * 盤から外れたあとも、消える動きが終わるまでは AnimatePresence が「外れる直前の姿」のまま残す。
 *   drawn … コマの絵を HTML で描くか（flat のとき）。3D のときは、押せる範囲だけを置く
 */
const BoardPiece = ({ piece, at, event, drawn, isSelected, isGuided, isTake, onSpotClick }) => {
    const [variants] = useState(makePieceVariants);

    // 直前の出来事で、このコマが飛んだか
    const hopped = (event.type === 'jump' || event.type === 'unjump') && event.pieceId === piece.id;

    // 「飛んでいる」印（is-moving）は、着地したら外す。
    // 付けたままにすると、跳ねる動きの最後の姿（盤に下りた姿）が居座って、そのコマを続けて選んでも
    // 持ち上がらない。手前のコマより上に描く順番（z-index）も、次の手まで残ってしまう。
    const [landedSeq, setLandedSeq] = useState(null);
    useEffect(() => {
        if (!hopped) return undefined;
        const timer = setTimeout(() => setLandedSeq(event.seq), HOP_TIME * 1000 + 60);
        return () => clearTimeout(timer);
    }, [hopped, event.seq]);
    const isMoving = hopped && landedSeq !== event.seq;

    return (
        <PresenceDiv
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
            custom={{ at, eventType: event.type }}
            variants={variants}
            initial="enter"
            animate="rest"
            exit="exit"
        >
            <div className="board-piece__scale" style={{ '--s': at.s, '--ha': at.ha }}>
                <PieceHit
                    onPress={() => onSpotClick(piece.spot)}
                    aria-label={`${COLOR_NAMES[piece.color]}のコマ・${PIECE_SCORES[piece.color]}点（${spotName(piece.spot)}）`}
                    aria-pressed={isSelected}
                    data-spot={piece.spot}
                    data-color={piece.color}
                >
                    {drawn && (
                        /* key を変えると、跳ねる動き（影と本体）が最初から再生される。着地では変えない */
                        <span className="board-piece__inner" key={hopped ? `hop-${event.seq}` : 'rest'}>
                            <span className="board-piece__shadow" />
                            <span className="board-piece__body">
                                <Piece color={piece.color} />
                            </span>
                        </span>
                    )}
                </PieceHit>
            </div>
        </PresenceDiv>
    );
};

/**
 * 盤。ルールの側から受け取るもの（board・onSpotClick・selectedSpot・validMoves・highlightSpots）は前と同じ。
 *   showGuideNumbers … チュートリアルで光っている場所に「3番」のような札を出す（案内文の番号と合わせる）
 *   isSetup          … 準備中（最初の1個を取る前）。赤は取れないので、赤だけ少し沈めて見せる
 *   view             … 'game'（ゲーム・チュートリアル）／'menu'（メニューの飾りの盤。立てて見せる）
 *   children         … 盤の上に重ねるもの（凡例・タイマー・「TRYPAS!」の演出など）
 */
const GameBoard = ({
    board,
    onSpotClick,
    selectedSpot,
    validMoves,
    highlightSpots = NO_SPOTS,
    showGuideNumbers = false,
    isSetup = false,
    view = 'game',
    children,
}) => {
    const { pieces, event } = useBoardPieces(board);
    const geo = useBoardGeometry(view);
    const SPOTS = geo.spots;
    const is3d = geo.is3d;
    // 3D の絵が出るまで（読み込み中・WebGL を失っているあいだ）は、同じ位置に、平面のコマと目印を描いておく。
    // 絵が見えないのに押せる、という時間を作らないため。
    const stageReady = useStageReady();
    const waiting = is3d && !stageReady;
    const drawFlat = !is3d || waiting;
    // メニューからゲームへ、3D のカメラが移っている最中は、絵と押せる場所がずれるので、盤を押せなくする
    const settling = useStageSettling() && is3d && stageReady;

    // 動かせる先のボタンは、押すと消える。キーボードで押したときにフォーカスが行き場を失わないように、
    // そのボタンにフォーカスがあったときは、着いたコマへ移す。
    const boardRef = useRef(null);
    const focusAfterMove = useRef(null);
    useEffect(() => {
        const spot = focusAfterMove.current;
        focusAfterMove.current = null;
        if (spot === null || !board[spot]) return;
        boardRef.current
            ?.querySelector(`.board-piece__hit[data-spot="${spot}"]:not([tabindex="-1"])`)
            ?.focus({ preventScroll: true });
    }, [board]);
    const pressOpenSpot = (e, spot) => {
        focusAfterMove.current = document.activeElement === e.currentTarget ? spot : null;
        onSpotClick(spot);
    };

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

    // 3D の舞台へ渡す、盤の様子。中身が同じあいだは作り直さない（作り直すと、3D の側が目印を置き直す）
    const targetsKey = targets.join(',');
    const takeKey = takeSpots.join(',');
    const guideKey = highlightSpots.join(',');
    const stageState = useMemo(
        () => ({
            pieces,
            event,
            selectedSpot: selectedSpot ?? null,
            moves: targetsKey ? targetsKey.split(',').map((end) => ({ end: Number(end) })) : [],
            takeSpots: takeKey ? takeKey.split(',').map(Number) : [],
            guideSpots: guideKey ? guideKey.split(',').map(Number) : [],
            occupied: board.map(Boolean),
            isSetup,
        }),
        // pieces は描画のたびに新しい配列になるので、盤（board）と出来事（event）で見分ける
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [board, event, selectedSpot, targetsKey, takeKey, guideKey, isSetup],
    );
    useStageBoard(boardRef, view, stageState);

    return (
        <div className="board-fit">
            <div
                ref={boardRef}
                className={['board', is3d ? 'board--3d' : 'board--flat', waiting ? 'is-waiting' : '', isSetup ? 'is-setup' : '']
                    .filter(Boolean)
                    .join(' ')}
                inert={settling}
                style={{
                    '--board-aspect': geo.aspect,
                    '--piece-size': `${geo.pieceSize}%`,
                    '--hit-size': `${geo.hitWidth}%`,
                    '--hit-aspect': geo.hitAspect,
                }}
            >
                {!is3d && <BoardSurface />}

                {/* 盤の上に描く目印（選んだコマ・動かせる先・道すじ）。コマより下。3D のときは WebGL が描く */}
                {drawFlat && (
                    <svg
                        className="board__marks"
                        viewBox={`0 0 ${geo.frame.width} ${geo.frame.height}`}
                        aria-hidden="true"
                        focusable="false"
                    >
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
                                rx={SPOTS[selectedSpot].rx * 1.12}
                                ry={SPOTS[selectedSpot].ry * 1.12}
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
                )}

                {/* コマが無い場所のボタン（動かせる先・チュートリアルの案内） */}
                {openSpots.map((spot) => (
                    <button
                        key={`spot-${spot.index}`}
                        type="button"
                        className="board__spot"
                        style={{ left: `${spot.left}%`, top: `${spot.top}%`, '--s': spot.s, '--ha': spot.ha }}
                        onClick={(e) => pressOpenSpot(e, spot.index)}
                        aria-label={`${spotName(spot.index)}へ動かす`}
                        data-spot={spot.index}
                    />
                ))}

                {/* コマ（3D のときは、押せる範囲だけ） */}
                <div className="board__pieces">
                    <AnimatePresence custom={{ eventType: event.type }}>
                        {pieces.map((piece) => (
                            <BoardPiece
                                key={piece.id}
                                piece={piece}
                                at={SPOTS[piece.spot]}
                                event={event}
                                drawn={drawFlat}
                                isSelected={selectedSpot === piece.spot}
                                isGuided={highlightSpots.includes(piece.spot)}
                                isTake={takeSpots.includes(piece.spot)}
                                onSpotClick={onSpotClick}
                            />
                        ))}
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

                {/* 取ったときの演出（光の輪と「+点数」）。key が変わるたびに1回だけ再生される。光の輪は、3D のときは WebGL が描く */}
                <div className="board__fx" aria-hidden="true">
                    {taken && (
                        <span
                            key={`fx-${event.seq}`}
                            className={`board-fx ${event.type === 'jump' ? 'is-jump' : ''}`}
                            data-color={taken.color}
                            style={{ left: `${SPOTS[taken.spot].left}%`, top: `${SPOTS[taken.spot].top}%` }}
                        >
                            {drawFlat && <span className="board-fx__ring" />}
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
