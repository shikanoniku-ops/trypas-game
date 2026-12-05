import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './index.css'
// 共通の部品（枠・ボタン・ラベル）の決まりは、画面ごとの CSS より先に読み込む。
// 同じ強さの決まりは後に書いたほうが勝つので、画面の側で枠の角の幅や線の色を変えられるように、ここで順番を固定する。
import './styles/ui.css'
import App from './App.jsx'

// ========================================
// Dynamic Viewport Height Fix for Mobile
// ========================================
// モバイルブラウザのアドレスバーによる高さ変動に対応

function setViewportHeight() {
  // 実際のビューポート高さを取得
  const vh = window.innerHeight * 0.01;
  // CSS変数として設定
  document.documentElement.style.setProperty('--vh', `${vh}px`);
  document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
}

// 初回設定
setViewportHeight();

// リサイズ時に再計算（デバウンス処理付き）
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(setViewportHeight, 100);
});

// オリエンテーション変更時にも対応
window.addEventListener('orientationchange', () => {
  setTimeout(setViewportHeight, 100);
});

// ページ表示時にも実行
window.addEventListener('pageshow', setViewportHeight);

const root = createRoot(document.getElementById('root'));

// 開発のときだけ：?gallery=名前 で、画面の部品を1つずつ確かめるページを開く
// （本番のビルドには入らない）
const galleryName = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('gallery') : null;

if (galleryName) {
  import('./dev/Gallery.jsx').then((module) => {
    const Gallery = module.default;
    root.render(
      <StrictMode>
        <Gallery name={galleryName} />
      </StrictMode>,
    );
  });
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
