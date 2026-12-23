import {
    Color,
    DoubleSide,
    EquirectangularReflectionMapping,
    Group,
    HalfFloatType,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    NeutralToneMapping,
    PerspectiveCamera,
    PlaneGeometry,
    PMREMGenerator,
    PointLight,
    Scene,
    SRGBColorSpace,
    TextureLoader,
    Vector2,
    Vector3,
    WebGLRenderer,
    WebGLRenderTarget,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import layout from '../assets/cyber/layout.json';
import boardUrl from '../assets/cyber/models/board.glb?url';
import piecesUrl from '../assets/cyber/models/pieces.glb?url';
import marksUrl from '../assets/cyber/models/marks.glb?url';
import backgroundUrl from '../assets/cyber/models/background.glb?url';
import hexStageUrl from '../assets/cyber/models/hex_stage.glb?url';
import haloUrl from '../assets/cyber/models/halo.glb?url';
import logoUrl from '../assets/cyber/models/logo.glb?url';
import skyUrl from '../assets/cyber/textures/sky_dusk.png';
import { BOARD, CAMERAS, GEOMETRY, MENU_PROPS, POSES, SPOT_POSITIONS } from './geometry';
import { stageStore } from './store';

/**
 * 3D の舞台（盤・コマ・目印・背景・ロゴを WebGL で描く）。
 *
 * React の外で動く。HTML の側が stageStore に置いた「盤の様子」を毎フレーム読み、絵を合わせる。
 * 押す・読み上げるは HTML のボタンが受け持つので、ここは絵だけ（キャンバスは aria-hidden）。
 *
 * 見た目の元は Blender の場面（blender/scripts）：
 *   色の変換 Khronos PBR Neutral ／ 空の明るさ 0.55 ／ 面の明かり3つ（左奥の琥珀・右手前の水色・右奥の桃色）／
 *   しきい値 1.0 の光のにじみ。
 */

const DEG = Math.PI / 180;

// コマが飛ぶ時間（秒）。HTML の側（GameBoard の HOP_TIME・CSS の --hop-time）と同じにする
const HOP_TIME = 0.46;
// 画面の切り替え（メニュー ⇔ ゲーム）でカメラが動く時間（秒）
const VIEW_TIME = 1.05;
// 選んだコマが浮く高さ
const LIFT = 0.42;

const COLOR_KEYS = { RED: 'red', YELLOW: 'yellow', GREEN: 'green', BLUE: 'blue', WHITE: 'white' };

// 面の明かり（Blender の座標 → three.js の座標は (x, z, -y)）。
// スマートフォンでも軽く描けるように、明かりは1つずつ計算せず、空と一緒に「まわりからの明かり」へ焼き込む
// （光る板を明かりの位置に置いて、空ごと全周の絵にする）。強さは、見本の絵と見比べて整えた値
const LIGHT_PANELS = [
    { color: '#FFC48A', position: [-7, 10, -5], size: 5, intensity: 2.9 }, // 左奥から琥珀
    { color: '#6FD8FF', position: [8, 7, 4], size: 5, intensity: 1.6 }, // 右手前から水色
    { color: '#FF5CC0', position: [5, 4, -10], size: 4, intensity: 3.0 }, // 右奥から桃色
];
// 光る板として焼き込む分（やわらかい映り込み）と、点の明かりとして置く分（床や盤に落ちる色の光）の割合
const PANEL_GAIN = 0.5;
const POINT_GAIN = 0.6;

// 光のにじみ（Blender の Glare：しきい値 1.0・強さ 0.55・大きさ 0.45 に見た目を合わせた値）
// three.js のにじみは、5段のぼかしを足し合わせるので、強さの数字のおよそ3倍が効く。控えめな値にしてある
const BLOOM = { strength: 0.06, radius: 0.08, threshold: 1.0 };

// 画質の段。遅い機種では自動で下げる
const TIERS = {
    high: { dpr: 2, bloom: true, samples: 4 },
    mid: { dpr: 1.5, bloom: true, samples: 4 },
    low: { dpr: 1.25, bloom: false, samples: 0 }, // にじみなし。そのままキャンバスへ描く（ぎざぎざ取りはキャンバスの側）
};
const TIER_DOWN = { high: 'mid', mid: 'low' };

// 手番の色（盤のふちのネオン）
const EDGE_TONES = {
    ice: new Color().setRGB(0.009721217676997185, 0.7681511640548706, 1),
    ember: new Color().setRGB(1, 0.028426039963960648, 0.48514994978904724),
};

const easeOutCubic = (k) => 1 - (1 - k) ** 3;
const easeInOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeMove = (k) => k * k * (3 - 2 * k); // HTML の側の動き（ゆっくり出て、ゆっくり着く）に近い
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

function loadGLTF(loader, url) {
    return new Promise((resolve, reject) => loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject));
}

function loadTexture(url) {
    return new Promise((resolve, reject) => new TextureLoader().load(url, resolve, undefined, reject));
}

export class StageEngine {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'stage3d__canvas';
        this.canvas.setAttribute('aria-hidden', 'true');

        const params = new URLSearchParams(window.location.search);
        const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
        // 確かめ用：?quality=high|mid|low で画質の段を決め打ちにする（自動の切り替えをやめる）
        this.forcedTier = TIERS[params.get('quality')] ? params.get('quality') : null;
        this.tier = this.forcedTier ?? (coarse ? 'mid' : 'high');
        // 確かめ用（開発のときだけ）：?bloom=強さ,広がり,しきい値 で、にじみを試す
        this.bloomOverride = null;
        this.pointGainOverride = import.meta.env.DEV && params.get('points') !== null ? Number(params.get('points')) : null;
        if (import.meta.env.DEV && params.get('bloom')) {
            const [strength, radius, threshold] = params.get('bloom').split(',').map(Number);
            this.bloomOverride = { strength, radius: radius ?? BLOOM.radius, threshold: threshold ?? BLOOM.threshold };
        }

        this.reducedQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        this.reduced = this.reducedQuery?.matches ?? false;

        this.running = false;
        this.disposed = false;
        this.contextLost = false;
        this.raf = 0;
        this.lastTime = 0;
        this.time = 0;
        this.frame = 0;
        this.dirty = true;
        this.size = { w: 0, h: 0, dpr: 0 };

        // いま画面に出している様子
        this.applied = null; // { camPos, camTarget, pose, fit }
        this.transition = null; // { t, dur, from }
        this.view = null;
        this.owner = undefined;
        this.slot = null;
        this.boardVersion = -1;
        this.eventKey = null;

        this.actors = new Map(); // コマ（id → Actor）
        this.ghosts = []; // 消えていく途中のコマ・演出
        this.tweens = [];
        this.marks = { select: null, targets: [], takes: [], arrows: [], guides: [] };
        this.frameTimes = [];
        this.edgeTone = EDGE_TONES.ice.clone();

        this.started = false; // 最初の1枚を描き終えたか
        this.baseSamples = []; // 何も描かなかったフレームの間隔（その端末の画面の更新の間隔を知るため）
        this.baseDt = 0;
        this.renderedLast = false;
        this.settlingSent = false;

        this.onVisibility = () => {
            this.updateRunning();
            // 隠れているあいだに WebGL を失っていたら、表に戻ってから待ち時間を数える
            if (!document.hidden && this.contextLost) this.armLostTimer();
        };
        this.onReducedChange = (e) => {
            this.reduced = e.matches;
            if (this.reduced) {
                // 進行中の動きは、終わりの形へ飛ばす
                this.finishTweens();
                this.transition = null;
            }
            this.dirty = true;
        };
        this.onContextLost = (e) => {
            e.preventDefault();
            this.contextLost = true;
            stageStore.setReady(false);
            // 画面を隠しているあいだ（ほかのアプリへ切り替えた など）は、ブラウザが WebGL を手放すことがある。
            // その間は数えず、表に戻ってから数える。
            if (!document.hidden) this.armLostTimer();
        };
        this.onContextRestored = () => {
            window.clearTimeout(this.lostTimer);
            this.lostTimer = 0;
            this.contextLost = false;
            this.dirty = true;
            this.size = { w: 0, h: 0, dpr: 0 };
            // まわりからの明かり（焼き込んだ絵）は、WebGL を失うと中身が消える。焼き直す
            if (this.scene && this.sky) this.bakeEnvironment();
            if (this.started && stageStore.get().mode === '3d') stageStore.setReady(true);
        };
        document.addEventListener('visibilitychange', this.onVisibility);
        this.reducedQuery?.addEventListener?.('change', this.onReducedChange);
    }

    /** WebGL を失ってから、しばらく待っても戻らなければ、平面の盤に切り替える */
    armLostTimer() {
        window.clearTimeout(this.lostTimer);
        this.lostTimer = window.setTimeout(() => {
            if (this.contextLost && !document.hidden) stageStore.fallBackToFlat();
        }, 4000);
    }

    /** 読み込んで、描き始める。WebGL が使えない・読み込めないときは例外を投げる */
    async init() {
        const t0 = performance.now();
        const marks = [];
        const mark = (name) => marks.push(`${name} ${Math.round(performance.now() - t0)}ms`);
        this.renderer = new WebGLRenderer({
            canvas: this.canvas,
            antialias: true, // にじみなしの段（low）で、そのまま描くときのぎざぎざ取り
            alpha: false,
            stencil: false,
            powerPreference: 'high-performance',
        });
        const renderer = this.renderer;
        renderer.toneMapping = NeutralToneMapping;
        renderer.toneMappingExposure = 1;
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.setClearColor(0x2a1450, 1); // 読み込みの前も黒にしない（夕暮れの紫）

        this.canvas.addEventListener('webglcontextlost', this.onContextLost);
        this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);

        const loader = new GLTFLoader();
        const [board, pieces, markModels, background, hexStage, halo, logo, sky] = await Promise.all([
            loadGLTF(loader, boardUrl),
            loadGLTF(loader, piecesUrl),
            loadGLTF(loader, marksUrl),
            loadGLTF(loader, backgroundUrl),
            loadGLTF(loader, hexStageUrl),
            loadGLTF(loader, haloUrl),
            loadGLTF(loader, logoUrl),
            loadTexture(skyUrl),
        ]);
        if (this.disposed) return;
        mark('読み込み');

        this.buildScene({ board, pieces, marks: markModels, background, hexStage, halo, logo, sky });
        mark('場面');
        this.buildPipeline();
        await this.warmUp();
        if (this.disposed) return;
        mark('材質の準備');

        // 最初の1枚を描いてから「描ける」と知らせる（材質の準備で、最初の1枚だけ時間がかかる）
        this.sync();
        this.update(0);
        this.render();
        mark('最初の1枚');
        // 確かめ用：立ち上がりにかかった時間（開発のときだけ出す）
        if (import.meta.env.DEV) console.info(`[stage] ${marks.join(' / ')}`);
        this.timings = marks;
        this.started = true;
        // 読み込みの途中で WebGL を失っていたら、戻ったとき（onContextRestored）に知らせる
        if (!this.contextLost && stageStore.get().mode === '3d') stageStore.setReady(true);
        this.updateRunning();
    }

    // ---------------------------------------------------------------- 場面を組む

    buildScene({ board, pieces, marks, background, hexStage, halo, logo, sky }) {
        const scene = new Scene();
        this.scene = scene;

        // 空（夕暮れ。全周の画像）。背景と、まわりからの明かりの両方に使う
        sky.colorSpace = SRGBColorSpace;
        sky.mapping = EquirectangularReflectionMapping;
        scene.background = sky;
        scene.backgroundIntensity = 0.55;

        // まわりからの明かり：空（明るさ 0.55）と、3つの面の明かり（光る板）を、1枚の全周の絵に焼く
        this.sky = sky;
        this.bakeEnvironment();
        scene.environmentIntensity = 1;

        // 点の明かり（同じ位置・同じ色）。床の六角や盤のふちに、琥珀・水色・桃色の光が落ちる
        const pointGain = this.pointGainOverride ?? POINT_GAIN;
        if (pointGain > 0) {
            for (const def of LIGHT_PANELS) {
                const light = new PointLight(new Color(def.color), def.intensity * def.size * def.size * pointGain, 0, 2);
                light.position.set(...def.position);
                scene.add(light);
            }
        }

        // 背景（床・格子・夕日・街）と、盤の下の六角の台
        scene.add(background);
        scene.add(hexStage);
        // 六角の台は、つやの層を外す（点の明かりが鋭い点として映り込むのを防ぐ。描く負荷も軽くなる）
        hexStage.traverse((o) => {
            if (o.isMesh && o.material.clearcoat > 0) o.material.clearcoat = 0;
        });

        // 盤（メニューでは立てて浮かせる。コマと目印は盤に付いて動く）
        this.rig = new Group();
        this.rig.add(board);
        this.pieceLayer = new Group();
        this.markLayer = new Group();
        this.rig.add(this.markLayer);
        this.rig.add(this.pieceLayer);
        scene.add(this.rig);

        // 盤のふちのネオン（手番の色に変える）
        this.edgeMaterial = null;
        board.traverse((o) => {
            if (o.isMesh && o.name.startsWith('board_neon_edge')) this.edgeMaterial = o.material;
        });

        // コマの型（色ごと）。原点はコマの底の中心
        this.pieceTemplates = {};
        for (const key of Object.values(COLOR_KEYS)) {
            const node = pieces.getObjectByName(`piece_${key}`);
            node.position.set(0, 0, 0);
            this.pieceTemplates[key] = node;
        }
        // 準備中（最初の1個を取る前）に赤を沈めて見せるための、暗い赤の型
        this.pieceTemplates.red_dim = this.pieceTemplates.red.clone();
        this.pieceTemplates.red_dim.traverse((o) => {
            if (!o.isMesh) return;
            o.material = o.material.clone();
            o.material.emissiveIntensity *= 0.3;
            o.material.color.multiplyScalar(0.55);
        });

        // 目印の型
        this.markTemplates = {};
        for (const name of ['mark_select', 'mark_target', 'mark_take', 'mark_arrow_jump1', 'mark_arrow_jump2', 'mark_arrow_jump3']) {
            const node = marks.getObjectByName(name);
            node.position.set(0, 0, 0);
            this.markTemplates[name] = node;
        }

        // メニューの飾り（三角の光・ロゴ）
        this.halo = halo;
        halo.position.set(...MENU_PROPS.halo.position);
        scene.add(halo);
        this.logo = logo;
        logo.position.set(...MENU_PROPS.logo.position);
        logo.scale.setScalar(MENU_PROPS.logo.scale);
        scene.add(logo);

        this.camera = new PerspectiveCamera(layout.camera.game.fov, 9 / 16, 0.5, 400);

    }

    /**
     * 材質の準備（シェーダーの組み立て）を、絵を出す前に済ませる。
     * 描く経路（にじみあり＝別の描き先へ描く／なし＝そのまま描く）と同じ状態で組み立てないと、作り直しになる。
     * 対応している機種では裏で進むので、そのあいだも画面のボタンは押せる。
     */
    async warmUp() {
        const warm = new Group();
        for (const key of Object.keys(this.pieceTemplates)) warm.add(this.pieceTemplates[key].clone());
        for (const key of Object.keys(this.markTemplates)) warm.add(this.markTemplates[key].clone());
        warm.position.set(0, -50, 0);
        this.scene.add(warm);
        const target = this.composer ? this.composer.renderTarget1 : null;
        this.renderer.setRenderTarget(target);
        try {
            await this.renderer.compileAsync(this.scene, this.camera);
        } finally {
            this.renderer.setRenderTarget(null);
            this.scene.remove(warm);
        }
    }

    /** 画質の段に合わせて、描く経路（にじみの有無）を作り直す */
    /** まわりからの明かりを焼く（はじめと、WebGL を失って戻ったとき） */
    bakeEnvironment() {
        const lightRoom = new Scene();
        lightRoom.background = this.sky;
        lightRoom.backgroundIntensity = 0.55;
        const panelGeometry = new PlaneGeometry(1, 1);
        const panelMaterials = [];
        for (const def of LIGHT_PANELS) {
            const material = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false });
            material.color.set(def.color).multiplyScalar(def.intensity * PANEL_GAIN);
            panelMaterials.push(material);
            const panel = new Mesh(panelGeometry, material);
            panel.scale.set(def.size, def.size, 1);
            panel.position.set(...def.position);
            panel.lookAt(0, 0, 0);
            lightRoom.add(panel);
        }
        const pmrem = new PMREMGenerator(this.renderer);
        const baked = pmrem.fromScene(lightRoom, 0, 0.1, 200);
        this.envTarget?.dispose();
        this.envTarget = baked;
        this.scene.environment = baked.texture;
        pmrem.dispose();
        panelGeometry.dispose();
        panelMaterials.forEach((m) => m.dispose());
        this.dirty = true;
    }

    /** にじみの道具を片づける（EffectComposer.dispose は、足した段を片づけないので、ここで片づける） */
    disposePipeline() {
        this.composer?.passes.forEach((pass) => pass.dispose?.());
        this.composer?.dispose();
        this.composer = null;
        this.bloomPass = null;
    }

    buildPipeline() {
        const tier = TIERS[this.tier];
        this.disposePipeline();
        this.composer = null;
        this.bloomPass = null;
        if (tier.bloom) {
            const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: tier.samples });
            const composer = new EffectComposer(this.renderer, target);
            composer.addPass(new RenderPass(this.scene, this.camera));
            const bloom = this.bloomOverride ?? BLOOM;
            this.bloomPass = new UnrealBloomPass(new Vector2(4, 4), bloom.strength, bloom.radius, bloom.threshold);
            composer.addPass(this.bloomPass);
            composer.addPass(new OutputPass());
            this.composer = composer;
        }
        this.size = { w: 0, h: 0, dpr: 0 };
        this.dirty = true;
    }

    setTier(name) {
        if (!TIERS[name] || name === this.tier) return;
        this.tier = name;
        this.frameTimes.length = 0;
        this.buildPipeline();
    }

    // ---------------------------------------------------------------- 動かす・止める

    /** 画面に出ているあいだだけ動かす（別のタブ・ホームに戻したときは止める） */
    updateRunning() {
        const should = !this.disposed && !document.hidden && Boolean(this.scene);
        if (should === this.running) return;
        this.running = should;
        if (should) {
            this.lastTime = 0;
            this.dirty = true;
            this.raf = requestAnimationFrame((t) => this.tick(t));
        } else {
            cancelAnimationFrame(this.raf);
        }
    }

    tick(now) {
        if (!this.running) return;
        this.raf = requestAnimationFrame((t) => this.tick(t));
        const dt = this.lastTime ? Math.min(0.05, (now - this.lastTime) / 1000) : 0;
        const rawDt = this.lastTime ? now - this.lastTime : 0;
        this.lastTime = now;
        this.frame++;
        if (this.contextLost) return;

        this.sync();
        const active = this.update(dt);

        // 前のフレームで何も描かなかったときの間隔は、その端末の画面の更新の間隔そのもの（基準にする）
        if (!this.renderedLast && rawDt > 4 && rawDt < 100 && this.baseSamples.length < 60) {
            this.baseSamples.push(rawDt);
            if (this.baseSamples.length >= 10 && this.baseSamples.length % 10 === 0) {
                const sorted = [...this.baseSamples].sort((a, b) => a - b);
                this.baseDt = sorted[Math.floor(sorted.length * 0.3)];
            }
        }

        // 動きが無いときは描かない。飾りのゆっくりした動きだけのときは、1フレームおきに描く
        const ambient = this.hasAmbient();
        const draw = this.dirty || active || (ambient && this.frame % 2 === 0);
        if (draw) {
            this.render();
            this.dirty = false;
            if (active && this.renderedLast) this.watchSpeed(rawDt);
        }
        this.renderedLast = draw;
    }

    /**
     * 動きの最中の1フレームの時間を見て、遅ければ画質の段を下げる。
     * 省電力の設定などで、画面の更新そのものが1秒に30回へ絞られている端末は「遅い」に数えない
     * （その端末の更新の間隔の 1.6 倍を超えたときだけ下げる）。
     */
    watchSpeed(ms) {
        if (this.forcedTier || !TIER_DOWN[this.tier] || ms <= 0 || ms > 200) return;
        this.frameTimes.push(ms);
        if (this.frameTimes.length < 50) return;
        const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
        this.frameTimes.length = 0;
        const limit = Math.max(27, this.baseDt * 1.6);
        if (avg > limit) this.setTier(TIER_DOWN[this.tier]);
    }

    hasAmbient() {
        if (this.reduced) return false;
        // 窓が開いているあいだは、奥の飾りの動きを止める（窓は奥をぼかして重ねるので、動くたびにぼかし直しになる）
        if (document.documentElement.classList.contains('has-modal')) return false;
        const m = this.marks;
        // メニューの盤のゆっくりした揺れは、いちばん軽い画質の段（遅い端末）では止める（描き続けないため）
        const sway = this.viewK < 0.99 && this.tier !== 'low';
        return sway || Boolean(m.select) || m.targets.length > 0 || m.takes.length > 0 || m.guides.length > 0;
    }

    // ---------------------------------------------------------------- HTML の側の様子を読む

    sync() {
        const s = stageStore.get();

        if (s.owner !== this.owner || s.slot !== this.slot || (s.owner && s.view !== this.view)) {
            const viewChanged = s.owner && s.view !== this.view;
            const ownerChanged = s.owner !== this.owner;
            this.owner = s.owner;
            this.slot = s.slot;
            if (s.owner) {
                const first = this.view === null;
                this.view = s.view;
                if (!first && this.applied && (viewChanged || ownerChanged)) {
                    this.transition = {
                        t: 0,
                        dur: this.reduced ? 0 : viewChanged ? VIEW_TIME : 0.3,
                        from: this.applied,
                        // カメラが大きく移るあいだは、絵と押せる場所がずれるので、盤を押せなくする
                        settle: viewChanged && !this.reduced,
                    };
                }
            }
            this.dirty = true;
        }

        if (s.boardVersion !== this.boardVersion) {
            this.boardVersion = s.boardVersion;
            if (s.board) this.applyBoard(s.board, s.owner);
            this.dirty = true;
        }

        if (s.tone !== this.tone) {
            this.tone = s.tone;
            this.dirty = true;
        }
    }

    // ---------------------------------------------------------------- コマ

    spotPosition(spot, lift = 0) {
        const p = SPOT_POSITIONS[spot];
        return [p[0], BOARD.socketY + lift, p[2]];
    }

    makePiece(color, dim) {
        const key = COLOR_KEYS[color] ?? 'white';
        const obj = this.pieceTemplates[dim && key === 'red' ? 'red_dim' : key].clone();
        this.pieceLayer.add(obj);
        return obj;
    }

    addTween(tween) {
        // { delay, dur, update(k), done() }
        this.tweens.push({ t: -(tween.delay ?? 0), ...tween });
    }

    /** 動いている途中のものを、すべて最後の姿にする（次の出来事が来たとき） */
    finishTweens() {
        const list = this.tweens;
        this.tweens = [];
        for (const tw of list) {
            tw.update(1);
            tw.done?.();
        }
    }

    removeGhost(obj) {
        obj.removeFromParent();
        this.ghosts = this.ghosts.filter((g) => g !== obj);
    }

    /**
     * 盤の様子を受け取って、コマと目印を合わせる。
     * いつも「受け取った pieces がいまの正しい姿」。動きは、新しい出来事（event）が来たときにだけ付ける。
     */
    applyBoard(board, owner) {
        const { pieces, event, isSetup } = board;
        const eventKey = `${String(owner)}:${event.seq}`;
        const isNewEvent = eventKey !== this.eventKey;
        this.eventKey = eventKey;

        if (isNewEvent) this.finishTweens();
        const animate = isNewEvent && !this.reduced;
        const type = event.type;

        const next = new Map(pieces.map((p) => [p.id, p]));

        // 盤から外れたコマ
        for (const [id, actor] of this.actors) {
            if (next.has(id)) continue;
            this.actors.delete(id);
            const obj = actor.obj;
            const taken =
                (type === 'jump' || type === 'remove') && event.captured && event.captured.spot === actor.spot;
            if (!animate) {
                obj.removeFromParent();
                continue;
            }
            this.ghosts.push(obj);
            if (taken) {
                // 取られたコマ：飛んできたコマが上を通るころに、光って浮き上がり、回りながら消える
                const base = obj.position.y;
                this.addTween({
                    delay: type === 'jump' ? HOP_TIME * 0.45 : 0,
                    dur: 0.4,
                    update: (k) => {
                        const s = k < 0.35 ? 1 + 0.16 * (k / 0.35) : 1.16 * (1 - easeOutCubic((k - 0.35) / 0.65));
                        obj.scale.setScalar(Math.max(0.0001, s));
                        obj.position.y = base + 0.9 * easeOutCubic(k);
                        obj.rotation.y = k * 2.4;
                    },
                    done: () => this.removeGhost(obj),
                });
                this.burst(actor.spot, type === 'jump' ? HOP_TIME * 0.45 : 0);
            } else {
                // 配り直しなどで下がるコマ
                this.addTween({
                    dur: 0.18,
                    update: (k) => obj.scale.setScalar(Math.max(0.0001, 1 - k)),
                    done: () => this.removeGhost(obj),
                });
            }
        }

        // 置かれたコマ・動いたコマ
        for (const piece of pieces) {
            const dim = Boolean(isSetup) && piece.color === 'RED';
            let actor = this.actors.get(piece.id);

            if (actor && actor.dim !== dim) {
                // 準備が終わったら、赤を元の明るさに戻す（型を入れ替える）
                const fresh = this.makePiece(piece.color, dim);
                fresh.position.copy(actor.obj.position);
                actor.obj.removeFromParent();
                actor.obj = fresh;
                actor.dim = dim;
            }

            if (!actor) {
                const obj = this.makePiece(piece.color, dim);
                actor = { id: piece.id, color: piece.color, spot: piece.spot, obj, lift: 0, dim, busy: false };
                this.actors.set(piece.id, actor);
                const [x, y, z] = this.spotPosition(piece.spot);
                obj.position.set(x, y, z);
                if (animate) {
                    if (type === 'deal') {
                        // 配り直し：上の段から順に、ふわっと降りる
                        obj.scale.setScalar(0.0001);
                        actor.busy = true;
                        this.addTween({
                            delay: 0.05 + piece.spot * 0.03,
                            dur: 0.46,
                            update: (k) => {
                                const e = easeOutCubic(k);
                                obj.scale.setScalar(Math.max(0.0001, 0.55 + 0.45 * e));
                                obj.position.y = y + 2.4 * (1 - e);
                            },
                            done: () => {
                                actor.busy = false;
                            },
                        });
                    } else {
                        obj.scale.setScalar(0.0001);
                        this.addTween({
                            dur: 0.25,
                            update: (k) => obj.scale.setScalar(Math.max(0.0001, 0.7 + 0.3 * easeOutCubic(k))),
                        });
                    }
                }
                continue;
            }

            if (actor.spot !== piece.spot) {
                const from = actor.spot;
                actor.spot = piece.spot;
                const hopped = (type === 'jump' || type === 'unjump') && event.pieceId === piece.id;
                if (animate && hopped) {
                    this.hop(actor, from, piece.spot);
                } else {
                    const [x, y, z] = this.spotPosition(piece.spot);
                    actor.obj.position.set(x, y, z);
                    actor.lift = 0;
                }
            }
        }

        this.selectedSpot = board.selectedSpot ?? null;
        this.applyMarks(board);
    }

    /** コマが弧を描いて飛ぶ（途中で1回、宙返りする） */
    hop(actor, from, to) {
        const obj = actor.obj;
        const a = this.spotPosition(from);
        const b = this.spotPosition(to);
        const dist = Math.hypot(b[0] - a[0], b[2] - a[2]);
        const height = 1.0 + dist * 0.2;
        const startLift = actor.lift;
        // 宙返りの軸（進む向きに直角・水平）
        const axis = new Vector3(b[2] - a[2], 0, -(b[0] - a[0])).normalize();
        actor.busy = true;
        actor.lift = 0;
        this.addTween({
            dur: HOP_TIME,
            update: (k) => {
                const e = easeMove(k);
                obj.position.set(
                    lerp(a[0], b[0], e),
                    a[1] + startLift * (1 - e) + Math.sin(Math.PI * e) * height,
                    lerp(a[2], b[2], e),
                );
                obj.quaternion.setFromAxisAngle(axis, -Math.PI * 2 * e);
            },
            done: () => {
                obj.quaternion.identity();
                obj.position.set(b[0], b[1], b[2]);
                actor.busy = false;
                this.pulseAt(to);
            },
        });
    }

    /** 取ったときの光の輪（広がって消える） */
    burst(spot, delay) {
        const ring = this.markTemplates.mark_take.clone();
        const material = new MeshBasicMaterial({ color: new Color(4, 1.9, 0.5), transparent: true, depthWrite: false });
        ring.traverse((o) => {
            if (o.isMesh) o.material = material;
        });
        const [x, , z] = this.spotPosition(spot);
        ring.position.set(x, layout.marks.ring_y + 0.02, z);
        ring.visible = false;
        this.markLayer.add(ring);
        this.ghosts.push(ring);
        this.addTween({
            delay,
            dur: 0.62,
            update: (k) => {
                ring.visible = true;
                ring.scale.setScalar(0.8 + 1.5 * easeOutCubic(k));
                material.opacity = 1 - k;
            },
            done: () => {
                material.dispose();
                this.removeGhost(ring);
            },
        });
    }

    /** 着地したときの、足もとの小さな光 */
    pulseAt(spot) {
        if (this.reduced) return;
        const ring = this.markTemplates.mark_target.clone();
        const material = new MeshBasicMaterial({ color: new Color(0.6, 3.2, 4), transparent: true, depthWrite: false });
        ring.traverse((o) => {
            if (o.isMesh) o.material = material;
        });
        const [x, , z] = this.spotPosition(spot);
        ring.position.set(x, layout.marks.ring_y, z);
        this.markLayer.add(ring);
        this.ghosts.push(ring);
        this.addTween({
            dur: 0.4,
            update: (k) => {
                ring.scale.setScalar(1.1 + 0.6 * easeOutCubic(k));
                material.opacity = 0.9 * (1 - k);
            },
            done: () => {
                material.dispose();
                this.removeGhost(ring);
            },
        });
    }

    // ---------------------------------------------------------------- 目印

    clearMarks() {
        const m = this.marks;
        for (const obj of [m.select, ...m.targets, ...m.takes, ...m.arrows, ...m.guides]) obj?.removeFromParent();
        this.marks = { select: null, targets: [], takes: [], arrows: [], guides: [] };
    }

    placeMark(name, spot, y, scale = 1) {
        const obj = this.markTemplates[name].clone();
        const p = SPOT_POSITIONS[spot];
        obj.position.set(p[0], y, p[2]);
        obj.scale.setScalar(scale);
        obj.userData.baseScale = scale;
        obj.userData.phase = spot * 0.7;
        this.markLayer.add(obj);
        return obj;
    }

    /** 選んだコマの輪・動かせる先・取るコマ・道すじの矢印・チュートリアルの案内 */
    applyMarks(board) {
        this.clearMarks();
        const m = this.marks;
        const { selectedSpot, moves = [], takeSpots = [], guideSpots = [], occupied = [] } = board;
        const ringY = layout.marks.ring_y;
        const targetY = layout.marks.target_y;
        const hasSelection = selectedSpot !== null && selectedSpot !== undefined && occupied[selectedSpot];

        if (hasSelection) {
            m.select = this.placeMark('mark_select', selectedSpot, ringY);
        }
        for (const move of moves) {
            if (occupied[move.end]) continue;
            m.targets.push(this.placeMark('mark_target', move.end, targetY));
            if (!hasSelection) continue;
            // 道すじの矢印（選んだコマから、動かせる先へ）
            const a = SPOT_POSITIONS[selectedSpot];
            const b = SPOT_POSITIONS[move.end];
            const steps = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2);
            const name = `mark_arrow_jump${MathUtils.clamp(steps - 1, 1, 3)}`;
            if (steps < 2) continue;
            const arrow = this.markTemplates[name].clone();
            arrow.position.set(a[0], 0, a[2]);
            arrow.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
            this.markLayer.add(arrow);
            m.arrows.push(arrow);
        }
        for (const spot of takeSpots) {
            m.takes.push(this.placeMark('mark_take', spot, ringY));
        }
        for (const spot of guideSpots) {
            // 動かせる先として、もう輪を置いた所には重ねない（チュートリアルの「ここへ動かす」）
            if (!occupied[spot] && moves.some((move) => move.end === spot)) continue;
            // 案内：コマのある所は外側の大きな輪、空いた所はくぼみの輪
            m.guides.push(
                occupied[spot]
                    ? this.placeMark('mark_select', spot, ringY, 1.12)
                    : this.placeMark('mark_target', spot, targetY, 1.08),
            );
        }
    }

    // ---------------------------------------------------------------- 毎フレーム

    /** 動きを1フレーム進める。動いているものがあれば true */
    update(dt) {
        this.time += dt;
        let active = false;

        // 動き（コマの出入り・ジャンプ・演出）
        if (this.tweens.length) {
            active = true;
            const list = this.tweens;
            this.tweens = [];
            const keep = [];
            for (const tw of list) {
                tw.t += dt;
                if (tw.t < 0) {
                    keep.push(tw);
                    continue;
                }
                const k = tw.dur > 0 ? Math.min(1, tw.t / tw.dur) : 1;
                tw.update(k);
                if (k >= 1) tw.done?.();
                else keep.push(tw);
            }
            // update の中で足された動き（着地の光など）を残す
            this.tweens = keep.concat(this.tweens);
        }

        // 選んだコマは浮く
        for (const actor of this.actors.values()) {
            if (actor.busy) continue;
            const target = actor.spot === this.selectedSpot ? LIFT : 0;
            if (Math.abs(actor.lift - target) > 0.001) {
                actor.lift = this.reduced ? target : lerp(actor.lift, target, 1 - Math.exp(-dt * 16));
                actor.obj.position.y = BOARD.socketY + actor.lift;
                active = true;
            }
        }

        // 目印のゆっくりした動き
        if (!this.reduced) {
            const t = this.time;
            const m = this.marks;
            if (m.select) m.select.rotation.y = t * 0.9;
            for (const o of m.takes) o.rotation.y = -t * 0.7;
            for (const o of m.targets) o.scale.setScalar(o.userData.baseScale * (1 + 0.07 * Math.sin(t * 4.2)));
            for (const o of m.guides) {
                o.scale.setScalar(o.userData.baseScale * (1 + 0.09 * Math.sin(t * 5.4)));
                o.rotation.y = t * 0.6;
            }
        }

        // 盤のふちのネオンを、手番の色へ
        if (this.edgeMaterial) {
            const goal = EDGE_TONES[this.tone] ?? EDGE_TONES.ice;
            const c = this.edgeTone;
            if (Math.abs(c.r - goal.r) + Math.abs(c.g - goal.g) + Math.abs(c.b - goal.b) > 0.004) {
                c.lerp(goal, this.reduced ? 1 : 1 - Math.exp(-dt * 6));
                this.edgeMaterial.emissive.copy(c);
                active = true;
            }
        }

        if (this.applyView(dt)) active = true;
        return active;
    }

    /** カメラと盤の置き方を、いまの画面（メニュー／ゲーム）と盤の箱に合わせる */
    applyView(dt) {
        const view = this.view ?? 'menu';
        const cam = CAMERAS[view];
        const pose = POSES[view];
        const rect = this.canvas.getBoundingClientRect();
        const w = Math.max(1, rect.width);
        const h = Math.max(1, rect.height);

        // 盤の箱に合わせた出し方（1 あたりの画素・カメラの正面が来る画面の点）
        let fit = this.lastFit ?? null;
        const slot = this.slot;
        if (slot && slot.isConnected) {
            const box = slot.getBoundingClientRect();
            if (box.width > 2 && box.height > 2) {
                const tan = GEOMETRY[view].tan;
                const scale = box.width / (tan.xMax - tan.xMin);
                fit = {
                    scale,
                    cx: box.left - rect.left + box.width / 2,
                    cy: box.top - rect.top + tan.yTop * scale,
                };
            }
        }
        if (!fit) {
            // 盤の箱がまだ無いとき：見本と同じ出し方（画面の高さに合わせる）
            fit = { scale: h / (2 * Math.tan((cam.fov * DEG) / 2)), cx: w / 2, cy: h / 2 };
        }
        // メニューの飾りの盤は、箱の大きさが変わったとき（下の階層のメニューを開いたとき など）に、なめらかに追いかける。
        // ゲームの盤は、押す場所とずれないように、いつも箱にぴったり合わせる。
        let easing = false;
        const last = this.lastFit;
        if (view === 'menu' && last && !this.reduced && dt > 0 && this.size.w === w && this.size.h === h) {
            const k = 1 - Math.exp(-dt * 9);
            const eased = {
                scale: lerp(last.scale, fit.scale, k),
                cx: lerp(last.cx, fit.cx, k),
                cy: lerp(last.cy, fit.cy, k),
            };
            if (
                Math.abs(eased.scale - fit.scale) > fit.scale * 0.002 ||
                Math.abs(eased.cx - fit.cx) > 0.3 ||
                Math.abs(eased.cy - fit.cy) > 0.3
            ) {
                fit = eased;
                easing = true;
            }
        }
        this.lastFit = fit;

        let target = {
            camPos: cam.position,
            camTarget: cam.target,
            pos: pose.position,
            rotX: pose.rotX,
            scale: pose.scale,
            fit,
            viewK: view === 'menu' ? 0 : 1,
        };

        let moving = easing;
        if (this.transition) {
            const tr = this.transition;
            tr.t += dt;
            const k = tr.dur > 0 ? Math.min(1, tr.t / tr.dur) : 1;
            if (k >= 1) {
                this.transition = null;
            } else {
                const e = easeInOutCubic(k);
                const f = tr.from;
                target = {
                    camPos: lerp3(f.camPos, target.camPos, e),
                    camTarget: lerp3(f.camTarget, target.camTarget, e),
                    pos: lerp3(f.pos, target.pos, e),
                    rotX: lerp(f.rotX, target.rotX, e),
                    scale: lerp(f.scale, target.scale, e),
                    fit: {
                        scale: lerp(f.fit.scale, fit.scale, e),
                        cx: lerp(f.fit.cx, fit.cx, e),
                        cy: lerp(f.fit.cy, fit.cy, e),
                    },
                    viewK: lerp(f.viewK, target.viewK, e),
                };
            }
            moving = true;
        }
        const settling = Boolean(this.transition?.settle);
        if (settling !== this.settlingSent) {
            this.settlingSent = settling;
            stageStore.setSettling(settling);
        }

        const prev = this.applied;
        const changed =
            !prev ||
            this.size.w !== w ||
            this.size.h !== h ||
            Math.abs(prev.fit.scale - target.fit.scale) > 0.01 ||
            Math.abs(prev.fit.cx - target.fit.cx) > 0.05 ||
            Math.abs(prev.fit.cy - target.fit.cy) > 0.05 ||
            moving;
        this.applied = target;
        this.viewK = target.viewK;

        // メニューでは、盤がゆっくり揺れる（ゲームでは、押す場所がずれないように動かさない）
        const menuAmount = 1 - target.viewK;
        const sway = this.reduced ? 0 : menuAmount;
        const t = this.time;
        this.rig.position.set(target.pos[0], target.pos[1] + sway * 0.09 * Math.sin(t * 0.9), target.pos[2]);
        this.rig.rotation.set(target.rotX + sway * 0.025 * Math.sin(t * 0.7), sway * 0.05 * Math.sin(t * 0.5), 0);
        this.rig.scale.setScalar(target.scale);

        // 三角の光とロゴは、メニューのときだけ
        const showProps = menuAmount > 0.02;
        this.halo.visible = showProps;
        this.logo.visible = showProps;
        if (showProps) {
            this.halo.scale.setScalar(menuAmount);
            this.logo.scale.setScalar(MENU_PROPS.logo.scale * menuAmount);
        }

        if (changed) {
            this.resize(w, h);
            const camera = this.camera;
            camera.position.set(...target.camPos);
            camera.up.set(0, 1, 0);
            camera.lookAt(...target.camTarget);
            camera.fov = (2 * Math.atan(h / (2 * target.fit.scale))) / DEG;
            camera.aspect = w / h;
            camera.setViewOffset(w, h, w / 2 - target.fit.cx, h / 2 - target.fit.cy, w, h);
            camera.updateProjectionMatrix();
            this.dirty = true;
        }
        return moving;
    }

    resize(w, h) {
        const dpr = Math.min(window.devicePixelRatio || 1, TIERS[this.tier].dpr);
        if (this.size.w === w && this.size.h === h && this.size.dpr === dpr) return;
        this.size = { w, h, dpr };
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(w, h, false);
        if (this.composer) {
            this.composer.setPixelRatio(dpr);
            this.composer.setSize(w, h);
        }
    }

    render() {
        if (this.contextLost) return;
        if (this.composer) this.composer.render();
        else this.renderer.render(this.scene, this.camera);
    }

    /** 止めて、GPU の資源を全部手放す（平面の盤に切り替えたとき・始められなかったとき） */
    dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this.updateRunning();
        cancelAnimationFrame(this.raf);
        window.clearTimeout(this.lostTimer);
        document.removeEventListener('visibilitychange', this.onVisibility);
        this.reducedQuery?.removeEventListener?.('change', this.onReducedChange);
        this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
        this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
        if (this.settlingSent) stageStore.setSettling(false);

        // 場面と、型として持っているコマ・目印の、形・材質・絵
        const seen = new Set();
        const release = (root) =>
            root?.traverse?.((o) => {
                if (o.geometry && !seen.has(o.geometry)) {
                    seen.add(o.geometry);
                    o.geometry.dispose();
                }
                for (const material of [].concat(o.material ?? [])) {
                    if (seen.has(material)) continue;
                    seen.add(material);
                    for (const value of Object.values(material)) {
                        if (value?.isTexture && !seen.has(value)) {
                            seen.add(value);
                            value.dispose();
                        }
                    }
                    material.dispose();
                }
            });
        release(this.scene);
        Object.values(this.pieceTemplates ?? {}).forEach(release);
        Object.values(this.markTemplates ?? {}).forEach(release);
        this.ghosts.forEach(release);
        this.actors.clear();
        this.ghosts.length = 0;
        this.tweens.length = 0;
        this.envTarget?.dispose();
        this.sky?.dispose();
        this.disposePipeline();
        if (this.renderer) {
            this.renderer.dispose();
            this.renderer.forceContextLoss();
        }
        this.scene = null;
        this.canvas.remove();
    }
}
