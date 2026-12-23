import '../../styles/ui.css';

/** 数字を1文字ずつ同じ幅で並べる（「02:36」など。数字が変わっても横に揺れない） */
const Digits = ({ value, className = '' }) => (
    <span className={`tp-digits ${className}`.trim()}>
        <span className="sr-only">{String(value)}</span>
        {String(value)
            .split('')
            .map((ch, i) => (
                <span key={i} className={/\d/.test(ch) ? 'tp-digits__d' : 'tp-digits__sep'} aria-hidden="true">
                    {ch}
                </span>
            ))}
    </span>
);

export default Digits;
