import '../../styles/ui.css';

/**
 * 札（いまの状態を示す小さな表示）。色は、まわりの「手番の色」（--turn）に従う。
 * tone を渡すと、その札だけ色を変えられる：'ice'／'ember'／'setup'
 */
const Pill = ({ children, tone, dot = true, className = '' }) => (
    <span className={`tp-pill tp-cut ${tone ? `turn-${tone}` : ''} ${className}`.trim()}>
        {dot && <span className="tp-pill__dot" aria-hidden="true" />}
        <span>{children}</span>
    </span>
);

export default Pill;
