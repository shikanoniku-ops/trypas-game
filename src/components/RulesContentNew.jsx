import { PIECE_SCORES } from '../constants/colors';
import Piece from './Piece';
import Icon from './ui/Icon';
import Logo from './ui/Logo';
import '../styles/ui.css';
import '../styles/rules.css';

// コマの点数の表の並び（点数の高い順）。点数そのものは PIECE_SCORES から出す
const POINT_ROWS = [
    { color: 'WHITE', name: '白' },
    { color: 'BLUE', name: '青' },
    { color: 'GREEN', name: '緑' },
    { color: 'YELLOW', name: '黄' },
    { color: 'RED', name: '赤' },
];

/** 負けの印（どくろ）。Icon.jsx の一覧に無いので、同じ線の太さでここに描く */
const SkullIcon = ({ size = 18 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
    >
        <path d="M12 3.5a7.5 7.5 0 0 0-7.5 7.5c0 2.5 1.2 4.5 3 5.8V19a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2.2c1.8-1.3 3-3.3 3-5.8A7.5 7.5 0 0 0 12 3.5z" />
        <circle cx="9" cy="11.5" r="1.5" />
        <circle cx="15" cy="11.5" r="1.5" />
        <path d="M10.5 20v-2.5M13.5 20v-2.5" />
    </svg>
);

// はじめに読むまとめ（見本の「遊び方」）：点数の帯と、01〜04 の枠
const QUICK_ORDER = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE'];
const QUICK_NAME = { RED: '赤', YELLOW: '黄', GREEN: '緑', BLUE: '青', WHITE: '白' };

const RulesQuick = () => (
    <section className="rules-quick" aria-label="遊び方のまとめ">
        <div className="rules-quick__points tp-cut">
            <h3 className="rules-quick__caption">数字がそのまま点数</h3>
            <ul className="rules-quick__row" aria-label={QUICK_ORDER.map((c) => `${QUICK_NAME[c]}${PIECE_SCORES[c]}点`).join('、')}>
                {QUICK_ORDER.map((color) => (
                    <li key={color} className="rules-quick__piece">
                        <Piece color={color} />
                    </li>
                ))}
            </ul>
        </div>

        <div className="rules-quick__card tp-cut">
            <h4 className="rules-quick__title"><span className="rules-quick__no">01</span>最初の1個</h4>
            <p className="rules-quick__text">赤以外のコマを取る</p>
        </div>

        <div className="rules-quick__card tp-cut">
            <h4 className="rules-quick__title"><span className="rules-quick__no">02</span>ジャンプする</h4>
            <ul className="rules-quick__list">
                <li>直線に1〜3個を飛び越え、<span className="rules-nb">空いた穴へ</span></li>
                <li>着地の手前の1個を取る</li>
            </ul>
            <div className="rules-quick__diagram" aria-hidden="true">
                <span className="rules-quick__piece"><Piece color="BLUE" /></span>
                <span className="rules-quick__piece"><Piece color="GREEN" /></span>
                <span className="rules-quick__hole" />
                <svg className="rules-quick__arrow" viewBox="0 0 200 40" preserveAspectRatio="none">
                    <path d="M18,32 Q100,-6 176,26" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                    <path d="M166,17 L180,28 L163,31" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </div>
        </div>

        <div className="rules-quick__card tp-cut">
            <h4 className="rules-quick__title"><span className="rules-quick__no">03</span>赤がカギ</h4>
            <ul className="rules-quick__list">
                <li>赤を取ると、もう一度</li>
                <li><span className="rules-nb">最後の一手で</span><span className="rules-nb">赤を取ると負け</span></li>
            </ul>
        </div>

        <div className="rules-quick__card tp-cut">
            <h4 className="rules-quick__title"><span className="rules-quick__no">04</span>勝ち負け</h4>
            <ul className="rules-quick__list">
                <li><span className="rules-nb">動かせるコマが</span><span className="rules-nb">なくなったら終わり</span></li>
                <li><span className="rules-nb">最後の一手を</span><span className="rules-nb">打った人の勝ち</span></li>
            </ul>
        </div>

        <p className="rules-quick__more">くわしいルール</p>
    </section>
);

/**
 * ルールブックの中身（ルールの窓 RulesModal の中に置く。タイトル画面とゲーム中で同じもの）。
 * 文言と節の順番は、デザイン刷新の前のまま保つ。2026-12-18 の陶器の版で、先頭に見本のまとめ（RulesQuick）を足した。
 * サイバーパンク3D版（2026-12-23）は、見た目（rules.css）だけを着せ替えた。文言・並び・読み上げは陶器の版と同じ。
 * 高さとスクロールは窓の側が持つ。ここは、幅に合わせて伸び縮みする読みもの。
 *   ・点数は PIECE_SCORES から出す（直書きにしない）
 *   ・絵文字は使わず、Icon と小さな SVG を使う
 *   ・rules-nb は文節のまとまり（狭い幅でも、語の途中で行が折れないようにする）。
 *     文節の切れ目で折り返す決まり（word-break: auto-phrase）が効かないブラウザでも、1文字だけ次の行に落ちない。
 *     本文の行（段落・箇条書き・説明の行。見出しとラベルは別）のうち、いちばん狭い幅（320px）で右の余裕が 12px に満たないものは、
 *     1行に収まっていても包む（字幅が少し広く出ると最後の1文字が落ちるため）
 */
const RulesContentNew = () => {
    return (
        <div className="rules-book">
            {/* はじめに読むまとめ（点数の帯と、01〜04 の枠） */}
            <RulesQuick />

            {/* ロゴと概要 */}
            <section className="rules-intro">
                <Logo width="clamp(140px, 48%, 190px)" className="rules-intro__logo" />
                <h3 className="rules-intro__title">
                    <Icon name="globe" size={18} className="rules-intro__icon" />
                    <span>
                        <span className="rules-nb">ドクターQが発明した</span>
                        <span className="rules-nb">世界初の盤上ゲーム</span>
                    </span>
                </h3>
                <p>
                    <span className="rules-nb"><strong className="rules-brand">TRYPAS</strong>（トライパス）は、</span>
                    <span className="rules-nb">年齢や経験を問わず、</span>
                    <span className="rules-nb">誰もが対等に楽しめる</span>
                    <span className="rules-nb">戦略ボードゲームです。</span>
                </p>
                <div className="rules-card rules-gist tp-cut">
                    <p>
                        ルールは超シンプル！<br />
                        <span className="rules-nb">5色・合計15個の</span>
                        <span className="rules-nb">コマを取り合い、</span><br />
                        <span className="rules-nb"><strong className="rules-key">次に動かせる場所が</strong></span>
                        <span className="rules-nb"><strong className="rules-key">なくなった方が負け</strong>です。</span>
                    </p>
                </div>
            </section>

            {/* 対戦の流れ */}
            <section className="rules-sec">
                <header className="rules-head">
                    <Icon name="play" size={16} className="rules-head__icon" />
                    <h3 className="rules-head__title">対戦の流れ</h3>
                    <span className="rules-head__rule" aria-hidden="true" />
                </header>

                <ol className="rules-steps">
                    {/* Step 1 */}
                    <li className="rules-steps__item">
                        <div className="rules-card rules-step tp-cut">
                            <div className="rules-step__head">
                                <div className="rules-step__no">
                                    <span className="tp-label rules-step__label">STEP</span>
                                    <span className="rules-step__num">01</span>
                                </div>
                                <h4 className="rules-step__title">最初の1手</h4>
                            </div>
                            <div className="rules-stack">
                                <p>
                                    <span className="rules-nb">盤上から</span>
                                    <span className="rules-em rules-nb">好きなコマを1個</span>
                                    <span className="rules-nb">取って</span>
                                    <span className="rules-nb">自分の得点にします。</span>
                                </p>
                                <p className="rules-note rules-note--warn">
                                    <Icon name="warn" size={14} className="rules-note__icon" />
                                    <span>
                                        <span className="rules-nb">最初に「赤コマ」は</span>
                                        <span className="rules-nb">取れません！</span>
                                    </span>
                                </p>
                            </div>
                        </div>
                    </li>

                    {/* Step 2 */}
                    <li className="rules-steps__item">
                        <div className="rules-card rules-step tp-cut">
                            <div className="rules-step__head">
                                <div className="rules-step__no">
                                    <span className="tp-label rules-step__label">STEP</span>
                                    <span className="rules-step__num">02</span>
                                </div>
                                <h4 className="rules-step__title">コマの移動</h4>
                            </div>
                            <p>
                                条件を満たしてジャンプ！<br />
                                <span className="rules-nb">飛び越えたコマを</span>
                                <span className="rules-nb">GETします。</span>
                            </p>
                            <ul className="rules-list rules-list--fine">
                                <li><strong className="rules-em">直線方向</strong>（横・斜め）に動く</li>
                                <li>間のコマを <strong className="rules-em">1～3個</strong> 飛び越える</li>
                                <li>必ず <strong className="rules-em">空いている穴</strong> に着地する</li>
                                <li><span className="rules-nb"><strong className="rules-em">着地した手前</strong>のコマが</span><span className="rules-nb">得点になる</span></li>
                            </ul>
                        </div>
                    </li>

                    {/* Step 3 */}
                    <li className="rules-steps__item">
                        <div className="rules-card rules-step tp-cut">
                            <div className="rules-step__head">
                                <div className="rules-step__no">
                                    <span className="tp-label rules-step__label">STEP</span>
                                    <span className="rules-step__num">03</span>
                                </div>
                                <h4 className="rules-step__title">勝敗の決着</h4>
                            </div>
                            <div className="rules-stack">
                                <p>
                                    交互に繰り返して...<br />
                                    <span className="rules-nb"><strong className="rules-key">動かせるコマが</strong></span>
                                    <span className="rules-nb"><strong className="rules-key">なくなった時点</strong>で</span>
                                    <span className="rules-nb">ゲーム終了！</span>
                                </p>
                                <p className="rules-note rules-note--ice">
                                    <span>
                                        <span className="rules-nb">★最後の一手を</span>
                                        <span className="rules-nb">打った人の勝利です</span>
                                    </span>
                                </p>
                            </div>
                        </div>
                    </li>
                </ol>

                {/* スコア表示のルール */}
                <div className="rules-card rules-score tp-cut">
                    <h4 className="rules-score__title">
                        <Icon name="chart" size={16} className="rules-score__icon" />
                        <span>スコア表示</span>
                    </h4>
                    <dl className="rules-score__rows">
                        {/* 勝者 */}
                        <div className="rules-score__row">
                            <dt className="tp-label tp-cut rules-tag rules-tag--win">WINNER</dt>
                            <dd className="rules-score__text">
                                <span className="rules-nb">獲得スコアを</span>
                                <span className="rules-nb"><span className="rules-em">そのまま</span>表示</span>
                            </dd>
                        </div>
                        {/* 敗者 */}
                        <div className="rules-score__row">
                            <dt className="tp-label tp-cut rules-tag">LOSER</dt>
                            {/* 「スコアは」のあとの半角の空きは、まとまりの外に置く（そこで折り返したとき、行の終わりに空きが残らない） */}
                            <dd className="rules-score__text">
                                <span className="rules-nb">スコアは</span>{' '}
                                <span className="rules-nb"><strong className="rules-em">0点</strong> になる</span>
                            </dd>
                        </div>
                    </dl>
                </div>
            </section>

            {/* コマの点数の表 */}
            <section className="rules-sec">
                <header className="rules-head">
                    <Icon name="star" size={16} className="rules-head__icon" />
                    <h3 className="rules-head__title">コマの点数</h3>
                    <span className="rules-head__rule" aria-hidden="true" />
                </header>

                <table className="rules-points">
                    <tbody>
                        {POINT_ROWS.map(({ color, name }) => (
                            <tr key={color} className="rules-points__row">
                                <th scope="row" className="rules-points__head">
                                    <span className="rules-points__label">
                                        <span className="rules-points__piece">
                                            <Piece color={color} />
                                        </span>
                                        <span className="rules-points__name">{name}</span>
                                    </span>
                                </th>
                                <td className="rules-points__score">
                                    <span className="rules-points__num">{PIECE_SCORES[color]}</span>
                                    <span className="rules-points__unit">pts</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            {/* 赤コマの特殊ルール（大事な決まり。桃色のふちで囲む） */}
            <section className="rules-red tp-cut">
                <header className="rules-red__head">
                    <span className="rules-red__piece">
                        <Piece color="RED" />
                    </span>
                    <h3 className="rules-head__title">赤コマの特殊ルール</h3>
                </header>

                <div className="rules-red__body">
                    {/* トライパス宣言 */}
                    <div className="rules-call">
                        <p className="rules-call__lead">
                            対戦中に<span className="rules-em">赤コマ</span>を取ったら...
                        </p>
                        <p className="rules-call__shout">TRYPAS!</p>
                        <p className="rules-call__again">
                            赤コマを<span className="rules-gold">もう一回プレイ</span>
                        </p>
                    </div>

                    {/* Rule 01 */}
                    <div className="rules-card rules-rule tp-cut">
                        <span className="rules-rule__icon">
                            <Icon name="ban" size={18} />
                        </span>
                        <div className="rules-rule__body">
                            <span className="tp-label">Rule 01</span>
                            <p className="rules-rule__text">
                                <span className="rules-nb">最初は赤コマを</span>
                                <span className="rules-nb">取れない</span>
                            </p>
                        </div>
                    </div>

                    {/* Rule 02 */}
                    <div className="rules-card rules-rule tp-cut">
                        <span className="rules-rule__icon">
                            <SkullIcon size={18} />
                        </span>
                        <div className="rules-rule__body">
                            <span className="tp-label">Rule 02</span>
                            <p className="rules-rule__text">
                                <span className="rules-nb">最後の一手で</span>
                                <span className="rules-nb">赤を取ると<span className="rules-lose">負け</span></span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* モード別のルール */}
            <section className="rules-modes">
                {/* 対戦モード */}
                <div className="rules-sec">
                    <header className="rules-head">
                        <Icon name="versus" size={16} className="rules-head__icon" />
                        <h3 className="rules-head__title">対戦モード</h3>
                        <p className="tp-label rules-head__label">VERSUS MODE</p>
                        <span className="rules-head__rule" aria-hidden="true" />
                    </header>

                    <div className="rules-conds">
                        <div className="rules-card rules-cond tp-cut">
                            <h4 className="rules-cond__title rules-cond__title--win">
                                <Icon name="trophy" size={15} />
                                <span>勝利条件</span>
                            </h4>
                            <ul className="rules-list">
                                <li><span className="rules-nb">相手を「手詰まり」に</span><span className="rules-nb">させる</span></li>
                            </ul>
                        </div>
                        <div className="rules-card rules-cond tp-cut">
                            <h4 className="rules-cond__title">
                                <SkullIcon size={15} />
                                <span>敗北条件</span>
                            </h4>
                            <ul className="rules-list">
                                <li><span className="rules-nb">自分の番で</span><span className="rules-nb">動かせる場所がない</span></li>
                                <li><span className="rules-em">最後の一手</span>で赤コマを取る</li>
                                <li className="rules-list__note">※負け＝０点となる</li>
                            </ul>
                        </div>
                    </div>

                    <p className="rules-final">完全決着（引き分けなし）</p>
                </div>

                {/* ソロプレイ */}
                <div className="rules-sec">
                    <header className="rules-head">
                        <Icon name="user" size={16} className="rules-head__icon" />
                        <h3 className="rules-head__title">ソロプレイ</h3>
                        <p className="tp-label rules-head__label">SOLO TRAINING</p>
                        <span className="rules-head__rule" aria-hidden="true" />
                    </header>

                    <div className="rules-stack">
                        <p>
                            <span className="rules-nb">ひとりでじっくり</span>
                            <span className="rules-nb">練習できるモード。</span>
                            <span className="rules-nb">獲得したコマの点数が</span>
                            <span className="rules-nb">そのまま</span>
                            <span className="rules-nb">スコアになります。</span>
                        </p>
                        <p className="rules-note rules-note--warn">
                            <span>
                                <span className="rules-nb">※赤コマを最後に取った</span>
                                <span className="rules-nb">場合は0点になります</span>
                            </span>
                        </p>
                    </div>

                    <div className="rules-card rules-goal tp-cut">
                        <p className="tp-label rules-goal__label">High Score Goal</p>
                        <p className="rules-goal__score">
                            44<span className="rules-goal__unit">pts</span>
                        </p>
                        <p className="rules-goal__mission">
                            <span className="tp-label rules-goal__tag">MISSION:</span>
                            赤コマ1個だけを残して終了
                        </p>
                    </div>
                </div>
            </section>

            {/* クレジット */}
            <p className="rules-credit">GAME DESIGN by Dr. Q</p>
        </div>
    );
};

export default RulesContentNew;
