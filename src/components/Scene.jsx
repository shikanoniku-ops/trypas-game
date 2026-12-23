import { useStageMode, useStageReady } from '../stage/useStage';
import Stage3D from './Stage3D';
import '../styles/scene.css';

/**
 * 画面の奥の世界（全画面で共通の背景）。飾りなので、押せるものは置かない。
 *   3D   … WebGL のキャンバス（盤・コマ・背景を立体で描く）。読み込みが終わるまでは、下の夕暮れの空が見える
 *   flat … CSS だけで描いた夕暮れ（空・夕日・格子の床）。WebGL が使えない機種。盤は HTML の側が平面で描く
 */
const Scene = () => {
    const mode = useStageMode();
    const ready = useStageReady();

    return (
        <div className={`scene scene--${mode} ${ready ? 'is-ready' : ''}`.trim()} aria-hidden="true">
            <div className="scene__sky" />
            <div className="scene__sun" />
            <div className="scene__floor" />
            {mode === '3d' && <Stage3D />}
        </div>
    );
};

export default Scene;
