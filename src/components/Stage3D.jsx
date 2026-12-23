import { useEffect, useRef } from 'react';
import { stageStore } from '../stage/store';

// 3D の舞台は、アプリに1つだけ。画面の作り直し（開発時の二度描き）でも作り直さない。
let engine = null;
let starting = null;

// 読み込みが、この時間を過ぎても終わらないとき（回線が止まった など）は、平面の盤に切り替える
const START_TIMEOUT = 15000;

// 平面の盤に切り替わったら（WebGL を失って戻らない・始められなかった）、舞台を止めて、GPU の資源を手放す
stageStore.subscribe(() => {
    if (stageStore.get().mode !== 'flat' || !engine) return;
    engine.dispose();
    engine = null;
    if (import.meta.env.DEV) window.__stage = null;
});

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
    let created = null;
    const timer = window.setTimeout(() => {
        if (!stageStore.get().ready) {
            console.warn('3D の表示の準備に時間がかかりすぎたので、平面の盤に切り替えます');
            stageStore.fallBackToFlat();
        }
    }, START_TIMEOUT);
    // three.js は大きいので、最初の画面とは別に読み込む
    starting = import('../stage/StageEngine.js')
        .then(async ({ StageEngine }) => {
            created = new StageEngine();
            host.appendChild(created.canvas);
            await created.init();
            window.clearTimeout(timer);
            // 待っているあいだに平面の盤へ切り替わっていたら、使わずに片づける
            if (stageStore.get().mode !== '3d') {
                created.dispose();
                return null;
            }
            engine = created;
            if (import.meta.env.DEV) window.__stage = created;
            return created;
        })
        .catch((error) => {
            // WebGL が使えない・素材が読めないときは、平面の盤で遊べるようにする
            window.clearTimeout(timer);
            console.warn('3D の表示を始められなかったので、平面の盤に切り替えます', error);
            created?.dispose();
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
