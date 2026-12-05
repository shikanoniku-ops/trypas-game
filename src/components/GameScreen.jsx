import { AnimatePresence, motion } from 'framer-motion';
import GameBoard from './GameBoard';
import BoardReflection from './board/BoardReflection';
import { BOARD_ASPECT } from './board/projection';
import ScoreBoard from './ScoreBoard';
import Legend from './Legend';
import RulesModal from './RulesModal';
import Button from './ui/Button';
import Pill from './ui/Pill';
import Logo from './ui/Logo';
import Icon from './ui/Icon';
import Digits from './ui/Digits';
import PresenceDiv from './ui/PresenceDiv';
import '../styles/game.css';

/** 「TRYPAS!」：赤を取って、もう1回動かせるときに盤の上へ出る（出す・消すはルールの側が決める） */
const TrypasFlash = ({ show }) => (
    <AnimatePresence>
        {show && (
            <motion.div
                key="trypas"
                className="trypas"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
            >
                <motion.div
                    className="trypas__band"
                    initial={{ scaleX: 0.3, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    exit={{ scaleX: 1.05, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
                >
                    <span className="trypas__line trypas__line--top" />
                    <span className="trypas__line trypas__line--bottom" />
                </motion.div>
                <motion.span
                    className="trypas__text"
                    initial={{ scale: 0.72, opacity: 0, x: '-5%' }}
                    animate={{ scale: 1, opacity: 1, x: '0%' }}
                    exit={{ scale: 1.08, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                >
                    TRYPAS!
                </motion.span>
            </motion.div>
        )}
    </AnimatePresence>
);

// 盤の下の1段が入れ替わるときの動き
const slotMotion = {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0 },
    transition: { duration: 0.16 },
};

/**
 * ゲーム画面（対戦・ソロ）。見た目だけを受け持ち、状態と操作はすべて App から受け取る。
 */
const GameScreen = ({
    gameMode,
    phase,
    turn,
    scores,
    board,
    selectedSpot,
    validMoves,
    lastActionMessage,
    gameOverReason,
    elapsedTime,
    showTrypas,
    isReplaying,
    replayStep,
    replayScores,
    replayTurn,
    moveHistory,
    isBoardOverview,
    isMuted,
    showRules,
    formatTime,
    getGameHint,
    onSpotClick,
    onBackToTitle,
    onReset,
    onOpenRules,
    onCloseRules,
    onToggleAudio,
    onCloseOverview,
    onPrevReplay,
    onStopReplay,
    onNextReplay,
}) => {
    const isCPUMode = gameMode.startsWith('CPU_');
    const isSoloMode = gameMode === 'SOLO';

    // 右上の札：準備中／リプレイ中／ソロ／手番の名前
    const statusLabel =
        phase === 'REMOVING'
            ? 'SETUP'
            : isReplaying
              ? 'REPLAY'
              : isSoloMode
                ? 'SOLO PLAY'
                : turn === 1
                  ? isCPUMode
                      ? 'YOU'
                      : 'P1'
                  : isCPUMode
                    ? 'CPU'
                    : 'P2';

    // 知らせの1行：終局の理由 → 直前の出来事 → ソロの最初の案内
    const isResult = phase === 'GAME_OVER' || (isReplaying && Boolean(gameOverReason));
    const statusText = isResult ? gameOverReason : lastActionMessage;
    const showSetupPrompt = !statusText && !isResult && isSoloMode && phase === 'REMOVING';

    // 取ったコマ（手の記録から数える。リプレイ中は、いま見せている手まで）
    const shownMoves = isReplaying ? moveHistory.slice(0, replayStep) : moveHistory;
    const taken = { p1: [], p2: [] };
    shownMoves.forEach((entry) => {
        if (entry?.capturedColor) taken[entry.player === 2 ? 'p2' : 'p1'].push(entry.capturedColor);
    });

    const showTimer = phase !== 'GAME_OVER' && !isReplaying;
    const showOverview = phase === 'GAME_OVER' && isBoardOverview;
    const hint = showOverview ? getGameHint() : null;

    return (
        <div className="screen">
            {/* 上：ロゴと、いまの状態の札 */}
            <header className="hud">
                <Logo width="clamp(92px, 28vw, 132px)" />
                <Pill tone={phase === 'REMOVING' ? 'setup' : undefined}>{statusLabel}</Pill>
            </header>

            {/* 盤まわり：知らせの1行・スコア・盤・床の映り込み */}
            <div className="table" style={{ '--board-aspect': BOARD_ASPECT }}>
                <div className="msg" aria-live="polite">
                    <AnimatePresence mode="wait">
                        {(isResult || statusText) && (
                            <motion.p
                                key={isResult ? 'result' : statusText}
                                className="msg__in"
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 6 }}
                                transition={{ duration: 0.2 }}
                            >
                                {isResult ? (
                                    <Icon name="trophy" size={16} className="msg__icon" />
                                ) : (
                                    <span className="msg__mark" aria-hidden="true" />
                                )}
                                <span>{statusText}</span>
                            </motion.p>
                        )}
                        {showSetupPrompt && (
                            <motion.p
                                key="setup"
                                className="msg__in msg__in--setup"
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 6 }}
                                transition={{ duration: 0.2 }}
                            >
                                <span className="msg__mark" aria-hidden="true" />
                                <span>赤コマ以外を一つ選択してください</span>
                            </motion.p>
                        )}
                    </AnimatePresence>
                </div>

                <ScoreBoard
                    scores={isReplaying ? replayScores : scores}
                    turn={isReplaying ? replayTurn : turn}
                    gameMode={gameMode}
                    taken={taken}
                />

                <div className="stage">
                    <GameBoard
                        board={board}
                        onSpotClick={onSpotClick}
                        selectedSpot={selectedSpot}
                        validMoves={validMoves}
                        isSetup={phase === 'REMOVING'}
                    >
                        <TrypasFlash show={showTrypas} />
                    </GameBoard>
                </div>

                <BoardReflection board={board} />
            </div>

            {/* 下：そのときの1段（時間と配点／盤面の確認／リプレイ）と、いつもの操作 */}
            <div className="console">
                {/* この1段は、場面ごとに入れ替わる（同時には出さない）。消えていく途中の段は押せない */}
                <AnimatePresence mode="wait" initial={false}>
                    {showOverview ? (
                        <PresenceDiv key="overview" className="overview" {...slotMotion}>
                            {hint && (
                                <p className="overview__hint tp-cut">
                                    <Icon name="bulb" size={16} />
                                    <span>{hint}</span>
                                </p>
                            )}
                            <Button variant="primary" icon="arrowLeft" block onClick={onCloseOverview}>
                                結果画面に戻る
                            </Button>
                        </PresenceDiv>
                    ) : isReplaying ? (
                        <PresenceDiv key="replay" className="replay tp-cut" {...slotMotion}>
                            <div className="replay__label">
                                <span className="tp-label">リプレイ</span>
                                <span className="replay__count">
                                    {replayStep}/{moveHistory.length}
                                </span>
                            </div>
                            <Button size="sm" icon="stepBack" iconSize={15} onClick={onPrevReplay} disabled={replayStep === 0}>
                                戻る
                            </Button>
                            <Button size="sm" variant="danger" icon="stop" iconSize={13} onClick={onStopReplay}>
                                終了
                            </Button>
                            <Button
                                size="sm"
                                icon="stepForward"
                                iconSize={15}
                                onClick={onNextReplay}
                                disabled={replayStep >= moveHistory.length}
                            >
                                送る
                            </Button>
                        </PresenceDiv>
                    ) : (
                        <PresenceDiv
                            key="strip"
                            className={`strip tp-cut ${showTimer ? '' : 'strip--center'}`.trim()}
                            {...slotMotion}
                        >
                            {showTimer && (
                                <div className="strip__time" role="timer" aria-label="経過時間">
                                    <span className="tp-label">TIME</span>
                                    <Digits className="timer" value={phase === 'REMOVING' ? '00:00' : formatTime(elapsedTime)} />
                                </div>
                            )}
                            <Legend />
                        </PresenceDiv>
                    )}
                </AnimatePresence>

                <nav className="controls" aria-label="ゲームの操作">
                    <Button icon="home" iconSize={16} onClick={onBackToTitle}>
                        TITLE
                    </Button>
                    <Button className="controls__reset" icon="reset" iconSize={16} onClick={onReset}>
                        RESET
                    </Button>
                    <Button icon="book" iconSize={16} onClick={onOpenRules}>
                        RULES
                    </Button>
                    <Button
                        icon={isMuted ? 'volumeOff' : 'volumeOn'}
                        onClick={onToggleAudio}
                        aria-label={isMuted ? '音楽をONにする' : '音楽をOFFにする'}
                        aria-pressed={!isMuted}
                    />
                </nav>
            </div>

            <RulesModal open={showRules} onClose={onCloseRules} />
        </div>
    );
};

export default GameScreen;
