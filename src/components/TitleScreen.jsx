import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import TitleHero from './TitleHero';
import RulesModal from './RulesModal';
import FeedbackModal from './FeedbackModal';
import Button from './ui/Button';
import PresenceDiv from './ui/PresenceDiv';
import packageJson from '../../package.json';
import '../styles/game.css';
import '../styles/title.css';

// CPU の強さ（pips は強さのしるしの数）
const CPU_LEVELS = [
    { level: 'かんたん', mode: 'CPU_EASY', pips: 1 },
    { level: 'ふつう', mode: 'CPU_NORMAL', pips: 2 },
    { level: 'むずかしい', mode: 'CPU_HARD', pips: 3 },
];

// メニューの入れ替わり（main ⇔ vs ⇔ solo）
const paneMotion = {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.26, ease: [0.2, 0.7, 0.2, 1] },
};

/** 見出し（両脇に水色の短い線） */
const MenuHead = ({ title }) => (
    <h2 className="tp-heading title-head">{title}</h2>
);

/**
 * タイトル画面。メニューは3つの状態を持つ：main（はじめ）／vs（対戦の相手を選ぶ）／solo（ひとりで遊ぶ）。
 * ゲームを始めるときは onStart(モード) を呼ぶ。
 * 上の主役（ロゴ・盤）は、どの状態でも出したままにする（3D の絵の置き場になっているため）。
 * 下の階層では、主役が縮んで、メニューに高さを譲る。
 */
const TitleScreen = ({ onStart, onToggleAudio, isMuted }) => {
    const [showRules, setShowRules] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [menuState, setMenuState] = useState('main');

    return (
        <div className="screen title">
            {/* ロゴ・読み方・ひとこと・飾りの盤 */}
            <TitleHero compact={menuState !== 'main'} />

            {/* メニュー */}
            <div className={`title-body title-body--${menuState}`}>
                <AnimatePresence mode="wait" initial={false}>
                    {/* ===== はじめのメニュー ===== */}
                    {menuState === 'main' && (
                        <PresenceDiv key="main" className="title-pane" {...paneMotion}>
                            <nav className="title-menu" aria-label="メニュー">
                                <Button variant="primary" size="lg" block onClick={() => setMenuState('vs')}>
                                    対戦する
                                </Button>
                                <Button block className="title-menu__sub" onClick={() => setMenuState('solo')}>
                                    ひとりで遊ぶ
                                </Button>
                                <Button block className="title-menu__sub" onClick={() => setShowRules(true)}>
                                    遊び方
                                </Button>
                            </nav>
                        </PresenceDiv>
                    )}

                    {/* ===== 対戦（相手を選ぶ） ===== */}
                    {menuState === 'vs' && (
                        <PresenceDiv key="vs" className="title-pane title-pane--sub" {...paneMotion}>
                            <MenuHead title="対戦する" />

                            <section className="title-group tp-cut" aria-labelledby="title-vs-cpu">
                                <h3 id="title-vs-cpu" className="title-group__label">
                                    コンピューターと対戦
                                </h3>
                                <div className="title-levels">
                                    {CPU_LEVELS.map((item) => (
                                        <button
                                            key={item.mode}
                                            type="button"
                                            className="title-level tp-cut"
                                            onClick={() => onStart(item.mode)}
                                        >
                                            <span className="title-level__pips" aria-hidden="true">
                                                {[1, 2, 3].map((n) => (
                                                    <i key={n} className={n <= item.pips ? 'is-on' : ''} />
                                                ))}
                                            </span>
                                            <span className="title-level__name">{item.level}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            <section className="title-group tp-cut" aria-labelledby="title-vs-player">
                                <h3 id="title-vs-player" className="title-group__label">
                                    ふたりで対戦
                                </h3>
                                <Button variant="primary" block onClick={() => onStart('LOCAL')}>
                                    同じ画面でふたりで遊ぶ
                                </Button>
                            </section>

                            <Button variant="quiet" icon="arrowLeft" iconSize={16} block onClick={() => setMenuState('main')}>
                                もどる
                            </Button>
                        </PresenceDiv>
                    )}

                    {/* ===== ひとりで遊ぶ ===== */}
                    {menuState === 'solo' && (
                        <PresenceDiv key="solo" className="title-pane title-pane--sub" {...paneMotion}>
                            <MenuHead title="ひとりで遊ぶ" />

                            <nav className="title-menu" aria-label="ソロのメニュー">
                                <Button variant="primary" size="lg" block onClick={() => onStart('SOLO')}>
                                    ゲームを始める
                                </Button>
                                <Button block className="title-menu__sub" onClick={() => onStart('TUTORIAL')}>
                                    遊びながら覚える
                                </Button>
                                <Button variant="quiet" icon="arrowLeft" iconSize={16} block onClick={() => setMenuState('main')}>
                                    もどる
                                </Button>
                            </nav>
                        </PresenceDiv>
                    )}
                </AnimatePresence>
            </div>

            {/* 下：クレジット・版と、ご意見の窓口・音のON/OFF */}
            <footer className="title-foot">
                <p className="title-foot__credit">
                    Game Design: <span>Dr. Q</span>
                    <span className="title-foot__ver">v{packageJson.version}</span>
                </p>
                <div className="title-foot__actions">
                    <Button size="sm" variant="quiet" icon="mail" iconSize={15} onClick={() => setShowFeedback(true)}>
                        ご意見
                    </Button>
                    {/* 音のON/OFF（上に置くとロゴに重なるので、下の段に置く） */}
                    <Button
                        size="sm"
                        icon={isMuted ? 'volumeOff' : 'volumeOn'}
                        onClick={onToggleAudio}
                        aria-label={isMuted ? '音楽をONにする' : '音楽をOFFにする'}
                        aria-pressed={!isMuted}
                    />
                </div>
            </footer>

            {/* ルールのモーダル */}
            <RulesModal open={showRules} onClose={() => setShowRules(false)} closeLabel="遊んでみる" />

            {/* フィードバックのモーダル */}
            <FeedbackModal isOpen={showFeedback} onClose={() => setShowFeedback(false)} />
        </div>
    );
};

export default TitleScreen;
