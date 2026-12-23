import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useGameLogic } from './hooks/useGameLogic';
import { useBackgroundMusic } from './hooks/useBackgroundMusic';
import { useTutorial } from './hooks/useTutorial';
import Scene from './components/Scene';
import TitleScreen from './components/TitleScreen';
import GameScreen from './components/GameScreen';
import TutorialScreen from './components/TutorialScreen';
import InitialAudioModal from './components/InitialAudioModal';
import GameOverModal from './components/GameOverModal';
import PresenceDiv from './components/ui/PresenceDiv';
import { stageStore } from './stage/store';
import tryPasTheme from './assets/sounds/TRYPAS_Theme.mp3';
import packageJson from '../package.json';

console.log(`TRYPAS v${packageJson.version} LOADED`);

// 画面の切り替え（タイトル ⇔ ゲーム ⇔ チュートリアル）の動き。消えていく途中の画面は押せない（PresenceDiv）
const screenMotion = {
  initial: { opacity: 0, scale: 0.985 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.015 },
  transition: { duration: 0.32, ease: [0.2, 0.7, 0.2, 1] },
};

function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameMode, setGameMode] = useState('LOCAL');
  const [showRulesInGame, setShowRulesInGame] = useState(false);
  const [isBoardOverview, setIsBoardOverview] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [audioInitialized, setAudioInitialized] = useState(false);

  // Background Music (Single instance for continuous playback)
  const bgm = useBackgroundMusic(tryPasTheme, 0.3);

  // Initial Audio Setup

  // 1. Called immediately on user interaction (click) to unlock audio context in mobile browsers
  // MUST be synchronous to maintain user gesture context on mobile
  const handleEnableAudio = () => {
    setIsMuted(false);
    bgm.setVolume(0.3);
    // Call play() synchronously - don't await or use .then() here
    // The bgm.play() will handle retries internally if needed
    const playResult = bgm.play();
    if (playResult !== false) {
      console.log("Audio playback initiated from user gesture");
    }
  };

  // 2. Called after modal animation
  const handleAudioSetupComplete = (soundEnabled) => {
    if (!soundEnabled) {
      setIsMuted(true);
      bgm.setVolume(0);
    }
    setAudioInitialized(true);
  };

  const {
    board,
    turn,
    scores,
    phase,
    selectedSpot,
    validMoves,
    winner,
    lastActionMessage,
    handleSpotClick,
    resetGame,
    elapsedTime,
    moveHistory,
    isReplaying,
    replayStep,
    replayScores,
    replayTurn,
    startReplay,
    stopReplay,
    nextReplayStep,
    prevReplayStep,
    showTrypas,
    getGameHint,
    gameOverReason
  } = useGameLogic(gameMode);

  // Tutorial Mode
  const tutorial = useTutorial();

  const handleStartGame = (mode) => {
    // Trigger audio playback on user interaction (Chrome autoplay policy compliance)
    // Only play if audio is initialized and not muted
    if (audioInitialized && !isMuted) {
      bgm.play().catch(e => console.log("Audio play on game start failed:", e));
    }

    // Reset board overview state
    setIsBoardOverview(false);

    // Only reset if specifically requested, otherwise continue playing
    // bgm.reset(); // Removed to keep music playing seamlessly
    if (mode === 'TUTORIAL') {
      tutorial.startTutorial();
      setGameStarted(true);
      setGameMode('TUTORIAL');
    } else {
      setGameMode(mode);
      resetGame();
      setGameStarted(true);
    }
  };

  const handleBackToTitle = () => {
    if (tutorial.isTutorialMode) {
      tutorial.exitTutorial();
    }
    bgm.reset(); // Reset music when returning to title
    setGameStarted(false);
  };

  const isSoloMode = gameMode === 'SOLO';
  const isTutorialMode = gameMode === 'TUTORIAL' && tutorial.isTutorialMode;

  const toggleAudio = () => {
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    const newVolume = newMutedState ? 0 : 0.3;
    bgm.setVolume(newVolume);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 結果の窓を出してよい画面か。ゲームの画面にいるときだけ（タイトルやチュートリアルの上には出さない）。
  // 終局の直前にタイトルへ戻ったときや、盤面の確認中にタイトルへ戻ってチュートリアルを始めたときは、
  // 終局の状態（GAME_OVER）が残っているので、ここで止める。
  const isGameScreen = gameStarted && !isTutorialMode;

  // 画面全体の光の色：対戦で後手（CPU・P2）の番のときだけ、桃色にする
  const shownTurn = isReplaying ? replayTurn : turn;
  const isEmberTurn = gameStarted && !isTutorialMode && !isSoloMode && phase !== 'REMOVING' && shownTurn === 2;

  // 立体の盤（3D）のふちのネオンも、同じ手番の色にする
  useEffect(() => {
    stageStore.setTone(isEmberTurn ? 'ember' : 'ice');
  }, [isEmberTurn]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-container ${isEmberTurn ? 'turn-ember' : 'turn-ice'}`}>
        {/* 全画面で共通の、奥の空間 */}
        <Scene />

        {/* はじめの音の設定 */}
        <InitialAudioModal onComplete={handleAudioSetupComplete} onEnableAudio={handleEnableAudio} />

        <div className="relative z-[1] w-full h-full overflow-hidden">
          <AnimatePresence mode="wait">
            {!gameStarted ? (
              <PresenceDiv key="title" className="absolute inset-0" {...screenMotion}>
                <TitleScreen onStart={handleStartGame} onToggleAudio={toggleAudio} isMuted={isMuted} />
              </PresenceDiv>
            ) : isTutorialMode ? (
              /* ========== TUTORIAL MODE ========== */
              <PresenceDiv key="tutorial" className="absolute inset-0" {...screenMotion}>
                <TutorialScreen
                  tutorial={tutorial}
                  onBackToTitle={handleBackToTitle}
                  onStartGame={() => {
                    tutorial.exitTutorial();
                    setGameMode('SOLO');
                    resetGame();
                  }}
                />
              </PresenceDiv>
            ) : (
              /* ========== NORMAL GAME MODE ========== */
              <PresenceDiv key="game" className="absolute inset-0" {...screenMotion}>
                <GameScreen
                  gameMode={gameMode}
                  phase={phase}
                  turn={turn}
                  scores={scores}
                  board={board}
                  selectedSpot={selectedSpot}
                  validMoves={validMoves}
                  lastActionMessage={lastActionMessage}
                  gameOverReason={gameOverReason}
                  elapsedTime={elapsedTime}
                  showTrypas={showTrypas}
                  isReplaying={isReplaying}
                  replayStep={replayStep}
                  replayScores={replayScores}
                  replayTurn={replayTurn}
                  moveHistory={moveHistory}
                  isBoardOverview={isBoardOverview}
                  isMuted={isMuted}
                  showRules={showRulesInGame}
                  formatTime={formatTime}
                  getGameHint={getGameHint}
                  onSpotClick={handleSpotClick}
                  onBackToTitle={handleBackToTitle}
                  onReset={() => {
                    // 盤面の確認中に押されたときは、確認も終わらせる（残すと、次の終局で結果の窓が出ない）
                    setIsBoardOverview(false);
                    resetGame();
                  }}
                  onOpenRules={() => setShowRulesInGame(true)}
                  onCloseRules={() => setShowRulesInGame(false)}
                  onToggleAudio={toggleAudio}
                  onCloseOverview={() => setIsBoardOverview(false)}
                  onPrevReplay={prevReplayStep}
                  onStopReplay={stopReplay}
                  onNextReplay={nextReplayStep}
                />
              </PresenceDiv>
            )}
          </AnimatePresence>
        </div>

        {/* Game Over Modal */}
        <GameOverModal
          phase={isGameScreen ? phase : null}
          isReplaying={isReplaying}
          isBoardOverview={isBoardOverview}
          setIsBoardOverview={setIsBoardOverview}
          gameMode={gameMode}
          scores={scores}
          winner={winner}
          gameOverReason={gameOverReason}
          elapsedTime={elapsedTime}
          moveHistory={moveHistory}
          formatTime={formatTime}
          resetGame={resetGame}
          startReplay={startReplay}
          handleBackToTitle={handleBackToTitle}
          getGameHint={getGameHint}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
