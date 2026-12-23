import '../../styles/ui.css';
import logo from '../../assets/cyber/images/logo_TRYPAS.webp';

/**
 * TRYPAS のロゴ（水色の斜体の文字）。立体のロゴ（3D）を正面から見た画像。
 * width は CSS の長さ（例：'96px'・'clamp(90px, 28vw, 140px)'）。高さは幅から決まる。
 */
const Logo = ({ width = '120px', className = '' }) => (
    <span className={`tp-logo ${className}`.trim()} style={{ '--logo-w': width }} role="img" aria-label="TRYPAS">
        <img className="tp-logo__img" src={logo} alt="" draggable="false" />
    </span>
);

export default Logo;
