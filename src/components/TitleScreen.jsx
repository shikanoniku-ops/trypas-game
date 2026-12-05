import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import GameBoard from './GameBoard';
import BoardReflection from './board/BoardReflection';
import { BOARD_ASPECT } from './board/projection';
import RulesModal from './RulesModal';
import FeedbackModal from './FeedbackModal';
import Button from './ui/Button';
import Pill from './ui/Pill';
import Logo from './ui/Logo';
import Icon from './ui/Icon';
import PresenceDiv from './ui/PresenceDiv';
import packageJson from '../../package.json';
import '../styles/game.css';
import '../styles/title.css';

// タイトルに飾る盤（押せない飾り。各色3個ずつの、決まった並び）
const HERO_BOARD = [
    'WHITE',
    'BLUE', 'GREEN',
    'YELLOW', 'RED', 'BLUE',
    'RED', 'GREEN', 'WHITE', 'YELLOW',
    'GREEN', 'YELLOW', 'WHITE', 'BLUE', 'RED',
];
const NO_MOVES = [];
const noop = () => {};

// CPU の強さ（pips は強さのしるしの数）
const CPU_LEVELS = [
    { level: 'EASY', sub: 'かんたん', mode: 'CPU_EASY', pips: 1 },
    { level: 'NORMAL', sub: 'ふつう', mode: 'CPU_NORMAL', pips: 2 },
    { level: 'HARD', sub: 'むずかしい', mode: 'CPU_HARD', pips: 3 },
];

// メニューの入れ替わり（main ⇔ vs ⇔ solo）
const paneMotion = {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: { duration: 0.26, ease: [0.2, 0.7, 0.2, 1] },
};

/** メニューの1行（左に印、英字の名前と日本語のひとこと、右に矢印） */
const MenuItem = ({ icon, label, caption, lead = false, onClick }) => (
    <button type="button" className={`title-item tp-cut ${lead ? 'title-item--lead' : ''}`.trim()} onClick={onClick}>
        <span className="title-item__icon" aria-hidden="true">
            <Icon name={icon} size={18} />
        </span>
        <span className="title-item__text">
            <span className="title-item__label">{label}</span>
            <span className="title-item__caption">{caption}</span>
        </span>
        <Icon name="chevronRight" size={18} className="title-item__go" />
    </button>
);

/** 下の階層の見出し（VS MODE・SOLO PLAY） */
const MenuHead = ({ title, subtitle }) => (
    <div className="title-head">
        <h2 className="title-head__title">{title}</h2>
        <p className="tp-label title-head__sub">{subtitle}</p>
    </div>
);

/**
 * タイトル画面。メニューは3つの状態を持つ：main（はじめ）／vs（対戦の相手を選ぶ）／solo（ひとりで遊ぶ）。
 * ゲームを始めるときは onStart(モード) を呼ぶ。
 */
const TitleScreen = ({ onStart, onToggleAudio, isMuted }) => {
    const [showRules, setShowRules] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [menuState, setMenuState] = useState('main');

    return (
        <div className="screen title">
            {/* 上：ひとことと、音のON/OFF */}
            <header className="title-top">
                <p className="tp-label title-top__tag">Abstract Strategy Game</p>
                <Button
                    icon={isMuted ? 'volumeOff' : 'volumeOn'}
                    onClick={onToggleAudio}
                    aria-label={isMuted ? '音楽をONにする' : '音楽をOFFにする'}
                    aria-pressed={!isMuted}
                />
            </header>

            {/* ロゴと版 */}
            <div className="title-brand">
                <h1 className="title-brand__logo">
                    <Logo width="min(62vw, 300px)" />
                </h1>
                <div className="title-brand__meta">
                    <Pill>Prototype</Pill>
                    <span className="tp-num title-brand__ver">v{packageJson.version}</span>
                </div>
            </div>

            {/* メニュー */}
            <div className="title-body">
                <AnimatePresence mode="wait" initial={false}>
                    {/* ===== はじめのメニュー ===== */}
                    {menuState === 'main' && (
                        <PresenceDiv key="main" className="title-pane" {...paneMotion}>
                            {/* 飾りの盤（押せない・読み上げない） */}
                            <div className="title-hero" style={{ '--board-aspect': BOARD_ASPECT }} aria-hidden="true" inert>
                                <div className="stage">
                                    <GameBoard board={HERO_BOARD} onSpotClick={noop} selectedSpot={null} validMoves={NO_MOVES}>
                                        <span className="title-hero__kana">トライパス</span>
                                    </GameBoard>
                                </div>
                                <BoardReflection board={HERO_BOARD} />
                            </div>

                            <nav className="title-menu" aria-label="メニュー">
                                <MenuItem icon="versus" label="VS MODE" caption="対戦する" lead onClick={() => setMenuState('vs')} />
                                <MenuItem icon="user" label="SOLO PLAY" caption="ひとりで遊ぶ" onClick={() => setMenuState('solo')} />
                                <MenuItem icon="book" label="HOW TO PLAY" caption="遊び方" onClick={() => setShowRules(true)} />
                            </nav>
                        </PresenceDiv>
                    )}

                    {/* ===== 対戦（相手を選ぶ） ===== */}
                    {menuState === 'vs' && (
                        <PresenceDiv key="vs" className="title-pane title-pane--sub" {...paneMotion}>
                            <MenuHead title="VS MODE" subtitle="Challenge Your Mind" />

                            <section className="title-group" aria-labelledby="title-vs-cpu">
                                <h3 id="title-vs-cpu" className="tp-label title-group__label">
                                    <span className="title-group__mark" aria-hidden="true" />
                                    VS CPU
                                </h3>
                                <div className="title-levels">
                                    {CPU_LEVELS.map((item) => (
                                        <button
                                            key={item.level}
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
                                            <span className="title-level__sub">{item.sub}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            <section className="title-group" aria-labelledby="title-vs-player">
                                <h3 id="title-vs-player" className="tp-label title-group__label">
                                    <span className="title-group__mark" aria-hidden="true" />
                                    VS PLAYER
                                </h3>
                                <MenuItem icon="users" label="2 PLAYERS" caption="同じ画面でふたり" onClick={() => onStart('LOCAL')} />
                            </section>

                            <Button variant="quiet" icon="arrowLeft" iconSize={16} block onClick={() => setMenuState('main')}>
                                BACK
                            </Button>
                        </PresenceDiv>
                    )}

                    {/* ===== ひとりで遊ぶ ===== */}
                    {menuState === 'solo' && (
                        <PresenceDiv key="solo" className="title-pane title-pane--sub" {...paneMotion}>
                            <MenuHead title="SOLO PLAY" subtitle="Train Your Mind" />

                            <nav className="title-menu" aria-label="ソロのメニュー">
                                <MenuItem icon="play" label="START GAME" caption="ゲームを始める" lead onClick={() => onStart('SOLO')} />
                                <MenuItem icon="route" label="TUTORIAL" caption="遊びながら覚える" onClick={() => onStart('TUTORIAL')} />
                                <Button variant="quiet" icon="arrowLeft" iconSize={16} block onClick={() => setMenuState('main')}>
                                    BACK
                                </Button>
                            </nav>
                        </PresenceDiv>
                    )}
                </AnimatePresence>
            </div>

            {/* 下：クレジットと、ご意見の窓口 */}
            <footer className="title-foot">
                <p className="tp-label title-foot__credit">
                    Game Design: <span>Dr. Q</span>
                </p>
                <Button size="sm" variant="quiet" icon="mail" iconSize={15} onClick={() => setShowFeedback(true)}>
                    Feedback
                </Button>
            </footer>

            {/* ルールのモーダル */}
            <RulesModal open={showRules} onClose={() => setShowRules(false)} />

            {/* フィードバックのモーダル */}
            <FeedbackModal isOpen={showFeedback} onClose={() => setShowFeedback(false)} />
        </div>
    );
};

export default TitleScreen;
