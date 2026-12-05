import GameBoard from './GameBoard';
import BoardReflection from './board/BoardReflection';
import { BOARD_ASPECT } from './board/projection';
import Legend from './Legend';
import { ScoreCorner } from './ScoreBoard';
import TutorialGuide from './TutorialGuide';
import Button from './ui/Button';
import Pill from './ui/Pill';
import Logo from './ui/Logo';
import '../styles/game.css';

/**
 * チュートリアルの画面。見た目だけを受け持ち、進み具合と操作は App（useTutorial）から受け取る。
 */
const TutorialScreen = ({ tutorial, onBackToTitle, onStartGame }) => {
    const step = tutorial.currentStepData;

    return (
        <div className="screen">
            <header className="hud">
                <Logo width="clamp(92px, 28vw, 132px)" />
                <Pill>TUTORIAL</Pill>
            </header>

            <TutorialGuide
                stepData={step}
                currentStep={tutorial.tutorialStep}
                totalSteps={tutorial.totalSteps}
                score={tutorial.score}
                onAdvance={tutorial.advanceGuide}
            />

            <div className="tutorial-actions">
                <Button icon="arrowLeft" iconSize={16} onClick={onBackToTitle}>
                    TOPに戻る
                </Button>
                {/* 進めているあいだは、案内のカードが主役。最後の段（クリア）で、このボタンを目立たせる */}
                <Button
                    variant={step?.type === 'COMPLETE' ? 'solid' : 'default'}
                    icon="play"
                    iconSize={14}
                    onClick={onStartGame}
                >
                    ゲームを始める
                </Button>
            </div>

            {/* 盤（左上の空いた角にスコア）と、床の映り込み */}
            <div className="table" style={{ '--board-aspect': BOARD_ASPECT }}>
                <div className="stage">
                    <GameBoard
                        board={tutorial.board}
                        onSpotClick={tutorial.handleTutorialSpotClick}
                        selectedSpot={tutorial.selectedSpot}
                        validMoves={step?.type === 'MOVE_TO' ? [{ end: step.targetSpot }] : []}
                        highlightSpots={step?.highlightSpots || []}
                        showGuideNumbers
                    >
                        <ScoreCorner side="left" label="SCORE" score={tutorial.score} isActive tone="ice" />
                    </GameBoard>
                </div>

                <BoardReflection board={tutorial.board} />
            </div>

            <div className="console">
                <div className="strip strip--center tp-cut">
                    <Legend />
                </div>
            </div>
        </div>
    );
};

export default TutorialScreen;
