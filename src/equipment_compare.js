"use strict";
// 原生装备对比：改编自玩家提供的 equipment-compare.user.js。
// 不使用原型 setter、定时轮询、localStorage 或全局 hook；背包/商店创建物品行时绑定。
import { character } from "./character.js";

const STAT_NAMES = {
    attack: "攻击", defense: "防御", block_damage: "格挡伤害", attack_speed: "攻击速度",
    crit_rate: "暴击率", crit_multiplier: "暴击伤害", hit_chance: "命中", evasion: "闪避",
    block_chance: "格挡率", skills: "技能等级", agility: "敏捷", dexterity: "灵巧",
    strength: "力量", intuition: "直觉", max_health: "生命上限", cold_tolerance: "耐寒",
    stamina_efficiency: "体力效率", health_regeneration_flat: "固定生命恢复",
    health_regeneration_percent: "百分比恢复", armor_penetration: "破甲",
    attack_power: "额外攻击力", attack_mul: "普攻倍率", defense_multiplier: "防御倍率",
    SCGV: "宝石耐性", luck: "幸运", block_strength: "格挡强度"
};
const ORDER = ["attack", "attack_power", "defense", "block_damage", "attack_speed", "crit_rate",
    "crit_multiplier", "hit_chance", "evasion", "block_chance", "max_health", "skills",
    "attack_mul", "health_regeneration_flat", "health_regeneration_percent", "strength",
    "agility", "dexterity", "intuition", "stamina_efficiency", "luck"];
const SLOTS = {head: "头部", torso: "躯干", legs: "腿部", feet: "脚部", weapon: "武器",
    "off-hand": "副手", pickaxe: "矿镐", axe: "斧", sickle: "镰刀", method: "秘法",
    realm: "领域", props: "道具", special: "特殊", artifact: "宝物"};
const safeNum = v => Number.isFinite(Number(v)) ? Number(v) : 0;
const pretty = x => Math.abs(x) >= 1e7 ? x.toExponential(2) :
    Math.abs(x) >= 1000 ? Math.round(x).toLocaleString("zh-CN") :
    String(Math.round(x * 1000) / 1000);

export function collectEquipmentStats(item) {
    const entries = new Map();
    if(!item) return entries;
    const push = (key, kind, value) => {
        if(!Number.isFinite(value) || (kind === "mult" ? value === 1 : value === 0)) return;
        const id = `${key}|${kind}`;
        entries.set(id, {key, kind, value: (entries.get(id)?.value || 0) + value});
    };
    try {
        if(typeof item.getAttack === "function") push("attack", "flat", safeNum(item.getAttack()) * (safeNum(item.attack_multiplier) || 1));
        if(typeof item.getDefense === "function") push("defense", "flat", safeNum(item.getDefense()));
        if(typeof item.getShieldStrength === "function") push("block_damage", "flat", safeNum(item.getShieldStrength()));
        const stats = typeof item.getStats === "function" ? item.getStats() : {};
        for(const [key, stat] of Object.entries(stats || {})) {
            if(stat && typeof stat === "object") {
                if(stat.flat != null) push(key, "flat", safeNum(stat.flat));
                if(stat.multiplier != null) push(key, "mult", safeNum(stat.multiplier));
            }
        }
        const levels = item.bonus_skill_levels || {};
        // 复合武器常同时含合成前后的等级数据；优先取聚合属性，避免重复统计。
        const componentLevels = item.component_bonus_skill_levels || {};
        const baseLevels = item.base_bonus_skill_levels || {};
        const totalLevels = Object.keys(levels).length ? levels : Object.fromEntries(
            [...new Set([...Object.keys(baseLevels), ...Object.keys(componentLevels)])]
                .map(k => [k, safeNum(baseLevels[k]) + safeNum(componentLevels[k])]));
        const sum = Object.values(totalLevels).reduce((acc, v) => acc + safeNum(v), 0);
        push("skills", "flat", sum);
    } catch(err) { console.warn("[装备对比] 读取物品属性失败", err); }
    return entries;
}

export function makeEquipmentRows(base, candidate) {
    const a = collectEquipmentStats(base);
    const b = collectEquipmentStats(candidate);
    const keys = new Set([...a.keys(), ...b.keys()]);
    return [...keys].map(id => {
        const e = a.get(id) || b.get(id);
        const defaultVal = e.kind === "mult" ? 1 : 0;
        return {key: e.key, kind: e.kind, base: a.get(id)?.value ?? defaultVal,
            candidate: b.get(id)?.value ?? defaultVal};
    }).sort((p, q) => {
        const aIdx = ORDER.indexOf(p.key), bIdx = ORDER.indexOf(q.key);
        return (aIdx < 0 ? 999 : aIdx) - (bIdx < 0 ? 999 : bIdx) || p.key.localeCompare(q.key);
    });
}

function weight(row, side) {
    const {key, kind} = row, v = row[side];
    if(key === "attack" || key === "attack_power" || key === "block_damage") return v * 2;
    if(key === "defense") return v * 1.5;
    if(key === "attack_speed" && kind === "mult") return (v - 1) * 100;
    if(key === "crit_rate") return v * 3;
    if(["hit_chance", "evasion", "block_chance"].includes(key)) return v * 2;
    if(key === "skills") return v * 5;
    return kind === "mult" ? (v - 1) * 50 : v;
}
export function getEquipmentScores(rows) {
    return {old: rows.reduce((s, row) => s + weight(row, "base"), 0),
        next: rows.reduce((s, row) => s + weight(row, "candidate"), 0)};
}

let panel = null;
let activeControl = null;
function getPanel() {
    if(panel && document.contains(panel)) return panel;
    panel = document.createElement("div");
    panel.id = "otherworld-equipment-compare";
    panel.style.cssText = "position:fixed;z-index:2147483000;display:none;width:276px;max-width:calc(100vw - 18px);max-height:76vh;overflow:auto;" +
        "box-sizing:border-box;padding:10px 12px;background:#151c20;color:#e3e6df;border:1px solid #53604d;" +
        "border-radius:9px;font:12px/1.6 'Microsoft YaHei',sans-serif;pointer-events:none;" +
        "box-shadow:0 8px 26px rgba(0,0,0,.55)";
    document.body.appendChild(panel);
    return panel;
}
function addLine(parent, label, value, color) {
    const line = document.createElement("div");
    line.style.cssText = "display:flex;justify-content:space-between;gap:8px;align-items:baseline";
    const a = document.createElement("span"), b = document.createElement("span");
    a.textContent = label;
    b.textContent = value;
    b.style.cssText = "white-space:nowrap;font-variant-numeric:tabular-nums;text-align:right";
    if(color) b.style.color = color;
    line.append(a, b);
    parent.appendChild(line);
}
function fmt(row, v) { return (row.kind === "mult" ? "×" : "") + pretty(v); }
function position(control, el) {
    const tip = control.querySelector(".item_tooltip");
    const rect = (tip && tip.getBoundingClientRect().width > 15) ? tip.getBoundingClientRect() : control.getBoundingClientRect();
    const width = Math.min(276, window.innerWidth - 18);
    let left = rect.right + 12;
    if(left + width > window.innerWidth - 8) left = Math.max(8, rect.left - width - 12);
    el.style.left = left + "px";
    el.style.top = Math.max(8, Math.min(rect.top, window.innerHeight - Math.min(el.scrollHeight || 340, window.innerHeight - 16) - 8)) + "px";
}
export function showEquipmentCompare(control, candidate) {
    if(!candidate || !candidate.tags?.equippable || !candidate.equip_slot) return;
    // 已装备物品无需与自己比较；背包和交易列表都与此刻穿戴的物品比较。
    const base = character.equipment?.[candidate.equip_slot] || null;
    if(candidate === base) return;
    const rows = makeEquipmentRows(base, candidate);
    const box = getPanel();
    box.replaceChildren();
    const title = document.createElement("div");
    title.style.cssText = "font-weight:700;color:#e6c37b;margin-bottom:5px";
    const baseName = base?.getName?.() || "";
    title.textContent = base ? `与已装备对比${baseName ? " · " + baseName : ""}` : `${SLOTS[candidate.equip_slot] || candidate.equip_slot} · 空槽位`;
    box.appendChild(title);
    for(const row of rows) {
        const diff = row.candidate - row.base;
        const color = diff > 1e-7 ? "#83dc91" : diff < -1e-7 ? "#f18e8e" : "#b1b6b0";
        const delta = Math.abs(diff) < 1e-7 ? "＝" : `${diff > 0 ? "+" : ""}${pretty(diff)}`;
        addLine(box, STAT_NAMES[row.key] || row.key,
            base ? `${fmt(row, row.base)} → ${fmt(row, row.candidate)}  ${delta}` : fmt(row, row.candidate), color);
    }
    if(!rows.length) addLine(box, "属性", "暂无可比较属性", "#a6a9a4");
    const footer = document.createElement("div");
    footer.style.cssText = "margin-top:7px;padding-top:6px;border-top:1px dashed #63705e";
    const score = getEquipmentScores(rows), delta = score.next - score.old;
    if(base) {
        addLine(footer, "综合（经验权重）", `${pretty(score.old)} → ${pretty(score.next)}  ${delta > 0 ? "+" : ""}${pretty(delta)}`,
            delta > 1e-7 ? "#83dc91" : delta < -1e-7 ? "#f18e8e" : "#b1b6b0");
        addLine(footer, "仅供参考", delta > 1e-7 ? "综合分较高" : delta < -1e-7 ? "综合分较低" : "综合分持平");
    } else addLine(footer, "综合", `${pretty(score.next)} · 可直接装备`, "#e6c37b");
    box.appendChild(footer);
    box.style.display = "block";
    position(control, box);
    activeControl = control;
}
export function hideEquipmentCompare(control) {
    if(control && activeControl !== control) return;
    if(panel) panel.style.display = "none";
    activeControl = null;
}
export function bindEquipmentCompare(control, item, isEquipped) {
    if(isEquipped || !item?.tags?.equippable || !item.equip_slot) return;
    control.addEventListener("mouseenter", () => showEquipmentCompare(control, item));
    control.addEventListener("mouseleave", () => hideEquipmentCompare(control));
}
