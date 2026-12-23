import { AnimatePresence, motion } from 'framer-motion';
import GameBoard from './GameBoard';
import { useBoardGeometry } from '../stage/useStage';
import ScoreBoard from './ScoreBoard';
import Legend from './Legend';
import RulesModal from './RulesModal';
import Button from './ui/Button';
import Pill from './ui/Pill';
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
    const boardGeo = useBoardGeometry('game');
    const isSoloMode = gameMode === 'SOLO';

    // 見出し：遊び方の名前
    const CPU_LEVEL_NAME = { CPU_EASY: 'かんたん', CPU_NORMAL: 'ふつう', CPU_HARD: 'むずかしい' };
    const modeTitle = isSoloMode ? 'ひとりで遊ぶ' : isCPUMode ? `CPU戦・${CPU_LEVEL_NAME[gameMode] ?? ''}` : 'ふたりで対戦';

    // 手番の札：準備中／リプレイ中／終局／手番の名前
    const statusLabel =
        phase === 'REMOVING'
            ? '最初の1個を取る'
            : isReplaying
              ? 'リプレイ'
              : phase === 'GAME_OVER'
                ? 'おしまい'
                : isSoloMode
                  ? 'あなたの番'
                  : turn === 1
                    ? isCPUMode
                        ? 'YOU の番'
                        : 'P1 の番'
                    : isCPUMode
                      ? 'CPU の番'
                      : 'P2 の番';

    // 知らせの1行：終局の理由 → 直前の出来事 → ソロの最初の案内
    const isResult = phase === 'GAME_OVER' || (isReplaying && Boolean(gameOverReason));
    const statusText = isResult ? gameOverReason : lastActionMessage;
    const showSetupPrompt = !statusText && !isResult && isSoloMode && phase === 'REMOVING';
    // 長い知らせ（「最後に赤コマを取ったため、スコアは0点です」など）は、文字を少し小さくして1行に収める。
    // 2行に折れると、その分だけ盤が上へずれる（見た目だけの印。文言は変えない）
    const isLongStatus = Boolean(statusText) && statusText.length >= 21;
    // 知らせの文のおおよその幅（全角を1、英数字と記号を 0.7 として数えた字数）。
    // 横向きの狭い画面で、1行に収まる文字の大きさを CSS が決めるのに使う（これも見た目だけの印）
    const statusEm = statusText ? [...statusText].reduce((n, ch) => n + (ch.charCodeAt(0) < 0x80 ? 0.7 : 1), 0) : 0;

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
        <div className="screen game">
            {/* 上：遊び方の名前と、ルール・音のボタン */}
            <header className="hud">
                <Button icon="book" iconSize={18} onClick={onOpenRules} aria-label="遊び方を見る" />
                <h2 className="tp-heading hud__title">{modeTitle}</h2>
                <Button
                    icon={isMuted ? 'volumeOff' : 'volumeOn'}
                    onClick={onToggleAudio}
                    aria-label={isMuted ? '音楽をONにする' : '音楽をOFFにする'}
                    aria-pressed={!isMuted}
                />
            </header>

            {/* 点数と、手番の札 */}
            <ScoreBoard
                scores={isReplaying ? replayScores : scores}
                turn={isReplaying ? replayTurn : turn}
                gameMode={gameMode}
                taken={taken}
            />
            {/* 準備中は、札の両脇の線も札と同じ色にする（turn-setup が、中の「手番の色」を切り替える） */}
            <div className={phase === 'REMOVING' ? 'turn turn-setup' : 'turn'}>
                <Pill className="turn__pill" tone={phase === 'REMOVING' ? 'setup' : undefined} dot={false}>
                    {statusLabel}
                </Pill>
            </div>

            {/* 盤 */}
            <div className="table" style={{ '--board-aspect': boardGeo.aspect }}>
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
            </div>

            {/* 知らせの1行（何も無いときは、操作の案内） */}
            <div className="msg" aria-live="polite">
                <AnimatePresence mode="wait">
                    {isResult || statusText ? (
                        <motion.p
                            key={isResult ? 'result' : statusText}
                            className={['msg__in', isResult ? 'msg__in--result' : '', isLongStatus ? 'msg__in--long' : '']
                                .filter(Boolean)
                                .join(' ')}
                            style={{ '--msg-em': statusEm }}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            {isResult && <Icon name="trophy" size={16} className="msg__icon" />}
                            <span>{statusText}</span>
                        </motion.p>
                    ) : (
                        <motion.p
                            key={showSetupPrompt ? 'setup' : 'hint'}
                            className={`msg__in msg__in--hint ${showSetupPrompt ? 'msg__in--setup' : ''}`.trim()}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                        >
                            <span>{showSetupPrompt || phase === 'REMOVING' ? '赤以外のコマを1つ取る' : 'コマを選んで、空いた穴へ'}</span>
                        </motion.p>
                    )}
                </AnimatePresence>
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
                                    <Digits className="timer" value={phase === 'REMOVING' ? '00:00' : formatTime(elapsedTime)} />
                                </div>
                            )}
                            <Legend />
                        </PresenceDiv>
                    )}
                </AnimatePresence>

                <nav className="controls" aria-label="ゲームの操作">
                    <Button onClick={onBackToTitle}>メニュー</Button>
                    <Button onClick={onReset}>
                        やり直す
                    </Button>
                </nav>
            </div>

            <RulesModal open={showRules} onClose={onCloseRules} />
        </div>
    );
};

export default GameScreen;
