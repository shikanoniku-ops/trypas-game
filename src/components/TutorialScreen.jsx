import GameBoard from './GameBoard';
import { useBoardGeometry } from '../stage/useStage';
import Legend from './Legend';
import { ScoreCorner } from './ScoreBoard';
import TutorialGuide from './TutorialGuide';
import Button from './ui/Button';
import '../styles/game.css';

/**
 * チュートリアルの画面。見た目だけを受け持ち、進み具合と操作は App（useTutorial）から受け取る。
 */
const TutorialScreen = ({ tutorial, onBackToTitle, onStartGame }) => {
    const step = tutorial.currentStepData;
    const boardGeo = useBoardGeometry('game');

    return (
        <div className="screen">
            <header className="hud">
                <h2 className="tp-heading hud__title">遊びながら覚える</h2>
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
                    メニュー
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

            {/* 盤（左上の空いた角にスコア） */}
            <div className="table" style={{ '--board-aspect': boardGeo.aspect }}>
                <div className="stage">
                    <GameBoard
                        board={tutorial.board}
                        onSpotClick={tutorial.handleTutorialSpotClick}
                        selectedSpot={tutorial.selectedSpot}
                        validMoves={step?.type === 'MOVE_TO' ? [{ end: step.targetSpot }] : []}
                        highlightSpots={step?.highlightSpots || []}
                        showGuideNumbers
                    >
                        <ScoreCorner side="left" label="点数" score={tutorial.score} isActive tone="ice" />
                    </GameBoard>
                </div>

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
