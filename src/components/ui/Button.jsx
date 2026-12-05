import '../../styles/ui.css';
import Icon from './Icon';

/**
 * ボタン（角を斜めに落とした形）。
 *   variant … 'default'（ふつう）／'primary'（主な操作）／'solid'（その画面でいちばん押してほしい1つ）／
 *             'danger'（やり直しの効かない操作）／'quiet'（枠なし）
 *   size    … 'md'（高さ44px）／'lg'（52px）／'sm'（36px）
 *   icon    … Icon の名前（ラベルの左に出す）
 *   block   … 横いっぱいに広げる
 * ラベルが日本語のときは、字間と書体を自動で日本語向けにする。
 */
// かな・漢字・全角の記号が1文字でもあれば日本語のラベルとみなす
const hasJapanese = (node) => typeof node === 'string' && /[぀-ヿ㐀-鿿！-￯]/.test(node);

const Button = ({
    variant = 'default',
    size = 'md',
    icon,
    iconSize = 18,
    block = false,
    className = '',
    type = 'button',
    children,
    ...rest
}) => {
    const labels = Array.isArray(children) ? children : [children];
    const classes = [
        'tp-btn',
        'tp-cut',
        variant !== 'default' ? `tp-btn--${variant}` : '',
        size !== 'md' ? `tp-btn--${size}` : '',
        block ? 'tp-btn--block' : '',
        labels.some(hasJapanese) ? 'tp-btn--jp' : '',
        children === undefined || children === null ? 'tp-btn--icon' : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');
    return (
        <button type={type} className={classes} {...rest}>
            {icon && <Icon name={icon} size={iconSize} />}
            {children !== undefined && children !== null && <span>{children}</span>}
        </button>
    );
};

export default Button;
