import { useEffect, useRef } from 'react';
import { stageStore } from '../stage/store';

// 3D の舞台は、アプリに1つだけ。画面の作り直し（開発時の二度描き）でも作り直さない。
let engine = null;
let starting = null;

function startEngine(host) {
    if (engine) {
        host.appendChild(engine.canvas);
        return;
    }
    if (starting) {
        starting.then((created) => {
            if (created && host.isConnected) host.appendChild(created.canvas);
        });
        return;
    }
    // three.js は大きいので、最初の画面とは別に読み込む
    starting = import('../stage/StageEngine.js')
        .then(async ({ StageEngine }) => {
            const created = new StageEngine();
            host.appendChild(created.canvas);
            await created.init();
            engine = created;
            if (import.meta.env.DEV) window.__stage = created;
            return created;
        })
        .catch((error) => {
            // WebGL が使えない・素材が読めないときは、平面の盤で遊べるようにする
            console.warn('3D の表示を始められなかったので、平面の盤に切り替えます', error);
            stageStore.fallBackToFlat();
            return null;
        });
}

/** WebGL のキャンバスを置く箱（Scene の中で使う）。絵は StageEngine が描く */
const Stage3D = () => {
    const hostRef = useRef(null);

    useEffect(() => {
        if (hostRef.current) startEngine(hostRef.current);
    }, []);

    return <div ref={hostRef} className="scene__stage" />;
};

export default Stage3D;
