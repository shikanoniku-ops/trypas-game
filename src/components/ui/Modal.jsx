import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import '../../styles/ui.css';
import Icon from './Icon';
import PresenceDiv from './PresenceDiv';

/**
 * モーダル（画面の上に重ねる窓）。
 *   open     … 出すかどうか
 *   onClose  … 閉じる操作（✕・外側を押す・Esc キー）。渡さないと、ボタン以外では閉じない
 *   title    … 見出し（省くと見出しの行ごと出さない）
 *   footer   … 下に固定するボタンの並び
 *   width    … 窓の幅（既定 440px）
 *   scroll   … 本文を縦にスクロールさせる（既定 true）
 */
const Modal = ({
    open,
    onClose,
    title,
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

    useEffect(() => {
        if (!open) return undefined;
        dialogRef.current?.focus({ preventScroll: true });
        if (!onClose) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    className="tp-modal"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={closeOnBackdrop && onClose ? onClose : undefined}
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
                                        {title}
                                    </h2>
                                    {showClose && onClose && (
                                        <button type="button" className="tp-modal__close" onClick={onClose} aria-label="閉じる">
                                            <Icon name="close" size={18} />
                                        </button>
                                    )}
                                </div>
                            )}
                            <div className={`tp-modal__body ${scroll ? 'scrollable-content' : ''} ${bodyClassName}`.trim()}>
                                {children}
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
