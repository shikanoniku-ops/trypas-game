import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Icon from './ui/Icon';
import '../styles/dialogs.css';

// Formspree のフォームID（https://formspree.io/ で取得したもの。送り先を変えるときは、ここを入れ替える）
const FORMSPREE_ID = 'mgvgparl';

// 種別（左から並べる順）
const CATEGORIES = ['不具合報告', '感想', 'その他'];

/**
 * フィードバックの窓。Formspree を使って、書いた内容をメールで送る。
 *   isOpen  … 出すかどうか
 *   onClose … 閉じる操作（✕・外側を押す・Esc キー）のときと、送信できてから2秒後に呼ぶ
 * 書きかけの内容と送信の状態は、窓を閉じても残る（タイトル画面を離れるまで）。
 */
const FeedbackModal = ({ isOpen, onClose }) => {
    const [formData, setFormData] = useState({
        name: '',
        category: '不具合報告',
        message: '',
    });
    const [status, setStatus] = useState('IDLE'); // IDLE, SUBMITTING, SUCCESS, ERROR

    // ラベルと入力欄、フォームと送信ボタンを結ぶための名前
    const uid = useId();
    const formId = `${uid}-form`;
    const typeId = `${uid}-type`;
    const nameId = `${uid}-name`;
    const messageId = `${uid}-message`;

    // 「送信完了」を見せたあとで窓を閉じるためのタイマー（待っているあいだだけ入っている）
    const doneTimer = useRef(null);
    // 種別の3つのボタン（矢印キーで選び替えたときに、選んだボタンへフォーカスを移す）
    const typeButtons = useRef([]);

    // 窓の部品（Modal）に渡す「閉じる」は、いつも同じ関数にしておく。
    // 呼ぶ側は描き直すたびに新しい関数を渡してくる。中では、そのときの最新の onClose を、受け取った引数のまま呼ぶ。
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);
    const handleClose = useCallback((...args) => {
        // 「送信完了」の表示中に自分で閉じたときは、待っていた「2秒後に閉じる」を取り消して、入力できる状態に戻す
        // （取り消さないと、すぐ開き直したときに、開いた窓が勝手に閉じる）
        if (doneTimer.current !== null) {
            clearTimeout(doneTimer.current);
            doneTimer.current = null;
            setStatus('IDLE');
        }
        onCloseRef.current(...args);
    }, []);

    // タイトル画面を離れたあとに、待っていたタイマーが動かないようにする
    useEffect(
        () => () => {
            if (doneTimer.current !== null) clearTimeout(doneTimer.current);
        },
        [],
    );

    const handleSubmit = async (e) => {
        e.preventDefault();

        setStatus('SUBMITTING');

        try {
            const response = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                setStatus('SUCCESS');
                setFormData({ name: '', category: '不具合報告', message: '' });
                // 「送信完了」を2秒見せてから、窓を閉じる
                doneTimer.current = setTimeout(() => {
                    doneTimer.current = null;
                    setStatus('IDLE');
                    onCloseRef.current();
                }, 2000);
            } else {
                setStatus('ERROR');
            }
        } catch (error) {
            console.error('Feedback error:', error);
            setStatus('ERROR');
        }
    };

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    // 種別は「3つのうち1つ」を選ぶ並び。キーボードでは、Tab で選ばれている1つに入り、矢印キーで選び替える
    const handleTypeKeyDown = (e, index) => {
        const step =
            e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (step === 0) return;
        e.preventDefault();
        const next = (index + step + CATEGORIES.length) % CATEGORIES.length;
        setFormData((prev) => ({ ...prev, category: CATEGORIES[next] }));
        typeButtons.current[next]?.focus();
    };

    // 日本語の変換中に押した Esc は「変換の取り消し」。窓を閉じる操作として Modal に届かないよう、ここで止める
    // （変換中のキーは keyCode が 229 になる。変換していないときの Esc は、そのまま Modal に届いて窓が閉じる）
    const handleKeyDown = (e) => {
        if (e.key === 'Escape' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
            e.stopPropagation();
        }
    };

    return (
        <Modal
            open={isOpen}
            onClose={handleClose}
            eyebrow="Feedback"
            title="フィードバック"
            className="feedback-dialog"
            footer={
                // 送信できたあとは、下の段（注記・送信ボタン）ごと出さない
                status === 'SUCCESS' ? null : (
                    <>
                        {/* 文言：「送信された内容は info@shokuba-lab へ送信されます」（宛先だけ、途中で折り返さないように囲む） */}
                        <p className="feedback-note">
                            送信された内容は <span className="feedback-note__addr">info@shokuba-lab</span> へ送信されます
                        </p>

                        {/* 送信ボタンはフォームの外に置くので、form でフォームと結ぶ（必須の確認と Enter での送信は、ブラウザの標準のまま） */}
                        <Button
                            type="submit"
                            form={formId}
                            variant="solid"
                            size="lg"
                            block
                            icon={status === 'SUBMITTING' ? undefined : 'send'}
                            className={status === 'SUBMITTING' ? 'feedback-sending' : ''}
                            disabled={status === 'SUBMITTING'}
                        >
                            {status === 'SUBMITTING' ? '送信中...' : '送信する'}
                        </Button>

                        {/* 文言：「送信に失敗しました。時間をおいて再試行してください。」（文の切れ目で折り返せるように、2つに分けて置く） */}
                        {status === 'ERROR' && (
                            <p className="feedback-error" role="alert">
                                <span>送信に失敗しました。</span>
                                <span>時間をおいて再試行してください。</span>
                            </p>
                        )}
                    </>
                )
            }
        >
            {status === 'SUCCESS' ? (
                <motion.div
                    className="feedback-done"
                    role="status"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                >
                    <span className="feedback-done__mark" aria-hidden="true">
                        <Icon name="check" size={28} />
                    </span>
                    <h3 className="feedback-done__title">送信完了！</h3>
                    <p className="feedback-done__text">貴重なご意見ありがとうございます。</p>
                </motion.div>
            ) : (
                <form id={formId} className="feedback-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
                    {/* 種別（3つのうち1つ） */}
                    <div className="feedback-field">
                        <span id={typeId} className="feedback-label">種別</span>
                        <div className="feedback-types" role="radiogroup" aria-labelledby={typeId}>
                            {CATEGORIES.map((cat, index) => (
                                <button
                                    key={cat}
                                    ref={(el) => {
                                        typeButtons.current[index] = el;
                                    }}
                                    type="button"
                                    role="radio"
                                    aria-checked={formData.category === cat}
                                    tabIndex={formData.category === cat ? 0 : -1}
                                    className="feedback-type tp-cut"
                                    onClick={() => setFormData((prev) => ({ ...prev, category: cat }))}
                                    onKeyDown={(e) => handleTypeKeyDown(e, index)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* お名前（任意） */}
                    <div className="feedback-field">
                        <label htmlFor={nameId} className="feedback-label">お名前 (任意)</label>
                        <input
                            id={nameId}
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="ニックネームでもOK"
                            className="feedback-input tp-cut"
                        />
                    </div>

                    {/* 内容（必須） */}
                    <div className="feedback-field">
                        <label htmlFor={messageId} className="feedback-label">内容</label>
                        <textarea
                            id={messageId}
                            name="message"
                            required
                            value={formData.message}
                            onChange={handleChange}
                            placeholder="不具合の場合は、発生した状況なども教えていただけると助かります。"
                            rows={5}
                            className="feedback-input feedback-input--area tp-cut scrollable-content"
                        />
                    </div>
                </form>
            )}
        </Modal>
    );
};

export default FeedbackModal;
