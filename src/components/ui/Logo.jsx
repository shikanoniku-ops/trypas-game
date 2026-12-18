import '../../styles/ui.css';

/**
 * TRYPAS のロゴ（黒い太字の文字と、S の上の黄色い丸）。画像ではなく文字で描く。
 * width は CSS の長さ（例：'96px'・'clamp(90px, 28vw, 140px)'）。文字の大きさは幅から決める。
 */
const Logo = ({ width = '120px', className = '' }) => (
    <span className={`tp-logo ${className}`.trim()} style={{ '--logo-w': width }} role="img" aria-label="TRYPAS">
        <span aria-hidden="true">TRYPAS</span>
        <span className="tp-logo__dot" aria-hidden="true" />
    </span>
);

export default Logo;
