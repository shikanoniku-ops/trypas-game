/**
 * 盤の形（コマ置きの位置・箱の縦横比・輪郭）の窓口。
 * 計算は src/stage/geometry.js にある（3D のカメラと同じ数字から出すため）。
 * 画面の側は useBoardGeometry（src/stage/useStage.js）で、いまの描き方に合う形を受け取る。
 */
export { BOARD, GEOMETRY, geometryFor, spotName } from '../../stage/geometry';
