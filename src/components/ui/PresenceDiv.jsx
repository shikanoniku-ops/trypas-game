import { motion, useIsPresent } from 'framer-motion';

/**
 * AnimatePresence の中で使う motion.div。消えていく途中は、押せない・フォーカスも当たらないようにする。
 *
 * AnimatePresence は、外した部品を「外す直前の描画」のまま、消える動きが終わるまで画面に残す。
 * そのあいだに押されると、ひとつ前の状態で作られた操作がもう一度走ってしまう
 * （例：最初に取ったコマを続けて2回押すと、点が2回入る）。それを防ぐための部品。
 *
 * 使い方は motion.div と同じ（key・initial・animate・exit・className などをそのまま渡す）。
 */
const PresenceDiv = ({ style, ...rest }) => {
    const isPresent = useIsPresent();
    return (
        <motion.div
            {...rest}
            style={isPresent ? style : { ...style, pointerEvents: 'none' }}
            inert={!isPresent}
        />
    );
};

export default PresenceDiv;
