import { useEffect, useState } from 'react';
import { MotionConfig, MotionGlobalConfig } from 'framer-motion';
import GameBoard from '../components/GameBoard';
import GameScreen from '../components/GameScreen';
import TitleScreen from '../components/TitleScreen';
import TutorialScreen from '../components/TutorialScreen';
import GameOverModal from '../components/GameOverModal';
import RulesModal from '../components/RulesModal';
import FeedbackModal from '../components/FeedbackModal';
import InitialAudioModal from '../components/InitialAudioModal';
import Scene from '../components/Scene';
import { useGameLogic } from '../hooks/useGameLogic';
import { stageStore } from '../stage/store';
import { useTutorial } from '../hooks/useTutorial';

/**
 * 開発のときだけ使う確認用のページ（?gallery=名前）。本番のビルドには入らない。
 *   ?gallery=board      … 盤だけ（ソロのルールで実際に動かせる）
 *   ?gallery=board-mid  … 対局の途中の形（選んだコマと動かせる先が出ている）
 *   ?gallery=game-you   … ゲーム画面：CPU戦・自分の番（コマを選んでいる）。見た目を撮るための止め絵
 *   ?gallery=game-cpu   … ゲーム画面：CPU戦・CPU の番
 *   ?gallery=game-setup … ゲーム画面：ソロ・最初の1個を取る前
 *   ?gallery=title      … タイトル画面（音の確認の窓なし）
 *   ?gallery=tutorial   … チュートリアルの画面（実際に進められる）
 *   ?gallery=over-solo  … 結果の窓（ソロ）
 *   ?gallery=over-vs    … 結果の窓（CPU戦・CPU の勝ち）
 *   ?gallery=rules      … ルールの窓
 *   ?gallery=feedback   … ご意見の窓（送信はしないこと）
 *   ?gallery=audio      … はじめの音の確認の窓（この端末で「次回から表示しない」にしていないとき）
 * 後ろに &still を付けると、出てくる動きを飛ばして最後の形をすぐに描く（tools/shoot で撮るとき用）。
 */

if (new URLSearchParams(window.location.search).has('still')) {
    MotionGlobalConfig.skipAnimations = true;
}

// 対局の途中の形：14（青）を選んでいて、12 と 0 へ動かせる
const MID_BOARD = [
    null, 'GREEN', 'WHITE', 'RED', null, 'YELLOW', 'BLUE', 'RED', 'GREEN', 'WHITE',
    'YELLOW', 'WHITE', null, 'GREEN', 'BLUE',
];

const Frame = ({ children, turn = 'turn-ice' }) => (
    <div className={`app-container ${turn}`}>
        <Scene />
        <div
            style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                height: '100%',
                maxWidth: 520,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {children}
        </div>
    </div>
);

const PlayableBoard = () => {
    const game = useGameLogic('SOLO');
    return (
        <Frame>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: 0 }}>
                {game.phase}／SCORE {game.scores.p1}／{game.lastActionMessage}
            </p>
            <div style={{ flex: 1, minHeight: 0 }}>
                <GameBoard
                    board={game.board}
                    onSpotClick={game.handleSpotClick}
                    selectedSpot={game.selectedSpot}
                    validMoves={game.validMoves}
                />
            </div>
            <button type="button" onClick={() => game.resetGame()} style={{ color: 'var(--muted)' }}>
                RESET
            </button>
        </Frame>
    );
};

const MidBoard = () => {
    const [turn, setTurn] = useState('turn-ice');
    return (
        <Frame turn={turn}>
            <div style={{ flex: 1, minHeight: 0 }}>
                <GameBoard
                    board={MID_BOARD}
                    onSpotClick={() => {}}
                    selectedSpot={14}
                    validMoves={[
                        { start: 14, end: 12, captured: [13] },
                        { start: 14, end: 0, captured: [9, 5, 2] },
                    ]}
                    highlightSpots={[]}
                />
            </div>
            <button
                type="button"
                onClick={() => setTurn(turn === 'turn-ice' ? 'turn-ember' : 'turn-ice')}
                style={{ color: 'var(--muted)' }}
            >
                手番の色を切り替える
            </button>
        </Frame>
    );
};

// ---- 画面まるごとの止め絵（操作は何も起きない） ----
const noop = () => {};
const formatTime = (seconds) =>
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// 配ったばかりの並び（各色3個ずつ）
const FULL_BOARD = [
    'WHITE',
    'BLUE', 'GREEN',
    'YELLOW', 'RED', 'BLUE',
    'RED', 'GREEN', 'WHITE', 'YELLOW',
    'GREEN', 'YELLOW', 'WHITE', 'BLUE', 'RED',
];

// 取ったコマの記録（スコアの下の小さな玉に使う）
const MID_HISTORY = [
    { player: 1, capturedColor: 'BLUE' },
    { player: 2, capturedColor: 'YELLOW' },
    { player: 1, capturedColor: 'RED' },
    { player: 1, capturedColor: 'WHITE' },
    { player: 2, capturedColor: 'GREEN' },
    { player: 2, capturedColor: 'BLUE' },
];

const Screen = ({ turnClass = 'turn-ice', children }) => {
    // 立体の盤（3D）のふちの色も、手番の色に合わせる（App と同じ）
    useEffect(() => {
        stageStore.setTone(turnClass === 'turn-ember' ? 'ember' : 'ice');
    }, [turnClass]);
    return (
        <div className={`app-container ${turnClass}`}>
            <Scene />
            <div className="relative z-[1] w-full h-full overflow-hidden">
                <div className="absolute inset-0">{children}</div>
            </div>
        </div>
    );
};

const gameProps = {
    gameMode: 'CPU_NORMAL',
    phase: 'PLAYING',
    turn: 1,
    scores: { p1: 10, p2: 9 },
    board: MID_BOARD,
    selectedSpot: null,
    validMoves: [],
    lastActionMessage: '',
    gameOverReason: '',
    elapsedTime: 83,
    showTrypas: false,
    isReplaying: false,
    replayStep: 0,
    replayScores: { p1: 0, p2: 0 },
    replayTurn: 1,
    moveHistory: MID_HISTORY,
    isBoardOverview: false,
    isMuted: false,
    showRules: false,
    formatTime,
    getGameHint: () => null,
    onSpotClick: noop,
    onBackToTitle: noop,
    onReset: noop,
    onOpenRules: noop,
    onCloseRules: noop,
    onToggleAudio: noop,
    onCloseOverview: noop,
    onPrevReplay: noop,
    onStopReplay: noop,
    onNextReplay: noop,
};

const GameYou = () => (
    <Screen turnClass="turn-ice">
        <GameScreen
            {...gameProps}
            selectedSpot={14}
            validMoves={[
                { start: 14, end: 12, captured: [13] },
                { start: 14, end: 0, captured: [9, 5, 2] },
            ]}
            lastActionMessage="CPU が 黄 を取りました"
        />
    </Screen>
);

const GameCpu = () => (
    <Screen turnClass="turn-ember">
        <GameScreen {...gameProps} turn={2} lastActionMessage="あなたが 白 を取りました" />
    </Screen>
);

const GameSetup = () => (
    <Screen turnClass="turn-ice">
        <GameScreen
            {...gameProps}
            gameMode="SOLO"
            phase="REMOVING"
            scores={{ p1: 0, p2: 0 }}
            board={FULL_BOARD}
            moveHistory={[]}
            elapsedTime={0}
        />
    </Screen>
);

const Title = () => (
    <Screen>
        <TitleScreen onStart={noop} onToggleAudio={noop} isMuted={false} />
    </Screen>
);

const Tutorial = () => {
    const tutorial = useTutorial();
    const { startTutorial } = tutorial;
    useEffect(() => {
        startTutorial();
        // 開いたときに1回だけ始める
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (
        <Screen>
            <TutorialScreen tutorial={tutorial} onBackToTitle={noop} onStartGame={noop} />
        </Screen>
    );
};

const overProps = {
    phase: 'GAME_OVER',
    isReplaying: false,
    isBoardOverview: false,
    setIsBoardOverview: noop,
    elapsedTime: 196,
    moveHistory: MID_HISTORY,
    formatTime,
    resetGame: noop,
    startReplay: noop,
    handleBackToTitle: noop,
};

const OverSolo = () => (
    <Screen>
        <GameScreen {...gameProps} gameMode="SOLO" phase="GAME_OVER" scores={{ p1: 27, p2: 0 }} gameOverReason="これ以上動かせるコマがありません" />
        <GameOverModal {...overProps} gameMode="SOLO" scores={{ p1: 27, p2: 0 }} winner={1} gameOverReason="これ以上動かせるコマがありません" />
    </Screen>
);

const OverVs = () => (
    <Screen turnClass="turn-ember">
        <GameScreen {...gameProps} phase="GAME_OVER" turn={2} scores={{ p1: 0, p2: 23 }} gameOverReason="YOUが詰まり、CPUの勝ち！" />
        <GameOverModal {...overProps} gameMode="CPU_NORMAL" scores={{ p1: 0, p2: 23 }} winner={2} gameOverReason="YOUが詰まり、CPUの勝ち！" />
    </Screen>
);

const Rules = () => (
    <Screen>
        <TitleScreen onStart={noop} onToggleAudio={noop} isMuted={false} />
        <RulesModal open onClose={noop} />
    </Screen>
);

const Feedback = () => (
    <Screen>
        <TitleScreen onStart={noop} onToggleAudio={noop} isMuted={false} />
        <FeedbackModal isOpen onClose={noop} />
    </Screen>
);

const Audio = () => (
    <Screen>
        <TitleScreen onStart={noop} onToggleAudio={noop} isMuted={false} />
        <InitialAudioModal onComplete={noop} onEnableAudio={noop} />
    </Screen>
);

const PAGES = {
    board: PlayableBoard,
    'board-mid': MidBoard,
    'game-you': GameYou,
    'game-cpu': GameCpu,
    'game-setup': GameSetup,
    title: Title,
    tutorial: Tutorial,
    'over-solo': OverSolo,
    'over-vs': OverVs,
    rules: Rules,
    feedback: Feedback,
    audio: Audio,
};

const Gallery = ({ name }) => {
    const Page = PAGES[name];
    return (
        <MotionConfig reducedMotion="user">
            {Page ? <Page /> : <p style={{ padding: 16 }}>?gallery= に使える名前：{Object.keys(PAGES).join('、')}</p>}
        </MotionConfig>
    );
};

export default Gallery;
