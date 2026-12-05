import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import GameBoard from '../components/GameBoard';
import { useGameLogic } from '../hooks/useGameLogic';

/**
 * 開発のときだけ使う確認用のページ（?gallery=名前）。本番のビルドには入らない。
 *   ?gallery=board      … 盤だけ（ソロのルールで実際に動かせる）
 *   ?gallery=board-mid  … 対局の途中の形（選んだコマと動かせる先が出ている）
 */

// 対局の途中の形：14（青）を選んでいて、12 と 0 へ動かせる
const MID_BOARD = [
    null, 'GREEN', 'WHITE', 'RED', null, 'YELLOW', 'BLUE', 'RED', 'GREEN', 'WHITE',
    'YELLOW', 'WHITE', null, 'GREEN', 'BLUE',
];

const Frame = ({ children, turn = 'turn-ice' }) => (
    <div className={`app-container ${turn}`} style={{ background: 'var(--ink)' }}>
        <div style={{ width: '100%', height: '100%', maxWidth: 520, padding: 12, display: 'flex', flexDirection: 'column' }}>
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

const PAGES = {
    board: PlayableBoard,
    'board-mid': MidBoard,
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
