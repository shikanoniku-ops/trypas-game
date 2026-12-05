import { useEffect, useRef, useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Icon from './ui/Icon';
import '../styles/dialogs.css';

// 音の設定を覚えておく場所（localStorage のキー）。中身の形は { skipPrompt, soundEnabled }
const STORAGE_KEY = 'trypas_audio_settings';

/**
 * 保存してある設定を読む。
 * 「次回から表示しない」が保存済みなら、skip: true と、そのとき選んだ ON/OFF（保存してあった値のまま）を返す。
 */
const readSavedSettings = () => {
    const savedSettings = localStorage.getItem(STORAGE_KEY);

    if (savedSettings) {
        const { skipPrompt, soundEnabled } = JSON.parse(savedSettings);
        if (skipPrompt) {
            return { skip: true, soundEnabled };
        }
    }

    return { skip: false, soundEnabled: undefined };
};

/**
 * はじめの音の設定。アプリを開いたときに、音楽を ON にするか OFF にするかを聞く。
 *   onComplete(soundEnabled) … 選び終えたとき（または、保存済みの設定があったとき）に呼ぶ
 *   onEnableAudio()          … ON を選んだときに、クリックの処理の中でそのまま呼ぶ（音の解除）
 * どちらかを選ぶまで閉じない（✕ は出さない。外側を押しても、Esc キーでも閉じない）。
 */
const InitialAudioModal = ({ onComplete, onEnableAudio }) => {
    // 保存してある設定は、最初に1回だけ読む。窓を出すかどうかは、ここで決まる
    const [saved] = useState(readSavedSettings);
    const [isVisible, setIsVisible] = useState(!saved.skip);
    const [dontShowAgain, setDontShowAgain] = useState(false);

    const hasCheckedSettings = useRef(false);

    useEffect(() => {
        if (hasCheckedSettings.current) return;
        hasCheckedSettings.current = true;

        // 「次回から表示しない」が保存済みのときは、窓を出さずに、保存してある ON/OFF だけを伝える。
        // 大事：ここでは onEnableAudio() を呼ばない。
        // ブラウザは、利用者の操作の外では音を鳴らせない。音は、このあとの最初の操作で鳴り始める。
        if (saved.skip) {
            onComplete(saved.soundEnabled);
        }
    }, [onComplete, saved]);

    const handleSelection = (soundEnabled) => {
        if (dontShowAgain) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                skipPrompt: true,
                soundEnabled: soundEnabled,
            }));
        }

        // 大事：音の解除は、クリックの処理の中で、待たずにそのまま呼ぶ。
        // スマートフォンのブラウザは、利用者の操作の中でしか音を鳴らし始められない
        // （await・setTimeout・then のあとに回すと鳴らない）。
        if (soundEnabled && onEnableAudio) {
            onEnableAudio();
        }

        // 選んだ結果も、同じクリックの処理の中で、すぐに伝える
        onComplete(soundEnabled);

        // そのあとで窓を閉じる（見た目だけ）
        setIsVisible(false);
    };

    return (
        <Modal
            open={isVisible}
            closeOnBackdrop={false}
            showClose={false}
            width="380px"
            className="audio-dialog"
            bodyClassName="audio-body"
            title={
                <>
                    <span className="tp-label audio-eyebrow" aria-hidden="true">
                        SOUND
                    </span>
                    サウンド設定
                </>
            }
            footer={
                <>
                    <Button variant="solid" size="lg" icon="volumeOn" block onClick={() => handleSelection(true)}>
                        音楽をONにして始める
                    </Button>
                    <Button icon="volumeOff" block onClick={() => handleSelection(false)}>
                        音楽をOFFにして始める
                    </Button>

                    {/* 次回から表示しない（本物のチェックボックス。見た目は dialogs.css で整える） */}
                    <label className="audio-check" htmlFor="dontShowAgain">
                        <input
                            type="checkbox"
                            id="dontShowAgain"
                            className="audio-check__input"
                            checked={dontShowAgain}
                            onChange={(e) => setDontShowAgain(e.target.checked)}
                        />
                        <span className="audio-check__box" aria-hidden="true">
                            <Icon name="check" size={14} strokeWidth={2.4} />
                        </span>
                        <span className="audio-check__text">次回から表示しない</span>
                    </label>
                </>
            }
        >
            <p className="audio-lead">ゲームのBGMと効果音をオンにしますか？</p>
            <p className="audio-note">※後から設定画面で変更可能です</p>
        </Modal>
    );
};

export default InitialAudioModal;
