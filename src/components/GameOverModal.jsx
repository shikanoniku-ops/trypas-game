import { motion, useIsPresent } from 'framer-motion';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Icon from './ui/Icon';
import Digits from './ui/Digits';
import '../styles/gameover.css';

/**
 * 結果の画面（終局のモーダル）。
 * 出す条件・ボタンの並び・押したときに呼ぶもの・文言は、デザインを作り替える前と同じ。
 * 足したのは1つだけ：終局の理由の1行（ゲーム画面の知らせと同じ文）を、窓の中にも出す。
 * 窓が開いているあいだは、奥の知らせが読みにくい（「なぜ0点なのか」「なぜ負けたのか」が窓だけでは分からない）ため。
 * 窓の枠と出入りの動きは Modal 部品に任せ、ここでは中身だけを組む。
 * サイバーパンク3D版で足したのは見た目のためのものだけ：ソロのスコアの枠（包み）と、勝った側の色を窓に伝えるクラス。
 */

// 外側を押しても Esc でも閉じない（元の作りと同じ。ボタンでだけ先へ進む）。
// Modal がキーの受け付けを毎回つなぎ直さないように、いつも同じ関数を渡す
const stayOpen = () => {};

// 主役（ソロ＝スコア／対戦＝勝者）が出てくるときの動き。窓そのものの出入りは Modal が受け持つ
const heroMotion = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.36, delay: 0.12, ease: [0.2, 0.7, 0.2, 1] },
};

/**
 * 対戦のスコア1人分。
 *   tone     … 'ice'（先手：YOU・P1）／'ember'（後手：CPU・P2）。ふちの細い線の色になる
 *   isWinner … 勝った側は明るくなり、冠の印が付く。負けた側は沈める
 */
const ScoreSide = ({ label, value, tone, isWinner }) => (
    <div
        className={['over-side', `over-side--${tone}`, 'tp-cut', isWinner ? 'is-winner' : '']
            .filter(Boolean)
            .join(' ')}
    >
        <span className="tp-label over-side__label">
            {label}
            {isWinner && <Icon name="crown" size={14} className="over-side__crown" />}
        </span>
        <span className="over-side__value">{value}</span>
    </div>
);

/**
 * 結果の中身（Modal の中に置く）。
 * Modal は閉じるときに 0.2〜0.3 秒かけて消える。元は押した瞬間に消えていたので、
 * 消えていくあいだにもう一度押されても、何も呼ばない（1回押したら1回だけ）。
 */
const OverPanel = ({
    gameMode,
    scores,
    winner,
    gameOverReason,
    elapsedTime,
    moveHistory,
    formatTime,
    setIsBoardOverview,
    resetGame,
    startReplay,
    handleBackToTitle,
}) => {
    const isPresent = useIsPresent();
    const whileShown = (action) => (event) => {
        if (isPresent) action(event);
    };

    const isSoloMode = gameMode === 'SOLO';
    const isCPUMode = gameMode.startsWith('CPU_');

    return (
        <div className="over-panel">
            {isSoloMode ? (
                /* ソロ：スコアが主役。その下に時間 */
                <div className="over-solo">
                    {/* スコアの枠（見た目のための包み。先手の色でふちが光る） */}
                    <div className="over-solo__plate tp-cut">
                        <span className="tp-label over-solo__label">SCORE</span>
                        <motion.span className="over-solo__value" {...heroMotion}>
                            {scores.p1}
                        </motion.span>
                    </div>
                    <div className="over-time">
                        <span className="tp-label">TIME</span>
                        <Digits className="over-time__value" value={formatTime(elapsedTime)} />
                    </div>
                    {gameOverReason && <p className="over-reason">{gameOverReason}</p>}
                </div>
            ) : (
                /* 対戦：勝者が主役。2人のスコア（負けた側の点は、ルールの側が 0 にして渡してくる）と、合計の時間 */
                <div className="over-vs">
                    <motion.div className="over-winner" {...heroMotion}>
                        <Icon name="trophy" size={28} strokeWidth={1.4} className="over-winner__mark" />
                        <p className="over-winner__line">
                            <span className="over-winner__lead">勝者: </span>
                            <span className={`over-winner__name over-winner__name--${winner === 1 ? 'ice' : 'ember'}`}>
                                {winner === 1 ? (isCPUMode ? 'YOU' : 'P1') : (isCPUMode ? 'CPU' : 'P2')}
                            </span>
                        </p>
                        {gameOverReason && <p className="over-reason">{gameOverReason}</p>}
                    </motion.div>

                    <div className="over-scores">
                        <ScoreSide label={isCPUMode ? 'YOU' : 'P1'} value={scores.p1} tone="ice" isWinner={winner === 1} />
                        <ScoreSide label={isCPUMode ? 'CPU' : 'P2'} value={scores.p2} tone="ember" isWinner={winner === 2} />
                    </div>

                    <div className="over-time">
                        <span className="tp-label">TOTAL TIME</span>
                        <Digits className="over-time__value" value={formatTime(elapsedTime)} />
                    </div>
                </div>
            )}

            <div className="over-actions">
                {/* 盤面の確認はソロだけ */}
                {isSoloMode && (
                    <Button icon="eye" block onClick={whileShown(() => setIsBoardOverview(true))}>
                        盤面を確認する
                    </Button>
                )}

                {/* 新しい盤で次へ（resetGame にイベントを渡さない。渡すと「同じ盤」扱いになる） */}
                <Button variant="solid" block onClick={whileShown(() => resetGame())}>
                    次のプレイ
                </Button>

                <Button icon="reset" block onClick={whileShown(() => resetGame(true))}>
                    同じ盤でプレイ
                </Button>

                {/* 手の記録があるときだけ */}
                {moveHistory && moveHistory.length > 0 && (
                    <Button icon="replay" block onClick={whileShown(startReplay)}>
                        リプレイを見る
                    </Button>
                )}

                <div className="over-actions__rule" aria-hidden="true" />

                {/* 盤を新しくしてから、タイトルへ */}
                <Button
                    variant="quiet"
                    block
                    onClick={whileShown(() => {
                        resetGame();
                        handleBackToTitle();
                    })}
                >
                    タイトルへ戻る
                </Button>
            </div>
        </div>
    );
};

/**
 * 呼ぶ側（App）から受け取るものは元のまま。getGameHint も渡されるが、元と同じくここでは使わない
 * （ヒントは、盤面の確認中にゲーム画面の側が出す）。
 */
function GameOverModal({
    phase,
    isReplaying,
    isBoardOverview,
    setIsBoardOverview,
    gameMode,
    scores,
    winner,
    gameOverReason,
    elapsedTime,
    moveHistory,
    formatTime,
    resetGame,
    startReplay,
    handleBackToTitle,
}) {
    // 出す条件（元と同じ）：終局していて、リプレイ中でも、盤面の確認中でもないとき
    const open = phase === 'GAME_OVER' && !isReplaying && !isBoardOverview;

    // 勝った側の色（窓のふちと中の光に使う）。ソロと先手の勝ちは水色、後手・CPU の勝ちは桃色。
    // 窓は body の直下に出るので、画面の側の手番の色は届かない。窓にクラスを付けて伝える（色は gameover.css）
    const tone = gameMode === 'SOLO' || winner === 1 ? 'ice' : 'ember';

    return (
        <Modal
            open={open}
            onClose={stayOpen}
            closeOnBackdrop={false}
            showClose={false}
            title={<span className="tp-label over-title">GAME OVER</span>}
            width="380px"
            className={`over-dialog over-dialog--${tone}`}
            bodyClassName="over-body"
        >
            <OverPanel
                gameMode={gameMode}
                scores={scores}
                winner={winner}
                gameOverReason={gameOverReason}
                elapsedTime={elapsedTime}
                moveHistory={moveHistory}
                formatTime={formatTime}
                setIsBoardOverview={setIsBoardOverview}
                resetGame={resetGame}
                startReplay={startReplay}
                handleBackToTitle={handleBackToTitle}
            />
        </Modal>
    );
}

export default GameOverModal;
