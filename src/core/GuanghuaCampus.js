import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * 光華國中校園整合（方案 B：實心外觀版）
 *
 * 校園模型以校地中心 (24.81864, 120.97328) 為本地原點（x 東、y 北、公尺），
 * GLB 匯出為 Y-up（three 座標 x 東、y 上、z 南），與迷宮座標系方向一致，
 * 因此整合只需 1:1 平移、不旋轉、不縮放。
 * 校園中心換算到迷宮座標（原點新竹車站 24.801, 120.971）約為 (230, 0, -1960)，
 * 校門 local (58, -70) 對應迷宮約 (288, -1890)，與 landmarks 的校門地標吻合。
 */
export const CAMPUS_LATLON = [24.81864, 120.97328]; // [lat, lon] 校地中心
export const CAMPUS_CENTER = { x: 229.97, z: -1960.0 }; // 迷宮世界座標（公尺）
export const CAMPUS_Y = 0.06; // 微抬避免與迷宮地面 (y=0.02) / 道路 (y=0.05) z-fighting
export const CAMPUS_CULL_DIST = 2500; // 玩家距離超過此值隱藏校園（管理員恆顯示）
// 校園範圍（迷宮座標軸對齊矩形，含圍牆；供碰撞預篩）
export const CAMPUS_BOUNDS = { minX: 95, maxX: 380, minZ: -2065, maxZ: -1870 };
// 校地 polygon（OSM way 97344533，迷宮座標 [x, z]；供隨機樹排除）
export const CAMPUS_POLYGON_XZ = [
    [278.99, -1882.39], [282.49, -1882.66], [305.22, -1885.17], [314.55, -1878.55],
    [366.3, -1940.82], [375.05, -1953.44], [264.26, -2009.44], [257.06, -2012.4],
    [231.36, -2029.36], [202.13, -2055.18], [199.94, -2053.95], [190.2, -2048.53],
    [182.17, -2057.74], [148.68, -2026.99], [113.59, -1994.89], [99.68, -1982.97],
    [141.87, -1939.19], [153.32, -1950.65], [185.59, -1914.76], [211.75, -1938.08],
    [224.3, -1930.67], [231.02, -1910.98], [274.65, -1877.7]
];

export const CAMPUS_GATE = { x: 287.97, z: -1878.0 };

/**
 * 校園自由移動區：校園 bounds 矩形內（涵蓋校地、校門與出生點）。
 * 校門口 OSM 道路 polygon 之間有缺口、校內也有 service 道路 polygon，
 * 若沿用迷宮「在道路上只能沿路走」邏輯，玩家會被困在校門外或校內；
 * 此區改自由移動＋校園碰撞推擠。矩形略大於校地，周邊一小段街道
 * 也變自由移動，可接受（校外本來就不在道路上即可自由走）。
 */
export function isInCampusFreeZone(x, z) {
    return isInCampusBounds(x, z, 10);
}

export function isInCampusPolygon(x, z) {
    if (!isInCampusBounds(x, z)) return false;
    let inside = false;
    const poly = CAMPUS_POLYGON_XZ;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
}

export function isInCampusBounds(x, z, margin = 0) {
    return x >= CAMPUS_BOUNDS.minX - margin && x <= CAMPUS_BOUNDS.maxX + margin &&
           z >= CAMPUS_BOUNDS.minZ - margin && z <= CAMPUS_BOUNDS.maxZ + margin;
}

/**
 * 載入校園 GLB（非阻擋：失敗時遊戲照常可玩，只顯示小提示）。
 * 回傳 { group, state }，state.loaded / state.error 供除錯與截圖驗證。
 */
export function loadGuanghuaCampus(scene, url = 'models/guanghua_campus_solid.glb') {
    const group = new THREE.Group();
    group.name = 'guanghua_campus';
    group.position.set(CAMPUS_CENTER.x, CAMPUS_Y, CAMPUS_CENTER.z);
    scene.add(group);

    const state = { loaded: false, error: null, progress: 0 };
    const tip = document.createElement('div');
    tip.id = 'campus-loading-tip';
    tip.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;padding:6px 10px;' +
        'background:rgba(0,0,0,.55);color:#fff;border-radius:8px;font-size:13px;pointer-events:none;';
    tip.textContent = '光華校園載入中… 0%';
    document.body.appendChild(tip);
    const hideTip = (delay = 0) => setTimeout(() => tip.remove(), delay);

    new GLTFLoader().load(url,
        (gltf) => {
            gltf.scene.traverse((obj) => {
                if (obj.isMesh) { obj.matrixAutoUpdate = false; }
            });
            group.add(gltf.scene);
            state.loaded = true;
            tip.textContent = '光華校園載入完成';
            hideTip(1500);
            console.log('🏫 Guanghua campus loaded');
        },
        (ev) => {
            if (ev.total > 0) {
                state.progress = Math.round(ev.loaded / ev.total * 100);
                tip.textContent = `光華校園載入中… ${state.progress}%`;
            }
        },
        (err) => {
            state.error = String(err && err.message || err);
            console.warn('Guanghua campus failed to load (game continues):', err);
            tip.textContent = '光華校園載入失敗（不影響遊戲）';
            hideTip(4000);
        });
    return { group, state };
}

/**
 * 正規化碰撞線段為迷宮世界座標 [[x1, z1, x2, z2], ...]。
 * 接受資產檔的幾種可能格式：{segments:[...]} 或直接陣列；
 * 若座標看起來是校園本地座標（z 未平移到 -1960 附近），自動平移轉換。
 */
export function normalizeCampusSegments(data) {
    const raw = Array.isArray(data) ? data : (data && data.segments) || [];
    const segs = [];
    for (const s of raw) {
        let x1, z1, x2, z2;
        if (Array.isArray(s)) { [x1, z1, x2, z2] = s; }
        else if (s && typeof s === 'object') {
            x1 = s.x1; z1 = (s.z1 !== undefined ? s.z1 : s.y1);
            x2 = s.x2; z2 = (s.z2 !== undefined ? s.z2 : s.y2);
        }
        if ([x1, z1, x2, z2].every(Number.isFinite)) segs.push([x1, z1, x2, z2]);
    }
    if (segs.length === 0) return segs;
    // 判斷是否已是迷宮世界座標：z 中心接近 -1960 視為已平移；
    // 否則視為校園本地 (x 東, y 北)，轉換 x_maze = cx + x, z_maze = cz - y。
    let zSum = 0;
    for (const s of segs) zSum += s[1] + s[3];
    const zMean = zSum / (segs.length * 2);
    if (Math.abs(zMean - CAMPUS_CENTER.z) > 500) {
        for (const s of segs) {
            s[0] += CAMPUS_CENTER.x; s[2] += CAMPUS_CENTER.x;
            s[1] = CAMPUS_CENTER.z - s[1]; s[3] = CAMPUS_CENTER.z - s[3];
        }
    }
    return segs;
}

/** 載入校園碰撞（失敗回傳空陣列，遊戲照常）。 */
export async function loadCampusCollision(url = 'data/campus_collision.json') {
    try {
        const data = await fetch(url).then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
        });
        const segs = normalizeCampusSegments(data);
        console.log(`🏫 Campus collision: ${segs.length} segments`);
        return segs;
    } catch (e) {
        console.warn('Campus collision failed to load (game continues):', e);
        return [];
    }
}

/**
 * 圓形對線段推擠滑動：把 (pos.x, pos.z) 推離所有距離 < radius 的線段。
 * segments 為迷宮世界座標；先用校園 bounds 預篩，校園外直接跳過。
 */
export function resolveCampusCollision(pos, segments, radius = 0.6) {
    if (!segments || segments.length === 0) return;
    if (!isInCampusBounds(pos.x, pos.z, radius + 2)) return;
    for (let pass = 0; pass < 2; pass++) {
        for (const [x1, z1, x2, z2] of segments) {
            // 線段 bbox 預篩
            if (pos.x < Math.min(x1, x2) - radius || pos.x > Math.max(x1, x2) + radius ||
                pos.z < Math.min(z1, z2) - radius || pos.z > Math.max(z1, z2) + radius) continue;
            const dx = x2 - x1, dz = z2 - z1;
            const lenSq = dx * dx + dz * dz;
            let t = lenSq > 0 ? ((pos.x - x1) * dx + (pos.z - z1) * dz) / lenSq : 0;
            t = Math.max(0, Math.min(1, t));
            const cx = x1 + t * dx, cz = z1 + t * dz;
            let px = pos.x - cx, pz = pos.z - cz;
            const distSq = px * px + pz * pz;
            if (distSq >= radius * radius) continue;
            if (distSq < 1e-9) { // 中心正好在線段上：沿法線推
                const len = Math.sqrt(lenSq) || 1;
                px = -dz / len; pz = dx / len;
                pos.x = cx + px * radius; pos.z = cz + pz * radius;
            } else {
                const dist = Math.sqrt(distSq);
                pos.x = cx + px / dist * radius;
                pos.z = cz + pz / dist * radius;
            }
        }
    }
}
