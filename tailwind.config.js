/** @type {import('tailwindcss').Config} */

// 色は src/styles/tokens.css の変数から引く（ここに色の値を直接書かない）
const token = (name) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: token('ink'),       // 部屋の闇
        panel: token('panel'),   // 面
        line: token('line'),     // 罫・ふち
        fg: token('text'),       // 文字
        muted: token('muted'),   // 控えめな文字
        ice: token('ice'),       // アクセント（先手・押せるもの）
        ember: token('ember'),   // 後手
        turn: token('turn'),     // いまの手番の色
        warn: token('warn'),
        danger: token('danger'),
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
      },
      letterSpacing: {
        label: 'var(--track-wide)',
        mid: 'var(--track-mid)',
      },
      height: {
        'screen-dynamic': 'calc(var(--vh, 1vh) * 100)',
        'screen-90': 'calc(var(--vh, 1vh) * 90)',
        'screen-80': 'calc(var(--vh, 1vh) * 80)',
        'screen-70': 'calc(var(--vh, 1vh) * 70)',
      },
      minHeight: {
        'screen-dynamic': 'calc(var(--vh, 1vh) * 100)',
      },
      maxHeight: {
        'screen-dynamic': 'calc(var(--vh, 1vh) * 100)',
      },
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
      }
    },
  },
  plugins: [],
}
