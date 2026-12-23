import GameBoard from './GameBoard';
import Logo from './ui/Logo';
import { useBoardGeometry, useStageReady } from '../stage/useStage';

// タイトルに飾る盤（押せない飾り。各色3個ずつの、決まった並び。見本 preview_menu と同じ）
const HERO_BOARD = [
    'WHITE',
    'BLUE', 'GREEN',
    'YELLOW', 'RED', 'BLUE',
    'RED', 'GREEN', 'WHITE', 'YELLOW',
    'BLUE', 'GREEN', 'WHITE', 'YELLOW', 'RED',
];
const NO_MOVES = [];
const noop = () => {};

/**
 * タイトルの主役：ロゴ・読み方・ひとこと・飾りの盤。
 *   3D   … ロゴ・三角の光・立てた盤は WebGL が描く。ここは、その絵がちょうど入る箱（縦長）を置き、
 *           ロゴの位置に読み上げ用の見出し（見えない）、ロゴの下の空きに読み方とひとことを重ねる。
 *   flat … WebGL が使えない機種。ロゴ（画像）・読み方・ひとこと・平面の盤を、上から順に並べる。
 * compact … 下の階層のメニュー（相手を選ぶ など）を出しているあいだ。ひとことを省いて、場所を空ける。
 */
const TitleHero = ({ compact = false }) => {
    const geo = useBoardGeometry('menu');
    const is3d = geo.is3d;
    const ready = useStageReady();
    const anchors = geo.anchors;

    const board = (
        <div className="title-hero__board" aria-hidden="true" inert>
            <GameBoard board={HERO_BOARD} onSpotClick={noop} selectedSpot={null} validMoves={NO_MOVES} view="menu" />
        </div>
    );

    if (!is3d) {
        return (
            <div className={`title-hero title-hero--flat ${compact ? 'is-compact' : ''}`.trim()}>
                <h1 className="title-hero__logo">
                    <Logo width="min(72vw, 300px)" />
                </h1>
                <p className="title-hero__kana">トライパス</p>
                <p className="title-hero__tagline">一手が、流れを変える。</p>
                {board}
            </div>
        );
    }

    return (
        <div className={`title-hero title-hero--3d ${compact ? 'is-compact' : ''}`.trim()}>
            <div className="title-hero__fit" style={{ '--board-aspect': geo.aspect }}>
                <div className="title-hero__box">
                    {/* ロゴの絵は WebGL が描く。ここは読み上げ用（同じ位置に、見えない見出しを置く）。
                        3D の絵が出るまで（読み込み中）は、同じ位置にロゴの画像を出しておく */}
                    <h1
                        className={`title-hero__logo ${ready ? '' : 'is-waiting'}`.trim()}
                        style={{
                            top: `${anchors.logo.top}%`,
                            left: `${anchors.logo.left}%`,
                            width: `${anchors.logo.right - anchors.logo.left}%`,
                            height: `${anchors.logo.bottom - anchors.logo.top}%`,
                        }}
                    >
                        {ready ? <span role="img" aria-label="TRYPAS" /> : <Logo width="100%" />}
                    </h1>
                    {/* ロゴの下から三角の光の上までの空きに、読み方とひとことを置く */}
                    <div
                        className="title-hero__words"
                        style={{ top: `${anchors.gap.top}%`, height: `${anchors.gap.bottom - anchors.gap.top}%` }}
                    >
                        <p className="title-hero__kana">トライパス</p>
                        <p className="title-hero__tagline">一手が、流れを変える。</p>
                    </div>
                    {board}
                </div>
            </div>
        </div>
    );
};

export default TitleHero;
