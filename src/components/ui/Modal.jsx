import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import '../../styles/ui.css';
import Icon from './Icon';
import PresenceDiv from './PresenceDiv';

// いま開いている窓（開いた順。最後がいちばん手前）。
// 窓が2つ重なることがある（ルールの窓を開いているあいだに CPU の手で終局して、結果の窓が出る など）。
const openModals = [];

// 窓が1つでも開いているあいだは、下の画面（#root）を「無いもの」として扱ってもらう。
// キーボードの Tab や読み上げが、窓の外のボタンへ行かないようにするため（窓は body の直下に出すので、#root の外にある）。
// あわせて <html> に印を付け、下の画面で回り続ける飾りの動きを止める（ui.css の .has-modal）。
const syncBackground = () => {
    const anyOpen = openModals.length > 0;
    const root = document.getElementById('root');
    if (root) root.inert = anyOpen;
    document.documentElement.classList.toggle('has-modal', anyOpen);
};

/**
 * モーダル（画面の上に重ねる窓）。
 *   open     … 出すかどうか
 *   onClose  … 閉じる操作（✕・外側を押す・Esc キー）。渡さないと、ボタン以外では閉じない
 *   closeOnBackdrop … 外側を押して閉じるか（既定 true）／ showClose … ✕ を出すか（既定 true）
 * 開くと窓の中へ、閉じると開く前の場所へ、キーボードの位置（フォーカス）を移す。
 * 窓が重なっているときは、いちばん手前の窓だけが Esc を受ける。
 *   title    … 見出し（省くと見出しの行ごと出さない）
 *   eyebrow  … 見出しの上に添える小さな英字（飾り。読み上げない）
 *   footer   … 下に固定するボタンの並び
 *   width    … 窓の幅（既定 440px）
 *   scroll   … 本文を縦にスクロールさせる（既定 true）。続きがあるあいだは、本文の下のふちにしるしを出す
 */
const Modal = ({
    open,
    onClose,
    title,
    eyebrow,
    footer,
    width,
    scroll = true,
    closeOnBackdrop = true,
    showClose = true,
    className = '',
    bodyClassName = '',
    children,
}) => {
    const titleId = useId();
    const dialogRef = useRef(null);
    const bodyRef = useRef(null);
    // 外側（暗幕）の上で押し始めたかどうか
    const pressedOutside = useRef(false);
    // 本文がスクロールできるか／下に続きがあるか
    const [overflow, setOverflow] = useState({ scrollable: false, more: false });

    // onClose は、呼ぶ側が描画のたびに新しい関数を渡してくることがある（ゲーム中は毎秒）。
    // 下の「開いたとき」の処理をそのたびにやり直すと、窓の中で選んでいた場所が毎回外れてしまうので、
    // いつも最新の onClose を覚えておいて、開閉のときだけ処理する。
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        if (!open) return undefined;
        // 開く前に選ばれていた所（開いたボタンなど）を覚えておき、閉じたらそこへ戻す
        const opener = document.activeElement;
        const entry = { focus: () => dialogRef.current?.focus({ preventScroll: true }) };
        openModals.push(entry);
        syncBackground();
        entry.focus();
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            // 手前に別の窓があるあいだは、奥の窓は閉じない
            if (openModals[openModals.length - 1] !== entry) return;
            onCloseRef.current?.();
        };
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('keydown', onKey);
            const index = openModals.indexOf(entry);
            if (index !== -1) openModals.splice(index, 1);
            syncBackground();
            if (openModals.length > 0) {
                // まだ別の窓が開いている：その窓へ
                openModals[openModals.length - 1].focus();
            } else if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
                opener.focus({ preventScroll: true });
            }
        };
    }, [open]);

    // 本文の「続きがあるか」を測る（開いたとき・送ったとき・窓や本文の大きさが変わったとき）
    const measure = useCallback(() => {
        const el = bodyRef.current;
        if (!el) return;
        const scrollable = el.scrollHeight - el.clientHeight > 2;
        const more = scrollable && el.scrollTop + el.clientHeight < el.scrollHeight - 12;
        setOverflow((prev) => (prev.scrollable === scrollable && prev.more === more ? prev : { scrollable, more }));
    }, []);

    useEffect(() => {
        if (!open || !scroll) return undefined;
        measure();
        const el = bodyRef.current;
        const observer = typeof ResizeObserver === 'function' && el ? new ResizeObserver(measure) : null;
        if (observer) {
            observer.observe(el);
            // 中身の高さが変わったとき（文字の書体が後から読み込まれた・表示が入れ替わった）にも測り直す
            Array.from(el.children).forEach((child) => observer.observe(child));
        }
        window.addEventListener('resize', measure);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [open, scroll, measure]);

    // 外側を押して閉じるのは、外側で押し始めて外側で離したときだけ。
    // 窓の中で押し始めて外で離したとき（入力した文字をなぞって選ぶなど）は、閉じない。
    const onBackdropDown = (e) => {
        pressedOutside.current = e.target === e.currentTarget;
    };
    const onBackdropClick = (e) => {
        const outside = pressedOutside.current && e.target === e.currentTarget;
        pressedOutside.current = false;
        if (outside && closeOnBackdrop) onCloseRef.current?.();
    };

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    className="tp-modal"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onPointerDown={onBackdropDown}
                    onClick={onBackdropClick}
                >
                    {/* 閉じていく途中の窓は押せない（外側は残して、下の画面を押せないようにする） */}
                    <PresenceDiv
                        className="tp-modal__shadow"
                        style={width ? { '--modal-width': width } : undefined}
                        initial={{ y: 18, scale: 0.97 }}
                        animate={{ y: 0, scale: 1 }}
                        exit={{ y: 10, scale: 0.98 }}
                        transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div
                            ref={dialogRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={title ? titleId : undefined}
                            tabIndex={-1}
                            className={`tp-modal__dialog tp-cut ${className}`.trim()}
                        >
                            {title && (
                                <div className="tp-modal__head">
                                    <h2 id={titleId} className="tp-modal__title">
                                        {eyebrow && (
                                            <span className="tp-label tp-modal__eyebrow" aria-hidden="true">
                                                {eyebrow}
                                            </span>
                                        )}
                                        {title}
                                    </h2>
                                    {showClose && onClose && (
                                        <button type="button" className="tp-modal__close" onClick={onClose} aria-label="閉じる">
                                            <Icon name="close" size={20} />
                                        </button>
                                    )}
                                </div>
                            )}
                            {/* スクロールできる本文は、キーボードでも送れるように選べるようにする */}
                            <div
                                ref={bodyRef}
                                className={`tp-modal__body ${scroll ? 'scrollable-content' : ''} ${bodyClassName}`.trim()}
                                tabIndex={scroll && overflow.scrollable ? 0 : undefined}
                                onScroll={scroll ? measure : undefined}
                            >
                                {children}
                                {scroll && (
                                    <span
                                        className={`tp-modal__more ${overflow.more ? 'is-on' : ''}`.trim()}
                                        aria-hidden="true"
                                    >
                                        <Icon name="chevronRight" size={18} strokeWidth={2} />
                                    </span>
                                )}
                            </div>
                            {footer && <div className="tp-modal__foot">{footer}</div>}
                        </div>
                    </PresenceDiv>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
};

export default Modal;
