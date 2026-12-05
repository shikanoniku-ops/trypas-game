import '../../styles/ui.css';

/** TRYPAS のロゴ（白い細字の画像）。width は CSS の長さ（例：'96px'・'clamp(90px, 28vw, 140px)'） */
const Logo = ({ width = '120px', className = '' }) => (
    <img
        src={`${import.meta.env.BASE_URL}trypas-logo-new.png`}
        alt="TRYPAS"
        className={`tp-logo ${className}`.trim()}
        style={{ width }}
        draggable="false"
    />
);

export default Logo;
