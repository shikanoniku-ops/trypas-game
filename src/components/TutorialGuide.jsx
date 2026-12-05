import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import Icon from './ui/Icon';
import '../styles/ui.css';
import '../styles/game.css';

const ICONS = {
    INTRO: 'flag',
    EXPLAIN: 'book',
    REMOVE: 'tap',
    MOVE: 'tap',
    MOVE_TO: 'tap',
    COMPLETE: 'trophy',
};

/** 案内カード1枚（1つの段）。段が変わると、古いカードが消えてから新しいカードが出る */
const GuideCard = ({ stepData, currentStep, totalSteps, score, onAdvance }) => {
    // 消えていく途中のカードは押せないようにする
    // （続けて押したときに、前の段の「次へ」がもう一度効いて、盤を押す段を飛ばしてしまうのを防ぐ）
    const isPresent = useIsPresent();

    const isClickable = stepData.type === 'INTRO' || stepData.type === 'EXPLAIN' || stepData.type === 'COMPLETE';
    const isAction = stepData.type === 'REMOVE' || stepData.type === 'MOVE' || stepData.type === 'MOVE_TO';
    const isDone = stepData.type === 'COMPLETE';
    // カードを押すと次へ進む段（下の1行を、押せる帯として見せる）
    const isTap = isClickable && !isDone;
    const Tag = isClickable ? motion.button : motion.div;

    return (
        <Tag
            type={isClickable ? 'button' : undefined}
            className={['guide', 'tp-cut', isTap ? 'guide--tap' : '', isAction ? 'guide--act' : '', isDone ? 'guide--done' : '']
                .filter(Boolean)
                .join(' ')}
            onClick={isClickable && isPresent ? onAdvance : undefined}
            style={isPresent ? undefined : { pointerEvents: 'none' }}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
        >
            <div className="guide__progress" aria-hidden="true">
                <div className="guide__bar" style={{ transform: `scaleX(${(currentStep + 1) / totalSteps})` }} />
            </div>
            <div className="guide__in">
                <span className="guide__icon" aria-hidden="true">
                    <Icon name={ICONS[stepData.type] || 'bulb'} size={16} />
                </span>
                <div className="guide__meta">
                    <span className="tp-label">{isDone ? 'クリア！' : `Step ${currentStep + 1} / ${totalSteps}`}</span>
                    {score > 0 && <span className="guide__score">{score}点</span>}
                </div>
                <p className="guide__text">{stepData.message}</p>
                {stepData.subMessage && (
                    <p className="guide__sub">
                        {isTap && <Icon name="tap" size={15} />}
                        <span>{stepData.subMessage}</span>
                        {isTap && <Icon name="chevronRight" size={15} strokeWidth={2.2} className="guide__go" />}
                    </p>
                )}
            </div>
        </Tag>
    );
};

/**
 * チュートリアルの案内カード。
 * 説明の段（INTRO・EXPLAIN・COMPLETE）はカードを押すと次へ進む。
 * 盤を押す段（REMOVE・MOVE・MOVE_TO）はカードが脈打って、盤を押すように促す。
 */
const TutorialGuide = ({ stepData, currentStep, totalSteps, score, onAdvance }) => {
    if (!stepData) return null;

    return (
        <AnimatePresence mode="wait">
            <GuideCard
                key={currentStep}
                stepData={stepData}
                currentStep={currentStep}
                totalSteps={totalSteps}
                score={score}
                onAdvance={onAdvance}
            />
        </AnimatePresence>
    );
};

export default TutorialGuide;
