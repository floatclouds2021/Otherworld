"use strict";
import { clear_action_div} from "./display.js";
import { current_game_time } from "./game_time.js";
import { item_templates, getItem, book_stats, setLootSoldCount, loot_sold_count, recoverItemPrices, rarity_multipliers, getArmorSlot, WeaponComponent, TRAITS_POOL, getTraitByName} from "./items.js";
import { locations, is_retired_location_name } from "./locations.js";
import { skills, weapon_type_to_skill, which_skills_affect_skill } from "./skills.js";
import { dialogues, ma_off_chain } from "./dialogues.js";
import { Enemy, enemy_killcount, enemy_templates } from "./enemies.js";
import { traders } from "./traders.js";
import { is_in_trade, start_trade, cancel_trade, accept_trade, exit_trade, add_to_trader_inventory,
         add_to_buying_list, remove_from_buying_list, add_to_selling_list, remove_from_selling_list} from "./trade.js";
import { character, 
         add_to_character_inventory, remove_from_character_inventory,
         equip_item_from_inventory, unequip_item, equip_item,
         update_character_stats, get_total_skill_level,
         get_skill_xp_gain } from "./character.js";
import { activities } from "./activities.js";
import { end_activity_animation, 
         update_displayed_character_inventory, update_displayed_trader_inventory, sort_displayed_inventory, sort_displayed_skills,
         update_displayed_money, log_message,
         update_displayed_enemies, update_displayed_health_of_enemies,
         update_displayed_combat_location, update_displayed_normal_location,
         log_loot, update_displayed_equipment,
         update_displayed_health, 
         update_displayed_stats,
         format_money,
         update_displayed_effects, update_displayed_effect_durations,
         update_displayed_time, update_displayed_character_xp, 
         update_displayed_dialogue, update_displayed_textline_answer,
         start_activity_display, start_sleeping_display,
         create_new_skill_bar, update_displayed_skill_bar, update_displayed_skill_description,
         update_displayed_ongoing_activity, 
         update_enemy_attack_bar, update_character_attack_bar,
         update_displayed_location_choices,
         create_new_bestiary_entry,
         add_bestiary_lines,
         create_new_levelary_entry,
         update_bestiary_entry,
         start_reading_display,
         update_displayed_xp_bonuses, 
         update_displayed_skill_xp_gain, update_all_displayed_skills_xp_gain, update_displayed_stance_list, update_displayed_stance, update_displayed_faved_stances, update_stance_tooltip,
         update_gathering_tooltip,
         open_crafting_window,
         update_displayed_location_types,
         close_crafting_window,
         switch_crafting_recipes_page,
         switch_crafting_recipes_subpage,
         create_displayed_crafting_recipes,
         update_displayed_component_choice,
         update_displayed_material_choice,
         update_recipe_tooltip,
         update_displayed_crafting_recipes,
         update_item_recipe_visibility,
         update_item_recipe_tooltips,
         update_displayed_book,
         update_backup_load_button,
         update_other_save_load_button,
         format_number,add_bestiary_zones,
         unlock_moonwheel,
         add_bestiary_tooltip,
         clear_bestiary_tooltip,
         add_levelary_tooltip,
         clear_levelary_tooltip,
         update_displayed_family,
         update_displayed_family_members,
		 unlock_displayed_crafting_recipe,   // ★ 加这一行（注意末尾逗号）
		 clear_skill_list,
		 clear_skill_bars,
        } from "./display.js";
import { compare_game_version, get_hit_chance } from "./misc.js";
import { stances } from "./combat_stances.js";
import { get_recipe_xp_value, recipes } from "./crafting_recipes.js";
import { game_version, get_game_version } from "./game_version.js";
import { ActiveEffect, effect_templates } from "./active_effects.js";
import { openAnchorMap, closeAnchorMap } from "./anchor_map.js";

window.add_bestiary_tooltip = add_bestiary_tooltip;
window.clear_bestiary_tooltip = clear_bestiary_tooltip;
window.add_levelary_tooltip = add_levelary_tooltip;
window.clear_levelary_tooltip = clear_levelary_tooltip;

const save_key = "save data";
const dev_save_key = "dev save data";
const backup_key = "backup save";
const dev_backup_key = "dev backup save";

window.REALMS=[
[0,"凡人境一层",0,0,0,"basic"],
[1,"凡人境二层",2,50,100,"basic"],
[2,"凡人境三层",4,100,200,"basic"],
[3,"凡人境四层",6,150,300,"basic"],//0.1spd 
[4,"凡人境五层",8,200,400,"basic"],
[5,"凡人境六层",10,250,500,"basic"],
[6,"凡人境七层",12,300,600,"basic"],//0.1spd
[7,"凡人境八层",14,350,700,"basic"],
[8,"凡人境九层",16,400,800,"basic"],
[9,"半步纳气境",18,450,900,"basic"],

[10,"纳气境一层",550,120000,60000000,"terra"],
[11,"纳气境二层",1000,250000,80000000,"terra"],
[12,"纳气境三层",2000,550000,1.6e8,"terra"],
[13,"纳气境四层",3000,1000000,4.8e8,"terra"],//200w
[14,"纳气境五层",5000,1500000,12e8,"terra"],//350w
[15,"纳气境六层",9000,2500000,36e8,"terra"],//600w
[16,"纳气境七层",15000,6500000,108e8,"terra"],//1250w
[17,"纳气境八层",36000,12500000,216e8,"terra"],//2500w
[18,"纳气境九层",72000,22500000,432e8,"terra"],
[19,"纳气境巅峰",126000,32500000,1080e8,"terra"],

//待定级别名称：褪凡，百炼
[20,"天空级一阶",180000,1.2e8,10000e8,"sky"],//2e
[21,"天空级二阶",550000,3e8,4e12,"sky"],//5e
[22,"天空级三阶",1500000,10e8,16e12,"sky"],//15e
[23,"天空级四阶",4000000,25e8,80e12,"sky"],//40e 
[24,"天空级五阶",16000000,60e8,320e12,"sky"],//100e
[25,"天空级六阶",40000000,150e8,1120e12,"sky"],//250e 
[26,"天空级七阶",72500000,350e8,6000e12,"sky"],//600e 
[27,"天空级八阶",3e8,900e8,2.4e16,"sky"],//1500e
[28,"天空级巅峰",8e8,1500e8,7.2e16,"sky"],//3000e 
[29,"天空级破限",16e8,3000e8,21.6e16,"sky"],//6000e 
[30,"云霄级一阶",40e8,6000e8,100e16,"cloudy"],//1.2z
[31,"云霄级二阶",150e8,28000e8,1200e16,"cloudy"],//4z 
[32,"云霄级三阶",600e8,5.5e12,7200e16,"cloudy"],//9.5z 应为4800e16?
[33,"云霄级四阶",1200e8,10.5e12,170.1411e36,"cloudy"],//21.0z 
[34,"云霄级五阶",1,1,1,"cloudy"],//下面没填数据
[35,"云霄级六阶",1,1,1,"cloudy"],
[36,"云霄级七阶",1,1,1,"cloudy"],
[37,"云霄级八阶",1,1,1,"cloudy"],
[38,"云霄级巅峰",1,1,1,"cloudy"],

];
//境界，X级存储了该等级的数据
//命名空间：0为境界编号，1为境界名（含颜色），2为提升属性，3为增加血量，4为需要经验值，5为display时使用realm_xxx类


const global_flags = {
    is_gathering_unlocked: false,
    is_crafting_unlocked: false,
    is_deep_forest_beaten: false,
    is_realm_enabled: false,
    is_family_enabled: false,
    is_evolve_studied:false,
    is_moonwheel_unlocked: false,
    qx_status: 0,
    lq_status: 0,//0:离开 1:杀害 2:侵犯
    qz_percent: 0,//牵制-从入门到精通 获取的百分比

	is_shadow_step_unlocked: false,     // 匕首影步
    is_bow_focus_unlocked: false,       // 弓集中   
};
window.global_flags = global_flags; 

const flag_unlock_texts = {
    is_gathering_unlocked: "你获得了收集材料的能力！",
    is_crafting_unlocked: "你获得了合成物品和装备的能力！",
    is_realm_enabled: "领悟【微火】的进化之路已经被打通！",
    is_evolve_studied: "你掌握了【初等进化结晶】的凝聚方法！",
    is_moonwheel_unlocked: "你掌握了【银霜月轮】的合成方法！",
    is_family_enabled: "【家族系统】已激活！(右下角第三栏)",
	
	is_shadow_step_unlocked: "解锁匕首被动【影步】！",
    is_bow_focus_unlocked: "解锁弓被动【集中】！",
	is_sword_heart_unlocked: "解锁剑被动【剑心】！",
	
	is_forging_battle_1_done: "你已经在切磋中击败过周远航学长！",   // ★ 新增
}

// special stats

//infinity combat
let inf_combat = {
    "A6":{cur:6,cap:8},
    "A7":{cur:0},
    "VP":{num:0},
    "RM":0, "MP":0, "B3":0, "ST":0,
    "S3":{live:false,sp:0,b1:8,b2:8,b3:0},
    "InP":0,
    "ARENA": { pending: null },   // ★ 加这一行
};
//A6:秘境
//A7:赶往声律城
//RM:不是现实机器。是Realm(领域)层数
//VP:心境一重价值点
//MP:心境二重宝钱数
//InP:心境三重献祭影响力
//B3:辐射扩散程度(赫尔沼泽)
//B6:拯救商人数
//ST:SaveTime(上次保存时间)
//S3:第三幕最终战，live表示开战与否，sp灵魂之力,b1b2b3是怪物数。

//vis可见性，num数量,break/die0代表无记录 正值代表数目 负值代表经过天数，ali1~5代表五种家族态度
let family_data = {
    unlocked:false,
    baby:0,
    mem:[],
    re_gain:0,
    influ:0,
    re_influ:0,
}

//in seconds
let total_playtime = 0;

let total_deaths = 0;
let total_crafting_attempts = 0;
let total_crafting_successes = 0;
let total_kills = 0;

//current enemy
let current_enemies = null;

const enemy_attack_loops = {};
let enemy_attack_cooldowns;
let enemy_timer_variance_accumulator = [];
let enemy_timer_adjustment = [];
let enemy_timers = [];
let character_attack_loop;

// ★ v0.08 精灵小队的场外箭雨支援（spec 73）；必须提前声明，clear_enemies() 在初始化阶段就会调用
let arrow_rain_interval = null;
let arrow_rain_announced = false;

// ★ v0.10 词条运行态
let flash_charge = 0;            // 一闪：蓄势层数
let flash_last_action_at = 0;    // 一闪：同一轮攻击内的去重时间戳
let timeseal_stacks = 0;         // 时封：当前层数
let combat_started_at = 0;       // 本场战斗开始时间（时封计时用）

//current location
let current_location;

let current_activity;

//resting, true -> health regenerates
let is_resting = true;

//sleeping, true -> health regenerates, timer goes up faster
let is_sleeping = false;

let last_location_with_bed = null; //actually last location where player slept!
let last_combat_location = null;

//reading, either null or book name
let is_reading = null;

//ticks between saves, 60 = ~1 minute
let save_period = 60;
let save_counter = 0;

//ticks between saves, 60 = ~1 minute
let backup_period = 3600;
let backup_counter = 0;

//accumulates deviations
let time_variance_accumulator = 0;
//all 3 used for calculating and adjusting tick durations
let time_adjustment = 0;
let start_date;
let end_date;

let current_dialogue;
const active_effects = {};
//e.g. health regen from food

let selected_stance = "normal";
let current_stance = "normal";
const faved_stances = {};

const tickrate = 1;
//how many ticks per second
//1 is the default value; going too high might make the game unstable


/**
 * 估算玩家每秒回复量（血量/秒）。
 * 包括 flat 和 percent 两种回复，都参与计算。
 */
function getPlayerRegenPerSecond() {
    const flatRegen = character.stats.full.health_regeneration_flat || 0;
    const rawPercent = Math.max(0, character.stats.full.health_regeneration_percent || 0);
    const effectivePercent = rawPercent / (1 + rawPercent / 3);
    const inCombat = Array.isArray(current_enemies) && current_enemies.some(e => e && e.is_alive);
    const wound = active_effects["重伤"];
    const stacks = wound ? Math.min(5, Math.max(1, wound.stacks || 1)) : 0;
    const woundMult = 1 - 0.12 * stacks;
    if (active_effects["禁疗"]) return 0;
    return (flatRegen + character.stats.full.max_health * effectivePercent / 100)
        * (inCombat ? 0.6 : 1) * woundMult;
}
/**
 * 生成斗技场敌人
 * @param {Object} opts
 * @param {string} opts.mode   "single" | "wave10"
 * @param {number} opts.wave   当前波次（1~10），单场固定为 1
 * @returns {Array<Enemy>}
 */
function generateArenaEnemies({mode, wave = 1}) {
    // 强度基准：主角当前攻防敏的几何平均
    const heroAtk = character.get_attack_power();
    const heroDef = character.stats.full.defense;
    const heroAgi = character.stats.full.agility;
    const base = Math.pow(heroAtk * heroDef * heroAgi, 1/3);

    // 波次加成：后面波次略微增强
    const waveMul = mode === "wave10" ? 1 + (wave - 1) * 0.08 : 1;

    // 每波随机 1~3 只
    const count = mode === "single"
        ? 1
        : 1 + Math.floor(Math.random() * 3);

    const enemies = [];
    for(let i = 0; i < count; i++) {
		enemies.push(makeOneArenaEnemy({base, waveMul, mode, index: i, wave: wave}));
	}
    return enemies;
}
function makeOneArenaEnemy({base, waveMul, mode, index, wave}) {
    // 属性倍率：单场波动小，10波后面略高
    const low = mode === "wave10" ? 0.90 : 0.80;
    const high = mode === "wave10" ? 1.25 : 1.20;
    const stat = () => base * (low + Math.random() * (high - low)) * waveMul;

    // 攻击速度随机
    const atkSpeed = 0.8 + Math.random() * 0.8;

    // ★ 关键：把玩家的每秒回复量折算成敌人攻击力
    // 敌人每秒伤害 ≈ attack * atkSpeed，希望它至少高于玩家回复 2 倍
    const regenPerSec = getPlayerRegenPerSecond();
    // 若玩家回复为 0，此项直接是 0，不影响普通玩家
    const regenAttackBonus = regenPerSec > 0
        ? (regenPerSec / Math.max(atkSpeed, 0.1)) * 1.25
        : 0;

    const baseAttack = stat();
    const finalAttack = baseAttack + regenAttackBonus;

    // 生命 = 攻击力 × 30~60 倍，随波数递增
    // ★ 也把回复纳入血量计算，避免玩家伤害超高而秒杀
    const hpBase = (finalAttack * (30 + Math.random() * 30))
        * (1 + (waveMul - 1) * 0.5)
        + regenPerSec * 5; // 回复越高，血越多，避免被一刀秒

    // 技能池
    const specPoolBasic = [0, 3, 5, 6, 7, 8, 10, 17, 20, 22, 23];
    const specPoolAdv   = [1, 9, 26, 27, 31, 35, 37, 42, 48, 50, 62, 67];

    const spec = [];
    const specCount = 1 + Math.floor(Math.random() * 2);
    const used = new Set();

    const conflict = (a, b) => {
        const pairs = [
            [5, 51],
            [0, 9],
            [1, 9],
            [37, 68],
            [3, 6, 22, 33, 40],
            [23, 40],
        ];
        for(const grp of pairs) {
            if(grp.includes(a) && grp.includes(b)) return true;
        }
        return false;
    };

    while(spec.length < specCount) {
        const pool = (mode === "wave10" && wave >= 5) ? specPoolBasic.concat(specPoolAdv) : specPoolBasic;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if(used.has(pick)) continue;
        if(spec.some(s => conflict(s, pick))) continue;
        spec.push(pick);
        used.add(pick);
    }

    const specValue = {};
    if(spec.includes(8))  specValue[8]  = 10;
    if(spec.includes(18)) specValue[18] = 1e9;
    if(spec.includes(21)) specValue[21] = base * 0.5;
    if(spec.includes(29)) specValue[29] = base * 0.3;
    if(spec.includes(33)) specValue[33] = 2 + Math.floor(Math.random() * 4);
    if(spec.includes(35)) specValue[35] = base * 0.5;
    if(spec.includes(43)) specValue[43] = base * 0.4;
    if(spec.includes(48)) specValue[48] = 1e7;
    if(spec.includes(49)) specValue[49] = {rnd: base * 5, hp: base * 0.1};
    if(spec.includes(50)) specValue[50] = base * 0.3;
    if(spec.includes(54)) specValue[54] = 100;
    if(spec.includes(65)) specValue[65] = 0;

    const name = `斗技场${mode === "wave10" ? ` 第${wave}波` : ""} 挑战者 #${index + 1}`;
    const enemy = new Enemy({
        name,
        description: "斗技场的挑战者。",
        xp_value: 20 * waveMul,
        rank: 9999,
        size: "small",
        tags: [],
        spec,
        spec_value: specValue,
		realm: `<span class=realm_${window.REALMS[character.xp.current_level][5]}><b>${window.REALMS[character.xp.current_level][1]}</b></span>`,
		image: "image/enemy/E1101.png",
        stats: {
            health: hpBase * 0.5,
            attack: finalAttack,
            defense: base * (low + Math.random() * (high - low)) * waveMul * 0.5,
            agility: base * (low + Math.random() * (high - low)) * waveMul,
            attack_speed: atkSpeed,
        },
        loot_list: [],
        add_to_bestiary: false,
    });
    enemy.is_alive = true;
    return enemy;
}

/**
 * 进入斗技场
 * @param {string} mode  "single" | "wave10"
 */
function enterArena(mode) {
    const fee = getArenaEntryFee(mode);
    if(character.money < fee) {
        log_message(`入场费不足（需要 ${format_money(fee)}）。`, "enemy_enhanced");
        return false;
    }

    character.money -= fee;
    update_displayed_money();

    inf_combat.ARENA = inf_combat.ARENA || {};
    inf_combat.ARENA.mode = mode;
    inf_combat.ARENA.wave = 1;
    inf_combat.ARENA.entry_fee = fee;
    inf_combat.ARENA.pending = generateArenaEnemies({mode, wave: 1});

    const target_zone_name = mode === "wave10" ? "斗技场 - 十连" : "斗技场 - 单场";
    if(locations[target_zone_name]) {
        locations[target_zone_name].is_finished = false;
    }

	// 3. 立即存档（防 SL 关键）
	if(is_on_dev()) {
		save_to_localStorage({key: dev_save_key});
	} else {
		save_to_localStorage({key: save_key});
	}

	// 4. ★ 重置两个斗技场战斗区的 is_finished，防止被 change_location 拦
	const zones = ["斗技场 - 单场", "斗技场 - 十连"];
	for(const z of zones) {
		if(locations[z]) locations[z].is_finished = false;
	}

	// 5. 清 UI
	clear_action_div();

	// 6. 进入战斗区
	change_location(mode === "wave10" ? "斗技场 - 十连" : "斗技场 - 单场");
	return true;
}

function getArenaEntryFee(mode) {
    // 基于主角当前资产：扣掉 5%
    const base = Math.max(1e5, character.money * 0.05);
    return Math.round(mode === "wave10" ? base * 5 : base);
}

//stuff from options panel
const options = {
    uniform_text_size_in_action: false,
    auto_return_to_bed: false,
    remember_message_log_filters: false,
    remember_sorting_options: false,
    combat_disable_autoswitch: true,
    option_combat_filter: false,
    option_format_change: false,
};

let message_log_filters = {
    unlocks: true,
    events: true,
    combat: true,
    loot: true,
    crafting: true,
    background: true,
};

//enemy crit stats
const enemy_crit_chance = 0.1;
const enemy_crit_damage = 2; 

//character name
const name_field = document.getElementById("character_name_field");
name_field.value = character.name;
name_field.addEventListener("change", () => character.name = name_field.value.toString().trim().length>0?name_field.value:"Hero");

const time_field = document.getElementById("time_div");
time_field.innerHTML = current_game_time.toString();

(function setup(){
    Object.keys(skills).forEach(skill => {
        character.xp_bonuses.total_multiplier[skill] = 1;
    });
})();

//攻速读取
function get_effective_attack_speed() {
    let spd = character.stats.full.attack_speed;
    if(character.runtime_buffs?.bow_focus) {
        if(Date.now() > character.runtime_buffs.bow_focus.until) {
            delete character.runtime_buffs.bow_focus;
        } else {
            spd *= character.runtime_buffs.bow_focus.mult;
        }
    }
    return spd;
}

/**
 * 检查当前武器是否带有某个战斗词条（把词条的 name 当作效果名用）
 */
function heroHasTrait(traitName) {
    const w = character.equipment.weapon;
    return w?.traits?.some(t => t.name === traitName) ?? false;
}

/**
 * ★ v0.10 千机伞：同时视为弓/匕首/剑
 * @param {"bow"|"dagger"|"sword"|"moonwheel"} type
 */
function heroWeaponIs(type) {
    const wt = character.equipment.weapon?.weapon_type;
    if(wt === type) return true;
    return heroHasTrait("umbrella");
}

/** ★ v0.10 千机伞的代价：造成的一切伤害 -30% */
function heroTraitDamageMul() {
    return heroHasTrait("umbrella") ? 0.7 : 1;
}

/**
 * ★ v0.10 敌方承伤结算（影步 / 一闪 / 超杀溅射共用）
 * 会走敌人防御与减伤类特技，避免"无视一切"的真实伤害。
 * @param {Object} target 敌人
 * @param {Number} rawDamage 未减免的原始伤害
 * @returns {Number} 实际伤害
 */
function enemyIncomingDamage(target, rawDamage) {
    if(!target || !target.stats) return 0;
    let dmg = Math.max(rawDamage, 0) * heroTraitDamageMul();
    // 防御
    dmg = Math.max(dmg - (target.stats.defense || 0), 0);
    // 减伤类特技
    if(target.spec.includes(1)) dmg = Math.min(dmg, 1);                       // 坚固
    if(target.spec.includes(27)) dmg *= 0.9;                                  // 柔骨
    if(target.spec.includes(91)) dmg *= 0.9;                                  // 硬甲（冲锋类敌人）
    if(target.spec.includes(94) && target.stats.health > target.stats.max_health * 0.7) dmg *= 0.75; // 血纹护体
    dmg *= archiveDefenseMul(target,false); // 零号记录护盾；影步/溅射等亦不可绕过核心
    dmg *= lostnameDamageMultiplier(target); // 墨衡过载易伤也覆盖影步/溅射等辅助路径
    if(target.spec.includes(37)) dmg *= Math.max(1 - target.stats.health / character.stats.full.health, 0); // 散华
    if(target.spec.includes(68)) dmg *= Math.max(1 - 0.1 * target.stats.health / character.stats.full.health, 0); // 散华·改
    if(target.spec.includes(72)) {                                            // 守护
        const dogs = current_enemies ? current_enemies.filter(e => e && e.is_alive && e.spec && e.spec.includes(71)).length : 0;
        if(dogs > 0) dmg *= Math.max(0.2, 1 - 0.2 * dogs);
    }
    return Math.ceil(dmg * 10) / 10;
}

/**
 * v0.14.1【95·适应·星核耗散】
 * 仅对战斗运行中的星阙实例生效，旧档不存敌方临时层数，绝不影响其他 Boss。
 * 1 阶(>70%)坚阵：防御×1.05；2 阶(35～70%)灵敏：敏捷×1.12；
 * 3 阶(<=35%)破釜：攻击×1.25，防御×0.68。
 * 每累计5次自身行动，防御额外-10%，最多5层；尝试召唤1名脆弱护卫。
 */
function updateStarGateAdaptation(boss) {
    if(!boss?.stats || !boss?.spec?.includes(95)) return;
    if(!boss.star_gate_state) boss.star_gate_state = {
        base_defense: boss.stats.defense, base_attack: boss.stats.attack,
        base_agility: boss.stats.agility, phase:0, stacks:0, summons:0, turns:0
    };
    const state = boss.star_gate_state;
    const hpRatio = Math.max(0, boss.stats.health / Math.max(1, boss.stats.max_health));
    const phase = hpRatio > 0.70 ? 1 : hpRatio > 0.35 ? 2 : 3;
    boss.stats.defense = Math.round(state.base_defense
        * [0,1.05,0.93,0.68][phase] * (1 - 0.10 * state.stacks));
    boss.stats.agility = Math.round(state.base_agility * (phase === 2 ? 1.12 : 1));
    boss.stats.attack = Math.round(state.base_attack * (phase === 3 ? 1.25 : 1));
    if(state.phase !== phase) {
        state.phase = phase;
        const description = ["", "Ⅰ·坚阵核验", "Ⅱ·镜步灵敏", "Ⅲ·破釜强攻"][phase];
        log_message(`【适应】星阙切换至${description}。`, "enemy_enhanced");
        if(current_enemies?.includes(boss)) update_displayed_enemies();
    }
}
function starGateEnergyTurn(boss, round) {
    if(!boss?.is_alive || !boss?.stats || !boss.spec.includes(95)) return;
    if(!Number.isInteger(round) || round <= 0 || round % 5 !== 0) return;
    updateStarGateAdaptation(boss);
    const state = boss.star_gate_state;
    if(state.turns === round) return; // 多次攻击不能叠加同一回合的耗能
    state.turns = round;
    state.stacks = Math.min(5, state.stacks + 1);
    updateStarGateAdaptation(boss);
    log_message(`【星核耗散】能量消耗 ${state.stacks}/5 层，星阙基础防御额外降低 ${state.stacks * 10}%！`,"enemy_enhanced");
    // 活着的总人数 <=3（Boss + 最多2个随从）；整场召唤最多4次，杜绝刷怪无限拖战。
    const living = current_enemies?.filter(e => e && e.is_alive && e.stats).length || 0;
    if(current_location?.name === "无光之门 - 守门者"
       && state.summons < 4 && living < 3 && current_enemies.length < 8) {
        const template = enemy_templates["星核余响"];
        if(template) {
            const summon = new Enemy({
                name:template.name,description:template.description,xp_value:template.xp_value,
                stats:{...template.stats,health:template.stats.health},rank:template.rank,
                loot_list:template.loot_list,spec:[...template.spec],realm:template.realm,
                image:template.image,size:template.size,add_to_bestiary:false
            });
            summon.is_alive = true;
            summon.pos = current_enemies.length;
            const id = summon.pos;
            current_enemies.push(summon);
            enemy_attack_cooldowns[id] = 1 / summon.stats.attack_speed;
            enemy_timer_variance_accumulator[id] = 0;
            enemy_timer_adjustment[id] = 0;
            enemy_timers[id] = [Date.now(),Date.now()];
            state.summons += 1;
            log_message(`【星核召唤】星阙释放余能，第${state.summons}只【星核余响】入场！`,"enemy_enhanced");
            update_displayed_enemies();
            update_displayed_health_of_enemies();
            do_enemy_attack_loop(id,0,1,true);
        }
    } else if(state.summons < 4 && living >= 3) {
        log_message("【星核召唤】已有两名护卫在场，本次只耗能、不再增加敌人。","enemy_enhanced");
    }
    update_displayed_enemies();
    update_displayed_health_of_enemies();
}

/** 98·权限重归档：三个阶段 + 可被玩家集火的记录核心。 */
function hasActiveArchiveCore() {
    return !!current_enemies?.some(e=>e?.is_alive && e.name === "归档记录核" && e.stats?.health > 0);
}
function archiveDefenseMul(target,critted=false) {
    if(!target?.spec?.includes(98) || !target?.is_alive) return 1;
    const ratio=target.stats.health/Math.max(1,target.stats.max_health);
    if(ratio<=0.35 || !hasActiveArchiveCore()) return 1;
    if(ratio>0.70) return 0.80;
    const mode=target.archive_state?.mode||"稳攻";
    if(mode==="快攻") return character.stats.full.attack_speed>1.4?0.74:0.90;
    if(mode==="暴击") return critted?0.65:0.92;
    if(mode==="恢复") return 0.88;
    return 0.88;
}
function archiveChooseMode() {
    const a=character.stats.full;
    const score={
        "快攻":Math.max(0,(a.attack_speed||0)-1.2)/0.65,
        "暴击":Math.max(0,(a.crit_rate||0)-0.20)/0.30,
        "恢复":Math.max(0,(a.health_regeneration_percent||0)-0.8)/1.6
    };
    const modes=Object.entries(score).sort((x,y)=>y[1]-x[1]);
    return modes[0][1]>0.10?modes[0][0]:"稳攻";
}
function updateArchiveBossPhase(boss) {
    if(!boss?.stats || !boss?.spec?.includes(98)) return;
    if(!boss.archive_state) boss.archive_state={base_attack:boss.stats.attack,
        base_defense:boss.stats.defense,phase:0,mode:"待分析",turns:0,cores:1};
    const state=boss.archive_state;
    const ratio=boss.stats.health/Math.max(1,boss.stats.max_health);
    const phase=ratio>0.70?1:ratio>0.35?2:3;
    boss.stats.defense=Math.round(state.base_defense*(phase===3?0.68:1));
    boss.stats.attack=Math.round(state.base_attack*(phase===3?1.48:phase===2?1.10:1));
    if(state.phase!==phase){
        state.phase=phase;
        if(phase===2) state.mode=archiveChooseMode();
        const title=["","Ⅰ·记录","Ⅱ·纠错","Ⅲ·权限崩解"][phase];
        log_message(`【权限重归档】零号进入${title}${phase===2?`，识别玩家流派：${state.mode}`:""}。`,"enemy_enhanced");
        if(current_enemies?.includes(boss)) update_displayed_enemies();
    }
}
function archiveBossTurn(boss,round) {
    if(!boss?.is_alive || !boss?.spec?.includes(98) || !current_enemies) return;
    updateArchiveBossPhase(boss);
    const state=boss.archive_state;
    if(!Number.isInteger(round) || round<=0 || round%4!==0 || state.turns===round) return;
    state.turns=round;
    if(state.phase===3){
        log_message("【权限崩解】零号已停止修复记录核心，防御下降，进入强攻。","enemy_enhanced");
        return;
    }
    if(state.cores>=3 || hasActiveArchiveCore()) return;
    const living=current_enemies.filter(e=>e?.is_alive).length;
    if(living>=3 || current_enemies.length>=8) return;
    const template=enemy_templates["归档记录核"];
    if(!template) return;
    const summon=new Enemy({
        name:template.name,description:template.description,xp_value:0,
        stats:{...template.stats,health:template.stats.health},rank:template.rank,
        loot_list:[],spec:[],realm:template.realm,image:template.image,
        size:template.size,add_to_bestiary:false
    });
    summon.pos=current_enemies.length;summon.is_alive=true;
    const id=summon.pos;
    current_enemies.push(summon);
    enemy_attack_cooldowns[id]=1/summon.stats.attack_speed;
    enemy_timer_variance_accumulator[id]=0;
    enemy_timer_adjustment[id]=0;
    enemy_timers[id]=[Date.now(),Date.now()];
    state.cores++;
    log_message(`【记录重建】零号重建了第${state.cores}/3枚记录核心。打碎它以解除校正减伤！`,"enemy_enhanced");
    update_displayed_enemies();update_displayed_health_of_enemies();
    do_enemy_attack_loop(id,0,1,true);
}


/** 99·失名裁定：自身过载耗血、敌方易伤。档案抹除不影响主角记忆或本名。 */
function lostnameDamageMultiplier(target){
    if(!target?.spec?.includes(99)) return 1;
    if(target.stats.health / Math.max(1,target.stats.max_health) > 0.65) return 0.92;
    return 1 + 0.08 * Math.min(5,target.lostname_state?.stacks || 0);
}
function updateLostnameBossPhase(boss){
    if(!boss?.stats || !boss?.spec?.includes(99) || !boss.is_alive) return;
    if(!boss.lostname_state) boss.lostname_state={
        phase:0,stacks:0,lastPulse:0,base_attack:boss.stats.attack
    };
    const state=boss.lostname_state;
    const ratio=boss.stats.health/Math.max(1,boss.stats.max_health);
    const phase=ratio>0.65?1:ratio>0.30?2:3;
    boss.stats.attack=Math.round(state.base_attack*(phase===3?1.45:phase===2?1.12:1));
    if(state.phase!==phase){
        state.phase=phase;
        log_message(`【失名裁定】墨衡进入${["","Ⅰ·档案审查","Ⅱ·超频删档","Ⅲ·过载崩解"][phase]}。`,'enemy_enhanced');
        if(current_enemies?.includes(boss))update_displayed_enemies();
    }
}
function lostnameBossTurn(boss,round){
    if(!boss?.is_alive || !boss?.spec?.includes(99) || !Number.isInteger(round)||round<=0) return;
    updateLostnameBossPhase(boss);
    const state=boss.lostname_state;
    if(state.phase===1) return;
    const period=state.phase===3?3:4;
    if(round%period!==0 || state.lastPulse===round) return;
    state.lastPulse=round;
    const lost=Math.ceil(boss.stats.max_health*(state.phase===3?0.025:0.035));
    const actuallyLost=Math.max(0, Math.min(lost,boss.stats.health-1));
    // 绝不让脚本自损直接判定Boss死亡，以免跳过正常击杀奖励。
    boss.stats.health=Math.max(1,boss.stats.health-actuallyLost);
    state.stacks=Math.min(5,state.stacks+1);
    updateLostnameBossPhase(boss);
    log_message(`【超载执行】墨衡自损${format_number(actuallyLost)}生命；过载裂纹${state.stacks}/5层（受到伤害+${state.stacks*8}%）。`,'enemy_enhanced');
    update_displayed_health_of_enemies();
}

/** ★ v0.10 时封：当前应处的层数（战斗中每10秒一层，最多4层） */
function timesealStacks() {
    if(!heroHasTrait("timeseal") || !combat_started_at) return 0;
    return Math.min(4, Math.floor((Date.now() - combat_started_at) / 10000));
}

/** ★ v0.10 时封：层数变化时刷新生命上限缩减的临时状态 */
function timesealRefresh() {
    const want = timesealStacks();
    if(want === timeseal_stacks) return;
    timeseal_stacks = want;
    if(want > 0) {
        const mult = Math.max(0.68, 1 - 0.08 * want);
        active_effects["时封"] = new ActiveEffect({
            name: "时封",
            duration: 999999,
            effects: { stats: { max_health: { multiplier: mult } } }
        });
        log_message(`【时封】第 ${want} 层：伤害 x${Math.pow(2, want)}，生命上限 ${Math.round(mult * 100)}%`, "enemy_enhanced");
    } else if(active_effects["时封"]) {
        delete active_effects["时封"];
    }
    character.stats.add_active_effect_bonus();
    update_character_stats();
    update_displayed_effects();
    update_displayed_effect_durations();
}

/** ★ v0.10 时封：伤害倍率 */
function timesealDamageMul() {
    return Math.pow(2, timesealStacks());
}

/** ★ v0.10 战斗状态复位（新战斗 / 战斗结束） */
function reset_trait_combat_state() {
    flash_charge = 0;
    flash_last_action_at = 0;
    combat_started_at = Date.now();
    timeseal_stacks = 0;
    if(active_effects["时封"]) {
        delete active_effects["时封"];
        character.stats.add_active_effect_bonus();
        update_character_stats();
        update_displayed_effects();
    }
}

function option_bed_return(option) {
    const checkbox = document.getElementById("options_bed_return");
    if(checkbox.checked || option) {
        options.auto_return_to_bed = true;
    } else {
        options.auto_return_to_bed = false;
    }

    if(option) {
        checkbox.checked = option;
    }
}

function option_remember_filters(option) {
    const checkbox = document.getElementById("options_save_messagelog_settings");
    if(checkbox.checked || option) {
        options.remember_message_log_filters = true;
    } else {
        options.remember_message_log_filters = false;
    }

    if(option) {
        checkbox.checked = option;

        if(message_log_filters.unlocks){
            document.documentElement.style.setProperty('--message_unlocks_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_unlocks_display', 'none');
            document.getElementById("message_show_unlocks").classList.remove("active_selection_button");
        }

        if(message_log_filters.combat) {
            document.documentElement.style.setProperty('--message_combat_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_combat_display', 'none');
            document.getElementById("message_show_combat").classList.remove("active_selection_button");
        }

        if(message_log_filters.events) {
            document.documentElement.style.setProperty('--message_events_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_events_display', 'none');
            document.getElementById("message_show_events").classList.remove("active_selection_button");
        }

        if(message_log_filters.loot) {
            document.documentElement.style.setProperty('--message_loot_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_loot_display', 'none');
            document.getElementById("message_show_loot").classList.remove("active_selection_button");
        }

        if(message_log_filters.crafting) {
            document.documentElement.style.setProperty('--message_crafting_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_crafting_display', 'none');
            document.getElementById("message_show_crafting").classList.remove("active_selection_button");
        }

        if(message_log_filters.background) {
            document.documentElement.style.setProperty('--message_background_display', 'inline-block');
        } else {
            document.documentElement.style.setProperty('--message_background_display', 'none');
            document.getElementById("message_show_background").classList.remove("active_selection_button");
        }
    }
}

function option_combat_filter(option) {
    const checkbox = document.getElementById("options_combat_filter");

    if(checkbox.checked || option) {
        options.option_combat_filter = true;
    } else {
        options.option_combat_filter = false;
    }

    if(option) {
        checkbox.checked = option;
    }
}
function option_format_change(option) {
    const checkbox = document.getElementById("options_format_change");

    if(checkbox.checked || option) {
        options.option_format_change = true;
    } else {
        options.option_format_change = false;
    }

    if(option) {
        checkbox.checked = option;
    }
}
function option_combat_autoswitch(option) {
    const checkbox = document.getElementById("options_dont_autoswitch_to_combat");

    if(checkbox.checked || option) {
        options.disable_combat_autoswitch = true;
    } else {
        options.disable_combat_autoswitch = false;
    }

    if(option) {
        checkbox.checked = option;
    }
}

function option_farm_auto() {
    const cb = document.getElementById("options_farm_auto");
    if(!inf_combat.FARM) farm_init();
    inf_combat.FARM.auto = cb.checked;
}
const bgm = document.getElementById('bgm');

function musicList(index){ return `bgms/${index}.mp3`}

let hasPlayed = false;  // 确保只触发一次
let enableBGM = true;

function switchBGM(key) {
    if(!enableBGM) return;
    if (!hasPlayed) {
        hasPlayed = true;
        bgm.play().catch(error => {
            console.log("播放失败:", error);
            hasPlayed = false;
        });
    }
  if (bgm.src.includes(musicList(key)) && bgm.src.length >= 5 && musicList(key).length >= 5) return;  // 已是当前音乐
  bgm.pause();
  bgm.src = musicList(key);
  bgm.load();             // 重新加载新资源
  bgm.volume = 0.5;
  bgm.play();
}


function option_uniform_textsize(option) {
    //doesn't really force same textsize, just changes some variables so they match
    const checkbox = document.getElementById("options_textsize");
    if(checkbox.checked || option) {
        options.uniform_text_size_in_action = true;    
        //document.documentElement.style.setProperty('--options_action_textsize', '20px');
        bgm.volume = 0;
        enableBGM = false;
    } else {
        options.uniform_text_size_in_action = false;
        document.documentElement.style.setProperty('--options_action_textsize', '16px');
        enableBGM = true;
        bgm.volume = 0.5;
    }

    if(option) {
        checkbox.checked = option;
    }
}


function change_location(location_name) {
    if(location_name !== "空间锚点") closeAnchorMap();

console.log(`[change_location] 尝试进入 "${location_name}", is_finished=${locations[location_name]?.is_finished}, is_arena=${locations[location_name]?.is_arena}, current=${current_location?.name}`);
	
	// 如果玩家从斗技场战斗区离开，视为失败
    if(current_location?.is_arena && location_name !== current_location.name) {
        if(inf_combat.ARENA?.pending !== null) {
            finishArena({success: false});
            return;
        }
    }
	
    let location = locations[location_name];
    
    // ★ 加防御
    if(!location) {
        console.error(`[change_location] 未定义的地点: "${location_name}"`);
        log_message(`错误: 目标地点 "${location_name}" 不存在。`, "message_critical");
        return;
    }
    // ★ v0.12.1 老存档修复：进任何地点时顺手检查一次大会选项
    if(location_name === "炼丹大会会场") repair_meet_dialogue();
    if(location_name === "主城" || location_name === "地精火车站") repair_train_unlock();
    if(location_name === "地精火车 - 车厢" || location_name === "地精火车站") repair_train_defense_routes();
    if(location_name === "魔犀栖息地") repair_habitat_unlock();
    if(["魔犀栖息地","黑水溪谷"].includes(location_name)) ensure_blackwater_entrance();
    if(["战斗学院", "丹盟", "主城", "归途旧驿道"].includes(location_name)) repair_return_shadow_unlocks();
    if(["战斗学院","归途旧驿道","古代观星台","失落回廊"].includes(location_name)) repair_observatory_unlocks();
    if(["战斗学院","丹盟","主城","失落回廊","沉星接驳道","封存档案廊","内侧核验庭","任务阁"].includes(location_name)) repair_echo_unlocks();
    if(["战斗学院","丹盟","主城","任务阁","内侧核验庭","失名驿路","封名书库","清除设施"].includes(location_name)) repair_lostname_unlocks();
    
	if(location_name !== current_location?.name && location.is_finished && !location.is_arena) {
		return;
	}
	
    if(location.bgm != "") switchBGM(location.bgm);

    clear_all_enemy_attack_loops();
    clear_character_attack_loop();
    clear_enemies();

    if(!location) {
        throw `No such location as "${location_name}"`;
    }

    if(typeof current_location !== "undefined" && current_location.name !== location.name ) { 
        //so it's not called when initializing the location on page load or on reloading current location (due to new unlocks)
        log_message(`[ 进入 ${location.name} ]`, "message_travel");
        //character.upgrade_effects(29);
            }

    if(location.crafting) {
        update_displayed_crafting_recipes();
    }
    
    current_location = location;

    update_character_stats();

    if("connected_locations" in current_location) { 
        // basically means it's a normal location and not a combat zone (as combat zone has only "parent")
        update_displayed_normal_location(current_location);
        if(location_name === "空间锚点") openWorldAnchorMap();
	} else { //so if entering combat zone
		chara_cd = 0;
		update_displayed_combat_location(current_location);
		if(!current_location.is_challenge) {
			last_combat_location = current_location.name;
		}
		start_combat();

		// ★ 斗技场：延迟重绘一次，防止被 click 监听器覆盖
		if(current_location.is_arena) {
			setTimeout(() => {
				if(current_location && current_location.is_arena) {
					update_displayed_combat_location(current_location);
				}
			}, 0);
		}
	}
}

window.change_location = change_location;
function openWorldAnchorMap(){
    if(current_location?.name !== "空间锚点" || !locations["空间锚点"]?.is_unlocked) return;
    openAnchorMap({
        locations,
        travel: (name) => {
            const target = locations[name];
            if(!target?.is_unlocked || target.is_finished || !Array.isArray(target.connected_locations)) return;
            change_location(name);
        }
    });
}
window.openWorldAnchorMap = openWorldAnchorMap;

// ====================== 旅行进度条 ======================
let current_traveling = null;
let travel_interval = null;

/**
 * 启动一段旅行：显示进度条，跑完后 change_location 到目的地
 * @param {Object} params
 * @param {String} params.destination 目的地 location name
 * @param {Number} [params.duration] 基础时长（秒），默认20
 * @param {String} [params.text] 显示文字
 */
function start_traveling({destination, duration = 20, text = "旅途中..."}) {
    if(current_traveling) return; // 已有旅行在进行中，忽略

    // ★ 保险：清除可能残留的 interval
    if(travel_interval) {
        clearInterval(travel_interval);
        travel_interval = null;
    }

    // 按旅行技能等级缩短时间
    const speed_mult = Math.pow(0.95, skills["Traveling"].current_level);
    const actual_duration = duration * speed_mult;

    // 关闭对话
    current_dialogue = null;
    end_activity_animation();

    const action_div = document.getElementById("location_actions_div");
    while(action_div.lastElementChild) action_div.removeChild(action_div.lastElementChild);

    // 标题
    const status_div = document.createElement("div");
    status_div.id = "action_status_div";
    status_div.innerText = text;
    action_div.appendChild(status_div);

    // 进度条
    const progress_max = document.createElement("div");
    progress_max.id = "gathering_progress_bar_max";
    const progress_bar = document.createElement("div");
    progress_bar.id = "gathering_progress_bar";
    progress_bar.style.width = "0px";
    progress_max.appendChild(progress_bar);
    action_div.appendChild(progress_max);

    // 剩余时间 / 技能信息
    const time_div = document.createElement("div");
    time_div.id = "action_xp_div";
    action_div.appendChild(time_div);

    function refresh_time_text(remain_sec) {
        let s = "";
        if(skills["Traveling"].current_level > 0) {
            s += `旅行 lv.${skills["Traveling"].current_level} : 时长 ${duration}s -> ${actual_duration.toFixed(2)}s (x${speed_mult.toFixed(3)})<br>`;
        }
        s += `预计 ${remain_sec.toFixed(1)} 秒后到达...`;
        time_div.innerHTML = s;
    }
    refresh_time_text(actual_duration);

    const start_time = Date.now();
    const total_ms = actual_duration * 1000;

    // ★ 关键修复：使用局部变量作为本次旅行的 token
    const my_travel = {destination};
    current_traveling = my_travel;

    travel_interval = setInterval(() => {
        // ★ 首先检查还是不是"当前"这次旅行
        if(current_traveling !== my_travel) {
            clearInterval(travel_interval);
            travel_interval = null;
            return;
        }

        const elapsed = Date.now() - start_time;
        const pct = Math.min(elapsed / total_ms, 1);
        progress_bar.style.width = (385 * pct) + "px";
        const remain = Math.max(0, (total_ms - elapsed) / 1000);
        refresh_time_text(remain);

        if(elapsed >= total_ms) {
            clearInterval(travel_interval);
            travel_interval = null;

            // ★ 二次确认
            if(current_traveling !== my_travel) {
                return;
            }

            const dest = my_travel.destination;
            current_traveling = null;

            // 加经验: duration/20
            add_xp_to_skill({
                skill: skills["Traveling"],
                xp_to_add: actual_duration / 2,
            });

            change_location(dest);
        }
    }, 100);
}

/**
 * 
 * @param {String} location_name 
 * @returns {Boolean} if there's anything that can be unlocked by clearing it
 */
/*
function does_location_have_available_unlocks(location_name) {
    //include dialogue lines
    if(!locations[location_name]) {
        throw new Error(`No such location as "${location_name}"`);
    }
    let does = false;
    
    Object.keys(locations[location_name].repeatable_reward).forEach(reward_type_key => {
        if(does) {
            return;
        }
        if(reward_type_key === "textlines") {
            Object.keys(locations[location_name].repeatable_reward[reward_type_key]).forEach(textline_unlock => {
                if(does) {
                    return;
                }
                const {dialogue, lines} = locations[location_name].repeatable_reward[reward_type_key][textline_unlock];
                for(let i = 0; i < lines.length; i++) {
                    if(!dialogues[dialogue].textlines[lines[i]].is_unlocked) {
                        does = true;
                    }
                }
            });
        }

        if(reward_type_key === "locations") {
            Object.keys(locations[location_name].repeatable_reward[reward_type_key]).forEach(location_unlock => {
                if(does) {
                    return;
                }
                locations[location_name].repeatable_reward[reward_type_key][location_unlock];
                for(let i = 0; i < locations[location_name].repeatable_reward[reward_type_key][location_unlock].length; i++) {
                    const location_key = locations[location_name].repeatable_reward[reward_type_key][location_unlock][i].location;
                    if(!locations[location_key].is_unlocked) {
                        does = true;
                    }
                }
            });
        }

        if(reward_type_key === "activities") {
            //todo: additionally need to check if gathering is unlocked (if its a gathering activity) 
            Object.keys(locations[location_name].repeatable_reward[reward_type_key]).forEach(activity_unlock => {
                if(does) {
                    return;
                }

                for(let i = 0; i < locations[location_name].repeatable_reward[reward_type_key][activity_unlock].length; i++) {
                    const {location, activity} = locations[location_name].repeatable_reward[reward_type_key][activity_unlock][i];
                    if(!locations[location].activities[activity].is_unlocked) {
                        does = true;
                    }
                }
            });
        }

    });
}
*/
/**
 * 
 * @param {String} location_name 
 * @returns {Boolean} if there's something that can be unlocked by clearing it after additional conditions are met
 */
/*
function does_location_have_unavailable_unlocks(location_name) {

    if(!locations[location_name]) {
        throw new Error(`No such location as "${location_name}"`);
    }
    let does = false;
}
*/
/**
 * 
 * @param {Object} selected_activity - {id} of activity in Location's activities list??
 */
function start_activity(selected_activity) {
    // ★ 新增：如果正在读书，强行终止读书
    if(is_reading) {
        end_reading();
    }
    current_activity = Object.assign({},current_location.activities[selected_activity]);
    current_activity.id = selected_activity;

    if(!activities[current_activity.activity_name]) {
        throw `No such activity as ${current_activity.activity_name} could be found`;
    }
    if(current_activity.exp_scaling)
    {

        current_activity.done_actions = (character.C_scaling[current_activity.scaling_id] || 0);
    
    }

    if(activities[current_activity.activity_name].type === "JOB") {
        if(!can_work(current_activity)) {
            current_activity = null;
            return;
        }

        current_activity.earnings = 0;
        current_activity.working_time = 0;

    } else if(activities[current_activity.activity_name].type === "TRAINING") {
        //
    } else if(activities[current_activity.activity_name].type === "GATHERING") { 
        //
    } else throw `"${activities[current_activity.activity_name].type}" is not a valid activity type!`;

    current_activity.gathering_time = 0;
    if(current_activity.gained_resources) {
        current_activity.gathering_time_needed = current_activity.getActivityEfficiency().gathering_time_needed;
    }


    start_activity_display(current_activity);
}

function end_activity() {
	let ActivityEndMap = {"Running":"跑步","Swimming":"游泳","mining":"挖矿","woodcutting":"砍伐","fishing":"钓鱼","AquaElement":"水元素感应","Formation":"阵法","Talismans":"画符"};
	log_message(`${character.name} 结束了 ${ActivityEndMap[current_activity.activity_name] || current_activity.activity_name}`, "activity_finished");
	if(current_activity.exp_scaling)
    {
        character.C_scaling[current_activity.scaling_id] = current_activity.done_actions;
        log_message(`该行动已进行${current_activity.done_actions}次`, "activity_finished");
    
    }
    if(current_activity.earnings) {
        character.money += current_activity.earnings;
        log_message(`${character.name} earned ${format_money(current_activity.earnings)}`, "activity_money");
        update_displayed_money();
    }
    end_activity_animation(); //clears the "animation"
    current_activity = null;
    change_location(current_location.name);
}

/**
 * @description Unlocks an activity and adds a proper message to the message log. NOT called on loading a save.
 * @param {Object} activity_data {activity, location_name}
 */
 function unlock_activity(activity_data) {
    if(!activity_data.activity.is_unlocked){
        activity_data.activity.is_unlocked = true;
        
        let message = "";
        if(locations[activity_data.location].activities[activity_data.activity.activity_name].unlock_text) {
           message = locations[activity_data.location].activities[activity_data.activity.activity_name].unlock_text+":<br>";
        }
        log_message(message + `解锁行动 "${activity_data.activity.activity_name}" - "${activity_data.location}"`, "activity_unlocked");
    }
}

//single tick of resting
function do_resting() {
    if(character.stats.full.health < character.stats.full.max_health)
    {
        const resting_heal_ammount = Math.max(character.stats.full.max_health * 0.02,2); 
        //todo: scale it with skill, because why not?; maybe up to x2 bonus

        character.stats.full.health += (resting_heal_ammount);
        if(character.stats.full.health > character.stats.full.max_health) {
            character.stats.full.health = character.stats.full.max_health;
        } 
        update_displayed_health();
    }

}

function do_sleeping() {
    if(character.stats.full.health < character.stats.full.max_health)
    {
        const sleeping_heal_ammount = Math.round(Math.max(character.stats.full.max_health * 0.1, 5));
        
        character.stats.full.health += (sleeping_heal_ammount);
        if(character.stats.full.health > character.stats.full.max_health) {
            character.stats.full.health = character.stats.full.max_health;
        } 
        update_displayed_health();
    }
}

function start_sleeping() {
    start_sleeping_display();
    is_sleeping = true;

    last_location_with_bed = current_location.name;
}

function end_sleeping() {
    is_sleeping = false;
    change_location(current_location.name);
    end_activity_animation();
}

function start_reading(book_key) {
    const book_id = JSON.parse(book_key).id;
    if(locations[current_location]?.parent_location) {
        return; //no reading in combat areas
    }

    if(is_reading === book_id) {
        end_reading();
        return; 
        //reading the same one, cancel
    } else if(is_reading) {
        end_reading();
    }

    if(book_stats[book_id].is_finished) {
        return; //already read
    }

    if(is_sleeping) {
        end_sleeping();
    }
    if(current_activity) {
        end_activity();
    }


    is_reading = book_id;
    start_reading_display(book_id);

    update_displayed_book(is_reading);
}

function end_reading() {
    // ★ 修改：不要粗暴调用 change_location，避免破坏玩家的其他活动状态
    const book_id = is_reading;
    is_reading = null;

    if(book_id) {
        update_displayed_book(book_id);
    }

    // 如果玩家正在做其他动作，不重置整个界面；如果没做动作，再恢复地点面板
    if(!current_activity) {
        reload_normal_location();
    } else {
        end_activity_animation();
    }
}

/**
 * 处理书籍阅读完成后的解锁奖励
 * @param {String} book_id 书籍的 id
 */
function apply_book_unlocks(book_id) {
    const unlocks = book_stats[book_id]?.unlocks;
    if(!unlocks) return;

    // 1. 解锁配方
	if(unlocks.recipes && unlocks.recipes.length > 0) {
		Object.keys(recipes).forEach(category => {
			Object.keys(recipes[category]).forEach(subcategory => {
				Object.keys(recipes[category][subcategory]).forEach(recipe_id => {
					const recipe = recipes[category][subcategory][recipe_id];
					// 按 id 或 name 匹配
					if(unlocks.recipes.includes(recipe_id) || unlocks.recipes.includes(recipe.name)) {
						if(!recipe.is_unlocked) {
							unlock_displayed_crafting_recipe({category, subcategory, recipe_id});
							log_message(`通过阅读解锁新配方: ${recipe.name}`, "activity_unlocked");
						}
					}
				});
			});
		});
	}

    // 2. 解锁地点
    if(unlocks.locations && unlocks.locations.length > 0) {
        unlocks.locations.forEach(loc_id => {
            if(locations[loc_id]) {
                unlock_location(locations[loc_id]);
            } else {
                console.warn(`书籍解锁地点失败：找不到地点 "${loc_id}"`);
            }
        });
    }

    // 3. 解锁对话
    if(unlocks.dialogues && unlocks.dialogues.length > 0) {
        unlocks.dialogues.forEach(dial_id => {
            if(dialogues[dial_id]) {
                dialogues[dial_id].is_unlocked = true;
                log_message(`解锁新对话: ${dialogues[dial_id].name}`, "activity_unlocked");
            }
        });
    }

    // 4. 解锁商人
    if(unlocks.traders && unlocks.traders.length > 0) {
        unlocks.traders.forEach(trader_id => {
            if(traders[trader_id]) {
                traders[trader_id].is_unlocked = true;
                log_message(`解锁新商人: ${traders[trader_id].name}`, "activity_unlocked");
            }
        });
    }

    // 5. 解锁姿态（秘法）
    if(unlocks.stances && unlocks.stances.length > 0) {
        unlocks.stances.forEach(stance_id => {
            unlock_combat_stance(stance_id); // 这个函数在 main.js 里已经有定义
        });
    }
	
    // 6. 解锁标记（新增）
    if(unlocks.flags && unlocks.flags.length > 0) {
        unlocks.flags.forEach(flag_id => {
            if(!global_flags[flag_id]) {
                global_flags[flag_id] = true;
                log_message(
                    flag_unlock_texts[flag_id] || `解锁新被动: ${flag_id}`,
                    "activity_unlocked"
                );
            }
        });
    }
/*     // ★ 刷新所有技能 tooltip（描述里现在会多出一行被动效果）
    Object.keys(skills).forEach(skill_id => {
        const skill = skills[skill_id];
		if(skill.is_unlocked) {
			update_displayed_skill_description(skill);
		}
    }); */	
	
	// ★ 强制重建整个技能栏，让所有 tooltip 立即使用最新的 global_flags 重新计算
	//import { clear_skill_list, clear_skill_bars, create_new_skill_bar, update_displayed_skill_bar } from "./display.js";

	clear_skill_list();     // 清空 skill_list DOM
	clear_skill_bars();     // 清空 skill_bar_divs 缓存

	Object.keys(skills).forEach(skill_id => {
		const skill = skills[skill_id];
		// 只重建已经可见（解锁且越过可见阈值）的技能
		if(skill.is_unlocked && skill.visibility_treshold <= skill.total_xp) {
			create_new_skill_bar(skill);
			update_displayed_skill_bar(skill, false);
		}
	});	
}

function do_reading() {
    item_templates[is_reading].addProgress();
    update_displayed_book(is_reading);
    add_xp_to_skill({skill: skills["Literacy"], xp_to_add: book_stats.literacy_xp_rate});
    
    if(book_stats[is_reading].is_finished) {
        log_message(`Finished the book "${is_reading}"`);
        
        // ★ 先结束阅读，再执行解锁逻辑（反过来也不会卡了）
        const finished_book = is_reading;
        end_reading();
        
        try {
            apply_book_unlocks(finished_book);
        } catch(error) {
            console.error("apply_book_unlocks 出错：", error);
        }
        
        update_character_stats();
    }
}

function get_current_book() {
    return is_reading;
}

/**
 * 
 * @param {*} selected_job location job property
 * @returns if current time is within working hours
 */
function can_work(selected_job) {
    //if can start at all
    if(!selected_job.infinite) {
        if(selected_job.availability_time.end > selected_job.availability_time.start) {
            //ends on the same day
            if(current_game_time.hour * 60 + current_game_time.minute > selected_job.availability_time.end*60
                ||  //too late
                current_game_time.hour * 60 + current_game_time.minute < selected_job.availability_time.start*60
                ) {  //too early
                
                return false;
            }
        } else {
            //ends on the next day (i.e. working through the night)        
            if(current_game_time.hour * 60 + current_game_time.minute > selected_job.availability_time.start*60
                //too late
                ||
                current_game_time.hour * 60 + current_game_time.minute < selected_job.availability_time.end*60
                //too early

            ) {  
                return false;
            }
        }
    }

    return true;
}

/**
 * 
 * @param {} selected_job location job property
 * @returns if there's enough time to earn anything
 */
function enough_time_for_earnings(selected_job) {

    if(!selected_job.infinite) {
        //if enough time for at least 1 working period
        if(selected_job.availability_time.end > selected_job.availability_time.start) {
            //ends on the same day
            if(current_game_time.hour * 60 + current_game_time.minute + selected_job.working_period - selected_job.working_time%selected_job.working_period > selected_job.availability_time.end*60
                ||  //not enough time left for another work period
                current_game_time.hour * 60 + current_game_time.minute < selected_job.availability_time.start*60
                ) {  //too early to start (shouldn't be allowed to start and get here at all)
                return false;
            }
        } else {
            //ends on the next day (i.e. working through the night)        
            if(current_game_time.hour * 60 + current_game_time.minute > selected_job.availability_time.start*60
                //timer is past the starting hour, so it's the same day as job starts
                && 
                current_game_time.hour * 60 + current_game_time.minute + selected_job.working_period  - selected_job.working_time%selected_job.working_period > selected_job.availability_time.end*60 + 24*60
                //time available on this day + time available on next day are less than time needed
                ||
                current_game_time.hour * 60 + current_game_time.minute < selected_job.availability_time.start*60
                //timer is less than the starting hour, so it's the next day
                &&
                current_game_time.hour * 60 + current_game_time.minute + selected_job.working_period  - selected_job.working_time%selected_job.working_period > selected_job.availability_time.end*60
                //time left on this day is not enough to finish
                ) {  
                return false;
            }
        }
    }

    return true;
}

/**
 * 
 * @param {String} dialogue_key 
 */
function start_dialogue(dialogue_key) {
    current_dialogue = dialogue_key;
    if(dialogue_key === "魔犀栖息地" || dialogue_key === "黑水矿脉") ensure_blackwater_entrance();
    if(dialogue_key.startsWith("归途") || dialogue_key === "灵宠契约") repair_return_shadow_unlocks();
    if(dialogue_key.startsWith("观星") || dialogue_key === "失落回廊调查") repair_observatory_unlocks();
    if(dialogue_key === "任务阁学姐") {
        const lines = dialogues[dialogue_key].textlines;
        lines["北境委托-兽群"].is_unlocked = !!locations["魔犀栖息地"]?.is_unlocked;
        lines["北境委托-硬角"].is_unlocked = !!locations["魔犀栖息地"]?.is_unlocked;
        lines["北境委托-黑水"].is_unlocked = !!locations["黑水溪谷"]?.is_unlocked;
        lines["北境委托-矿物"].is_unlocked = !!locations["黑水溪谷"]?.is_unlocked;
        lines["北境委托-魔晶"].is_unlocked = !!locations["黑水溪谷"]?.is_unlocked;
        lines["北境委托-血纹"].is_unlocked = !!locations["血纹转运仓库"]?.is_unlocked;
        lines["北境委托-精粹"].is_unlocked = !!locations["血纹转运仓库"]?.is_unlocked;
        lines["观星委托-星砂"].is_unlocked = !!locations["古代观星台 - 断阶哨道"]?.is_unlocked;
        lines["观星委托-铜片"].is_unlocked = !!locations["古代观星台 - 破碎观测室"]?.is_unlocked;
        lines["观星委托-棱晶"].is_unlocked = !!locations["失落回廊 - 折光镜廊"]?.is_unlocked;
        lines["观星委托-齿片"].is_unlocked = !!locations["古代观星台 - 星盘内环"]?.is_unlocked;
        lines["观星委托-残阵"].is_unlocked = !!locations["失落回廊 - 入口残阵"]?.is_unlocked;
        lines["观星委托-铭片"].is_unlocked = !!locations["失落回廊 - 门前庭"]?.is_unlocked;
    }
    // ★ v0.12.1 打开大会对话前先修一次：把"条件已经满足但被旧版本锁掉"的选项放回来
    if(dialogue_key === "炼丹大会事务") repair_meet_dialogue();
    // ★ v0.11 系统等级已到 6 的老档，进系统空间时补上【技能进化】
    if(dialogue_key === "查看系统词条" || dialogue_key === "技能进化") {
        repair_skill_evo_unlock();
        refresh_skill_evo_labels();
    }

    update_displayed_dialogue(dialogue_key);
}

function end_dialogue() {
    current_dialogue = null;
    reload_normal_location();
}
function reload_normal_location() {
    if(["地精火车 - 车厢","地精火车站"].includes(current_location?.name)) repair_train_defense_routes();
    if(["魔犀栖息地","黑水溪谷"].includes(current_location?.name)) ensure_blackwater_entrance();
    update_displayed_normal_location(current_location);
}
function get_enemy_killcount(){
    
    let K_sum = 0;
    Object.keys(enemy_killcount).forEach(key => {
        K_sum += enemy_killcount[key];
    });
    return K_sum;
}
function textline_special(t_key){
    let displayed_text = "";
        if(t_key == "quest_hint"){
            displayed_text += quest_hint_text();
        }
        else if(t_key == "DeathCount-1")
        {   
            displayed_text = "如今也算是历经了" + format_number(total_deaths)  + "次生死呢，<br>也知道了父亲大人的话是什么意思。";
        }
		else if(t_key.startsWith("ma_off_upgrade:")){
			const fromName = t_key.substring("ma_off_upgrade:".length);
			const result = tryUpgradeMaOff(fromName);
			displayed_text += result.msg;
		}		
        else if(t_key == "Realm-A3"){   
            displayed_text = `……<span class="realm_terra">${window.REALMS[character.xp.current_level][1]}</span>？！` ;
        }
        else if(t_key == "Realm-A4"){   
            let a4_realm = character.xp.current_level;
            if(a4_realm >= 12) displayed_text = `都到大地级中期了还不去？<br>再这样出去别说你是我女儿！<br>` ;
            else displayed_text = `你的自创剑法，<br>足以令你发挥出超过大地级五阶的实力。<br>` ;

            if(enemy_killcount["百方[荒兽森林 ver.][BOSS]"]) displayed_text += "...等会，百方已经被你揍哭了???<br>";
            else displayed_text += "待你历练有成，那区区百方，自是不足为惧！<br>";

            displayed_text += "家族秘境，每半年开启一次。<br>这段时间，你就留在家族，<br>巩固你当前的境界实力吧。";
            let T=(current_game_time.day-1)*10800+current_game_time.hour*60+current_game_time.minute;
            T=T%270000;
            T=270000-T;
            current_game_time.go_up(T)
            displayed_text += `<br><br>跳过了${Math.floor(T/10800)}血洛日,${Math.floor((T%10800)/60)}时,${T%60}分钟游戏内时间。`;
            displayed_text += `<br><br>在这段时间内， ${character.name} 修炼获取了 ${format_number(Math.sqrt(T*1e10))} 经验！`;
            add_xp_to_character(Math.sqrt(T*1e10),false);
            update_displayed_time();
        }
        else if(t_key == "A6-check"){
            displayed_text += `当前的灵阵强度是 ${inf_combat.A6.cur}层 , <br>上限是 ${inf_combat.A6.cap}层！`;
            displayed_text += `<br>当前的效果是： <br>敌人属性 +${inf_combat.A6.cur*8}%  <br>掉落 +${(Math.pow(1+inf_combat.A6.cur*0.08,1)*100-100).toFixed(2)}%<br>经验 +${(Math.pow(1+inf_combat.A6.cur*0.08,1.5)*100-100).toFixed(2)}%`;
        }   
        else if(t_key == "A6-up"){
            if(inf_combat.A6.cur < inf_combat.A6.cap){
                inf_combat.A6.cur++;
                if(inf_combat.A6.cur < 9999) displayed_text += `功率加大！当前强度：${inf_combat.A6.cur-1} -> ${inf_combat.A6.cur}`;
                else displayed_text += `灵阵功率已达绝对上限【9999】。`
                inf_combat.A6.cur = Math.min(inf_combat.A6.cur,9999);

            }
            else{
                displayed_text += `灵阵功率已达当前上限...<br>想要继续提高的话，先重新清理敌人吧。`;
            }
        }   
        else if(t_key == "A6-max"){
            if(inf_combat.A6.cur < inf_combat.A6.cap){
                let d_cur = inf_combat.A6.cur;
                inf_combat.A6.cur = inf_combat.A6.cap;
                if(inf_combat.A6.cur < 9999) displayed_text += `功率拉满！当前强度：${d_cur} -> ${inf_combat.A6.cur}`;
                else displayed_text += `灵阵功率已达绝对上限【9999】。`
                inf_combat.A6.cur = Math.min(inf_combat.A6.cur,9999);

            }
            else{
                displayed_text += `灵阵功率已达当前上限...<br>想要继续提高的话，先重新清理敌人吧。`;
            }
        }   
        else if(t_key == "A6-down"){
            if(inf_combat.A6.cur > 6){
                inf_combat.A6.cur--;
                displayed_text += `功率降低！当前强度：${inf_combat.A6.cur+1} -> ${inf_combat.A6.cur}`;
            }
            else{
                displayed_text += `如果想要少于五层的灵阵，直接去前面的区域就好了...`;
            }
        }  
        else if(t_key == "A7-begin"){
            let age=Math.round(current_game_time.year - 1359 + (current_game_time.era-31698)*10081);
            displayed_text += `能在<span class="realm_terra">${window.REALMS[character.xp.current_level][1]}</span>的境界 , <br>${age}岁的年龄，<br>走到结界湖这里，你已经是非常优秀的纳家后人。`;

            displayed_text += `<br>  若我纳家诞生一位天才，<br>或许能重新兴盛，替我报了未尽的仇怨。<br>`;

            if(character.xp.current_level >= 15) displayed_text += `结界已经松动到这种程度了吗...<br>之前，这里还只能容纳大地级中期以下的修者进入的。<br>`;
            if(age <= 12) displayed_text += `哇！！！居然如此年轻，我纳家振兴在即！<br>`;
            if(age >= 1000) displayed_text += `我寻思...在这里沉睡了一个纪元不到，<br>外面的宇宙规则都改了？<br>，大地级不应该只有0.1纪元的寿命的嘛...<br>`;
            else if(age >= 500) displayed_text += `喂喂，这里不是给纳家年轻人用的秘境吗...<br>`;
            else if(age >= 50) displayed_text += `诶，多少岁...算了啦。<br>有领悟在，什么时候开始都不迟！<br>`;
            
        }
        else if(t_key == "A7-exp"){
            add_xp_to_skill({skill: skills["Stance mastery"], xp_to_add: 9.999e11});
            displayed_text += `<br><br> 获取了9999亿【秘法精通】经验值。`;
        }
        else if(t_key == "bag"){
            add_xp_to_skill({skill: skills["breathe"], xp_to_add: 1});
			add_xp_to_skill({skill: skills["system"], xp_to_add: 50});
            //displayed_text += `<br><br> 获取了9999亿【秘法精通】经验值。`;
        }
        else if(t_key == "zhenfa"){
            add_xp_to_skill({skill: skills["Formation"], xp_to_add: 10});
        }		
        else if(t_key == "Alchemy"){
            add_xp_to_skill({skill: skills["Alchemy"], xp_to_add: 10});
            //displayed_text += `<br><br> 获取了9999亿【秘法精通】经验值。`;
        }		
        else if(t_key == "Farming"){
            add_xp_to_skill({skill: skills["Farming"], xp_to_add: 10});
            //displayed_text += `<br><br> 获取了9999亿【秘法精通】经验值。`;
        }	
		else if(t_key === "arena_enter_single") {
			enterArena("single");
		}
		else if(t_key === "arena_enter_wave10") {
			enterArena("wave10");
		}
		// ===== v0.08 剧情特殊效果 =====
		else if(t_key.startsWith("money:")){
			const amount = Number(t_key.substring("money:".length)) || 0;
			if(amount > 0){
				character.money += amount;
				update_displayed_money();
				log_message(`获得 ${format_money(amount)}。`, "location_reward");
				displayed_text += `<br><span style="color:gold">（获得 ${format_money(amount)}）</span>`;
			}
		}
		else if(t_key === "shop"){
			start_shop_minigame();
		}
		else if(t_key === "swamp_search_1"){
			displayed_text += swamp_search_step(1);
		}
		else if(t_key === "swamp_search_2"){
			displayed_text += swamp_search_step(2);
		}
		else if(t_key === "elf_thanks"){
			displayed_text += elf_thanks_restore();
		}
		else if(t_key === "seal_map"){
			displayed_text += seal_map_note();
		}
		else if(t_key === "elf_promo"){
			displayed_text += elf_promo();
		}
		else if(t_key == "linggen"){
			if(skills["system"].current_level <3){
				displayed_text += `【无灵根，不过可以回训练场杀敌解锁灵根】<br>`;
            }else{
				displayed_text += `【混沌灵根，世间绝无仅有的品质，放心测】<br>`;
			}
        }
		else if(t_key == "test"){
			if(skills["system"].current_level <3){
				displayed_text += `119号无灵根<br>`;
			}else{
				displayed_text += `这是……变异灵根？119号……混沌灵根!<br>`;
			}
			displayed_text += `${window.REALMS[character.xp.current_level][1]}.<br>`;
		}
        else if(t_key == "end1"){
			let h_cnt = 0;
            if(character.inventory["{\"id\":\""+"一级炼丹师徽章"+"\"}"] != undefined){
                h_cnt = character.inventory["{\"id\":\""+"一级炼丹师徽章"+"\"}"].count;
            }
			if(h_cnt >= 1){
				displayed_text += `都有一级炼丹师徽章了就不用来参加一级考核了吧……<br>`;
			}else{			
				let S_cnt = 0;
				if(character.inventory["{\"id\":\""+"强体丹"+"\"}"] != undefined){
					S_cnt = character.inventory["{\"id\":\""+"强体丹"+"\"}"].count;
				}
				if(S_cnt >= 1){
					remove_from_character_inventory([{ 
						item_key: ("{\"id\":\""+"强体丹"+"\"}"),           
						item_count: 1,
					}]);
					displayed_text += `考核通过，可以离开考场了<br>`;
					displayed_text += `林大师：我就知道你能过的，恭喜小友成为一级炼丹师<br>`;
					displayed_text += `这是获得一级炼丹师徽章，希望小友再接再厉<br>`;
					add_to_character_inventory([{ "item": getItem(item_templates["一级炼丹师徽章"]), "count": 1}]);
					locations["一级炼丹考核"].is_unlocked = false;
					locations["一级炼丹考核"].is_finished = true;
				}
			}
        }
        else if(t_key == "exam2_start"){
			const badge = character.inventory["{\"id\":\"一级炼丹师徽章\"}"]?.count || 0;
			if(badge < 1){
				displayed_text += `林大师：二级考核得先有一级徽章才行——你手上没有吧？<br>先去把一级考了吧。<br>`;
			} else {
				unlock_location(locations["二级炼丹考核"]);
				displayed_text += `林大师在你的报名表上盖了个印：进去吧。<br>丹方和三份药材都在案上，自己拿。<br>`;
			}
		}
		else if(t_key == "end2"){
			let h_cnt = 0;
            if(character.inventory["{\"id\":\""+"二级炼丹师徽章"+"\"}"] != undefined){
                h_cnt = character.inventory["{\"id\":\""+"二级炼丹师徽章"+"\"}"].count;
            }
			if(h_cnt >= 1){
				displayed_text += `都有二级炼丹师徽章了就不用来参加二级考核了吧……<br>`;
			}else{
				const pill_key = "{\"id\":\"凝元丹\"}";
				const has_pill = character.inventory[pill_key]?.count || 0;
				const badge1_key = "{\"id\":\"一级炼丹师徽章\"}";
				const has_badge1 = character.inventory[badge1_key]?.count || 0;

				if(has_pill < 1){
					displayed_text += `监考人摇了摇头：没有成丹，可不能算过。<br>（把炼好的【凝元丹】带在身上再来提交）<br>`;
				} else if (has_badge1 < 1) {
					displayed_text += `监考人翻了翻名册，皱起眉头：你连【一级炼丹师徽章】都没有，怎么来考二级？<br>（请先去考取一级徽章）<br>`;
				} else {
					// 扣除丹药和一级徽章
					remove_from_character_inventory([{ item_key: pill_key, item_count: 1 }]);
					remove_from_character_inventory([{ item_key: badge1_key, item_count: 1 }]);
					
					// 发放二级徽章
					add_to_character_inventory([{ item: getItem(item_templates["二级炼丹师徽章"]), count: 1 }]);
					
					log_message("通过二级炼丹师考核，获得【二级炼丹师徽章】。", "location_unlocked");
					log_message("消耗了【一级炼丹师徽章】。", "enemy_enhanced");
					displayed_text += `监考人验过成色，把一枚二级徽章推给你：恭喜，二级炼丹师。<br>「接下来的事，去找林大师谈吧。」<br>`;
					
					locations["二级炼丹考核"].is_unlocked = false;
					locations["二级炼丹考核"].is_finished = true;
					dialogues["与林大师对话"].textlines["二级考核"].is_unlocked = false;
					dialogues["与林大师对话"].textlines["二级通过"].is_unlocked = true;
					// 炼丹大会请柬：二级考核通过当天就投递至住宅信箱（仍需主动查看）
					inf_combat.ALCHEMY_MEET_DAY = current_game_time.day_count;
				}
			}
		}
		else if(t_key == "exam2_retry"){
            // 二级考核失败后的补考：只补齐到原本的三份药材，不重复赠送完整份数。
            const badge1 = character.inventory['{"id":"一级炼丹师徽章"}']?.count || 0;
            const badge2 = character.inventory['{"id":"二级炼丹师徽章"}']?.count || 0;
            const level = skills["Alchemy"]?.current_level || 0;
            const first_taken = !!dialogues["拿起二级丹方"]?.textlines?.["拿起二级丹方"]?.is_finished;
            if(badge2 > 0){
                displayed_text += "你已经是二级炼丹师，不需要再参加这场考核。<br>";
            } else if(badge1 < 1){
                displayed_text += "请先获得【一级炼丹师徽章】，再申请二级补考。<br>";
            } else if(!first_taken){
                displayed_text += "案上的首次考核材料还没领取，先阅读二级丹方并取用材料。<br>";
            } else if((character.inventory['{"id":"凝元丹"}']?.count || 0) > 0){
                displayed_text += "你已经有【凝元丹】了！先向监考人提交考核丹药，不必再领材料。<br>";
            } else if(level < 15){
                displayed_text += `你当前炼丹还不熟练（炼丹等级 ${level}）。<br>`;
                displayed_text += "先去练习一下，考核通过率会更高。【建议炼丹等级15～20】<br>";
            } else {
                const required = [
                    {name:"凝元草",count:6,per:2},
                    {name:"雪参",count:3,per:1},
                    {name:"大力参",count:3,per:1},
                ];
                const have = name => character.inventory[`{"id":"${name}"}`]?.count || 0;
                if(required.every(r => have(r.name) >= r.per)){
                    displayed_text += "你身上的材料还够炼制至少一枚【凝元丹】，先试着炼制，别浪费考核药材。<br>";
                } else {
                    const to_add = required.map(r => ({name:r.name,count:Math.max(0,r.count-have(r.name))}))
                                           .filter(r => r.count > 0);
                    if(to_add.length){
                        add_to_character_inventory(to_add.map(r => ({item:getItem(item_templates[r.name]),count:r.count})));
                        log_message("丹盟为二级补考补齐了三份凝元丹所需药材。", "location_reward");
                        displayed_text += "林大师重新配给你考核药材，背包材料补齐至三份【凝元丹】的用量。<br>";
                        displayed_text += "（只有剩余材料不足以再炼一枚时才能补领；不会重复赠送已持有的部分。）<br>";
                    }
                }
            }
        }
        else if(t_key == "alchemy_letter"){
			if(global_flags.alchemy_letter_sent){
				displayed_text += `信箱里已经空了。<br>`;
			} else if(!inf_combat.ALCHEMY_MEET_DAY){
				displayed_text += `信箱里什么都没有。<br>`;
			} else {
				const left = inf_combat.ALCHEMY_MEET_DAY - current_game_time.day_count;
				if(left > 0){
					displayed_text += `信箱里还没有新东西。<br><span style="color:#888">（离请柬送达还有 ${left} 天）</span><br>`;
				} else {
					global_flags.alchemy_letter_sent = true;
					add_to_character_inventory([{ item: getItem(item_templates["炼丹大会邀请函"]), count: 1 }]);
					log_message("住宅的信箱里多了一封【炼丹大会邀请函】。", "location_reward");
					displayed_text += `信封上压着丹盟的火漆印，是一株燃着火的草。<br>是炼丹大会的请柬。<br>`;
					displayed_text += `<span style="color:#888">（大会的正式内容还在筹备中，先把请柬收着吧。）</span><br>`;
				}
			}
		}
		// ===== v0.12 炼丹大会 =====
		else if(t_key == "meet_plan_approve"){
			const f_lv = skills["Formation"].current_level;
			const t_lv = skills["Talismans"].current_level;
			if(f_lv < 5 || t_lv < 5){
				displayed_text += `林大师扫了一眼你的手法：布阵 ${f_lv}/5、画符 ${t_lv}/5。<br>`;
				displayed_text += `「这点火候还上不了台面。先去学院练练，够了再来找我。」<br>`;
			} else {
				const venue = locations["炼丹大会会场"];
				if(!venue.is_unlocked) {
					venue.is_unlocked = true;
					log_message("解锁地点 炼丹大会会场", "location_unlocked");
				}
				const acts = venue.activities || {};
				if(acts["meet_formation_help"]) acts["meet_formation_help"].is_unlocked = true;
				if(acts["meet_talisman_help"]) acts["meet_talisman_help"].is_unlocked = true;
				inf_combat.MEET_PREP = inf_combat.MEET_PREP || { formation: 0, talisman: 0, _t: {} };
				displayed_text += `林大师把一张会场图纸推给你：「阵法两处、符箓两道，弄好了再来找我。」<br>`;
				displayed_text += `（去【炼丹大会会场】，用行动里的「协助布置阵法」「协助绘制符箓」推进进度，各两轮即可）<br>`;
			}
		}
		else if(t_key == "meet_round1_start"){
			if(global_flags.alchemy_meet_started){
				displayed_text += `初赛的钟已经响过了，台上还在炼丹呢。<br>`;
			} else {
				const P = inf_combat.MEET_PREP || { formation: 0, talisman: 0 };
				if((P.formation || 0) < 2 || (P.talisman || 0) < 2){
					displayed_text += `大会还没开始——布置还没做完：<br>`;
					displayed_text += `阵法：<b>${P.formation || 0}/2</b>　符箓：<b>${P.talisman || 0}/2</b><br>`;
					displayed_text += `<span style="color:#888">（在会场用「协助布置阵法」「协助绘制符箓」推进进度）</span><br>`;
				} else {
					global_flags.alchemy_meet_started = true;
					if(dialogues["炼丹大会事务"]?.textlines?.["大会开始"]) {
						dialogues["炼丹大会事务"].textlines["大会开始"].is_finished = true;
					}
					add_to_character_inventory([
						{ item: getItem(item_templates["清心丹配方"]), count: 1 },
						{ item: getItem(item_templates["凝元草"]), count: 10 },
						{ item: getItem(item_templates["雪参"]), count: 10 },
						{ item: getItem(item_templates["灵液"]), count: 20 },
					]);
					displayed_text += `钟响三声，大会开始。<br>看台坐得满满当当，中央三十座炼丹台同时点起了火。<br>`;
					displayed_text += `初赛的题目是【清心丹】——丹方和药材都摆在你案上了。<br>`;
					displayed_text += `炼出一枚成色合格的清心丹，再来提交。<br>`;
					unlock_textline("炼丹大会事务", "初赛提交");
				}
			}
		}
		else if(t_key == "meet_round1_submit"){
			const pill = "{\"id\":\"清心丹\"}";
			const cnt = character.inventory[pill]?.count || 0;
			if(global_flags.alchemy_round1_passed){
				displayed_text += `你已经通过初赛了，直接准备决赛的丹药吧。<br>`;
			} else if(cnt < 1){
				displayed_text += `监考的人摇了摇头：托盘是空的。<br>（先炼出【清心丹】再来提交）<br>`;
			} else {
				global_flags.alchemy_round1_passed = true;
				if(dialogues["炼丹大会事务"]?.textlines?.["初赛提交"]) {
					dialogues["炼丹大会事务"].textlines["初赛提交"].is_finished = true;
				}
				remove_from_character_inventory([{ item_key: pill, item_count: 1 }]);
				displayed_text += `清心丹过炉，色泽清透，杂质极少。<br>评委们交换了一下眼神，点了点头：<b>初赛通过。</b><br>`;
				displayed_text += `「决赛不一样。」有人把一张残破的纸推到你面前，「丹方是残缺的，只给十份材料。」<br>`;
				displayed_text += `「炼得出几枚、成色如何，全看你自己。」<br>`;
				add_to_character_inventory([
					{ item: getItem(item_templates["残缺的决赛丹方"]), count: 1 },
					{ item: getItem(item_templates["荒古莲"]), count: 10 },
					{ item: getItem(item_templates["凝元草"]), count: 20 },
					{ item: getItem(item_templates["雪参"]), count: 10 },
					{ item: getItem(item_templates["灵液"]), count: 30 },
				]);
				unlock_textline("炼丹大会事务", "决赛提交");
			}
		}
		else if(t_key == "meet_final_submit"){
			const pill = "{\"id\":\"九转回元丹\"}";
			const cnt = character.inventory[pill]?.count || 0;
			if(global_flags.alchemy_final_done){
				displayed_text += `决赛已经结束了——那位"第二名"还被捆在丹盟后院呢。<br>`;
			} else if(cnt < 1){
				displayed_text += `评委看了看空着的托盘：「一枚都没有？」<br>（决赛至少要炼成一枚【九转回元丹】再提交）<br>`;
			} else {
				global_flags.alchemy_final_done = true;
				if(dialogues["炼丹大会事务"]?.textlines?.["决赛提交"]) {
					dialogues["炼丹大会事务"].textlines["决赛提交"].is_finished = true;
				}
				// ★ 丹盟只给十份材料，评审也只收十枚（多炼的自己留着）
				const submit_cnt = Math.min(cnt, 10);
				remove_from_character_inventory([{ item_key: pill, item_count: submit_cnt }]);
				displayed_text += `你把 ${submit_cnt} 枚九转回元丹放上托盘。`;
				if(cnt > 10) displayed_text += `<span style="color:#888">（你炼出了 ${cnt} 枚，丹盟只收十份材料对应的量，多的自己收着）</span>`;
				displayed_text += `<br>评委们一枚一枚看过去，最后把成色最好的那枚举了起来。<br>`;
				displayed_text += `「残缺丹方能补到这种程度——本届冠军，就是这位了。」<br><br>`;
				displayed_text += `台下忽然有人站起来。是刚才拿了第二的那位散修。<br>`;
				displayed_text += `「不服。」他一边说一边往前走，袖口滑下去，露出一截扭曲的血纹。<br>`;
				displayed_text += `「我拿不到的东西，谁也别想拿。」<br><br>`;
				displayed_text += `会场四周的梁柱忽然亮起一片细密的纹路——阵法。<br>`;
				displayed_text += `埋在柱子里的符箓一张接一张炸开，雷光顺着地面扑向他。<br>`;
				unlock_location(locations["炼丹大会 - 决赛"], true);
				log_message("【阵法】与【符箓】已经发动，压制了邪教的属性！", "enemy_enhanced");
			}
		}
		// ===== v0.11 序：审问问到底 =====
		else if(t_key.startsWith("interrogation_clue_check:")){
			sync_interrogation_clue(t_key.substring("interrogation_clue_check:".length));
		}
        else if(t_key == "upgrade_ma_off"){
            // 检查材料
            const need = {
                "{\"id\":\"岩心\"}": 1,
                "{\"id\":\"晶石碎片\"}": 10,
                "{\"id\":\"铁矿石\"}": 20,
            };
            let ok = true;
            for(const k in need){
                if((character.inventory[k]?.count || 0) < need[k]) { ok = false; break; }
            }
            if(!ok){
                displayed_text += "材料不足！需要 岩心×1 + 晶石碎片×10 + 铁矿石×20。<br>";
            } else {
                for(const k in need){
                    remove_from_character_inventory([{ item_key: k, item_count: need[k] }]);
                }
                // 移除旧魔力抵消器
                if(character.equipment.special?.name === "魔力抵消器") {
                    character.equipment.special = null;
                }
                // 移除物品栏中的旧版本
                const oldKey = "{\"id\":\"魔力抵消器\"}";
                if(character.inventory[oldKey]) {
                    remove_from_character_inventory([{ item_key: oldKey, item_count: character.inventory[oldKey].count }]);
                }
                add_to_character_inventory([{ item: getItem(item_templates["魔力抵消器·壹"]), count: 1 }]);
                update_displayed_equipment();
                character.stats.add_all_equipment_bonus();
                update_character_stats();
                displayed_text += "升级成功！【魔力抵消器·壹】已放入物品栏。<br>";
            }
        }
		else if(t_key == "upgrade_ma_off_swamp"){
			const need = {
				"{\"id\":\"沼泽之心\"}":  1,
				"{\"id\":\"沼泽蔓藤\"}":  20,
				"{\"id\":\"毒腺草\"}":    10,
				"{\"id\":\"荒古莲\"}":    1,
			};
			let ok = true;
			for(const k in need){
				if((character.inventory[k]?.count || 0) < need[k]) { ok = false; break; }
			}
			if(!ok){
				displayed_text += "材料不足！需要 沼泽之心×1 + 沼泽蔓藤×20 + 毒腺草×10 + 荒古莲×1。<br>";
			} else {
				for(const k in need){
					remove_from_character_inventory([{ item_key: k, item_count: need[k] }]);
				}
				// ★ 从【壹】升级到【贰】
				if(character.equipment.special?.name === "魔力抵消器·壹"){
					character.equipment.special = null;
				}
				const oldKey = "{\"id\":\"魔力抵消器·壹\"}";
				if(character.inventory[oldKey]) {
					remove_from_character_inventory([{ item_key: oldKey, item_count: character.inventory[oldKey].count }]);
				}
				add_to_character_inventory([{ item: getItem(item_templates["魔力抵消器·贰"]), count: 1 }]);
				update_displayed_equipment();
				character.stats.add_all_equipment_bonus();
				update_character_stats();
				displayed_text += "升级成功！【魔力抵消器·贰】已放入物品栏。<br>";
			}
		}		
        else if(t_key == "buy_flag"){
            if(character.money < 5000){
                displayed_text += "余额不足！需要 5000C。<br>";
            } else {
                character.money -= 5000;
                add_to_character_inventory([{item: getItem(item_templates["阵旗"]), count: 10}]);
                update_displayed_money();
                displayed_text += "购买成功！阵旗×10 已放入物品栏。<br>";
            }
        }
        else if(t_key == "buy_core"){
            if(character.money < 20000){
                displayed_text += "余额不足！需要 20000C。<br>";
            } else {
                character.money -= 20000;
                add_to_character_inventory([{item: getItem(item_templates["阵法核心"]), count: 1}]);
                update_displayed_money();
                displayed_text += "购买成功！阵法核心×1 已放入物品栏。<br>";
            }
        }		
		else if(t_key == "formation_check"){
			inf_combat.formation = inf_combat.formation || {level: 0};
			const lv = inf_combat.formation.level;
			if(lv === 0){
				displayed_text += `尚未布置聚灵阵。<br>`;
				displayed_text += `布置需要：<b>阵法核心 ×1</b>，<b>阵旗 ×5</b>，<b>阵法技能等级 ≥ 5</b><br>`;
				displayed_text += `<br>聚灵阵会在[你的住宅]睡觉时缓慢提供额外经验。<br>`;
			} else {
				displayed_text += `当前聚灵阵等级：<b>${lv}</b><br>`;
				displayed_text += `[你的住宅]睡觉时额外获取 <b>${format_number(100 * lv * lv)}</b> 经验/秒<br>`;
				displayed_text += `<br>升级到 <b>${lv + 1}</b> 级需要：<br>`;
				displayed_text += `阵法核心 ×${lv + 1}，阵旗 ×${lv * 3 + 5}，阵法技能等级 ≥ ${5 + lv * 2}<br>`;
			}
		}
		else if(t_key == "formation_upgrade"){
			inf_combat.formation = inf_combat.formation || {level: 0};
			const lv = inf_combat.formation.level;
			const required_skill = 5 + lv * 2;
			const required_core = lv + 1;
			const required_flag = lv === 0 ? 5 : lv * 3 + 5;

			if(skills["Formation"].current_level < required_skill){
				displayed_text += `阵法技能等级不足！<br>需要 <b>${required_skill}</b> 级，当前 <b>${skills["Formation"].current_level}</b> 级。<br>`;
				displayed_text += `<br>提示：可以在阵法演练场练习阵法提升等级。<br>`;
				return displayed_text;
			}

			const core_key = "{\"id\":\"阵法核心\"}";
			const flag_key = "{\"id\":\"阵旗\"}";
			const core_owned = character.inventory[core_key]?.count || 0;
			const flag_owned = character.inventory[flag_key]?.count || 0;

			if(core_owned < required_core || flag_owned < required_flag){
				displayed_text += `材料不足！<br>`;
				displayed_text += `需要：阵法核心 ×${required_core}（拥有 ${core_owned}），阵旗 ×${required_flag}（拥有 ${flag_owned}）<br>`;
				displayed_text += `<br>提示：阵旗和阵法核心可在阵法楼【阵法商人】处购买。<br>`;
				return displayed_text;
			}

			remove_from_character_inventory([
				{item_key: core_key, item_count: required_core},
				{item_key: flag_key, item_count: required_flag},
			]);
			inf_combat.formation.level = lv + 1;
			displayed_text += `聚灵阵${lv === 0 ? "布置" : "升级"}成功！<br>`;
			displayed_text += `当前等级：<b>${inf_combat.formation.level}</b><br>`;
			displayed_text += `睡觉时额外获取 <b>${format_number(100 * (lv + 1) * (lv + 1))}</b> 经验/秒<br>`;

			log_message(`聚灵阵${lv === 0 ? "布置" : "升级"}到 ${inf_combat.formation.level} 级！`, "location_unlocked");
		}		
        else if(t_key == "huizhang"){
			let h_cnt = 0;
            if(character.inventory["{\"id\":\""+"一级炼丹师徽章"+"\"}"] != undefined){
                h_cnt = character.inventory["{\"id\":\""+"一级炼丹师徽章"+"\"}"].count;
            }
			if(h_cnt >= 1){
				displayed_text += `咦，你居然有一阶炼丹师徽章<br>`;
				displayed_text += `看来你已经有一定的炼丹水平了<br>`;
				displayed_text += `这本书你可以拿去看看<br>`;
			}else{
				displayed_text += `不知道你对炼丹有没有兴趣<br>`;
				displayed_text += `这本书你可以拿去看看，不过建议是先炼丹入门后在看<br>`;
				displayed_text += `主城有出售止血丹的材料可以拿来练手<br>`;
				displayed_text += `觉得差不多了也可以去主城丹盟考核下等级，很多地方都能用得到<br>`;
			}
        }		
		else if(t_key == "submit_zhaoze"){
			const kill = enemy_killcount["魔鬼藤母体[BOSS]"] || 0;
			if(kill < 1){
				displayed_text += `任务目标未完成！<br>`;
				displayed_text += `击杀【魔鬼藤母体[BOSS]】: <b>${kill}/1</b> ❌<br>`;
				displayed_text += `<br>提示: 前往【邪恶沼泽 - X】挑战即可。<br>`;
			} else {
				add_to_character_inventory([{item: getItem(item_templates["贡献点"]), count: 3000}]);
				log_message(`完成【邪恶沼泽清剿任务】，获取 贡献点 x3000`, "location_reward");
				displayed_text += `任务提交成功！<br>`;
				displayed_text += `获得 <b>贡献点 x3000</b> 的奖励。<br>`;
				// ★ 锁定任务：下次打开对话时该选项消失
				dialogues["任务阁学姐"].textlines["提交邪恶沼泽任务"].is_finished = true;
				dialogues["任务阁学姐"].textlines["提交邪恶沼泽任务完成"].is_unlocked = true;
			}
		}
		else if(t_key == "submit_kuangshan"){
			const kill = enemy_killcount["石精霸主[BOSS]"] || 0;
			const iron_key = "{\"id\":\"铁锭\"}";
			const iron_count = character.inventory[iron_key]?.count || 0;
			const kill_ok = kill >= 1;
			const iron_ok = iron_count >= 50;

			if(!kill_ok || !iron_ok){
				displayed_text += `任务目标未完成！<br>`;
				displayed_text += `击杀【石精霸主[BOSS]】: <b>${kill}/1</b> ${kill_ok ? "✔" : "❌"}<br>`;
				displayed_text += `持有【铁锭】: <b>${iron_count}/50</b> ${iron_ok ? "✔" : "❌"}<br>`;
				displayed_text += `<br>提示: 石精霸主位于【矿山 - X】；铁锭可通过开采后熔炼获取。<br>`;
			} else {
				// 先消耗铁锭，再给奖励
				remove_from_character_inventory([{item_key: iron_key, item_count: 50}]);
				add_to_character_inventory([{item: getItem(item_templates["贡献点"]), count: 2000}]);
				log_message(`完成【矿山清剿任务】，获取 贡献点 x2000`, "location_reward");
				displayed_text += `任务提交成功！<br>`;
				displayed_text += `消耗了 <b>铁锭 x50</b>。<br>`;
				displayed_text += `获得 <b>贡献点 x2000</b> 的奖励。<br>`;
				dialogues["任务阁学姐"].textlines["提交矿山任务"].is_finished = true;
				dialogues["任务阁学姐"].textlines["提交矿山任务完成"].is_unlocked = true;
			}
		}		
        else if(t_key == "A8-killcount"){
            let killcount = get_enemy_killcount();
            displayed_text += `目前为止，${character.name} <br>已经制造了 ${killcount} 份杀戮。<br><br>`;
            if(killcount < 5e4) displayed_text += `可以在这样的世界中，<br>不造下无谓的杀戮，<br>${character.name} 即使在整个燕岗领中<br>，也是最无瑕的大地级后期强者之一了。`;
            else if(killcount < 2e5) displayed_text += `在残酷的血洛大陆上，<br>弱肉强食无可厚非。<br>只要问心无愧，<br>敌人们就只是前进路上的踏板。`;
            else if(killcount < 1e6) displayed_text += `每当冰冷的敌人化作温暖的<br><b>宝石，刀币与价值点，</b><br>${character.name}就感到一股暖流从心中升起。<br>多多杀戮或许在遥远的未来可以促进吸收血洛晶，<br>但更重要的还是不要因杀意失去了理智。`;
            else{
                displayed_text += `纯洁的${character.name}<br>善良的${character.name}<br>乖孩子${character.name}<br>这是一场游戏<br>让我看看你到底能够<br>堕落的多么肮脏呢`;
            }
        }
        else if(t_key == "JY-check"){
            let C_HP = character.stats.full.max_health;
            let C_realm = character.xp.current_level;
            if(C_realm >= 22) displayed_text += `这个神像不足以给 ${character.name} 这样的强者赐福...`;
            else{
                displayed_text += `基于 ${format_number(C_HP)} 的生命力，<br>赐福一次的耗费为 ${format_money(Math.round(C_HP ** 1.35))}<br>`;
                let C_moon = current_game_time.moon();
                let MM1 = ["新月","蛾眉月","上弦月","盈凸月","满月","亏凸月","下弦月","残月"];
                let MM2 = ["生命恢复 1%","生命上限 x 1.5","暴击伤害 x 1.6","普攻倍率 x 1.4","攻击力 x 1.1","防御力 x 1.2","敏捷 x 1.2","速度 x 1.1"];
                displayed_text += `<br>目前的月相为 ${MM1[C_moon]}，<br>赐福内容为 ${MM2[C_moon]}.(1800s)`
                displayed_text += `<br>⚠️接受皎月祝福会清空原有状态效果⚠️`;
                
            }
        }
        else if(t_key == "LR-check"){
            let C_HP = character.stats.full.max_health;
            let C_realm = character.xp.current_level;
            if(C_realm >= 32){
                displayed_text += `这个神像仅能给 ${character.name} 这样的强者清空效果...`;
                displayed_text += `基于 ${format_number(C_HP)} 的生命力，<br>赐福一次的耗费为 ${format_money(Math.round(C_HP ** 1.4))}<br>`;
            }
            else{
                displayed_text += `基于 ${format_number(C_HP)} 的生命力，<br>赐福一次的耗费为 ${format_money(Math.round(C_HP ** 1.4))}<br>`;
                let C_time = current_game_time.hour + current_game_time.minute / 60;
                C_time = Math.floor(C_time / 22.5)
                let MM1 = ["0-23点","23-45点","45-67点","67-90点","90-113点","113-135点","135-157点","157-180点"];
                let MM2 = ["生命上限 x 1.8","生命恢复 1.5%","攻击伤害 x 1.2","攻击速度 x 1.15","牵制 [80% 效力]","魔攻 [20% 占比]","回风 [80% 倍率]","坚固 [8% 吸收线]"];
                displayed_text += `<br>目前的时段为 ${MM1[C_time]}，<br>赐福内容为 ${MM2[C_time]}.(1800s)`
                displayed_text += `<br>⚠️接受烈阳祝福会清空原有状态效果⚠️`;
                /*
                
<br>·乾:血量*1.8,兑:回血+1.5%,离:攻击*1.2,震:攻速*1.15.
<br>·巽:牵制80%,坎:魔攻20%,艮:回风/普攻倍率*0.8,坤:坚固(受伤上限8%/无副作用)

                */
                
            }
        }
        else if(t_key == "JY-sacrifice"){
            let C_realm = character.xp.current_level;
            if(C_realm >= 22) displayed_text += `这个神像不足以给 ${character.name} 这样的强者赐福...`;
            else{
                let C_money = Math.round(character.stats.full.max_health ** 1.35);
                if(character.money < C_money)
                {
                    displayed_text += `叮~余额不足！<br> ${format_money(character.money)} / ${format_money(C_money)}`;
                }
                else
                {
                    displayed_text += `钱包: ${format_money(character.money)} ->`;
                    character.money -= C_money;
                    displayed_text += `${format_money(character.money)}.<br>`;
                    update_displayed_money();
                    displayed_text += `原有的状态效果全部被皎月净化了！`;
                    
                    Object.keys(active_effects).forEach(key => {
                        delete active_effects[key];
                    });
                    let MM3 = ["新月","蛾眉月","上弦月","盈凸月","满月","亏凸月","下弦月","残月"];
                    let C_moon = current_game_time.moon();
                    let moon_effect = "皎月祝福·"+MM3[C_moon];
                    active_effects[moon_effect] = new ActiveEffect({...effect_templates[moon_effect], duration:1800});
                    
                    character.stats.add_active_effect_bonus();
                    update_character_stats();
                    update_displayed_effect_durations();
                    update_displayed_effects();


                }
            }
        }
        else if(t_key == "LR-sacrifice"){
            let C_realm = character.xp.current_level;
            
                let C_money = Math.round(character.stats.full.max_health ** 1.4);
                if(character.money < C_money)
                {
                    displayed_text += `叮~余额不足！<br> ${format_money(character.money)} / ${format_money(C_money)}`;
                }
                else
                {
                    displayed_text += `钱包: ${format_money(character.money)} ->`;
                    character.money -= C_money;
                    displayed_text += `${format_money(character.money)}.<br>`;
                    update_displayed_money();
                    displayed_text += `原有的状态效果全部被烈日净化了！`;
                    
                    Object.keys(active_effects).forEach(key => {
                        delete active_effects[key];
                    });
                    if(C_realm >= 32) displayed_text += `这个神像仅能给 ${character.name} 这样的强者清空效果...`;
                    else{
                        let MM3 = ["乾","兑","离","震","巽","坎","艮","坤"];
                        let C_time = current_game_time.hour + current_game_time.minute / 60;
                        C_time = Math.floor(C_time / 22.5)
                        let moon_effect = "烈日祝福·"+MM3[C_time];
                        active_effects[moon_effect] = new ActiveEffect({...effect_templates[moon_effect], duration:1800});
                        
                        character.stats.add_active_effect_bonus();
                        update_character_stats();
                        update_displayed_effect_durations();
                        update_displayed_effects();
                    }
                }
        }
		else if(t_key.startsWith("repeat_turnin:")){
			// ★ v0.10 可重复委托：repeat_turnin:奖励贡献点:材料=数量;材料=数量
			displayed_text += repeat_turnin(t_key.substring("repeat_turnin:".length));
		}
		else if(t_key === "train_group_stance"){
            // 教学时若还在基础姿态，直接换为洛恩刚教的群攻；其他自选姿态不强行覆盖。
            if(stances["群攻"]?.is_unlocked && current_stance === "normal") {
                change_stance("群攻");
                displayed_text += "<br><span style='color:lightgreen'>已自动装备【群攻】姿态，可在姿态栏手动切换。</span>";
            } else {
                displayed_text += "<br>已解锁【群攻】，可在姿态栏手动切换。";
            }
            repair_train_defense_routes();
        }
		else if(t_key === "train_board"){ train_board_enter(); }
		else if(t_key === "train_alarm"){ train_alarm_start(); }
		else if(t_key === "train_arrive"){ train_arrive_finish(); }
		else if(t_key === "train_to_habitat"){ train_to_habitat(); }
		else if(t_key === "habitat_purify"){ habitat_purify(); }
		else if(t_key === "pet_contract"){ pet_contract(); }
        else if(t_key === "pet_status"){ displayed_text += pet_contract_status(); }
        else if(t_key === "pet_growth_status"){ displayed_text += pet_growth_status(); }
        else if(t_key.startsWith("pet_mode:")){
            const mode = t_key.substring(9);
            set_pet_mode(mode);
            displayed_text += pet_strategy_status(mode);
        }
        else if(t_key === "pet_awakening"){ displayed_text += pet_awakening(); }
		else if(t_key.startsWith("skill_evo:")){
			// ★ v0.11 技能进化：status / buy_money / buy_kills / reset / add:<节点>
			const evo_cmd = t_key.substring("skill_evo:".length);
			if(evo_cmd === "status") displayed_text += skill_evo_status();
			else if(evo_cmd === "buy_money") displayed_text += skill_evo_buy("money");
			else if(evo_cmd === "buy_kills") displayed_text += skill_evo_buy("kills");
			else if(evo_cmd === "reset") displayed_text += skill_evo_reset();
			else if(evo_cmd.startsWith("add:")) displayed_text += skill_evo_add(evo_cmd.substring(4));
		}
		else if(t_key == "farm"){
            start_farm_minigame();
        }
		
        else if(t_key == "A7-reactor"){
            start_reactor_minigame();
        }
        else if(t_key == "freezing-engine"){
            start_engine_minigame();
        }
        else if(t_key == "grass-field"){
            start_grass_minigame();
        }
        else if(t_key == "ground-digging"){
            start_digging_minigame();
        }
        else if(t_key == "realm-II"){
            displayed_text += '在看到这冰蓝色六芒星阵时，我印证了很多东西……<br>';
            displayed_text += '曾经领悟的水元素秘法，<br>';
            displayed_text += '与火元素领域，彻底融合在了一起。<br>';
            displayed_text += '竟然……会有这么神异的现象产生。<br>';
            displayed_text += '互斥的两种元素，本该是极难相容。<br>';
            displayed_text += '可一旦达到完美的临界点，<br>';
            displayed_text += '便能迈入【冰火两重天】的玄妙之境，<br>';
            displayed_text += '迸发出不可思议的力量！<br>';
            if(skills["Neko_Realm"].current_level <= 29){
                    displayed_text += `，【火灵幻海】获取了51.2垓经验！<br>`;
            }
            else{
                    displayed_text += `【焰海霜天】获取了51.2垓经验...?<br>`;
                    displayed_text += `怎么领悟又已经突破了哇！也太能刷了叭！！<br>`;
            }
            add_xp_to_skill({skill: skills["Neko_Realm"], xp_to_add: 51.2e20,should_info:true,use_bonus:false},);
        }
        else if(t_key == "jjhzx"){

            if(character.equipment.special?.name == "结界湖之心")
            {
                character.equipment.special = null;
                add_to_character_inventory([{item: item_templates["结界湖之心·材"], count: 1}]);
                update_displayed_equipment(); 
                character.stats.add_all_equipment_bonus();
                update_displayed_stats();
                displayed_text += `你的【结界湖之心】已经被转化为【结界湖之心·材】，<br>可以继续升级为【飞船之心】。`;
                log_message("获取了 结界湖之心·材","combat_loot");
            }
            else displayed_text += `请将【结界湖之心】佩戴后再次尝试！`;
        }
        else if(t_key == "byzx"){

            if(character.equipment.special?.name == "冰原之心")
            {
                character.equipment.special = null;
                add_to_character_inventory([{item: item_templates["冰原之心·材"], count: 1}]);
                update_displayed_equipment(); 
                character.stats.add_all_equipment_bonus();
                update_displayed_stats();
                displayed_text += `你的【冰原之心】已经被转化为【冰原之心·材】，<br>可以继续升级为【幻境之心】。`;
                log_message("获取了 冰原之心·材","combat_loot");
            }
            else displayed_text += `请将【冰原之心】佩戴后再次尝试！`;
        }
        else if(t_key == "3-1-nanami"){
            if(character.equipment.special?.name == "纳娜米(飞船)") displayed_text += `(摸)可可,天空级一般来说不会发烧了哦。<br>她不是一直被你拽在身边，不肯放走吗?<br>`;
            else displayed_text += `是啊，迫不及待就离开了。<br>娜娜这孩子，也有一颗强者的心啊。<br>`;

            let hx_money = 1e18 / (current_game_time.day_count ** 2); 
            hx_money *= Math.random()*0.4+0.8;
            hx_money = Math.round(hx_money);
            displayed_text += `纳可姐妹修炼时长仅有${current_game_time.day_count}天，却双双突破天空级，<br>这绝对是燕岗领罕有的事情。无数人前来贺喜。<br>他们带来了总共${format_money(hx_money)}的礼品。<br>纳布又往里贴了20%，<br>平分给了纳可和纳娜米。<br>纳可收到了${format_money(Math.round(hx_money * 0.6))}`;
            character.money += Math.round(hx_money * 0.6);
            update_displayed_money();

            displayed_text += `[纳布]你姐姐的事，不用太担心。<br>你只管好好修炼，直到彻底成长起来，<br>到时候再去协助她就是。<br>`;
        }
        else if(t_key == 'C1-dog'){
            let S_cnt = 0;
            if(character.inventory["{\"id\":\""+"中等进化结晶碎片"+"\"}"] != undefined){
                S_cnt = character.inventory["{\"id\":\""+"中等进化结晶碎片"+"\"}"].count;
            }
            if(locations["古墓战 - II"].is_unlocked && !locations["古墓战 - II"].is_finished ){
                
                displayed_text += `我说，“饵料”已经布下！！<br>就算你有多的碎片也必须先打完这一只哇！`;
            }
            else{
                if(S_cnt >= 10){
                    remove_from_character_inventory([{ 
                        item_key: ("{\"id\":\""+"中等进化结晶碎片"+"\"}"),           
                        item_count: 10,
                    }]);
                    displayed_text += `“饵料”已经布下……(古墓战 - II 已解锁)`;
                    locations["古墓战 - II"].is_unlocked = true;
                    locations["古墓战 - II"].is_finished = false;
                    locations["古墓战 - II"].enemy_groups_killed = 0;

                }
                else{
                    displayed_text += `<img src='image/item/evolve_1e16_shard.png'>中等进化结晶碎片 数量不足……`;
                }
            }
        }
		else if(t_key == 'college'){
			locations["战斗学院"].is_unlocked = true;
			// 用 setTimeout 延迟到当前 start_textline 调用栈结束（
			// 也就是 start_dialogue + update_displayed_textline_answer 跑完）
			// 之后再显示旅行进度条，否则会被对话 UI 覆盖
			setTimeout(() => {
				start_traveling({
					destination: "战斗学院",
					duration: 40,      // ← 想要不同地方不同时长，改这里就行
					text: "飞舟行驶中...",
				});
			}, 0);
		}
		else if(t_key == 'collegetomain'){
			locations["主城"].is_unlocked = true;
			// 用 setTimeout 延迟到当前 start_textline 调用栈结束（
			// 也就是 start_dialogue + update_displayed_textline_answer 跑完）
			// 之后再显示旅行进度条，否则会被对话 UI 覆盖
			setTimeout(() => {
				start_traveling({
					destination: "主城",
					duration: 40,      // ← 想要不同地方不同时长，改这里就行
					text: "飞舟行驶中...",
				});
			}, 0);
		}	
		else if(t_key == 'maintokuangshan'){
			locations["矿山"].is_unlocked = true;
			// 用 setTimeout 延迟到当前 start_textline 调用栈结束（
			// 也就是 start_dialogue + update_displayed_textline_answer 跑完）
			// 之后再显示旅行进度条，否则会被对话 UI 覆盖
			setTimeout(() => {
				start_traveling({
					destination: "矿山",
					duration: 40,      // ← 想要不同地方不同时长，改这里就行
					text: "飞舟行驶中...",
				});
			}, 0);
		}
		else if(t_key == 'maintozhaoze'){
			locations["邪恶沼泽"].is_unlocked = true;
			// 用 setTimeout 延迟到当前 start_textline 调用栈结束（
			// 也就是 start_dialogue + update_displayed_textline_answer 跑完）
			// 之后再显示旅行进度条，否则会被对话 UI 覆盖
			setTimeout(() => {
				start_traveling({
					destination: "邪恶沼泽",
					duration: 30,      // ← 想要不同地方不同时长，改这里就行
					text: "飞舟行驶中...",
				});
			}, 0);
		}		
		else if(t_key == 'maincity'){
			let C_money = 1000;
			if(character.money < C_money)
			{
				displayed_text += `你的钱不够啊<br>`;
			}
			else
			{
				character.money -= C_money;
				update_displayed_money();
				displayed_text += `坐好了，这就送你到主城`;
				locations["主城"].is_unlocked = true;
				add_xp_to_skill({skill: skills["Traveling"], xp_to_add: 1});

				// 用 setTimeout 延迟到当前 start_textline 调用栈结束（
				// 也就是 start_dialogue + update_displayed_textline_answer 跑完）
				// 之后再显示旅行进度条，否则会被对话 UI 覆盖
				setTimeout(() => {
					start_traveling({
						destination: "主城",
						duration: 20,      // ← 想要不同地方不同时长，改这里就行
						text: "驿站马车行驶中...",
					});
				}, 0);
			}
		}
		else if(t_key == 'town'){
			let C_money = 1000;
			if(character.money < C_money)
			{
				displayed_text += `你的钱不够啊<br>`;
			}
			else
			{
				character.money -= C_money;
				update_displayed_money();
				displayed_text += `出发，回小镇~`;
				locations["乡村小镇"].is_unlocked = true;

				setTimeout(() => {
					start_traveling({
						destination: "乡村小镇",
						duration: 20,   // ← 同样，改这里即可
						text: "驿站马车行驶中...",
					});
				}, 0);
			}
		}
        else if(t_key.includes("dh")){
            let T_S = t_key;
            let pz_map = {"dh-sword":"血腥剑","dh-dagger":"影袭匕首","dh-bow":"惊魂弓"};//凭证
            let cs_map = {"dh-sword":1,"dh-dagger":1,"dh-bow":1};//cost
            //检查物品是否足够，扣除物品，如果不够就返回
            let pz_key = "{\"id\":\""+"学院武器兑换券"+"\"}";//凭证
            let C_pz = cs_map[T_S];//Cost_凭证
            if(character.inventory[pz_key] != undefined)
            {
                let T_cnt = Math.floor(character.inventory[pz_key].count/C_pz);
                if(T_cnt != 0) remove_from_character_inventory([{ 
                    item_key: pz_key,           
                    item_count: C_pz * T_cnt,
                }]);
                if(T_cnt != 0) add_to_character_inventory([{ "item": getItem(item_templates[pz_map[T_S]]), "count": T_cnt }]);
                displayed_text += `消耗了 ${C_pz * T_cnt} 个 学院武器兑换券，<br>`;
                displayed_text += `兑换了 ${T_cnt} 个 ${pz_map[T_S]}。<br>`;

            }
            else displayed_text += `未发现【学院武器兑换券】！<br>需要它才能兑换物品...`;
        }

        else if(t_key.includes("gf")){
            let T_S = t_key;
            // ★ 修正：把多余的、写错的键删掉，改成正确的 "gf-fenmo":"晶化粉末"
            let pz_map = {"gf-dagger":"影步要诀","gf-bow":"集中心法","gf-dan":"聚气丹","gf-skin":"炼体秘典","gf-sword":"剑心要诀","gf-traitstone":"词缀洗练石","gf-fenmo":"晶化粉末"};
            let cs_map = {"gf-dagger":10000,"gf-bow":10000,"gf-dan":3000,"gf-skin":10000,"gf-sword":10000,"gf-traitstone":8000,"gf-fenmo":20000};
            
            // 检查物品是否足够，扣除物品，如果不够就返回
            let pz_key = "{\"id\":\""+"贡献点"+"\"}";
            let C_pz = cs_map[T_S]; //Cost_凭证
            
            // ★ 防崩溃保护：如果没找到对应的物品，直接提示并返回，避免报错闪退
            let target_item_name = pz_map[T_S];
            if(!target_item_name || !item_templates[target_item_name]) {
                displayed_text += `兑换失败：找不到对应物品的配置信息 (${T_S})。<br>请联系作者修复！`;
                console.error(`兑换错误：T_S 为 "${T_S}"，但在 pz_map 或 item_templates 中找不到对应物品。`);
                return displayed_text;
            }

            if(character.inventory[pz_key] != undefined) {
                let T_cnt = Math.floor(character.inventory[pz_key].count / C_pz);
				if(T_cnt > 1){
					T_cnt = 1;
				}
				
                if(T_cnt != 0) {
                    remove_from_character_inventory([{ 
                        item_key: pz_key,           
                        item_count: C_pz * T_cnt,
                    }]);
                    
                    // ★ 判断如果是晶化粉末，给 50 个，其他给 1 个
                    let give_count = (T_S === "gf-fenmo") ? 50 : 1;
                    
                    add_to_character_inventory([{ "item": getItem(item_templates[target_item_name]), "count": give_count * T_cnt }]);
                    
                    displayed_text += `消耗了 ${C_pz * T_cnt} 个 贡献点，<br>`;
                    displayed_text += `兑换了 ${give_count * T_cnt} 个 ${target_item_name}。<br>`;
                } else {
                    displayed_text += `贡献点不足！需要 ${C_pz} 点才能兑换。<br>`;
                }
            }
            else displayed_text += `未发现【贡献点】！<br>需要它才能兑换物品...`;
        }
		
        else if(t_key.includes("pz")){
            let T_S = t_key;
            let pz_map = {"pz-Bq":"紫色刀币","pz-my":"秘银锭","pz-bs":"史诗黄宝石"};//凭证
            let cs_map = {"pz-Bq":250,"pz-my":30,"pz-bs":80};//cost
            //检查物品是否足够，扣除物品，如果不够就返回
            let pz_key = "{\"id\":\""+"荒兽凭证"+"\"}";//凭证
            let C_pz = cs_map[T_S];//Cost_凭证
            if(character.inventory[pz_key] != undefined)
            {
                let T_cnt = Math.floor(character.inventory[pz_key].count/C_pz);
                if(T_cnt != 0) remove_from_character_inventory([{ 
                    item_key: pz_key,           
                    item_count: C_pz * T_cnt,
                }]);
                if(T_cnt != 0) add_to_character_inventory([{ "item": getItem(item_templates[pz_map[T_S]]), "count": T_cnt }]);
                displayed_text += `消耗了 ${C_pz * T_cnt} 个 荒兽凭证，<br>`;
                displayed_text += `兑换了 ${T_cnt} 个 ${pz_map[T_S]}。<br>`;

            }
            else displayed_text += `未发现【<img src='image/item/B3_ear.png'>荒兽凭证】！<br>兑换点需要它才能兑换物品...`;
        }
        else if(t_key.includes("gacha")){
            let cnt = 1;
            if(t_key == 'gacha-10') cnt = 10;
            if(t_key == 'gacha-50') cnt = 50;
            let cur_cost = cnt==1?10:(cnt*9);
            let fj_key = "{\"id\":\""+"传承水晶·粉"+"\"}";//粉
            if(character.inventory[fj_key] != undefined)
            {

                let cur_cnt = character.inventory[fj_key].count;//目前的粉色数量
                if(cur_cnt >= cur_cost)
                    {
                    remove_from_character_inventory([{ 
                        item_key: fj_key,           
                        item_count: cur_cost,
                    }]);
                    //宝石母锭 & 幻境符文 & 紫晶碎片 & 天空级魂魄 & 传说红宝石：安慰奖，各12.4%
                    //魂晶锭 & 血莲鱼 & 传说绿宝石 & 宇宙币：罕见物品，各8% 还有8%
                    //血杀剑 & 冰柱鱼王 &中等进化结晶碎片：稀有物品，各2%
                    //【峰】：隐藏物品，兆分之一的概率
                    displayed_text += `抽奖结果：<br>`;
                    for(let c_num = 1;c_num <= cnt;c_num ++){
                        let gacha_RNG = Math.random();
                        let reward_list = {1:{1:"宝石母锭",2:"幻境符文",3:"紫晶碎片",4:"天空级魂魄",5:"绝音蕨",6:"绝音蕨"},2:{1:"魂晶锭",2:"血莲鱼",3:"传说绿宝石",4:"宇宙币"},3:{1:"血杀剑",2:"冰柱鱼王",3:"中等进化结晶碎片",4:"噬芒兰"},4:{1:"峰",2:"峰"}};
                        let reward_lvl = 0;
                        if(gacha_RNG<0.62) reward_lvl = 1;
                        else if(gacha_RNG<0.94

                        ) reward_lvl = 2;
                        else if(gacha_RNG<0.9999) reward_lvl = 3;
                        else{
                            let RNG2 = Math.random(),RNG3 = Math.random();
                            if(RNG2<0.0001 && RNG3<0.0001){
                                reward_lvl = 4;
                            }
                            else reward_lvl = 3;
                        }
                        let reward_total = (reward_lvl<=2)?(8-2*reward_lvl):(10-2*reward_lvl);
                        let reward_order = Math.floor(Math.random()*(reward_total))+1;
                        if(reward_order > reward_total) reward_order = reward_total;
                        let reward_name = reward_list[reward_lvl][reward_order];
                        let reward_style = {1:"style='filter:drop-shadow(0 0 5px #0f0)'",2:"style='filter:drop-shadow(0 0 9px #0cf) drop-shadow(0 0 9px #0f0) '",3:"style='filter: drop-shadow(0 0 12px #c0f) drop-shadow(0 0 9px #00f) drop-shadow(0 0 6px #0cf)'",4:"style='filter:drop-shadow(0 0 20px #f00) drop-shadow(0 0 20px #f00) drop-shadow(0 0 20px #f00) drop-shadow(0 0 20px #f00) drop-shadow(0 0 20px #f00)"}
                        add_to_character_inventory([{ "item": getItem(item_templates[reward_name]), "count": 1 }]);
                        displayed_text += `<img src=${item_templates[reward_name].image} ${reward_style[reward_lvl]}>`;
                        if(c_num%10 == 0) displayed_text += "<br><br>";
                        else displayed_text += ` , `

                        //<img src="https://picsum.photos/100" style="filter:drop-shadow(0 0 10px #0ff) drop-shadow(0 0 25px #0ff)">
                    }
                }
                else displayed_text += `【<img src='image/item/inherit_pink.png'>传承水晶·粉】不足！ ${cur_cnt} / ${cur_cost}`;

            }
            else displayed_text += `未发现【<img src='image/item/inherit_pink.png'>传承水晶·粉】！<br>需要它才能扭蛋...`;
        }
        else if(t_key == "lf-1"){
            displayed_text +=  `你的精神念力不错，又拥有 ${inf_combat.RM==2?"一":"二"}重领域，<br>
            你${(character.equipment.weapon==undefined)?("赤手空拳"):((character.equipment.weapon.weapon_type=="sword")?"手里的那把剑":"手里的那把三叉戟")},不适合你。<br>
            如果换成念力兵器，会更强。<br><br>
            这把我刚才手搓的【秘银月轮】，<br>
            还有这类月轮的制作方法，<br>
            就送给你了。
            `
            unlock_moonwheel();
            add_to_character_inventory([{item: getItem({...item_templates["秘银月轮"], quality: 159}), count: 1}]);
            log_message("提示:轮锋+轮芯的组装 现已解锁","enemy_enhanced")
        }
        else if(t_key == "lf-leave"){
            remove_from_character_inventory([{item_key:"{\"id\":\"峰\"}"}]);
        }
        else if(t_key == "kill-zh"){
            add_to_character_inventory([{item: getItem({...item_templates["晶化剑"], quality: 239}), count: 1}]);
            add_to_character_inventory([{ "item": getItem(item_templates["沼泽·荒兽肉块"]), "count": 5 }]);
            character.money += 259346107197056;
            update_displayed_money();
        }
        else if(t_key == "moonwheel-lv40"){
            add_xp_to_skill({skill: skills["Moonwheels"], xp_to_add: 2.99e20,should_info:true,use_bonus:false},);
        }
        else if(t_key == "realm-III"){
            if(skills["Neko_Realm"].current_level <= 34){
                    displayed_text += `【焰海霜天[领域二重]】获取了1.68秭经验！<br>`;
            }
            else{
                    displayed_text += `【焰海霜天[领域三重]】获取了1.68秭经验！<br>`;
                    displayed_text += `这次……能提前突破一点也不意外（笑！<br>`;
            }
            add_xp_to_skill({skill: skills["Neko_Realm"], xp_to_add: 1.68e24,should_info:true,use_bonus:false},);
            add_xp_to_skill({skill: skills["AquaElement"], xp_to_add: 3997e4,should_info:true,use_bonus:false},);
        }
        else if(t_key == "realm-IV"){
            if(skills["Neko_Realm"].current_level <= 39){
                    displayed_text += `【焰海霜天[领域三重]】获取了64秭经验！<br>（到现在，<br>在直面领域级强者，<br>感受其来自领域的威压之后，<br>本就临近突破的四重领域，<br>终于迈出了最后一步。）`;
                    
            }
            else{
                    displayed_text += `【出云落月[领域四重]】获取了64秭经验！<br>`;
                    displayed_text += `抱歉纱雪高考去了……别说突破了都有人48级了！喵啊啊啊！<br>`;
            }
            add_xp_to_skill({skill: skills["Neko_Realm"], xp_to_add: 64e24,should_info:true,use_bonus:false},);
        }else if(t_key == "S3-start"){
            inf_combat.S3 = {live:true,sp:0,b1:8,b2:8,b3:0};

        }
        else if(t_key == "qx-kill"){
            character.money += 923124981247561;
            global_flags['qx_status'] = 1;
            update_displayed_money();
        }else if(t_key == "qx-sox"){
            global_flags['qx_status'] = 2;
            current_game_time.go_up(10800);
        }
        else if(t_key == "lq-kill"){
            character.money += 5810358643364656;
            global_flags['lq_status'] = 1;
            update_displayed_money();
        }else if(t_key == "lq-sox"){
            global_flags['lq_status'] = 2;
            current_game_time.go_up(32400);
        }
        else if(t_key == "heartdemon-lord"){
            displayed_text += `[心魔之主]哼，自爆！<br>恐怕云霄级强者来了，<br>都扛不住16兆伤害吧！<br>`;
            let qz_perc = global_flags["qz_percent"];
            displayed_text += `……哈？压制${100 - qz_perc}%,牵制${qz_perc}%?<br>`;
            if(qz_perc < 30) displayed_text += `哈哈哈——恐惧牵制又如何？<br>你不会的技能，我又从何模仿起呢？<br>强行抹杀！汇集心魔的一切力量，<br>誓要令你……彻底沉眠！`;
            else if(qz_perc < 70) displayed_text += `你还偷看燕岗领五大禁书之一的牵制书！<br>自己从来没用过，也不想用……<br>只是为了坑我吗！<br>……强行抹杀……汇集力量……<br>令你，彻底沉眠！`;
            else displayed_text += `牵制书不愧是燕岗领五大禁书之一……<br>该死，我的力量已经十不存一。<br>你到底从哪里搞到的这个？<br>外面那帮黄不拉几的商人，<br>还是某个封闭许久的老坟？<br><br>唏，可以和解吗？`
        }
        else if(t_key == "save"){
                var a = window.document.createElement('a');
                a.href = window.URL.createObjectURL(new Blob([save_to_file()], {type: 'text/plain'}));
                a.download = `Autosave_corrupt_prevention`;

                document.body.appendChild(a);
                a.click();

                document.body.removeChild(a);
        }
        else if(t_key.includes("P3")){
            if(t_key == "P3-1"){
                displayed_text += global_flags['lq_status']==1?"原本的强榜第二，也不是蓝柒，而是<span style='color:aqua'>冰蓝</span>。<br>不过，她倒在了黎明前的黑暗中……":`喏，我旁边这位也不是蓝柒，而是<span style='color:aqua'>冰蓝</span><br><br>[冰蓝]……嗯嗯……`;
            }if(t_key == "P3-2"){
                displayed_text += global_flags['qx_status']==1?"例如秋兴就是一例……<br>不过倒也不用担心冰家追下追杀令。<br>作为死士，在危机四伏的水牢中遇难，<br>也在所难免。":`<br>[秋兴]哎啊啊，小姐。<br>这种说法有点太残忍了吧？<br>家主大人待我等不薄，<br>我等也不过是奉命行事。`;
            }if(t_key == "P3-3"){
                displayed_text += global_flags['lq_status']==1?"[纳可]那，之所以排出强榜是为了……<br><br>[冰溪月]哎呀呀，这你得去问冰蓝了……<br>最新一代的强榜还是她一手操办的呢。":`[纳可]那，蓝柒……冰蓝小姐，<br>之所以排出强榜是为了？<br><br>[冰蓝]……左阿是一个戒心很重的人。<br>我将实力控制在天空级六阶，<br>长此以往，他必然会有疑心。<br>【强榜】是一种掩饰，<br>这让左阿误以为我是那种享受者，<br>压制他人，高高在上的家伙。<br><br>[莫尔]是的，而且在那老贼的眼中，<br>这样一个榜单，反而看似对他的杀戮规则有益。<br>呵，他也以为自己能轻松掌控全局。`;
            }
            if(t_key == "P3-4"){
                let kr = (global_flags['qx_status']==1?1:0) + (global_flags['lq_status']==1?1:0);
                if(kr == 0){
                    displayed_text += "[冰蓝]两位，大恩不言谢。<br>自此之后，凡我族血脉所及之处，<br>便敬二位为坐上宾，<br>即便献上性命，也定护你们周全。<br><br>[冰溪月]哦哦，气场很足的嘛。<br>话说小蓝你今天，<br>一次性说了这么多话？有点难得呀。<br>是时候了，回家了哦。<br>纳可小姐……谢谢你。<br>拿着这个，后会有期啦。<br><br>冰溪月玉手一挥，<br>一枚镌刻着<span style='color:aqua'>冰</span>字的玉简落入纳可手中。"
                    add_to_character_inventory([{ "item": getItem(item_templates["冰家玉简"]), "count": 1}]);
                    //获取冰家玉简(价值1000u)
                }
                if(kr == 1){
                    displayed_text += "[冰溪月]两位，虽说有些许摩擦，<br>但冤家宜解不宜结，<br>毕竟小姐也是唯一成功破局之人。<br>纳可小姐……谢谢你。<br>拿着这个，后会有期啦。<br><br>冰溪月玉手一挥，<br>一叠369枚<span class='coin coin_moneyQa' >宇宙币</span>落入纳可手中。"
                    character.money += 369e15;
                    //获取888u
                }
                if(kr == 2){
                    displayed_text += "[冰溪月]两位……<br>虽然破局之人是你们，<br>但你们的杀念属实太重。<br>在被你杀掉之前，<br>我还是先溜为妙。<br><br>冰溪月玉手一捏，<br>一枚镌刻着<span style='color:aqua'>冰</span>字的玉简被捏碎，<br>她的身影也消散在空气中。"
                    //杀了俩还想要东西？
                }
            }

        }//Past-3 第三幕boss战后多种判定
        else if(t_key == "age-check"){
            let age=Math.round(current_game_time.year - 1374 + (current_game_time.era-31698)*10081);
            // 1374年 15岁 进入时封水牢(RPG标准世界线)
            displayed_text += `${age}年了呐！！<br>`
            if(age<10) displayed_text += `家族里的人都说你们很快就会回来。<br>看来我也是瞎操心一趟。`;
            else if(age<100) displayed_text += `虽然那个历练地点是峰大哥建议的……<br>但以后还是不要离开那么久，好吗？<br>`;
            else if(age<1000) displayed_text += `得亏你们还记得回来……<br>再不回来的话，<br>家族都不知道谁继承了。`
            else displayed_text += `满燕岗城都在传，<br>曾经惊才绝艳的纳可姐妹，<br>双双陨落在了那座出不去的冰宫！<br>再晚回来几年，你们估计连纳家都看不到了。`
        }
        return displayed_text;
}

/**
 * 
 * @param {String} textline_key 
 */
function start_textline(textline_key){
    const dialogue = dialogues[current_dialogue];
    const textline = dialogue.textlines[textline_key];

	for(let i = 0; i < textline.unlocks.flags.length; i++) {
		const flag_name = textline.unlocks.flags[i];
		const flag = global_flags[flag_name];
		if(!flag) {
			global_flags[flag_name] = true;

			// ★ 有文案就显示文案；没有文案就只记 console，不在 UI 里刷 undefined
			if(flag_unlock_texts[flag_name]) {
				log_message(`${flag_unlock_texts[flag_name]}`, "activity_unlocked");
			} else {
				console.log(`[flag] 已解锁内部标记 "${flag_name}"（未登记 UI 文案，不显示于消息栏）`);
			}
		}
	}
	for(let i = 0; i < textline.unlocks.items.length; i++) {
		const item_data = textline.unlocks.items[i];
		const item_id = item_data.item_name;
		const count = item_data.count || 1;

		if(!item_templates[item_id]) {
			console.error(`[start_textline] item_templates["${item_id}"] 未定义，跳过（对话：${current_dialogue}，行：${textline_key}）`);
			continue;
		}

		log_message(`${character.name} 获取了 "${item_id}" x${count}`);

		if(item_data.quality != undefined) {
			add_to_character_inventory([{
				item: getItem({...item_templates[item_id], quality: item_data.quality}),
				count: count
			}]);
		} else {
			add_to_character_inventory([{
				item: item_templates[item_id],
				count: count
			}]);
		}
	}

    if(textline.unlocks.money && typeof textline.unlocks.money === "number") {
        character.money += textline.unlocks.money;
        log_message(`${character.name} earned ${format_money(textline.unlocks.money)}`);
        update_displayed_money();
    }

    for(let i = 0; i < textline.unlocks.dialogues.length; i++) { //unlocking dialogues
        const dialogue = dialogues[textline.unlocks.dialogues[i]];
        if(!dialogue.is_unlocked) {
            dialogue.is_unlocked = true;
            log_message(`You can now talk with ${dialogue.name}`, "activity_unlocked");
        }
    }

    for(let i = 0; i < textline.unlocks.traders.length; i++) { //unlocking traders
        const trader = traders[textline.unlocks.traders[i]];
        if(!trader.is_unlocked) {
            trader.is_unlocked = true;
            log_message(`解锁新商人: ${trader.name}`, "activity_unlocked");
        }
    }

    for(let i = 0; i < textline.unlocks.textlines.length; i++) { //unlocking textlines
        const dialogue_name = textline.unlocks.textlines[i].dialogue;
        for(let j = 0; j < textline.unlocks.textlines[i].lines.length; j++) {
            if(dialogues[dialogue_name].textlines[textline.unlocks.textlines[i].lines[j]] == undefined)
            {
                console.error(`未定义的对话: NPC[${dialogue_name}] - 对话[${textline.unlocks.textlines[i].lines[j]}]`);
                console.log(textline.unlocks);
            }
            dialogues[dialogue_name].textlines[textline.unlocks.textlines[i].lines[j]].is_unlocked = true;
        }
    }

    for(let i = 0; i < textline.unlocks.locations.length; i++) { //unlocking locations
        unlock_location(locations[textline.unlocks.locations[i]]);
    }

    for(let i = 0; i < textline.unlocks.stances.length; i++) { //unlocking locations
        unlock_combat_stance(textline.unlocks.stances[i]);
    }

    for(let i = 0; i < textline.locks_lines.length; i++) { //locking textlines
        dialogue.textlines[textline.locks_lines[i]].is_finished = true;
    }

    if(textline.unlocks.activities) { //unlocking activities
        for(let i = 0; i < textline.unlocks.activities.length; i++) { //unlock 
            unlock_activity({location: locations[textline.unlocks.activities[i].location].name, 
                             activity: locations[textline.unlocks.activities[i].location].activities[textline.unlocks.activities[i].activity]});
        }
    }
    if(textline.otherUnlocks) {
        textline.otherUnlocks();
    }
    let displayed_text = textline.text;
    if(textline.unlocks.spec != "" && textline.unlocks.spec != undefined)
    {
        displayed_text += textline_special(textline.unlocks.spec);
    }
/*
赐福消耗当前生命上限^1.40的钱币，
获取延续游戏时间1days[即1800s]的一个buff。

8种月相分别对应：
血量上限-暴击概率-暴击伤害-普攻倍率-攻击力-防御-敏捷-速度。
x1.5    x1.5     x1.6    x1.4    x1.2  x1.2 x1.2 x1.1 */
    start_dialogue(current_dialogue);
    update_displayed_textline_answer(displayed_text);
}

function unlock_combat_stance(stance_id) {
    if(!stances[stance_id]) {
        console.warn(`Tried to unlock stance "${stance_id}", but no such stance exists!`);
        return;
    }

    stances[stance_id].is_unlocked = true;
    update_displayed_stance_list();
    log_message(`解锁了一个秘法: "${stances[stance_id].name}"`, "location_unlocked") 
}

function change_stance(stance_id, is_temporary = false) {
    if(is_temporary) {
        if(!stances[stance_id]) {
            throw new Error(`No such stance as "${stance_id}"`);
        }
        if(!stances[stance_id].is_unlocked) {
            throw new Error(`Stance "${stance_id}" is not yet unlocked!`)
        }

    } else {
        selected_stance = stance_id;
        update_displayed_stance();
        // 切换姿态时顺手刷新一下数值（技能等级会随横扫成长）
        if(typeof update_stance_tooltip === "function") {
            try { update_stance_tooltip(stance_id); } catch(e) { /* 面板未初始化时忽略 */ }
        }
    }
    
    current_stance = stance_id;

    update_character_stats();
    reset_combat_loops();
}

/**
 * @description handle faving/unfaving of stances
 * @param {String} stance_id 
 */
function fav_stance(stance_id) {
    if(faved_stances[stance_id]) {
        delete faved_stances[stance_id];
    } else if(stances[stance_id].is_unlocked){
        faved_stances[stance_id] = true;
    } else {
        console.warn(`Tried to fav a stance '${stance_id}' despite it not being unlocked!`);
    }
    update_displayed_faved_stances();
}

/**
 * @description sets attack cooldowns and new enemies, either from provided list or from current location, called whenever a new enemy group starts
 * @param {List<Enemy>} enemies 
 */
function set_new_combat({enemies} = {}) {
    if(!current_location.get_next_enemies){
        clear_all_enemy_attack_loops();
        clear_character_attack_loop();
        return;
    }
    current_enemies = enemies || current_location.get_next_enemies();
    for(let id = 0;id < current_enemies.length;id+=1){
        current_enemies[id].pos = id;
        //console.log("标记了第",id,"位敌人")
    }
    clear_all_enemy_attack_loops();
    for(const enemy of current_enemies) {
        updateStarGateAdaptation(enemy);
        updateArchiveBossPhase(enemy);
        updateLostnameBossPhase(enemy);
    }
    apply_weapon_spawn_traits();   // ★ 新增，放在这里
    let character_attack_cooldown = 1/(character.stats.full.attack_speed);
    enemy_attack_cooldowns = [...current_enemies.map(x => 1/x.stats.attack_speed)];

    let fastest_cooldown = [character_attack_cooldown, ...enemy_attack_cooldowns].sort((a,b) => a - b)[0];
    //scale all attacks to be not faster than 10 per second
    if(fastest_cooldown < 0.1) {
        const cooldown_multiplier = 0.1/fastest_cooldown;
        
        character_attack_cooldown *= cooldown_multiplier;
        for(let i = 0; i < current_enemies.length; i++) {
            enemy_attack_cooldowns[i] *= cooldown_multiplier;
            enemy_timer_variance_accumulator[i] = 0;
            enemy_timer_adjustment[i] = 0;
            enemy_timers[i] = [Date.now(), Date.now()];
        }
    } else {
        for(let i = 0; i < current_enemies.length; i++) {
            enemy_timer_variance_accumulator[i] = 0;
            enemy_timer_adjustment[i] = 0;
            enemy_timers[i] = [Date.now(), Date.now()];
        }
    }

    //attach loops
    // 安全使用
    for(let i = 0; i < (current_enemies?.length || 0); i++) {
        do_enemy_attack_loop(i, 0, 1,true);
    }
    if((current_enemies?.length || 0)!=0)
    {
    set_character_attack_loop({base_cooldown: character_attack_cooldown});
    
    update_displayed_enemies();
    update_displayed_health_of_enemies();
    }
    // ★ v0.08 精灵小队的场外箭雨支援
    start_arrow_rain_support();
    // ★ v0.10 词条：新一场战斗，重置蓄势/时封计时
    reset_trait_combat_state();
    // ★ v0.12 炼丹大会决赛：阵法压制 + 符箓先手
    if(current_location && current_location.name === "炼丹大会 - 决赛") {
        apply_meet_battle_prep();
    }
}

/**
 * ★ v0.12 炼丹大会决赛的场地准备：
 * 阵法压制敌人全属性 15%，预先埋下的符箓先手炸一次。
 */
function apply_meet_battle_prep(){
    if(!current_enemies || current_enemies.length === 0) return;
    for(const e of current_enemies) {
        if(!e || !e.stats) continue;
        e.stats.attack *= 0.85;
        e.stats.defense *= 0.85;
        e.stats.agility *= 0.85;
    }
    log_message("【阵法】会场阵纹亮起，黑雾里的身影被压制了：攻击/防御/敏捷 -15%。", "hero_regened");
    for(const e of current_enemies) {
        if(!e || !e.stats || !e.is_alive) continue;
        const dmg = e.stats.max_health * 0.12;
        e.stats.health -= dmg;
        log_message(`【符箓】预埋的雷符炸开，对 ${e.name} 造成 ${format_number(dmg)} 点伤害。`, "enemy_attacked_critically");
    }
    update_displayed_health_of_enemies();
}

/**
 * ★ v0.11 序：三条线索都问完之后，把【追问·残图】放出来。
 * 线索选项执行时 unlocks.spec 会调用它（"interrogation_clue_check:<刚问的那条>"）。
 * 用「刚问的那条」补进去，是因为 locks_lines 在本行执行完才把它标成 is_finished。
 * @param {String} just_asked 刚问完的线索 key
 */
function sync_interrogation_clue(just_asked){
    const d = dialogues["炼丹大会事务"];
    if(!d || !d.textlines["追问·残图"]) return;
    const ask = d.textlines["追问·残图"];
    if(ask.is_finished) return;   // 已经问死了，别把选项放回来
    const clues = ["线索·药", "线索·图", "线索·门"];
    const all_asked = clues.every(k => k === just_asked || d.textlines[k]?.is_finished);
    if(all_asked) ask.is_unlocked = true;   // 同一个对话里的选项，直接放开即可，不走 unlock_textline 的消息提示
}

/**
 * ★ v0.12.1 修复：旧版本把「大会开始 / 初赛提交 / 决赛提交」挂在 locks_lines 上，
 * 条件不满足时点一次就会被永久隐藏。这里在进入会场、打开大会对话时自动补回
 * 那些"其实还能做"的选项（老存档也能救回来）。
 */
function repair_meet_dialogue(){
    const d = dialogues["炼丹大会事务"];
    if(!d || !d.textlines) return;
    const inv = (id) => character.inventory[`{"id":"${id}"}`]?.count || 0;

    // 大会开始：布置够两轮却还没开始
    if(!global_flags.alchemy_meet_started) {
        const P = inf_combat.MEET_PREP || {};
        if((P.formation || 0) >= 2 && (P.talisman || 0) >= 2) {
            const t = d.textlines["大会开始"];
            if(t && t.is_finished) t.is_finished = false;
        }
    }
    // 初赛提交：手里有清心丹但初赛还没通过
    if(!global_flags.alchemy_round1_passed && inv("清心丹") > 0) {
        const t = d.textlines["初赛提交"];
        if(t && (t.is_finished || !t.is_unlocked)) {
            t.is_finished = false;
            t.is_unlocked = true;
        }
    }
    // 决赛提交：手里有九转回元丹但还没交
    if(!global_flags.alchemy_final_done && inv("九转回元丹") > 0) {
        const t = d.textlines["决赛提交"];
        if(t && (t.is_finished || !t.is_unlocked)) {
            t.is_finished = false;
            t.is_unlocked = true;
        }
    }
    // ★ v0.11 序：三条线索都问完的存档，补出【追问·残图】
    // （旧版本在「线索·门」后面就是 v0.10 终点，没有这一项；老档走到这里要能接上）
    const ask = d.textlines["追问·残图"];
    if(ask && !ask.is_finished && !ask.is_unlocked) {
        const clues = ["线索·药", "线索·图", "线索·门"];
        if(clues.every(k => d.textlines[k]?.is_finished)) {
            ask.is_unlocked = true;
        }
    }
    // ★ v0.11 序：审问已经问死（追问·残图 完成）→ 【审问邪教执事】入口也收掉，
    // 否则人死了，玩家还能点进去再"审"一遍（旧版本 locks_lines 只锁了追问本身）
    if(ask && ask.is_finished && d.textlines["审问"] && !d.textlines["审问"].is_finished) {
        d.textlines["审问"].is_finished = true;
    }
}

// ======================================================================
// ★ v0.11 技能进化：金钱 / 杀敌数 → 进化点 → 进化树加点（可洗点）
// 数据存在 inf_combat.SKILL_EVO（随存档），属性走 character.stats 的
// flat/multiplier.skill_evo 两个独立桶，重算即可完全撤销。
// ======================================================================
const SKILL_EVO_NODES = [
    { id: "edge",    name: "锋锐", kind: "mult", stat: "attack_power",    per: 0.02,  desc: "攻击力 +2%/级" },
    { id: "wall",    name: "铁壁", kind: "mult", stat: "defense",         per: 0.03,  desc: "防御 +3%/级" },
    { id: "vital",   name: "生机", kind: "mult", stat: "max_health",      per: 0.03,  desc: "生命上限 +3%/级" },
    { id: "swift",   name: "疾风", kind: "mult", stat: "agility",         per: 0.02,  desc: "敏捷 +2%/级" },
    { id: "quick",   name: "迅捷", kind: "mult", stat: "attack_speed",    per: 0.01,  desc: "攻击速度 +1%/级" },
    { id: "precise", name: "精准", kind: "flat", stat: "crit_rate",       per: 0.005, desc: "暴击率 +0.5%/级" },
    { id: "fury",    name: "战意", kind: "flat", stat: "crit_multiplier", per: 0.03,  desc: "暴击伤害 +3%/级" },
    // —— 三个武器被动：读对应书籍解锁后才能加点 ——
    { id: "sword",  name: "剑心", kind: "weapon", skill: "Swords", weapon: "sword", per: 0.005,
      desc: "持剑时全属性 +0.5%/级", require_flag: "is_sword_heart_unlocked", book: "剑心要诀" },
    { id: "dagger", name: "影步", kind: "weapon", skill: "Daggers", weapon: "dagger", per: 0.005,
      desc: "持匕首时闪避与反击 +0.5%/级", require_flag: "is_shadow_step_unlocked", book: "影步要诀" },
    { id: "bow",    name: "集中", kind: "weapon", skill: "Bows", weapon: "bow", per: 0.005,
      desc: "持弓时命中与攻速 +0.5%/级", require_flag: "is_bow_focus_unlocked", book: "集中心法" },
];
const SKILL_EVO_MAX_LEVEL = 10;
const SKILL_EVO_MONEY_BASE = 1e7;     // 第 1 点：1000 万
const SKILL_EVO_KILL_BASE = 300;      // 第 1 点：300 击杀
const SKILL_EVO_GROWTH = 1.5;         // 每多一点，价格 ×1.5
const SKILL_EVO_UNLOCK_SYSTEM_LEVEL = 6;

function skill_evo_state(){
    if(!inf_combat.SKILL_EVO || typeof inf_combat.SKILL_EVO !== "object") {
        inf_combat.SKILL_EVO = { points: 0, bought: 0, kills_used: 0, alloc: {} };
    }
    const s = inf_combat.SKILL_EVO;
    s.points = s.points || 0;
    s.bought = s.bought || 0;
    s.kills_used = s.kills_used || 0;
    s.alloc = s.alloc || {};
    return s;
}

function skill_evo_next_cost(s){
    const st = s || skill_evo_state();
    const mul = Math.pow(SKILL_EVO_GROWTH, st.bought);
    return { money: Math.round(SKILL_EVO_MONEY_BASE * mul), kills: Math.round(SKILL_EVO_KILL_BASE * mul) };
}

function skill_evo_spent(s){
    return Object.values(s.alloc).reduce((a, b) => a + (Number(b) || 0), 0);
}

/** 按当前加点重算 skill_evo 属性桶（洗点后调用即可完全撤销） */
function skill_evo_recalc(){
    const s = skill_evo_state();
    character.stats.flat.skill_evo = {};
    character.stats.multiplier.skill_evo = {};
    // 三个武器被动：把进化等级交给 character，由 add_weapon_type_bonuses 叠加
    character.skill_evo_levels = {
        Swords: s.alloc.sword || 0,
        Daggers: s.alloc.dagger || 0,
        Bows: s.alloc.bow || 0,
    };
    for(const node of SKILL_EVO_NODES) {
        const lv = s.alloc[node.id] || 0;
        if(lv <= 0 || node.kind === "weapon") continue;
        if(node.kind === "mult") {
            character.stats.multiplier.skill_evo[node.stat] =
                (character.stats.multiplier.skill_evo[node.stat] || 1) * (1 + node.per * lv);
        } else {
            character.stats.flat.skill_evo[node.stat] =
                (character.stats.flat.skill_evo[node.stat] || 0) + node.per * lv;
        }
    }
    update_character_stats();
    // 让三个武器被动的技能条描述跟着刷新（否则要等升级/换装才会更新）
    for(const sid of ["Swords", "Daggers", "Bows"]) {
        if(skills[sid] && typeof update_displayed_skill_bar === "function") {
            try { update_displayed_skill_bar(skills[sid], false); } catch(e) { /* 面板未初始化时忽略 */ }
        }
    }
}

/** 把一个节点的累计加成写成 “当前 +X%” 的形式 */
function skill_evo_current_text(node, lv){
    const val = node.per * lv * 100;
    const shown = Math.round(val * 100) / 100;
    return "当前 +" + shown + "%";
}

function skill_evo_status(){
    const s = skill_evo_state();
    const c = skill_evo_next_cost(s);
    const kill_left = Math.max(0, get_enemy_killcount() - s.kills_used);
    let out = "<br>可用进化点：<b>" + s.points + "</b>　（已兑换 " + s.bought + " 次）<br>";
    out += "下一点：<b>" + format_money(c.money) + "</b> 或 <b>" + format_number(c.kills) + "</b> 击杀（杀敌余量 " + format_number(kill_left) + "）<br><br>";
    for(const node of SKILL_EVO_NODES) {
        const lv = s.alloc[node.id] || 0;
        let suffix = "";
        if(node.require_flag && !global_flags[node.require_flag]) {
            suffix = "　<span style='color:#888'>（未解锁：读《" + node.book + "》）</span>";
        }
        out += "【" + node.name + "】LV" + lv + "　" + node.desc + "，" + skill_evo_current_text(node, lv) + suffix + "<br>";
    }
    return out;
}

/**
 * @param {String} currency "money" | "kills"
 */
function skill_evo_buy(currency){
    const s = skill_evo_state();
    const c = skill_evo_next_cost(s);
    if(currency === "money") {
        if(character.money < c.money) {
            return "<br>钱不够：需要 <b>" + format_money(c.money) + "</b>，你现在只有 " + format_money(character.money) + "。<br>";
        }
        character.money -= c.money;
        update_displayed_money();
        log_message("【技能进化】消耗 " + format_money(c.money) + "，兑换了 1 点进化点。", "activity_unlocked");
    } else {
        const kill_left = Math.max(0, get_enemy_killcount() - s.kills_used);
        if(kill_left < c.kills) {
            return "<br>杀敌数不够：需要 <b>" + format_number(c.kills) + "</b>，你还有 " + format_number(kill_left) + " 没兑换。<br>";
        }
        s.kills_used += c.kills;
        log_message("【技能进化】消耗 " + format_number(c.kills) + " 击杀，兑换了 1 点进化点。", "activity_unlocked");
    }
    s.bought += 1;
    s.points += 1;
    return "<br>兑换成功，获得 <b>1</b> 点进化点（现有 <b>" + s.points + "</b> 点）。<br>" +
           "<span style='color:#888'>下一点价格会涨：" + format_money(skill_evo_next_cost(s).money) + " 或 " + format_number(skill_evo_next_cost(s).kills) + " 击杀。</span><br>";
}

/**
 * @param {String} nodeId 进化树节点 id
 */
function skill_evo_add(nodeId){
    const s = skill_evo_state();
    const node = SKILL_EVO_NODES.find(n => n.id === nodeId);
    if(!node) return "";
    if(node.require_flag && !global_flags[node.require_flag]) {
        return "<br>【" + node.name + "】还没解锁——先去图书馆读《" + node.book + "》。<br>";
    }
    const lv = s.alloc[nodeId] || 0;
    if(s.points < 1) return "<br>没有可用的进化点——先去兑换。<br>";
    if(lv >= SKILL_EVO_MAX_LEVEL) return "<br>【" + node.name + "】已经满级（" + SKILL_EVO_MAX_LEVEL + " 级）了。<br>";
    s.points -= 1;
    s.alloc[nodeId] = lv + 1;
    skill_evo_recalc();
    const now = skill_evo_current_text(node, lv + 1);
    return "<br>【" + node.name + "】提升到 <b>LV" + (lv + 1) + "</b>：" + node.desc + "，" + now + "<br>" +
           "剩余进化点：<b>" + s.points + "</b><br>";
}

function skill_evo_reset(){
    const s = skill_evo_state();
    const refund = skill_evo_spent(s);
    if(refund < 1) return "<br>还没有加点，没什么可洗的。<br>";
    s.points += refund;
    s.alloc = {};
    skill_evo_recalc();
    log_message("【技能进化】洗点，退回 " + refund + " 点。", "activity_unlocked");
    return "<br>洗点完成，退回 <b>" + refund + "</b> 点。花掉的金钱/杀敌不返还。<br>";
}

// ===== v0.11 批次②：栖息地 =====

/** 对地图之后：车厢里多出“去魔犀栖息地” */
function train_to_habitat(){
    const car = locations["地精火车 - 车厢"];
    const hab = locations["魔犀栖息地"];
    const st = locations["地精火车站"];
    if(!car || !hab) return;
    hab.is_unlocked = true;
    const herd = locations["魔犀栖息地 - 兽群"];
    if(herd) herd.is_unlocked = true;
    if(!car.connected_locations.some(c => c.location && c.location.name === "魔犀栖息地")) {
        car.connected_locations.push({ location: hab, custom_text: "去魔犀栖息地" });
    }
    if(st && !car.connected_locations.some(c => c.location && c.location.name === "地精火车站")) {
        car.connected_locations.push({ location: st, custom_text: "下车（回站台）" });
    }
    if(!hab.connected_locations.some(c => c.location && c.location.name === "地精火车 - 车厢")) {
        hab.connected_locations.push({ location: car, custom_text: "回车厢" });
    }
    // 保留北境矿洞入口，避免旧剧情覆盖整个出口数组
    ensure_blackwater_entrance();
    repair_train_defense_routes();
}

/** 修复老存档：契约成立后，确保黑水溪谷在栖息地出口列表中。 */
function ensure_blackwater_entrance(){
    const hab = locations["魔犀栖息地"];
    const valley = locations["黑水溪谷"];
    if(!hab || !valley || !global_flags.pet_contract) return;
    if(!Array.isArray(hab.connected_locations)) hab.connected_locations = [];
    if(!hab.connected_locations.some(c => c.location === valley)) {
        hab.connected_locations.push({location: valley, custom_text:"沿黑水向北（黑水溪谷）"});
    }
    const upstream = dialogues["魔犀栖息地"]?.textlines?.["上游"];
    const d = dialogues["黑水矿脉"];
    if(!upstream?.is_finished && !valley.is_unlocked && !global_flags.blackwater_bank_cleared) {
        if(upstream) upstream.is_unlocked = true;
        return;
    }
    valley.is_unlocked = true;
    if(upstream) upstream.is_finished = true;
    const bank = locations["黑水溪谷 - 污染兽群"];
    if(bank) bank.is_unlocked = true;
    if(d) {
        d.is_unlocked = true;
        const lines = d.textlines;
        if(lines["溪水"]) lines["溪水"].is_unlocked = !!global_flags.blackwater_bank_cleared;
        if(lines["矿工"] && !lines["矿工"].is_finished) lines["矿工"].is_unlocked = !!(global_flags.blackwater_bank_cleared && lines["溪水"]?.is_finished);
    }
}

/** 净化：消耗一张净化符；战斗图保留，玩家可以继续刷材料 */
function habitat_purify(){
    const key = "{\"id\":\"净化符\"}";
    if(character.inventory[key]?.count > 0) {
        remove_from_character_inventory([{ item_key: key, item_count: 1 }]);
        log_message("消耗了一张【净化符】。", "enemy_enhanced");
    }
}

// v0.13.2：灵宠属性、能力与说明共用配置。后续蜕变按顺序追加至 PET_GROWTH_STAGES。
const PET_BASE_MULTIPLIERS = {attack_power:1.05, defense:1.05, max_health:1.10};
const PET_BASE_CLEANSE_INTERVAL = 30;
const PET_STRATEGIES = {
    guard: {name:"犀王守护", flavor:"魔犀牛王挡在你身前。", multipliers:{defense:1.05}},
    charge: {name:"破岩冲锋", flavor:"魔犀牛王蓄势待发。", multipliers:{attack_power:1.03}},
    cleanse: {name:"净化之角", flavor:"犀牛王用恢复净化光泽的断角触碰你。", multipliers:{}}
};
const PET_GROWTH_STAGES = [
    {
        name:"首次净化蜕变",
        done_flag:"pet_awakening_done",
        require_flag:"return_shadow_council_done",
        unlock_hint:"完成归途暗影的三方合议后开放。",
        materials:[["硬角碎片",6],["净化灵晶",2],["污染精粹",6]],
        multipliers:{attack_power:1.01, defense:1.02, max_health:1.02},
        cleanse_interval:24,
    },
];

function get_pet_profile(mode = global_flags.pet_mode || "guard"){
    const multipliers = {...PET_BASE_MULTIPLIERS};
    const strategy = Object.prototype.hasOwnProperty.call(PET_STRATEGIES, mode) ? PET_STRATEGIES[mode] : undefined;
    const completed = [];
    let cleanse_interval = PET_BASE_CLEANSE_INTERVAL;
    const multiply = factors => {
        Object.keys(factors).forEach(key => {
            multipliers[key] = (multipliers[key] ?? 1) * factors[key];
        });
    };
    if(strategy) multiply(strategy.multipliers);
    for(const stage of PET_GROWTH_STAGES){
        if(!global_flags[stage.done_flag]) continue;
        multiply(stage.multipliers);
        if(stage.cleanse_interval != null) cleanse_interval = stage.cleanse_interval;
        completed.push(stage);
    }
    return {mode, strategy, multipliers, cleanse_interval, completed};
}

function format_pet_multipliers(multipliers){
    const names = {attack_power:"攻击", defense:"防御", max_health:"生命上限"};
    return Object.entries(multipliers).map(([key, value]) => {
        const percent = Number(((value - 1) * 100).toFixed(4));
        return `${names[key] || key} ${percent >= 0 ? "+" : ""}${percent}%`;
    }).join("　");
}

function pet_strategy_ability(profile){
    if(profile.mode === "cleanse")
        return `重伤存在时，每累计${profile.cleanse_interval}秒尝试削减一层重伤。`;
    if(profile.strategy)
        return `额外乘算：${format_pet_multipliers(profile.strategy.multipliers)}。`;
    return "无额外策略加成。";
}

function pet_growth_effect_text(stage, previous_interval){
    let text = `永久额外乘算：${format_pet_multipliers(stage.multipliers)}。`;
    if(stage.cleanse_interval != null && stage.cleanse_interval !== previous_interval)
        text += `<br>能力强化：净化策略削减重伤的间隔由${previous_interval}秒缩短到${stage.cleanse_interval}秒。`;
    return text;
}

function pet_current_bonus_text(profile){
    let text = `<br><b>【当前契约总加成】</b><br>${format_pet_multipliers(profile.multipliers)}`;
    // 总加成已经包含基础契约、当前策略和所有已完成的蜕变，以下只作来源说明。
    text += `<br><span style='color:#a8b6ad'>（以上为灵宠自身的乘算总加成，已包含当前策略和已完成的蜕变。）</span>`;
    if(profile.completed.length){
        text += `<br><b>【已完成培养】</b>`;
        for(const stage of profile.completed)
            text += `<br>${stage.name}：${format_pet_multipliers(stage.multipliers)}（永久额外乘算）`;
    }
    return text;
}

function pet_contract_status(){
    if(!global_flags.pet_contract) return "尚未缔结灵宠契约。";
    const profile = get_pet_profile();
    return `<b>【魔犀牛王】</b><br>基础契约：${format_pet_multipliers(PET_BASE_MULTIPLIERS)}<br>`+
        `当前策略：${profile.strategy?.name || "未选择"}<br>${pet_strategy_ability(profile)}`+
        pet_current_bonus_text(profile)+
        "<br>可随时切换辅助策略。<br><span style='color:#a8b6ad'>（契约共享生命：它不会死，你也不会因为它死。）</span>";
}

function pet_strategy_status(mode){
    if(!global_flags.pet_contract) return "尚未缔结灵宠契约。";
    const profile = get_pet_profile(mode);
    return `${profile.strategy?.flavor || ""}<br><b>当前策略：${profile.strategy?.name || "未选择"}</b><br>`+
        pet_strategy_ability(profile)+pet_current_bonus_text(profile);
}

function pet_growth_status(){
    if(!global_flags.pet_contract) return "尚未缔结灵宠契约。";
    let text = "可选择守护、冲锋或净化三种辅助策略。";
    let previous_interval = PET_BASE_CLEANSE_INTERVAL;
    for(const stage of PET_GROWTH_STAGES){
        text += `<br><br><b>【${stage.name}】</b><br>`;
        if(global_flags[stage.done_flag]){
            text += `<span style='color:#9edb9b'>已完成${stage.name}。</span><br>`;
            text += pet_growth_effect_text(stage, previous_interval);
        } else {
            text += `尚未完成。<br>${stage.name}需${stage.materials.map(([id,amount]) => `${id}×${amount}`).join("、")}。<br>`;
            text += "完成后："+pet_growth_effect_text(stage, previous_interval);
            if(stage.require_flag && !global_flags[stage.require_flag])
                text += `<br>${stage.unlock_hint}`;
        }
        if(stage.cleanse_interval != null) previous_interval = stage.cleanse_interval;
    }
    return text;
}

/** 契约灵宠：基础、策略和已完成的蜕变均独立乘算（跟存档走） */
function apply_pet_bonus(){
    if(!global_flags.pet_contract) return;
    character.stats.multiplier.pet = get_pet_profile().multipliers;
    if(dialogues["灵宠契约"]) dialogues["灵宠契约"].is_unlocked = true;
    ensure_blackwater_entrance();
    // 老档补：已经契约过但系统词条还没解锁
    const line = dialogues["查看系统词条"]?.textlines?.["契约灵宠"];
    if(line && !line.is_unlocked) line.is_unlocked = true;
    update_character_stats();
}

let pet_cleanse_ticks = 0;
function in_game_pet_cleanse_tick(){
    pet_cleanse_ticks += 1;
    if(pet_cleanse_ticks < get_pet_profile("cleanse").cleanse_interval) return false;
    pet_cleanse_ticks = 0;
    return true;
}

function pet_awakening(){
    const stage = PET_GROWTH_STAGES[0];
    if(!global_flags.pet_contract || !global_flags[stage.require_flag])
        return "<br>林大师尚未完成对血纹的分析，灵宠仍需稳定观察。<br>";
    if(global_flags[stage.done_flag]) return "<br>魔犀牛王已完成净化蜕变，无须再次消耗材料。<br>";
    // 所有材料均可在旧北境循环获得；绝不消耗唯一的血纹核心。
    const needs = stage.materials;
    const missing = needs.filter(([id,amount]) => (character.inventory[`{"id":"${id}"}`]?.count || 0) < amount);
    if(missing.length) return "<br>蜕变材料不足：" + missing.map(([id,amount]) =>
        `${id} ${character.inventory[`{"id":"${id}"}`]?.count || 0}/${amount}`).join("、") + "。<br>";
    remove_from_character_inventory(needs.map(([id,amount])=>({item_key:`{"id":"${id}"}`,item_count:amount})));
    global_flags[stage.done_flag] = true;
    apply_pet_bonus();
    log_message("灵宠·魔犀牛王完成首次净化蜕变！", "activity_unlocked");
    return "<br><b>【魔犀牛王·净化蜕变】</b>断角的金色纹路终于稳定。<br>"+
        pet_growth_effect_text(stage, PET_BASE_CLEANSE_INTERVAL)+"<br>";
}

function set_pet_mode(mode){
    if(!global_flags.pet_contract || !["guard","charge","cleanse"].includes(mode)) return;
    global_flags.pet_mode = mode;
    apply_pet_bonus();
    log_message("魔犀牛王切换辅助策略：" + ({guard:"守护",charge:"冲锋",cleanse:"净化"}[mode]), "activity_unlocked");
}

function pet_contract(){
    global_flags.pet_contract = true;
    apply_pet_bonus();
    // 系统词条里挂一条【契约灵宠】，玩家随时能看到
    const line = dialogues["查看系统词条"]?.textlines?.["契约灵宠"];
    if(line && !line.is_unlocked) line.is_unlocked = true;
    log_message("灵宠契约成立：魔犀牛王与你共享生命。", "activity_unlocked");
}

// ===== v0.11 批次①：火车三个剧情动作 =====

/**
 * 北境火车剧情读档/失败恢复：按“警报 → 第一战 → 洛恩教学 → 第二战 → 车长/地图”重建车厢出入口。
 * connected_locations 是运行时数组，原存档不会保存动态追加的战斗入口。
 * 不重置敌人波次、生命、装备、奖励、战斗平衡，也不跳过未完成的剧情。
 */
function repair_train_defense_routes(){
    const car = locations["地精火车 - 车厢"];
    const st = locations["地精火车站"];
    const first = locations["火车防御战 - 一"];
    const second = locations["火车防御战 - 二"];
    const hab = locations["魔犀栖息地"];
    const lines = dialogues["地精火车车厢"]?.textlines;
    if(!car || !first || !second || !lines) return;

    // 未上车的新档一律不提前解锁，避免从普通车站绕过剧情。
    const boarded = !!(car.is_unlocked || dialogues["地精火车站"]?.textlines?.["上车"]?.is_finished);
    if(!boarded) return;
    car.is_unlocked = true;

    const mapRead = !!(global_flags.train_map_read || lines["对地图"]?.is_finished);
    const secondDone = !!(global_flags.train_def2_done || second.is_finished ||
        lines["感谢"]?.is_unlocked || lines["感谢"]?.is_finished || mapRead);
    const firstDone = !!(global_flags.train_def1_done || first.is_finished ||
        lines["教学"]?.is_unlocked || lines["教学"]?.is_finished || secondDone);
    const alarm = !!(lines["警报"]?.is_finished || firstDone);
    const taught = !!(lines["教学"]?.is_finished || (firstDone && stances["群攻"]?.is_unlocked));

    // 同时兼容旧存档：通关标记、一次性地图和剧情解锁可能有一项缺失。
    if(firstDone){
        global_flags.train_def1_done = true;
        first.is_finished = true;
        if(lines["教学"]) lines["教学"].is_unlocked = true;
    }
    if(secondDone){
        global_flags.train_def2_done = true;
        second.is_finished = true;
        if(lines["感谢"]) lines["感谢"].is_unlocked = true;
    }

    first.is_unlocked = alarm && !firstDone;
    // 第二场只能在洛恩教学已完成后进入；打输了继续显示，不重复给首通奖励。
    second.is_unlocked = alarm && firstDone && taught && !secondDone;

    const special = new Set(["地精火车站", "火车防御战 - 一", "火车防御战 - 二", "魔犀栖息地"]);
    car.connected_locations = (car.connected_locations || []).filter(e => e?.location && !special.has(e.location.name));
    if(first.is_unlocked) car.connected_locations.push({location:first, custom_text:"下车迎战（第一场）"});
    if(second.is_unlocked) car.connected_locations.push({location:second, custom_text:"继续迎战（第二场）"});

    // 车长道谢、对完地图之后才允许离开停靠点去站台或栖息地。
    if(mapRead && secondDone){
        if(st) car.connected_locations.push({location:st, custom_text:"下车（回站台）"});
        if(hab){
            hab.is_unlocked = true;
            car.connected_locations.push({location:hab, custom_text:"去魔犀栖息地"});
            if(!Array.isArray(hab.connected_locations)) hab.connected_locations = [];
            if(!hab.connected_locations.some(e => e?.location === car)) {
                hab.connected_locations.push({location:car, custom_text:"回车厢"});
            }
            // 后续的溪谷、矿洞等动态出口由原修复逻辑维护，此处不覆盖。
            ensure_blackwater_entrance();
        }
    }
}

/** 上车：直接进车厢；火车开动后站台的“下车”收起来 */
function train_board_enter(){
    const car = locations["地精火车 - 车厢"];
    if(!car) return;
    car.is_unlocked = true;
    car.connected_locations = (car.connected_locations || []).filter(c => c.location && c.location.name !== "地精火车站");
    change_location("地精火车 - 车厢");
    current_dialogue = "地精火车车厢";
}

/** 兽潮：放出去迎战的入口，并解锁防御战1 */
function train_alarm_start(){
    const car = locations["地精火车 - 车厢"];
    const z1 = locations["火车防御战 - 一"];
    if(!car || !z1) return;
    z1.is_unlocked = true;
    if(!car.connected_locations.some(c => c.location && c.location.name === "火车防御战 - 一")) {
        car.connected_locations.push({ location: z1, custom_text: "下车迎战" });
    }
    // 第二波先挂着连接（等第一波打完再解锁）
    const z2 = locations["火车防御战 - 二"];
    if(z2 && !car.connected_locations.some(c => c.location && c.location.name === "火车防御战 - 二")) {
        car.connected_locations.push({ location: z2, custom_text: "继续迎战" });
    }
}

/** 兽潮结束：恢复“下车”，两道防御战不再重复进 */
function train_arrive_finish(){
    // 下车往哪走由【对地图】决定（train_to_habitat 会挂上栖息地和站台）
    if(locations["火车防御战 - 一"]) locations["火车防御战 - 一"].is_unlocked = false;
    if(locations["火车防御战 - 二"]) locations["火车防御战 - 二"].is_unlocked = false;
    repair_train_defense_routes();
}

/** 把「加点：XXX」选项名刷新成带当前等级/加成的样子（打开面板、每次加点后都会跑） */
const SKILL_EVO_LABELS = {
    edge:    { label: "锋锐（攻击）",   stat: "攻击力" },
    wall:    { label: "铁壁（防御）",   stat: "防御" },
    vital:   { label: "生机（生命）",   stat: "生命上限" },
    swift:   { label: "疾风（敏捷）",   stat: "敏捷" },
    quick:   { label: "迅捷（攻速）",   stat: "攻击速度" },
    precise: { label: "精准（暴击率）", stat: "暴击率" },
    fury:    { label: "战意（暴击伤害）", stat: "暴击伤害" },
    sword:   { label: "剑心（持剑）",   stat: "全属性" },
    dagger:  { label: "影步（持匕首）", stat: "闪避" },
    bow:     { label: "集中（持弓）",   stat: "命中" },
};
function refresh_skill_evo_labels(){
    const dlg = dialogues["技能进化"];
    if(!dlg || !dlg.textlines) return;
    const s = skill_evo_state();
    for(const node of SKILL_EVO_NODES) {
        const line = dlg.textlines["加点·" + node.name];
        if(!line) continue;
        const info = SKILL_EVO_LABELS[node.id] || { label: node.name, stat: "" };
        const lv = s.alloc[node.id] || 0;
        const cur = Math.round(node.per * lv * 10000) / 100;
        line.name = "加点：" + info.label + "，LV" + lv + "，" + info.stat + " +" + cur + "%";
    }
}

/** 老存档：栖息地已经开了，但兽群图还没解锁（新版才加的两条入口） */
function repair_habitat_unlock(){
    const hab = locations["魔犀栖息地"];
    if(!hab || !hab.is_unlocked) return;
    const herd = locations["魔犀栖息地 - 兽群"];
    const king = locations["魔犀栖息地 - 牛王"];
    if(herd) { herd.is_unlocked = true; herd.is_finished = false; }
    // 牛王是一次性的挑战区：只补解锁，打完（is_finished）就保持消失
    if(king && global_flags.habitat_herd_done && !king.is_finished) king.is_unlocked = true;
}

/** 老存档：领戒指时【地精火车站】这个地点还没做出来，补一次解锁 */
function repair_train_unlock(){
    if(!global_flags.beifang_depart) return;
    const loc = locations["地精火车站"];
    if(loc && !loc.is_unlocked) {
        loc.is_unlocked = true;
        log_message("【地精火车站】已解锁。", "location_unlocked");
    }
}

/** 系统等级 6 时解锁「技能进化」词条与面板（老档进一次系统空间也会补上） */function repair_skill_evo_unlock(){
    if(skills["system"].current_level < SKILL_EVO_UNLOCK_SYSTEM_LEVEL) return;
    const line = dialogues["查看系统词条"]?.textlines?.["技能进化"];
    if(line && !line.is_unlocked) {
        line.is_unlocked = true;
        log_message("系统词条解锁：技能进化", "activity_unlocked");
    }
    const dlg = dialogues["技能进化"];
    if(dlg && !dlg.is_unlocked) dlg.is_unlocked = true;
}


/** 血纹篇旧存档兼容：补上新地图/对话的已完成节点，不回退矿洞通关。 */
function repair_bloodline_unlocks() {
    const mineEnd = dialogues["黑水矿脉"]?.textlines?.["法阵"];
    // 某些旧版已经点击法阵、记录 blackwater_story_complete，却没有后续地图。
    if(global_flags.blackwater_guard_defeated &&
        (global_flags.blackwater_story_complete || mineEnd?.is_finished)) {
        global_flags.bloodline_case_opened = true;
    }
    const unlock = (...names) => names.forEach(name => {
        if(locations[name] && !locations[name].is_unlocked) unlock_location(locations[name]);
    });
    const line = (dialogue, name) => {
        const d = dialogues[dialogue];
        if(d?.textlines?.[name]) {
            d.is_unlocked = true;
            if(!d.textlines[name].is_finished) d.textlines[name].is_unlocked = true;
        }
    };
    if(global_flags.bloodline_case_opened){
        unlock("北境中转站");
        if(dialogues["北境货运线索"]) dialogues["北境货运线索"].is_unlocked = true;
        if(mineEnd) mineEnd.is_finished = true;
    }
    if(global_flags.bloodline_station_done){
        unlock("血纹转运仓库", "血纹转运仓库 - 邪教巡守");
    }
    if(global_flags.bloodline_patrol_cleared) line("血纹仓库调查","账册");
    if(global_flags.bloodline_ledger_found) unlock("血纹转运仓库 - 血纹傀儡");
    if(global_flags.bloodline_ward_cleared) line("血纹仓库调查","暗门");
    if(global_flags.bloodline_warehouse_done){
        unlock("血纹实验所", "血纹实验所 - 外层封锁");
    }
    if(global_flags.bloodline_lab_cleared) line("血纹实验记录", "残页");
    if(global_flags.bloodline_lab_core_open) unlock("血纹实验所 - 维萨尔");
    if(global_flags.bloodline_boss_defeated) line("血纹实验记录", "结案");
}


/**
 * v0.13.0 归途暗影：补齐旧存档里新章节的对话/地图状态。
 * 不自动完成调查，也不提前解锁未完成的阶段；旧档无需重新击杀维萨尔。
 */
function repair_return_shadow_unlocks(){
    if(!global_flags.bloodline_story_complete) return;
    const academy = dialogues["归途暗影·学院"];
    const dan = dialogues["归途暗影·丹盟"];
    const elf = dialogues["归途暗影·精灵商会"];
    const road = dialogues["归途旧驿道调查"];
    if(academy) academy.is_unlocked = true;
    if(global_flags.return_shadow_council_open){
        if(dan) dan.is_unlocked = true;
        if(elf) elf.is_unlocked = true;
    }
    if(global_flags.return_shadow_council_done){
        if(locations["归途旧驿道"]) locations["归途旧驿道"].is_unlocked = true;
        if(road) road.is_unlocked = true;
        if(global_flags.pet_contract && dialogues["灵宠契约"])
            dialogues["灵宠契约"].is_unlocked = true;
    }
    if(global_flags.return_shadow_road_clue_found && locations["归途旧驿道 - 影行密使"] &&
       !locations["归途旧驿道 - 影行密使"].is_finished){
        locations["归途旧驿道 - 影行密使"].is_unlocked = true;
    }
}


/**
 * v0.14.0 观星遗痕：只从已记录的调查/首通 flag 补出对应入口。
 * 旧档不需重新击败影行密使；不自动完成对话，不解锁真正的无光之门。
 */
function repair_observatory_unlocks(){
    if(!global_flags.return_shadow_story_complete) return;
    const academy = dialogues["观星篇·学院"];
    if(academy) academy.is_unlocked = true;
    const unlock = (name) => {
        const loc = locations[name];
        if(loc) loc.is_unlocked = true; // 读档兼容不刷重复解锁消息或重入当前地点
    };
    const unlockTalk = name => {
        if(dialogues[name]) dialogues[name].is_unlocked = true;
    };
    if(global_flags.observatory_route_authorized){
        unlock("古代观星台");
        unlock("古代观星台 - 断阶哨道");
        unlockTalk("观星台调查");
    }
    if(global_flags.observatory_entrance_inspected)
        unlock("古代观星台 - 破碎观测室");
    if(global_flags.observatory_inner_unlocked)
        unlock("古代观星台 - 星盘内环");
    if(global_flags.observatory_chart_decoded){
        unlock("失落回廊");
        unlock("失落回廊 - 入口残阵");
        unlockTalk("失落回廊调查");
    }
    if(global_flags.observatory_corridor_route_found)
        unlock("失落回廊 - 折光镜廊");
    if(global_flags.observatory_mirror_index_found)
        unlock("失落回廊 - 门前庭");
    if(global_flags.observatory_gate_awakened){
        const boss = locations["无光之门 - 守门者"];
        if(boss && !boss.is_finished) boss.is_unlocked = true;
    }
    if(global_flags.observatory_guardian_defeated && locations["无光之门 - 守门者"])
        locations["无光之门 - 守门者"].is_finished = true;
}

/**
 * ★ v0.10 可重复委托 + v0.11 批量交付：手里够几份就一次交几份
 * @param {String} spec "奖励贡献点:材料=数量;材料=数量"
 * @returns {String} 显示文本
 */
function repeat_turnin(spec){
    const seg = ("x:" + spec).split(":");   // 前面补一位，保持 seg[1]=奖励、seg[2]=材料 的取法
    const reward = Number(seg[1]) || 0;
    const reqs = (seg[2] || "").split(";").filter(Boolean).map(s => {
        const [name, cnt] = s.split("=");
        return { name: name, count: Number(cnt) || 1 };
    }).map(r => {
        const key = "{\"id\":\"" + r.name + "\"}";
        return { name: r.name, count: r.count, key: key, have: character.inventory[key]?.count || 0 };
    });
    const sets = reqs.length ? Math.min(...reqs.map(r => Math.floor(r.have / r.count))) : 0;

    if(sets < 1){
        let out = "委托还没凑齐：<br>";
        for(const r of reqs) {
            out += `${r.name}: <b>${r.have}/${r.count}</b> ${r.have >= r.count ? "✔" : "❌"}<br>`;
        }
        return out;
    }

    remove_from_character_inventory(reqs.map(r => ({ item_key: r.key, item_count: r.count * sets })));
    add_to_character_inventory([{ item: getItem(item_templates["贡献点"]), count: reward * sets }]);
    log_message(`完成【任务阁委托】×${sets}，获取 贡献点 x${format_number(reward * sets)}`, "location_reward");

    let out = `委托完成 <b>×${sets}</b>！<br>获得 <b>贡献点 x${format_number(reward * sets)}</b>。<br>`;
    if(sets > 1) out += `<span style="color:#888">（一次性把你手上够数的材料全交了）</span><br>`;
    out += `<span style="color:#888">（这个委托可以反复接）</span>`;
    return out;
}

/**
 * ★ v0.11 序：旅途手记 —— 按当前进度算「下一步去哪」
 * 只做文本，不改任何状态；解析失败/进度不明时给回兜底提示。
 * @returns {String} 一段带 <br> 的指引文本
 */
function quest_hint_text(){
    let text = quest_hint_main_text();
    if(character.xp.current_level === 9 && character.xp.current_xp >= window.REALMS[10][4]*0.99)
        text += "<br>【突破提醒】炼制并服用破凡丹可突破瓶颈（经验满后服用；材料在主城万药阁和城外墓地）。<br>";
    if(locations["魔犀栖息地"]?.is_unlocked)
        text += "<br>【任务阁提醒】北境掉落材料可带回战斗学院任务阁兑换贡献点。<br>";
    return text;
}
function quest_hint_main_text(){
    const d = dialogues["炼丹大会事务"];
    const done = (k) => !!(d && d.textlines[k] && d.textlines[k].is_finished);
    const doneIn = (dlg, k) => !!(dialogues[dlg]?.textlines?.[k]?.is_finished);
    const readyIn = (dlg, k) => !!(dialogues[dlg]?.textlines?.[k]?.is_unlocked);
    const inv = (id) => character.inventory[`{"id":"${id}"}`]?.count || 0;
    const hint = (s) => `<br>${s}<br>`;
    const side = global_flags.shop_opened ? "（顺路：主城街角的【石记杂货】开张了，石猛在等你。）<br>" : "";

    // ===== 初到主城 =====
    if(!locations["主城"].is_unlocked){
        return hint("先从【未知平原】出去，经【乡村小镇】的驿站去【主城】。");
    }
    if(!locations["中心广场"].is_unlocked && !locations["城外墓园"].is_unlocked){
        return hint("去【主城】的【公告栏】看看：招生公告会开【中心广场】，那条吓人的骨头会开【城外墓园】。");
    }
    if(!locations["战斗学院"].is_unlocked){
        return hint("去【中心广场】找招生人员，把报名流程走完；想先看看白骨，就去【城外墓园】。");
    }

    // ===== 学院：欢迎 / 部门参观 / 周远航 / 演武楼 / 校长 =====
    if(!doneIn("与赵主任对话", "欢迎") && inv("战斗学院徽章") < 1){
        return hint("初到【战斗学院】，先找赵主任领取学院地图，再去各部门转转：炼器楼、炼丹楼、阵法楼、符篆楼、影部、图书馆和任务阁。");
    }
    if(!doneIn("与周远航对话", "见面礼") && inv("战斗学院徽章") < 1){
        return hint("先熟悉学院各部门；记得去【炼器楼】找学长【周远航】，领取见面礼，了解学院武器和切磋。");
    }
    if(!locations["演武楼"]?.is_unlocked && !global_flags.arena_champion &&
       !global_flags.arena_32_done && !doneIn("做好准备，参加新生校内赛", "前往参加")){
        return hint("回【炼器楼】问周远航【战斗场地】在哪里，解锁【演武楼】。演武楼先可切磋，新生赛还没开始。");
    }
    if(inv("战斗学院徽章") < 1){
        return hint("各部门转过了，接着在【战斗学院】找校长，领取学院徽章、聚气丹和贡献点。");
    }

    // ===== 开学典礼 → 完成矿山/沼泽任务 → 住宅报名 → 校内赛 =====
    const arenaProgress = !!(global_flags.arena_32_done || global_flags.arena_16_done ||
                            global_flags.arena_8_done || global_flags.arena_4_done ||
                            doneIn("做好准备，参加新生校内赛", "前往参加"));
    if(!global_flags.arena_champion){
        if(!arenaProgress){
            if(!doneIn("开学典礼", "校长发言")){
                return !doneIn("度过时间，等待开学典礼开始", "时间流逝中")
                    ? hint("先回【你的住宅】点【度过时间，等待开学典礼开始】，等典礼开始后到【战斗学院】参加开学典礼。")
                    : hint("开学典礼时间已经到了，回【战斗学院】听【校长发言】。新生赛之后才会开放。");
            }
            if(!doneIn("任务阁学姐", "接取任务")){
                return hint("开学典礼结束后，去【任务阁】找学姐，接取【矿山】或【邪恶沼泽】的委托，完成其中一个再参加新生赛。");
            }
            const swampDone = doneIn("任务阁学姐", "提交邪恶沼泽任务");
            const mineDone = doneIn("任务阁学姐", "提交矿山任务");
            if(!swampDone && !mineDone){
                const swampTaken = doneIn("任务阁学姐", "邪恶沼泽任务");
                const mineTaken = doneIn("任务阁学姐", "矿山任务");
                if(!swampTaken && !mineTaken){
                    return hint("去【任务阁】正式接取一个委托：【矿山】击败石精霸主并交50铁锭，或者【邪恶沼泽】击败魔鬼藤母体。");
                }
                if(swampTaken && !mineTaken){
                    return hint("完成【邪恶沼泽】委托：击败【魔鬼藤母体[BOSS]】后回【任务阁】提交；完成任务后才能准备新生赛。");
                }
                if(mineTaken && !swampTaken){
                    return hint("完成【矿山】委托：击败【石精霸主[BOSS]】，备齐【铁锭×50】，再回【任务阁】提交。");
                }
                return hint("【矿山】与【邪恶沼泽】任务已接取，先完成任意一个并回【任务阁】提交；完成后再准备新生赛。");
            }
            if(!readyIn("做好准备，参加新生校内赛", "前往参加")){
                return hint("委托已完成！再找【任务阁学姐】点一次【复命】，之后回住宅准备新生赛。");
            }
            return hint("开学典礼和委托都已完成。回【你的住宅】，点【做好准备，参加新生校内赛】等待开赛并报名，然后去【演武楼】打32强。");
        }
        if(!global_flags.arena_32_done) return hint("新生赛已经报名，去【演武楼】找【新生校内赛助手】，开始32强比赛。");
        if(!global_flags.arena_16_done) return hint("校内赛下一场：16强，对手是快剑沈青云（演武楼）。");
        if(!global_flags.arena_8_done) return hint("校内赛下一场：8强，对手是灵巧白小婉（演武楼）。");
        if(!global_flags.arena_4_done) return hint("校内赛下一场：4强，对手是秘法陆行舟（演武楼）。");
        return hint("校内赛下一场：决赛，对手是天才顾寒山（演武楼）。");
    }

    // ===== 影部 · 精灵求援 / 残图 =====
    if(!doneIn("与影部导师对话", "精灵求援")){
        return hint("去【影部】找导师——精灵一族派人来求援了，指名要学院帮忙。");
    }
    if(!doneIn("与影部导师对话", "汇报情况")){
        return hint("去【邪恶沼泽】找精灵的踪迹：沿着沼泽往里搜，找到线索后回学院向影部导师复命。" + side);
    }
    if(!doneIn("与校长对话", "残图请教")){
        return hint("把在沼泽拿到的残图带去给【校长】看看。");
    }

    // ===== 丹盟：考核 / 请柬 / 联合商议 / 大会 =====
    if(inv("二级炼丹师徽章") < 1){
        if(inv("一级炼丹师徽章") < 1){
            return hint("先去【丹盟】把一级炼丹师考下来——丹炼好了再报名。");
        }
        const level = skills["Alchemy"]?.current_level || 0;
        return hint(level < 15
            ? `二级考核在【丹盟】找林大师报名。当前炼丹等级${level}，建议先练到15～20级；若失败，可到考场点【重新考核】补领材料。`
            : "二级考核在【丹盟】找林大师报名：阅读凝元丹方、炼制【凝元丹】并提交；失败可在考场点【重新考核】补领材料。");
    }
    if(inf_combat.ALCHEMY_MEET_DAY == null){
        return hint("二级徽章到手了。去【丹盟】找林大师问问炼丹大会的事。");
    }
    if(!global_flags.alchemy_letter_sent){
        const left = inf_combat.ALCHEMY_MEET_DAY - current_game_time.day_count;
        return hint(left > 0
            ? `请柬还有${left}天送到【你的住宅】信箱；也可以重新载入存档同步新版投递时间。`
            : "炼丹大会请柬已投递，去【你的住宅】查看【信箱】领取。");
    }
    if(!global_flags.alchemy_meet_plan_started){
        return hint("拿着请柬回【战斗学院】找校长，商量用大会把邪教钓出来。之后回【主城】分别找【精灵商会】和【丹盟】的林大师商讨方案。");
    }
    if(!doneIn("精灵商会", "残图保密")){
        return hint("校长已经提出诱敌计划。回【主城】找【精灵商会】的艾莉希尔商量作证和保密；之后去【丹盟】找林大师敲定方案。");
    }
    if(!global_flags.alchemy_meet_approved_by_danmeng){
        return hint("精灵一族已同意作证。去【主城】的【丹盟】找林大师，点【向丹盟说明来意】，与丹盟商量大会诱敌方案。");
    }
    if(!locations["炼丹大会会场"].is_unlocked){
        return hint("去【丹盟】找林大师点【听取布置安排】；布阵与画符等级需达到5级，然后才会开放会场。");
    }
    const P = inf_combat.MEET_PREP || {};
    if((P.formation || 0) < 2 || (P.talisman || 0) < 2){
        return hint(`去【炼丹大会会场】，用行动里的「协助布置阵法」「协助绘制符箓」各推两段（现在：阵${P.formation || 0}/2、符${P.talisman || 0}/2）。`);
    }
    if(!global_flags.alchemy_meet_started) return hint("布置好了——回【炼丹大会会场】，点【大会开始】。");
    if(!global_flags.alchemy_round1_passed) return hint("初赛：炼一枚【清心丹】，去会场交。");
    if(!global_flags.alchemy_final_done) return hint("决赛：读【残缺的决赛丹方】，炼【九转回元丹】（只给十份材料，按成丹枚数评），炼好了就交。");
    if(!done("颁奖")) return hint("打赢了就回会场领奖（【颁奖】）。");
    if(!done("后台")) return hint("去后台：丹盟、学院、精灵都在等你。");
    if(!done("追问·残图")){
        const clues = ["线索·药", "线索·图", "线索·门"];
        const asked = clues.filter(k => done(k)).length;
        if(asked === 0) return hint("去会场【审问】那个被捆着的邪教执事，先把三条线索问出来。");
        if(asked < 3) return hint(`审问还在会场等着——线索还剩${3 - asked}条没问（已问${asked}/3）。`);
        return hint("三条线索都问完了——再问他一句：你们那块残图，在哪。");
    }
    if(!done("对线索")) return hint("人已经死了。和丹盟、学院、精灵把线索对一遍。");
    if(!done("北上准备")) return hint("去丹盟后院，领【空间戒指】和路上用的东西。");

    // ===== 北境：地精火车 → 魔犀栖息地 → 黑水矿洞 =====
    if(!locations["地精火车 - 车厢"]?.is_unlocked){
        return hint("北上准备完成。去【主城】北面的【地精火车站】，乘火车去北境。");
    }
    if(!doneIn("地精火车车厢", "警报")){
        return hint("在【地精火车 - 车厢】和洛恩聊一聊，留意车外异状。兽潮来袭时再下车迎敌。");
    }
    if(!global_flags.train_def1_done){
        return hint("地精火车停下了！先【下车准备迎敌】，完成【火车防御战 - 一】。第一波结束后，洛恩再找你。");
    }
    if(!doneIn("地精火车车厢", "教学")){
        return hint("【第一波结束后】回【地精火车 - 车厢】找洛恩听【群攻】战斗教学，再准备后续兽潮。");
    }
    if(!global_flags.train_def2_done){
        return hint("洛恩已教你【群攻】。检查姿态栏是否已切换；第二场失败也能从【地精火车 - 车厢】点击【继续迎战（第二场）】重试。");
    }
    if(!doneIn("地精火车车厢", "感谢")){
        return hint("兽潮退去了，回【地精火车 - 车厢】听车长道谢，领取乘车券。");
    }
    if(!doneIn("地精火车车厢", "对地图")){
        return hint("在车厢找车长【对地图】，确认犀牛群的栖息地位置，再跟洛恩前往调查。");
    }
    if(!global_flags.habitat_herd_done){
        return hint("来到【魔犀栖息地】。从地形看，坡顶更容易发现线索；先沿【往坡里走】清理挡路的魔犀兽群。");
    }
    if(!global_flags.habitat_king_done){
        return hint("兽群散开了。去【魔犀栖息地】的【坡顶】压制魔犀牛王，弄清魔化原因。");
    }
    if(!global_flags.pet_contract){
        if(!doneIn("魔犀栖息地", "牛王")) return hint("犀牛王已被压制，回【魔犀栖息地】找洛恩，看看牛王和它身上的污染。");
        if(!doneIn("魔犀栖息地", "水")) return hint("检查犀牛王的状况和坡下溪水，看看能不能净化救治。");
        if(!doneIn("魔犀栖息地", "传讯")) return hint("通过【传讯玉简】联系校长，询问魔气净化的办法。");
        if(!doneIn("魔犀栖息地", "回学院")) return hint("按校长的安排，用【空间锚点】回学院取净化符和清心咒。");
        if(!doneIn("魔犀栖息地", "净化")) return hint("带着净化符返回【魔犀栖息地】，先救下犀牛王与部分魔犀，再谈契约。");
        return hint("犀牛王已被净化，去【魔犀栖息地】完成自愿【契约】，以后它会协助调查污染。");
    }
    if(!doneIn("魔犀栖息地", "上游")){
        return hint("【灵宠契约后】先在栖息地检查【灵宠契约】与辅助策略，再看坡下溪流的【上游】，准备深入调查。");
    }
    if(!locations["黑水溪谷"]?.is_unlocked){
        return hint("已发现上游黑水线索，沿【魔犀栖息地】的溪流向北，前往【黑水溪谷】深入调查。");
    }
    if(!global_flags.blackwater_bank_cleared){
        return hint("进入【黑水溪谷】，先清理【腐化水蜥】与污染兽群，再调查岸边的黑水和旧铁轨。");
    }
    if(!doneIn("黑水矿脉", "溪水")) return hint("溪岸已清理，回【黑水溪谷】点【让魔犀牛王带路】，调查黑水和旧铁轨。");
    if(!doneIn("黑水矿脉", "矿工")) return hint("继续调查【黑水溪谷】，救助受伤矿工，查出污染来自哪里。");
    if(!global_flags.blackwater_mine_cleared) return hint("进入【北境废弃矿场】，清理旧矿井里的【失控采矿傀儡】；打通矿道后才能前往核心。");
    if(!doneIn("黑水矿脉", "核心")) return hint("矿道已清理，调查【北境废弃矿场】里的石门，让魔犀牛王协助打开通往核心的路。");
    if(!global_flags.blackwater_guard_defeated) return hint("前往【矿脉核心】挑战【蚀脉矿卫】，小心它半血狂暴和濒死污染爆发。");
    if(!global_flags.bloodline_case_opened){
        return hint("矿卫已击败。去【矿脉核心】调查【法阵】上的血纹，正式结束矿洞篇并开启上游货运调查。");
    }
    if(!global_flags.bloodline_station_done){
        return hint("血纹调查已开启。返回【地精火车站】或【魔犀栖息地】，进入【北境中转站】比对拓片、复核夜间货运单。");
    }
    if(!global_flags.bloodline_patrol_cleared){
        return hint("货票指向【血纹转运仓库】，先完成【邪教巡守】清图，再寻找仓库账册。");
    }
    if(!global_flags.bloodline_ledger_found){
        return hint("仓库巡守已清除，回【血纹转运仓库】打开【血纹仓库调查】，搜查货运账册。");
    }
    if(!global_flags.bloodline_ward_cleared){
        return hint("账册指向密封货箱。前往【血纹转运仓库 - 血纹傀儡】，击败箱前看守。");
    }
    if(!global_flags.bloodline_warehouse_done){
        return hint("傀儡已被击败，在【血纹转运仓库】调查【暗门】，救出幸存者并开启实验所货梯。");
    }
    if(!global_flags.bloodline_lab_cleared){
        return hint("进入【血纹实验所】，先清理【外层封锁】的污染实验体和血纹傀儡，再查看记录。");
    }
    if(!global_flags.bloodline_lab_core_open){
        return hint("实验所外层已经安全。返回【血纹实验所】查看【实验残页】，找出真正实验负责人。");
    }
    if(!global_flags.bloodline_boss_defeated){
        return hint("进入【血纹实验所 - 维萨尔】挑战术师。留意血纹护体、重伤与濒死爆发；灵宠【净化】可减轻重伤。");
    }
    if(!global_flags.bloodline_story_complete){
        return hint("维萨尔已经倒下。回【血纹实验所】清点证据、封存血纹核心，结束北境·血纹疑踪。");
    }
    // 归途暗影：依次提示重要调查与 Boss 战，不把刷怪任务插进主线条件。
    if(!global_flags.return_shadow_recap_done)
        return hint("【北境篇·归途暗影】已开启。回【战斗学院】，打开【归途暗影·三方会审】，先阅读【前情提要】。");
    if(!global_flags.return_shadow_council_open)
        return hint("阅读前情提要后，在【战斗学院】找校长召开三方会审，交付血纹核心、货运账册和矿洞拓片。");
    if(!global_flags.return_shadow_danmeng_done)
        return hint("先回【主城·丹盟】找林大师，调查血纹是否能绕过正常的生命蜕变和境界瓶颈。");
    if(!global_flags.return_shadow_elf_done)
        return hint("接着去【主城·精灵商会】找艾莉希尔，核对血纹与残图、无光之门刻印的关系。");
    if(!global_flags.return_shadow_council_done)
        return hint("丹盟与精灵证据已齐，回【战斗学院】与校长完成【三方合议】，确认归途调查路线。");
    if(!global_flags.return_shadow_road_clue_found)
        return hint("前往【归途旧驿道】，调查断轨和车辙，寻找被截断的货运交接线索。灵宠可选做第一次净化蜕变。");
    if(!global_flags.return_shadow_messenger_defeated)
        return hint("旧驿道发现敌人，挑战【归途旧驿道 - 影行密使】，夺回被封存的密函。");
    if(!global_flags.return_shadow_letter_found)
        return hint("影行密使已败。留在【归途旧驿道】，调查【封口信筒】取得无落款密函。");
    if(!global_flags.return_shadow_story_complete)
        return hint("带【无落款密函】回【战斗学院】，请校长、林大师和艾莉希尔进行最后的【密函复核】。");
    // 观星遗痕：调查/Boss 才驱动主线。普通战斗图的具体小怪无需写进提示。
    if(!global_flags.observatory_recap_done)
        return hint("【北境篇·观星遗痕】前往【战斗学院】，在【归途暗影·三方会审】阅读由上一章终点改成的【前情提要】。");
    if(!global_flags.observatory_route_authorized)
        return hint("在【战斗学院】找校长，打开【观星遗痕·学院档案】核对密函上的观测编号，确定观星台位置。");
    if(!global_flags.observatory_front_cleared)
        return hint("前往【古代观星台】，先清理【断阶哨道】的守卫，再调查入口刻印。");
    if(!global_flags.observatory_entrance_inspected)
        return hint("断阶哨道已清理。回【古代观星台】的【现场调查】，查看【入口刻印】，寻找观测室。");
    if(!global_flags.observatory_chamber_cleared)
        return hint("进入【古代观星台 - 破碎观测室】，清理镜盘内的窥者与测星机偶。");
    if(!global_flags.observatory_inner_unlocked)
        return hint("回【古代观星台】调查【观测残镜】，还原通往星盘内环的顺序。");
    if(!global_flags.observatory_inner_cleared)
        return hint("攻入【古代观星台 - 星盘内环】，留意混编的二怪、三怪波次。");
    if(!global_flags.observatory_chart_decoded)
        return hint("回【古代观星台】完成【重启星盘】，取得星盘拓片并找出地下回廊的入口。");
    if(!global_flags.observatory_corridor_front_cleared)
        return hint("沿星盘投影进入【失落回廊】，先清理【入口残阵】。");
    if(!global_flags.observatory_corridor_route_found)
        return hint("回【失落回廊】调查【残阵推演】，确认穿越镜廊的安全路径。");
    if(!global_flags.observatory_corridor_mirror_cleared)
        return hint("深入【失落回廊 - 折光镜廊】，注意折光术傀与机偶的混合队伍。");
    if(!global_flags.observatory_mirror_index_found)
        return hint("回【失落回廊】阅读【镜廊索引】，辨明无光之门的资格核验规则。");
    if(!global_flags.observatory_corridor_court_cleared)
        return hint("清理【失落回廊 - 门前庭】的执钥者；每波有2～3只敌人，群攻姿态可发挥优势。");
    if(!global_flags.observatory_gate_awakened)
        return hint("在【失落回廊】调查【门前残环】，正位石环并唤醒古代守门者。");
    if(!global_flags.observatory_guardian_defeated)
        return hint("挑战【无光之门 - 守门者】：星阙每5行动耗散一层核能（防御下降），召唤余响机偶。建议清理护卫并观察Boss状态标记。");
    if(!global_flags.observatory_seal_recovered)
        return hint("守门者已败。回【失落回廊】查看【权限残印】，取回唯一的古代权限证据。");
    if(!global_flags.observatory_story_complete)
        return hint("携【星盘拓片】与【门前残印】回【战斗学院】，在【观星遗痕·学院档案】完成【学院复核】。");
    // 无光回声：必须读完上一章终点改成的前情，再按调查 → 清怪 → 调查依次解锁。
    if(!global_flags.echo_recap_done)
        return hint("【北境篇·无光回声】在【战斗学院】的【观星遗痕·学院档案】阅读更新后的【前情提要】。");
    if(!global_flags.echo_council_started)
        return hint("打开【无光回声·三方会审】，向校长展示门前残印并启动复核。");
    if(!global_flags.echo_danmeng_done)
        return hint("前往【丹盟】请林大师复核残印中的生命纹路。");
    if(!global_flags.echo_elf_done)
        return hint("前往【主城】找精灵商会的艾莉希尔比对失名古代记录。");
    if(!global_flags.echo_route_authorized)
        return hint("回【战斗学院】完成三方合议，确定进入【沉星接驳道】的路线。");
    if(!global_flags.echo_front_cleared)
        return hint("在【沉星接驳道】清理【残轨哨区】，然后调查旧轨。");
    if(!global_flags.echo_rail_inspected)
        return hint("在【沉星接驳道】调查【断轨调查】，找到旧式转运站入口。");
    if(!global_flags.echo_station_cleared)
        return hint("清理【旧式转运站】，留意双怪与三怪混编。");
    if(!global_flags.echo_signal_repaired)
        return hint("回【沉星接驳道】修复【逆光信标】，揭开封存档案廊入口。");
    if(!global_flags.echo_shelf_cleared)
        return hint("进入【封存档案廊】，先清理【失名书架】中的抄录体。");
    if(!global_flags.echo_names_read)
        return hint("回【封存档案廊】调查【访客失名】，阅读被涂抹的访问名单。");
    if(!global_flags.echo_central_cleared)
        return hint("清理【校验中枢】，取得另一套时间记录。");
    if(!global_flags.echo_index_verified)
        return hint("在【封存档案廊】完成【校验中枢】调查，寻找内侧核验庭。");
    if(!global_flags.echo_mirror_cleared)
        return hint("前往【内侧核验庭】清理【镜检前厅】，探索记录核的用途。");
    if(!global_flags.echo_token_examined)
        return hint("调查【核验铜牌】，了解记录核如何保护归档者。");
    if(!global_flags.echo_array_cleared)
        return hint("清理【执行阵列】的三人混编守卫，再启动零号归档。");
    if(!global_flags.echo_boss_awakened)
        return hint("在【内侧核验庭】触发【零号启动】，解锁权限归档者挑战。");
    if(!global_flags.echo_boss_defeated)
        return hint("挑战【权限归档者·零号】。先击碎记录核解除防御，第三阶段留意重伤。");
    if(!global_flags.echo_archive_page_recovered)
        return hint("归档者已败。在【内侧核验庭】收取【访客残页】。");
    if(!global_flags.echo_story_complete)
        return hint("带【零号档案残页】回【战斗学院】完成【无光回声·三方会审】的【残页复核】。");
    // 失名回执：不揭露其他穿越者；混合图为可选材料图，不影响主线。
    if(!global_flags.lost_recap_done)
        return hint("【失名回执】到【战斗学院·无光回声三方会审】阅读原终点改成的【前情提要】。");
    if(!global_flags.lost_council_started) return hint("在【战斗学院】打开【失名回执·三方会审】，提交零号残页的删改迹象。");
    if(!global_flags.lost_danmeng_done) return hint("请【丹盟·林大师】检验残页上的封存印纹。");
    if(!global_flags.lost_elf_done) return hint("前往【主城·精灵商会】找艾莉希尔，复核遗失的驿路发货单。");
    if(!global_flags.lost_route_authorized) return hint("回【战斗学院】完成三方合议，开放【失名驿路】。");
    if(!global_flags.lost_road_front_cleared) return hint("进入【失名驿路】清理【荒废驿站】，留意守卫的先攻。");
    if(!global_flags.lost_road_note_found) return hint("回【失名驿路】调查【驿站封简】，查找押签路线。");
    if(!global_flags.lost_road_second_cleared) return hint("清理【断封运输道】，收集锁扣铜片。");
    if(!global_flags.lost_road_manifest_found) return hint("在【失名驿路】调查【封存货运清单】，解锁书库和驿路混合刷图。");
    if(!global_flags.lost_book_front_cleared) return hint("进入【封名书库】清理【落灰书架】。");
    if(!global_flags.lost_book_index_read) return hint("回【封名书库】调查【书架封印】，追查卷宗流向。");
    if(!global_flags.lost_book_second_cleared) return hint("清理【封卷印厅】，获取封卷印芯。");
    if(!global_flags.lost_book_passage_found) return hint("回【封名书库】调查【书库出入簿】，开启清除设施与书库混合图。");
    if(!global_flags.lost_facility_front_cleared) return hint("进入【清除设施】清理【回收通道】。");
    if(!global_flags.lost_facility_switch_read) return hint("回【清除设施】调查【机械回执】，打开核心禁区。");
    if(!global_flags.lost_facility_second_cleared) return hint("清理【核心禁区】，收集执行指令残片。");
    if(!global_flags.lost_boss_authorized) return hint("回【清除设施】调查【核心授权】，解锁封名执行官；全域混合图也会开放。");
    if(!global_flags.lost_boss_defeated) return hint("挑战【封名执行官·墨衡】。其超负荷会自损血量并逐层易伤；第三阶段注意高爆发。");
    if(!global_flags.lost_evidence_recovered) return hint("墨衡已被击败。回【清除设施】读取【原令拓本】。");
    if(!global_flags.lost_story_complete) return hint("将【失名原令拓本】带回战斗学院，完成【失名回执·三方会审】归档。");
    return hint("——【当前版本终点 ·《失名回执》】——<br>找到仍在活动的外部销档命令；三张区域混合图可刷齐本区材料。可在熔炼中制作封名合金，再到锻造·部件制作武器部件。");
}


/** 失名回执旧存档同步。只补已完成剧情阶段对应的入口，不帮玩家跳关。 */
function repair_lostname_unlocks(){
    if(!global_flags.echo_story_complete) return;
    const claim=(flag,places,talks=[])=>{
        if(!global_flags[flag])return;
        for(const name of places)if(locations[name])locations[name].is_unlocked=true;
        for(const name of talks)if(dialogues[name])dialogues[name].is_unlocked=true;
    };
    claim("lost_recap_done",[],["失名回执·学院"]);
    claim("lost_council_started",[],["失名回执·丹盟","失名回执·精灵商会"]);
    claim("lost_route_authorized",["失名驿路","失名驿路 - 荒废驿站"],["失名驿路调查"]);
    claim("lost_road_note_found",["失名驿路 - 断封运输道"]);
    claim("lost_road_manifest_found",["封名书库","封名书库 - 落灰书架","失名驿路 - 驿路混合巡检"],["封名书库调查"]);
    claim("lost_book_index_read",["封名书库 - 封卷印厅"]);
    claim("lost_book_passage_found",["清除设施","清除设施 - 回收通道","封名书库 - 书库混合守卫"],["清除设施调查"]);
    claim("lost_facility_switch_read",["清除设施 - 核心禁区"]);
    claim("lost_boss_authorized",["清除设施 - 全域归档混战"]);
    if(global_flags.lost_boss_authorized&&locations["失名回执 - 封名执行官"]&&!locations["失名回执 - 封名执行官"].is_finished)
        locations["失名回执 - 封名执行官"].is_unlocked=true;
    if(global_flags.lost_boss_defeated&&locations["失名回执 - 封名执行官"])
        locations["失名回执 - 封名执行官"].is_finished=true;
    for(const [flag,id] of [["lost_route_authorized","驿路"],
            ["lost_road_manifest_found","书库"],["lost_book_passage_found","设施"]]){
        if(global_flags[flag]&&dialogues["任务阁学姐"]?.textlines[`失名委托-${id}`])
            dialogues["任务阁学姐"].textlines[`失名委托-${id}`].is_unlocked=true;
    }
}

/** v0.15.0 从剧情 flag 修复无光回声入口，不补写未发生的调查/战斗记录。 */
function repair_echo_unlocks(){
    if(!global_flags.observatory_story_complete) return;
    if(dialogues["无光回声·学院"]) dialogues["无光回声·学院"].is_unlocked=!!global_flags.echo_recap_done;
    if(global_flags.echo_council_started){
        if(dialogues["无光回声·丹盟"])dialogues["无光回声·丹盟"].is_unlocked=true;
        if(dialogues["无光回声·精灵商会"])dialogues["无光回声·精灵商会"].is_unlocked=true;
    }
    const grant=(flag,places,talks=[])=>{
        if(!global_flags[flag]) return;
        for(const name of places){if(locations[name])locations[name].is_unlocked=true;}
        for(const name of talks){if(dialogues[name])dialogues[name].is_unlocked=true;}
    };
    grant("echo_route_authorized",["沉星接驳道","沉星接驳道 - 残轨哨区"],["沉星接驳道调查"]);
    grant("echo_rail_inspected",["沉星接驳道 - 旧式转运站"]);
    grant("echo_signal_repaired",["封存档案廊","封存档案廊 - 失名书架"],["封存档案廊调查"]);
    grant("echo_names_read",["封存档案廊 - 校验中枢"]);
    grant("echo_index_verified",["内侧核验庭","内侧核验庭 - 镜检前厅"],["内侧核验庭调查"]);
    grant("echo_token_examined",["内侧核验庭 - 执行阵列"]);
    if(global_flags.echo_boss_awakened && locations["无光回声 - 权限归档者"] &&
       !locations["无光回声 - 权限归档者"].is_finished)
        locations["无光回声 - 权限归档者"].is_unlocked=true;
    if(global_flags.echo_boss_defeated && locations["无光回声 - 权限归档者"])
        locations["无光回声 - 权限归档者"].is_finished=true;
    // 学院任务阁交换只在完成对应区域探索后显示。
    const taskKeys=[
        ["echo_route_authorized",["接驳-残轨","接驳-信标"]],
        ["echo_signal_repaired",["档案-名册","档案-校验"]],
        ["echo_index_verified",["核验-铜牌","核验-阵列"]]
    ];
    for(const [flag,names] of taskKeys){
        if(!global_flags[flag])continue;
        for(const name of names){const line=dialogues["任务阁学姐"]?.textlines[`回声委托-${name}`];if(line)line.is_unlocked=true;}
    }
}

/**
 * ★ v0.12 大会前的布置进度：每 30 次行动推进一格，最多 3 格
 * @param {String} activity_id 会场里的行动 key
 */
function meet_prep_tick(activity_id){
    inf_combat.MEET_PREP = inf_combat.MEET_PREP || { formation: 0, talisman: 0, _t: {} };
    const P = inf_combat.MEET_PREP;
    P._t = P._t || {};
    const key = activity_id === "meet_formation_help" ? "formation" : "talisman";
    const label = key === "formation" ? "布阵" : "制符";
    if((P[key] || 0) >= 3) return;
    P._t[key] = (P._t[key] || 0) + 1;
    const t = P._t[key];
    const seg = (P[key] || 0) + 1;          // 当前第几段（1..3）
    const within = ((t - 1) % 30) + 1;      // 本段内第几次
    // 10% / 25% / 50% / 75% 各报一次，满 30 次算完成一段
    const pct_map = { 3: 10, 8: 25, 15: 50, 23: 75 };
    if(pct_map[within]) {
        log_message(`【${label}】进度 ${pct_map[within]}%（第 ${seg}/3 段）`, "activity_unlocked");
    }
    if(within === 30) {
        P[key] = (P[key] || 0) + 1;
        log_message(`【${label}】第 ${P[key]}/3 段完成`, "activity_unlocked");
        if(P[key] >= 3) {
            log_message(label === "布阵" ? "阵法已经布置妥当，只等收网。" : "符箓已经贴满会场，只等收网。", "location_unlocked");
        }
    }
}

/**
 * @description Recalculates attack speeds;
 * 
 * For enemies, modifies their existing cooldowns, for hero it restarts the attack bar with a new cooldown 
 */
function reset_combat_loops() {
    if(!current_enemies) { 
        return;
    }

    let character_attack_cooldown = 1/(character.stats.full.attack_speed);
    enemy_attack_cooldowns = [...current_enemies.map(x => 1/x.stats.attack_speed)];

    let fastest_cooldown = [character_attack_cooldown, ...enemy_attack_cooldowns].sort((a,b) => a - b)[0];

    //scale all attacks to be not faster than 10 per second
    if(fastest_cooldown < 0.1) {
        const cooldown_multiplier = 0.1/fastest_cooldown;
        character_attack_cooldown *= cooldown_multiplier;
        for(let i = 0; i < current_enemies.length; i++) {
            enemy_attack_cooldowns[i] *= cooldown_multiplier;
        }
    }

    set_character_attack_loop({base_cooldown: character_attack_cooldown});
}

/**
 * @description Creates an Interval responsible for performing the attack loop of enemy and updating their attack_bar progress
 * @param {*} enemy_id 
 * @param {*} cooldown 
 */

let cd_needed = [0,0,0,0,0,0,0,0];
let cur_cd = [0,0,0,0,0,0,0,0];
function do_enemy_attack_loop(enemy_id, count, E_round = 1,isnew = false) {//E_round:回合数
    count = count || 0;
	
	// ★ 新增：current_enemies 已被清空时直接退出
    if(!current_enemies || !current_enemies[enemy_id]) {
        clear_enemy_attack_loop(enemy_id);
        return;
    }
	
    if(!current_enemies[enemy_id].is_alive || !current_enemies[enemy_id]){
        clear_enemy_attack_loop(current_enemies[enemy_id]);
        return;
    }
    //update_enemy_attack_bar(enemy_id, 0);
    let Spec_S = "";
    if(current_enemies[enemy_id].spec.includes(0)) Spec_S += "[魔攻]";
    if(current_enemies[enemy_id].spec.includes(5)) Spec_S += "[牵制]";
    if(current_enemies[enemy_id].spec.includes(7)) Spec_S += "[撕裂]";
    if(current_enemies[enemy_id].spec.includes(8)) Spec_S += "[衰弱]";
    if(current_enemies[enemy_id].spec.includes(9)) Spec_S += "[反转]";
    if(current_enemies[enemy_id].spec.includes(10)) Spec_S += "[回风]";
    if(current_enemies[enemy_id].spec.includes(17)) Spec_S += "[执着]";
    if(current_enemies[enemy_id].spec.includes(18)) Spec_S += "[贪婪]";
    if(current_enemies[enemy_id].spec.includes(26)) Spec_S += "[分裂]";
    if(current_enemies[enemy_id].spec.includes(27)) Spec_S += "[柔骨]";
    if(current_enemies[enemy_id].spec.includes(39)) Spec_S += "[贪婪·宝石]";
    if(current_enemies[enemy_id].spec.includes(51)) Spec_S += "[压制]";
    if(current_enemies[enemy_id].spec.includes(52)) Spec_S += "[压制..?]";
    if(current_enemies[enemy_id].spec.includes(54)) Spec_S += "[生命限制]";
    if(current_enemies[enemy_id].spec.includes(55)) Spec_S += "[贪婪·改]";
    if(current_enemies[enemy_id].spec.includes(70)) Spec_S += "[禁疗]";
    if(current_enemies[enemy_id].spec.includes(71)) Spec_S += "[嘲讽]";
    if(current_enemies[enemy_id].spec.includes(72)) Spec_S += "[守护]";
    
    if(isnew) {
        cd_needed[enemy_id] = 1000 / current_enemies[enemy_id].stats.attack_speed;
        cur_cd[enemy_id] = 0;
        if(current_enemies[enemy_id].spec.includes(2)) do_enemy_combat_action(enemy_id,"[迅捷]"+Spec_S);//迅捷(开局攻击)
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(4))
        {
            for(let cb=1;cb<=3;cb++) if(current_enemies != null){
                do_enemy_combat_action(enemy_id,"[疾走]"+Spec_S);//疾走(3连击)
            }
        }
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(16))//飓风(4x5连击)
        {
            for(let cb=1;cb<=4;cb++) if(current_enemies != null){
                do_enemy_combat_action(enemy_id,"[飓风]"+Spec_S,1,5);
            }
        }
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(22))
        {
            for(let cb=1;cb<=5;cb++) if(current_enemies != null){
            do_enemy_combat_action(enemy_id,"[绝世]"+Spec_S,0.9,1);//绝世(0.9x5连击)
            }
        }
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(40))//追光(50x3连击)
        {
            for(let cb=1;cb<=3;cb++) if(current_enemies != null){
                do_enemy_combat_action(enemy_id,"[追光]"+Spec_S,1,50);
            }
        }
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(48)){
            let blj_mul = (character.stats.full.attack_power + character.stats.full.defense) / current_enemies[enemy_id].stats.attack * 20;
            let blj_nerf = character.stats.full.agility / current_enemies[enemy_id].spec_value[48] * 0.01;
            blj_nerf = 1 - blj_nerf;
            blj_nerf = Math.max(blj_nerf,0);
            do_enemy_combat_action(enemy_id,`[冰凌剑]`+Spec_S,(blj_mul*blj_nerf));
        }//冰凌剑
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(49)){
            let bfs_mul = (current_enemies[enemy_id].spec_value[49].rnd - Math.floor(character.stats.full.health / current_enemies[enemy_id].spec_value[49].hp)) * 0.2;
            bfs_mul = Math.max(bfs_mul,0);

            for(let cb=1;cb<=5;cb++) if(current_enemies != null){
            do_enemy_combat_action(enemy_id,`[冰封术${bfs_mul==0?"·免疫":""}]`+Spec_S,1,bfs_mul);
            }
        }//冰封术
        if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(50)){
            let ds_mul = (character.stats.full.agility) / current_enemies[enemy_id].stats.attack * 40;
            let ds_nerf = (character.stats.full.attack_power + character.stats.full.defense) / current_enemies[enemy_id].spec_value[50] * 0.01;
            ds_nerf = 1 - ds_nerf;
            ds_nerf = Math.max(ds_nerf,0);
            do_enemy_combat_action(enemy_id,`[冻伤]`+Spec_S,(ds_mul*ds_nerf));
        }//冻伤
    }

    let frametime = 25;
    clearTimeout(enemy_attack_loops[enemy_id]);
    enemy_attack_loops[enemy_id] = setTimeout(() => {
		// ★ 新增同样的判空
        if(!current_enemies || !current_enemies[enemy_id]) {
            clear_enemy_attack_loop(enemy_id);
            return;
        }
		
        if(!current_enemies[enemy_id].is_alive || !current_enemies[enemy_id]){
            clear_enemy_attack_loop(current_enemies[enemy_id]);
            return;
        }
            cur_cd[enemy_id] += frametime;
            //console.log(enemy_id,(cur_cd[enemy_id] / cd_needed[enemy_id])*100 )
            update_enemy_attack_bar(enemy_id, cur_cd[enemy_id] / cd_needed[enemy_id]);
            let atk_sign = 0;
            if(cur_cd[enemy_id] >= cd_needed[enemy_id]) {
                cur_cd[enemy_id] -= cd_needed[enemy_id];
                count = 0;
                if(current_enemies[enemy_id].spec.includes(10))
                {
                    do_enemy_combat_action(enemy_id,Spec_S,0.8);
                    if(current_enemies != null) do_enemy_combat_action(enemy_id,Spec_S,1.2);//回风
                }
                else  if(current_enemies[enemy_id].spec.includes(12))
                {
                    do_enemy_combat_action(enemy_id,"[时封]"+Spec_S,1,E_round);//时封
                }
                else  if(current_enemies[enemy_id].spec.includes(15))
                {
                    do_enemy_combat_action(enemy_id,"[异界之门]"+Spec_S,1,E_round * 2 - 1);//异界
                }
                else do_enemy_combat_action(enemy_id,Spec_S,1);//普攻

                // ★ 每次攻击后检查敌人是否还活着，避免后续操作访问已 dispose 的敌人
                if(!current_enemies || !current_enemies[enemy_id] || !current_enemies[enemy_id].is_alive) {
                    return;
                }

                if(current_enemies && current_enemies[enemy_id]?.is_alive && current_enemies[enemy_id].spec.includes(95)) {
                    starGateEnergyTurn(current_enemies[enemy_id], E_round);
                }
                if(current_enemies && current_enemies[enemy_id]?.is_alive && current_enemies[enemy_id].spec.includes(98)) {
                    archiveBossTurn(current_enemies[enemy_id], E_round);
                }
                if(current_enemies?.[enemy_id]?.is_alive && current_enemies[enemy_id].spec.includes(99)) {
                    lostnameBossTurn(current_enemies[enemy_id], E_round);
                }
                if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(90) && E_round % 5 == 0)//冲锋：每5回合一次
                {
                    do_enemy_combat_action(enemy_id,"[冲锋]"+Spec_S,1.6);
                }
                if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(13) && E_round <= 3)//惑幻
                {
                    do_enemy_combat_action(enemy_id,"[惑幻]"+Spec_S,0);
                }
                if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(14))//斩阵
                {
                    if(E_round == 2)
                    {
                        do_enemy_combat_action(enemy_id,"[斩阵·起]"+Spec_S,2);
                    }
                    else if(E_round == 4)
                    {
                        do_enemy_combat_action(enemy_id,"[斩阵·承]"+Spec_S,3);
                    }
                    else if(E_round == 6)
                    {
                        do_enemy_combat_action(enemy_id,"[斩阵·终]"+Spec_S,4);
                    }
                }
                if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(42))//圣阵
                {
                    if(E_round == 5)
                    {
                        do_enemy_combat_action(enemy_id,"[圣阵·一元]"+Spec_S,3);
                    }
                    else if(E_round == 10)
                    {
                        do_enemy_combat_action(enemy_id,"[圣阵·两仪]"+Spec_S,9);
                    }
                    else if(E_round == 20)
                    {
                        do_enemy_combat_action(enemy_id,"[圣阵·三相]"+Spec_S,27);
                    }
                }
                if(current_enemies != null) if(current_enemies[enemy_id].spec.includes(20)){//天剑
                    do_enemy_combat_action(enemy_id,"[天剑]"+Spec_S,1.5,2);
                }
                if(current_enemies[enemy_id].spec.includes(36) && E_round == 20){//自爆
                    do_enemy_combat_action(enemy_id,"[自爆]"+Spec_S,0);
                }
                if(current_enemies[enemy_id].spec.includes(45) && E_round == 10){//10回合
                    do_enemy_combat_action(enemy_id,Spec_S,0);
                }
                if(current_enemies[enemy_id].spec.includes(38) && E_round == 9)//冰符咒
                {
                    do_enemy_combat_action(enemy_id,"[冰符咒]"+Spec_S,20);
                }
                
                atk_sign += 1;
                if(current_enemies != null)
                {
                    if(current_enemies[enemy_id].spec.includes(3)) do_enemy_combat_action(enemy_id,"[2连击]"+Spec_S,1);//2连击

                    if(current_enemies[enemy_id].spec.includes(6))
                    {
                        do_enemy_combat_action(enemy_id,"[3连击]"+Spec_S,1);
                        if(current_enemies != null) do_enemy_combat_action(enemy_id,"[3连击]"+Spec_S,1);
                    }//3连击
                    if(current_enemies[enemy_id].spec.includes(33))
                    {
                        let cnt = current_enemies[enemy_id].spec_value[33];
                        for(let cnts = 1;cnts < cnt;cnts += 1)
                        {
                            if(current_enemies == null) break;
                            do_enemy_combat_action(enemy_id,`[${cnt}连击]`+Spec_S,1);
                        }
                    }//任意连击

                }
            }
            
            // ★ 再次确认敌人存活再进入下一轮循环
            if(current_enemies && current_enemies[enemy_id] && current_enemies[enemy_id].is_alive) {
                do_enemy_attack_loop(enemy_id, count,E_round + atk_sign,false);
            }

    }, frametime);
}

function clear_enemy_attack_loop(enemy_id) {
    clearTimeout(enemy_attack_loops[enemy_id]);
    enemy_attack_loops[enemy_id] = null;
}

/**
 * 
 * @param {Number} base_cooldown basic cooldown based on attack speeds of enemies and character 
 * @param {String} attack_type type of attack, not yet implemented
 */
function set_character_attack_loop({base_cooldown}) {
    clear_character_attack_loop();

    //little safety, as this function would occasionally throw an error due to not having any enemies left 
    //(can happen on forced leave after first win)
    if(!current_enemies) {
        return;
    }

    //  if(current_stance !== "normal") {
    //     change_stance("normal", true);
    //     return;
    // }
    //WTF is this?


    let target_count = stances[current_stance].target_count;
    if(target_count > 1 && stances[current_stance].related_skill) {
        target_count = target_count + Math.round(target_count * skills[stances[current_stance].related_skill].current_level/skills[stances[current_stance].related_skill].max_level);
    }

    if(stances[current_stance].randomize_target_count) {
        target_count = Math.floor(Math.random()*target_count) || 1;
    }

    let targets=[];
    let target_pool = current_enemies.filter(enemy => enemy.is_alive);
    // ★ v0.08 嘲讽：场上有魔犬存活时，玩家只能优先攻击它们
    const taunting_enemies = target_pool.filter(enemy => Array.isArray(enemy.spec) && enemy.spec.includes(71));
    if(taunting_enemies.length > 0) {
        target_pool = taunting_enemies;
    }
    const alive_targets = target_pool.slice(-target_count);

    while(alive_targets.length>0) {
        targets.push(alive_targets.pop());
    }
    let actual_cooldown = base_cooldown;

    let attack_power = character.get_attack_power();
    do_character_attack_loop({base_cooldown, actual_cooldown, attack_power, targets});
}

/**
 * @description updates character's attack bar, performs combat action when it reaches full
 * @param {Number} base_cooldown 
 * @param {Number} actual_cooldown 
 * @param {String} attack_power 
 * @param {String} attack_type 
 */
let chara_cd = 0;
function do_character_attack_loop({base_cooldown, actual_cooldown, attack_power, targets}) {
    let count = 0;
    clear_character_attack_loop();
    let frametime = 20;
    character_attack_loop = setInterval(() => {
        update_character_attack_bar(chara_cd/(actual_cooldown * 1000));
        chara_cd += frametime;
        if(chara_cd >= actual_cooldown * 1000) {
            chara_cd -= actual_cooldown * 1000;
            let leveled = false;

            for(let i = 0; i < targets.length; i++) {
                let alive_targets = current_enemies.filter(enemy => enemy.is_alive);
                let cur_pos = targets[i].pos;//目前攻击判定位
                if(active_effects["回风 A9"]!=undefined || active_effects["烈日祝福·艮"]!=undefined || heroHasTrait("回风"))
                {
                    do_character_combat_action({target: targets[i], attack_power}, cur_pos,0.8,"[回风-弱]");
                    alive_targets = current_enemies.filter(enemy => enemy.is_alive);
                    if(targets[i].is_alive) do_character_combat_action({target: targets[i], attack_power}, cur_pos,1.2,"[回风-强]");
                }
                else {
                    do_character_combat_action({target: targets[i], attack_power}, cur_pos,1,"");
                    if(current_stance == 'SR_Double'){
                        alive_targets = current_enemies.filter(enemy => enemy.is_alive);
                        if(targets[i].is_alive) do_character_combat_action({target: targets[i], attack_power}, cur_pos,1,"[映星天彩·双虹]");
                    }//映星天彩·虹彩
                }
            }
            if(stances[current_stance].related_skill) {
                leveled = add_xp_to_skill({skill: skills[stances[current_stance].related_skill], xp_to_add: targets.reduce((sum,enemy)=>sum+enemy.xp_value,0)/targets.length});
                
                if(leveled) {
                    let R_skill =  skills[stances[current_stance].related_skill];
                    // ★ 横扫升级后，所有挂在这个技能上的姿态（含【群攻】）都要刷新数值
                    Object.keys(stances).forEach(sid => {
                        if(stances[sid].related_skill === R_skill.skill_id && typeof update_stance_tooltip === "function") {
                            try { update_stance_tooltip(sid); } catch(e) { /* 面板未初始化时忽略 */ }
                        }
                    });
                    update_character_stats();
                }
            }

            if(current_enemies.filter(enemy => enemy.is_alive).length != 0) { //set next loop if there's still an enemy left;
                set_character_attack_loop({base_cooldown});
			} else { //all enemies defeated, do relevant things and set new combat
				current_location.enemy_groups_killed += 1;

				// ★ 斗技场特殊处理
				if(current_location.is_arena && inf_combat.ARENA) {
					const arena = inf_combat.ARENA;
					if(arena.mode === "wave10" && arena.wave < 10) {
						arena.wave += 1;
						arena.pending = generateArenaEnemies({mode: "wave10", wave: arena.wave});
						log_message(`斗技场：进入第 ${arena.wave} 波！`, "activity_unlocked");
					} else {
						// 通关，发奖励
						finishArena({success: true});
						return;
					}
				}
				
				if(current_location.enemy_groups_killed > 0 && current_location.enemy_groups_killed % current_location.enemy_count == 0) {
					get_location_rewards(current_location);
				}
				document.getElementById("enemy_count_div").children[0].children[1].innerHTML = current_location.enemy_count - current_location.enemy_groups_killed % current_location.enemy_count;
				set_new_combat();
			}
        }
    }, frametime);
}

/**
 * 斗技场结束（胜利或失败）
 * @param {Object} opts
 * @param {boolean} opts.success  是否胜利
 */
let is_finishing_arena = false;
function finishArena({success}) {
	if(is_finishing_arena) return;
    is_finishing_arena = true;
	try {
		
		const arena = inf_combat.ARENA;
		if(!arena) return;

		if(success) {
			const reward = Math.round(arena.entry_fee * (arena.mode === "wave10" ? 8 : 2.5));
			character.money += reward;
			log_message(`斗技场胜利！获得 ${format_money(reward)} 奖励。`, "location_reward");
			update_displayed_money();
		} else {
			log_message(`斗技场挑战失败。入场费不予退还。`, "enemy_enhanced");
		}

		// 清空状态
		inf_combat.ARENA = {pending: null};

		// 标记为 finished，必须重新付费才能再进
		locations["斗技场 - 单场"].is_finished = true;
		locations["斗技场 - 十连"].is_finished = true;

		// 手动存档
		if(is_on_dev()) {
			save_to_localStorage({key: dev_save_key});
		} else {
			save_to_localStorage({key: save_key});
		}

		// 回到斗技场大厅
		change_location("斗技场大厅");
	
	} finally {
        is_finishing_arena = false;
    }
}

function clear_character_attack_loop() {
    clearInterval(character_attack_loop);
}

function clear_all_enemy_attack_loops() {
    Object.keys(enemy_attack_loops).forEach((key) => {
        clearInterval(enemy_attack_loops[key]);
    })
}

function start_combat() {
    if(current_enemies == null) {
        set_new_combat();
    }
}

/**
 * 通用魔力抵消器升级：把玩家持有的 fromName 升级为 ma_off_chain[fromName].next
 * @param {string} fromName 玩家当前持有的物品名（例如 "魔力抵消器·壹"）
 * @returns {{ok: boolean, msg: string}}
 */
function tryUpgradeMaOff(fromName) {
    const chain = ma_off_chain[fromName];
    if(!chain || !chain.next) {
        return { ok: false, msg: `【${fromName}】没有后续升级。<br>` };
    }

    const invKey = `{"id":"${fromName}"}`;
    const hasInInventory = (character.inventory[invKey]?.count || 0) > 0;
    const hasInEquipment = character.equipment.special?.name === fromName;

    if(!hasInInventory && !hasInEquipment) {
        return { ok: false, msg: `你没有【${fromName}】。<br>` };
    }

    // 材料检查
    const missing = [];
    for(const matName in chain.cost) {
        const need = chain.cost[matName];
        const matKey = `{"id":"${matName}"}`;
        const have = character.inventory[matKey]?.count || 0;
        if(have < need) missing.push(`${matName} ×${need}（拥有 ${have}）`);
    }
    if(missing.length > 0) {
        return { ok: false, msg: `材料不足：<br>${missing.join("<br>")}<br>` };
    }

    // 扣材料
    const removal = [];
    for(const matName in chain.cost) {
        removal.push({ item_key: `{"id":"${matName}"}`, item_count: chain.cost[matName] });
    }
    remove_from_character_inventory(removal);

    // 移除旧的
    if(hasInEquipment) character.equipment.special = null;
    if(hasInInventory) remove_from_character_inventory([{ item_key: invKey, item_count: 1 }]);

    // 发新的
    const newTemplate = item_templates[chain.next];
    if(!newTemplate) {
        return { ok: false, msg: `配置错误：未找到物品【${chain.next}】。<br>` };
    }
    add_to_character_inventory([{ item: getItem(newTemplate), count: 1 }]);

    update_displayed_equipment();
    character.stats.add_all_equipment_bonus();
    update_character_stats();

    log_message(`魔力抵消器升级：${fromName} → ${chain.next}`, "location_unlocked");
    return { ok: true, msg: `升级成功！【${chain.next}】已放入物品栏。<br>` };
}

/**
 * performs a single combat action (that is attack, as there isn't really any other kind for now),
 * called when attack cooldown finishes
 * 
 * @param {String} attacker id of enemy
*/ 
function faint(c_log){
	total_deaths++;
    // ★ 斗技场失败处理
    if(current_location.is_arena) {
        finishArena({success: false});
        return;
    }
    log_message(character.name + c_log, "hero_defeat");
    end_activity_animation(); //clears the "animation"
    current_activity = null;
     update_displayed_health();
    if(inf_combat.S3?.live){
        if(current_location.parent_location != undefined) change_location(current_location.parent_location.name);
        log_message("心之灵的虚影摇曳着。现在还不能倒下！","combat_loot")
        return;
    }//BOSS战正在进行
    
    if(options.auto_return_to_bed && last_location_with_bed) {
        change_location(last_location_with_bed);
        start_sleeping();
    } else {
        if(current_location.parent_location != undefined) change_location(current_location.parent_location.name);
        else{
            change_location(last_location_with_bed);
            start_sleeping();
            log_message("在战斗区外流血而昏迷 - 已自动回到床上！","gathering_loot")
        }
    }
    return;
}
function do_enemy_combat_action(enemy_id,spec_hint,E_atk_mul = 1,E_dmg_mul = 1) {
    
    /*
    tiny workaround, as character being defeated while facing multiple enemies,
    sometimes results in enemy attack animation still finishing before character retreats,
    launching this function and causing an error
    */
    if(!current_enemies || !current_enemies[enemy_id]) { 
        return;
    }
    
    const attacker = current_enemies[enemy_id];
    
    // ★ 关键：敌人可能已经被影步追伤 / 其他来源提前 dispose
    if(!attacker.stats || !attacker.is_alive) {
        return;
    }

    let evasion_agi_modifier = current_enemies.filter(enemy => enemy.is_alive).length**(-1/3); //more enemies will restrict neko resulted in harder evasion

    //it will be changed with environment or spec stat.

    const enemy_base_damage = attacker.stats.attack;

    let damage_dealt;

    let critted = false;

    let partially_blocked = false; //only used for combat info in message log

    damage_dealt = enemy_base_damage
    let vibra_d = 1;
    vibra_d =  (1.2 - Math.random() * 0.4); //basic 20% deviation for damage
    
    
    if(spec_hint == undefined) spec_hint = "";
    let spec_mul = 1;
    
    if(attacker.spec.includes(5))//牵制
    {
        spec_mul *= attacker.stats.defense/character.stats.full.defense;
        if(spec_mul == Infinity) spec_mul = 9999.99;//防止除以0
    }
    if(attacker.spec.includes(51))//压制
    {
        spec_mul *= (attacker.stats.defense+attacker.stats.attack)/(character.stats.full.defense+character.stats.full.attack_power);
        if(spec_mul == Infinity) spec_mul = 9999.99;//防止除以0
    }
    if(attacker.spec.includes(52))//压制·伪
    {
        let QZ_P = global_flags['qz_percent'] || 0;
        spec_mul *= ((attacker.stats.defense+attacker.stats.attack)/(character.stats.full.defense+character.stats.full.attack_power)) ** (1-0.01*QZ_P);
        spec_mul *= (attacker.stats.defense/character.stats.full.defense) ** (0.01*QZ_P);

        if(spec_mul == Infinity) spec_mul = 9999.99;//防止除以0
    }
    if(attacker.spec.includes(18)){//贪婪
        spec_mul *= (1 - 0.01*(character.money/attacker.spec_value[18]));
        spec_mul = Math.max(spec_mul,0);
    }
    if(attacker.spec.includes(39)){//贪婪·宝石
        inf_combat.VP = inf_combat.VP || {num:0};
        spec_mul *= (1 - 0.01*(inf_combat.VP.num/attacker.spec_value[39]));
        spec_mul = Math.max(spec_mul,0);
    }
    if(attacker.spec.includes(55)){//贪婪·改
        spec_mul *= (1 - 0.01*(character.money/attacker.spec_value[55]));
        spec_mul = Math.max(spec_mul,0.2);
    }

    if(attacker.spec.includes(7)) spec_mul *= 1.5;//撕裂
    
    if(attacker.spec.includes(67)){
        if(character.stats.full.health >= attacker.stats.health){
            spec_hint += "[血杀·正]";
            spec_mul *= 1.5;
        }
        else{
            spec_hint += "[血杀·逆]";
            spec_mul *= 0.5;
        }
    }//血杀
    

    let E_atk_mul_f = E_atk_mul;
    if(attacker.spec.includes(42) && E_atk_mul != 1)
    {
        E_atk_mul_f *= (character.stats.full.attack_power + character.stats.full.defense + attacker.stats.defense + attacker.stats.defense) / attacker.stats.attack //圣阵
    } 
    if(attacker.spec.includes(13) && E_atk_mul == 0)//标记
    {
        E_atk_mul_f = character.stats.full.attack_power / attacker.stats.attack;//惑幻
    }
    if(attacker.spec.includes(17)) E_atk_mul_f += character.stats.full.health / attacker.stats.attack / 200;//执着
    if(attacker.spec.includes(21))//灵体
    {
        if(character.stats.full.agility >= attacker.spec_value[21]) spec_hint += "[灵体·免疫]";
        else{
            spec_hint += "[灵体]";
            E_atk_mul_f += (attacker.spec_value[21] - character.stats.full.agility)*5/attacker.stats.attack;  
        }
    }
    if(attacker.spec.includes(26)) E_atk_mul_f *= 2;//分裂
    if(attacker.spec.includes(36) && E_atk_mul == 0)//标记
    {
        let {damage_taken, fainted} = character.take_damage([],{damage_value: attacker.stats.health * 4},0);
        log_message(attacker.name + "在剩余 " + format_number(attacker.stats.health) + " 血量时自爆。","hero_attacked_critically")
        log_message("造成了 "+format_number(attacker.stats.health * 4)+" 点伤害。", "hero_attacked_critically");
        attacker.stats.health = 1;
        update_displayed_health_of_enemies();
        if(fainted) faint(" 被炸晕了");
        return;
    }//自爆/残余血量都爆了
    if(attacker.spec.includes(45) && E_atk_mul == 0)//标记
    {
        if(character.equipment.special?.name == "纳娜米(飞船)")//姐姐在！
        {
            log_message(`几乎零点一秒之内，纳娜米手中的武器，绽放出耀眼的银白色光芒。只听轰隆一声巨响，整座飞船都似乎为之震颤！`,"enemy_enhanced");
            log_message(`遭到反震力冲击的纳娜米纹丝不动。比起地宫之行的时候，她已经提高了足足七阶修为，不再会被区区反冲力给轰吐血了。`,"enemy_enhanced");
            log_message(`[纳可]没事吧，姐姐——`,"enemy_defeated");
            log_message(`[纳娜米]噗...我像是有事的样子吗！快去给飞船中枢补刀！`,"enemy_defeated");
            log_message(`正面被武器击中的飞船中枢B6，受到了不轻的创伤，零部件四处横飞。`,"enemy_enhanced");
            log_message("它的血量已被降为1。", "hero_attacked_critically");
            attacker.stats.health = 1;
            update_displayed_health_of_enemies();
            return;
        }
        else{
            E_atk_mul = 1;
            log_message(`几乎零点一秒之内，......谁来着？她在这里嘛？`,"enemy_enhanced");
            log_message(`[???]...`,"enemy_defeated");
            log_message(`[纱雪]高能反应！检测到纳娜米未在队伍中！`,"sayuki");
            log_message(`[纱雪]镭射枪攻击没有了，攻击和血量处于绝对劣势...`,"sayuki");
            log_message(`[纱雪]那就凭借高额的敏捷和速度，`,"sayuki");
            log_message(`[纱雪]一点点击碎这个又大又笨的中枢吧！`,"sayuki");
        }
    }//10回合/姐姐必须在场

    if(attacker.spec.includes(43)){
        let {damage_taken, fainted} = character.take_damage([],{damage_value: attacker.spec_value[43]},0);
        update_displayed_health();
        log_message(character.name + " 受到了" + format_number(damage_taken) + "点伤害[激光]", "hero_missed");
        if(fainted)
        {
            faint(" 被激光击败");
            return;
        }
    }//激光
    if(active_effects["灵闪 B9"]!=undefined){
        if(attacker.stats.attack < character.stats.full.attack_power * 2){
            spec_mul *= (1 - 0.5 *character.stats.full.defense / Math.min(1,attacker.stats.defense));
            spec_mul = Math.max(spec_mul,0);
            
            spec_hint += '[灵闪·正]';
        } else {
            spec_mul *= Math.min(100,(1 + 3 *character.stats.full.defense / Math.min(1,attacker.stats.defense)));
            spec_hint += '[灵闪·逆]';
        }
    }
    if(active_effects["散华 B9"]!=undefined){
        E_atk_mul_f *= Math.max(( 1 - ((character.stats.full.health/attacker.stats.health) ** 0.5) * 0.1),0);
        spec_hint += '[散华^1/2]';
    }
    if(attacker.spec.includes(54))
    {
        E_atk_mul_f *= Math.min(100,attacker.stats.health / character.stats.full.health);
    }//生命限制
    if(attacker.spec.includes(99)) updateLostnameBossPhase(attacker);
    if(attacker.spec.includes(98)) {
        updateArchiveBossPhase(attacker);
        if(attacker.archive_state?.phase === 2 && attacker.archive_state.mode === "恢复" && hasActiveArchiveCore()) {
            E_atk_mul_f *= 1.15;
            spec_hint += "[生命纠错+15%]";
        }
    }
    if(attacker.spec.includes(92) && attacker.stats.health <= attacker.stats.max_health * 0.5)
    {
        E_atk_mul_f *= 1.5;
        spec_hint += '[狂暴]';
    }
    // 独立特技 93：蚀脉异变
    if(attacker.spec.includes(93)) {
        const hpRatio = attacker.stats.health / attacker.stats.max_health;
        if(hpRatio <= 0.25) {
            E_atk_mul_f *= 1.85;
            spec_hint += '[蚀脉·污染爆发Ⅲ]';
        } else if(hpRatio <= 0.5) {
            E_atk_mul_f *= 1.5;
            spec_hint += '[蚀脉·狂暴Ⅱ]';
        } else {
            spec_hint += '[蚀脉·守卫Ⅰ]';
        }
    }

    // 独立特技94：血纹秘仪，护体/重伤/爆发依生命阈值切换。
    // 阶段改变只报告一次；第三阶段保留第二阶段的重伤能力。
    if(attacker.spec.includes(94)) {
        const ratio = attacker.stats.health / attacker.stats.max_health;
        const phase = ratio <= 0.3 ? 3 : ratio <= 0.7 ? 2 : 1;
        const phaseName = ["", "血纹护体Ⅰ", "血蚀侵袭Ⅱ", "禁忌实验Ⅲ"][phase];
        if(attacker._bloodlinePhase !== phase) {
            attacker._bloodlinePhase = phase;
            log_message(`【血纹秘仪】${attacker.name}进入${phaseName}！`, "enemy_enhanced");
        }
        spec_hint += `[${phaseName}]`;
        if(phase === 2) E_atk_mul_f *= 1.10;
        if(phase === 3) E_atk_mul_f *= 1.55;
    }

    if(active_effects["硬化 C6"]!=undefined){
        if(attacker.stats.attack > attacker.stats.defense){
            E_atk_mul_f *= 0.5 * attacker.stats.defense / attacker.stats.attack + 0.5;
            spec_hint += '[硬化 C6]';
        }
        else Spec_E += "[硬化 C6·免疫]"
    }


//"如果敌人的攻击少于角色的2倍，角色受到的伤害减少(角色防御/敌人防御)的二分之一。反之，增加(角色防御/敌人防御)的两倍。该效果不会把伤害降低到0以下。", 


    let enemy_agi_modifier = 1;
    if(attacker.spec.includes(65)) enemy_agi_modifier = 1 + attacker.stats.health / attacker.stats.max_health * 99;
    
    if(active_effects["血遁 C6"]!=undefined) evasion_agi_modifier *= 1 + character.stats.full.health / character.stats.full.max_health * 2.5;


	// 闪避率修正
	if(heroWeaponIs("dagger") 
	   && global_flags.is_shadow_step_unlocked) {
		const lv = skills["Daggers"].current_level + (character.skill_evo_levels?.Daggers || 0);
		evasion_agi_modifier *= 1 + (5 + lv * 0.5) / 100;
	}

    const hit_chance = get_hit_chance(attacker.stats.agility * enemy_agi_modifier, character.stats.full.agility * evasion_agi_modifier);


    if((hit_chance < Math.random()) && (spec_mul * E_atk_mul_f) < 25) { //EVADED ATTACK
        if(!options.option_combat_filter) log_message(character.name + " 闪避了一次攻击", "enemy_missed");

        // ★ v0.10 影步：闪避成功后反击（受敌人防御与减伤特技影响）
        if(heroWeaponIs("dagger") && global_flags.is_shadow_step_unlocked) {
            const lv = skills["Daggers"].current_level + (character.skill_evo_levels?.Daggers || 0);
            const mul = 0.3 + lv * 0.02;
            const raw = character.get_attack_power() * mul;
            const dmg = enemyIncomingDamage(attacker, raw);
            if(dmg > 0) {
                attacker.stats.health -= dmg;
                log_message(`【影步】闪身反击，对 ${attacker.name} 造成 ${format_number(dmg)} 点伤害`, "enemy_attacked");
                update_displayed_health_of_enemies();
                if(attacker.stats.health <= 0) {
                    handle_enemy_death(attacker, dmg);
                }
            } else if(!options.option_combat_filter) {
                log_message(`【影步】的反击被 ${attacker.name} 的防御与特技完全挡下`, "enemy_missed");
            }
        }
        return; //damage fully evaded, nothing more can happen
    }
    //目前25倍以上攻击是必中状态。

    if(enemy_crit_chance > Math.random())
    {
        vibra_d *= enemy_crit_damage;
        critted = true;
    }

    /*
    head: null, torso: null, 
        arms: null, ring: null, 
        weapon: null, "off-hand": null,
        legs: null, feet: null, 
        amulet: null
    */

    if(E_atk_mul_f != 1)
    {
        if(E_atk_mul_f < 10) spec_hint += "[ATK " + format_number(E_atk_mul_f * 100) + "%]";
        else spec_hint += "[ATK " + format_number(E_atk_mul_f) + "x]";
        //怪物增攻
    }
    spec_mul *= E_dmg_mul;//计算在loop函数中的增伤
    if(spec_mul != 1)
    {
        if(spec_mul < 10) spec_hint += "[DMG " + format_number(spec_mul * 100) + "%]";
        else spec_hint += "[DMG " + format_number(spec_mul) + "x]";
        //最终增伤
    }
    spec_mul *= vibra_d;//正常波动和暴击，与DMG增幅走一套算法（不过不显示）
    let sdef_mul = spec_mul;//防御乘数,在后续计算伤害时使用，默认为最终增伤
    spec_mul *= E_atk_mul_f;//绕开防御乘数
    damage_dealt *= spec_mul;
    //下面是专属防御乘数计算区
    if(attacker.spec.includes(8)) sdef_mul *= (1 - 0.01*attacker.spec_value[8]);//衰弱
    if(attacker.spec.includes(9)) sdef_mul *= character.stats.full.attack_power / character.stats.full.defense;//反转
    if(attacker.spec.includes(27)) sdef_mul *= character.stats.full.attack_power / character.stats.full.defense * 0.1 + 1;//柔骨
    
    if(attacker.spec.includes(34)){
        if(attacker.stats.defense < character.stats.full.defense){
            spec_hint += "[凌弱·免疫]";
        }
        else{
            sdef_mul *= (2- attacker.stats.defense/character.stats.full.defense);
            sdef_mul = sdef_mul || 0;
            spec_hint += "[凌弱]";
        }
    }//凌弱

    // ★ v0.08 修正：天剑(spec 20)的 DMG 倍率不应该连带把你的护甲也翻倍。
    // 原逻辑下 天剑 判定为 (攻击×1.5×DMG) - 护甲×DMG，高防玩家会被完全免伤（四强恒为0）。
    // 这里只把 DMG 从护甲乘数里除掉，伤害侧保持不变。
    if(attacker.spec.includes(20) && E_dmg_mul > 1) {
        sdef_mul /= E_dmg_mul;
    }

    let {damage_taken, fainted} = character.take_damage(attacker.spec,{damage_value: damage_dealt},sdef_mul);

    if(critted)
    {
        if((!options.option_combat_filter) || damage_taken != 0) log_message(character.name + " 受到了 " + format_number(damage_taken) + " 伤害[暴击]" + spec_hint, "hero_attacked_critically");
    } else {
        if((!options.option_combat_filter) || damage_taken != 0) log_message(character.name + " 受到了 " + format_number(damage_taken) + "  伤害" + spec_hint, "hero_attacked");
    }



    
    if(!attacker.spec.includes(28)) add_xp_to_skill({skill: skills["Iron skin"], xp_to_add: enemy_base_damage*spec_mul/10});
	if(attacker.spec.includes(31)){
		const before_hp = attacker.stats.health;
		attacker.stats.health = Math.min(
			attacker.stats.health + attacker.stats.max_health * 0.30,
			attacker.stats.max_health
		);
		const actual_heal = attacker.stats.health - before_hp;
		if(actual_heal > 0) {
			log_message(attacker.name + " 恢复了 " + format_number(actual_heal) + " 点血量", "enemy_enhanced");
		}
		update_displayed_health_of_enemies();
	}//回春

    // ★ v0.08 禁疗：造成伤害后数秒内玩家的生命恢复完全无效
    if(attacker.spec.includes(70) && damage_taken > 0){
        const seal_duration = 6;
        const existing = active_effects["禁疗"];
        if(!existing){
            active_effects["禁疗"] = new ActiveEffect({...effect_templates["禁疗"], duration: seal_duration});
            character.stats.add_active_effect_bonus();
            update_character_stats();
            update_displayed_effect_durations();
            update_displayed_effects();
            log_message(`【禁疗】${character.name} 的生命恢复在 ${seal_duration} 秒内失效！`, "enemy_enhanced");
        } else if(existing.duration < seal_duration){
            existing.duration = seal_duration;
        }
    }

    // ★ v0.12 重伤：命中后削弱生命恢复 7%/层（最多 5 层，8 秒未再命中则失效）
    // 零号第三阶段以重伤模拟权限干扰；玩家可用灵宠净化策略反制。
    const archiveWound = attacker.spec.includes(98) && damage_taken > 0 &&
        attacker.stats.health <= attacker.stats.max_health * 0.35 && Math.random() < 0.22;
    const bloodlineWound = attacker.spec.includes(94) && damage_taken > 0 &&
        attacker.stats.health <= attacker.stats.max_health * 0.7 &&
        Math.random() < (attacker.stats.health <= attacker.stats.max_health * 0.3 ? 0.35 : 0.25);
    if((attacker.spec.includes(75) && damage_taken > 0) || bloodlineWound || archiveWound){
        const wound = active_effects["重伤"];
        if(!wound){
            const eff = new ActiveEffect({...effect_templates["重伤"], duration: 8});
            eff.stacks = 1;
            active_effects["重伤"] = eff;
        } else {
            wound.stacks = Math.min(5, (wound.stacks || 1) + 1);
            wound.duration = 8;
        }
        const st = active_effects["重伤"].stacks || 1;
        log_message(`【重伤】${character.name} 的生命恢复被削弱 ${Math.round(st * 12)}%（${st} 层）`, "enemy_enhanced");
        update_displayed_effect_durations();
        update_displayed_effects();
    }

    if(attacker.spec.includes(66)){
        chara_cd -= 500 / character.stats.full.attack_speed;
        log_message(`${attacker.name} 将 ${character.name} 的攻击 延迟了0.5轮![吹火掌].`,"enemy_enhanced");
    }//吹火掌

    if(fainted){
		add_xp_to_skill({skill: skills["samsara"], xp_to_add: 10});
		faint(" 失败了");
    }else if(active_effects["反戈 B9"]!=undefined){
        attacker.stats.health -= damage_taken * 0.75;
        log_message(attacker.name + " 受到了 " + format_number(damage_taken * 0.75)  + " 点反弹伤害","hero_attacked");
        
        update_displayed_health_of_enemies();
        update_displayed_enemies()
        //attacker受到damage_taken点伤害
        if(attacker.stats.health <= 0){
            attacker.stats.health = 1; //to not go negative on displayed value
        }
    }


    update_displayed_health();
}
function get_enemy_realm(enemy){
    let realm_index = enemy.realm.search("<b>")
    let realm_e = 0;//enemy
    let realm_f = enemy.realm[realm_index + 3];//first
    let realm_l = enemy.realm[realm_index + 6];//last
    switch (realm_f){
        case "凡": realm_e += 0; break;
		case "纳": realm_e += 10; break;
		case "炼": realm_e += 20; break;
        case "万":
            realm_e += 3;
            break;
        case "潮":
            realm_e += 6;
            break;
        case "大":
            realm_e += 9;
            break;  
        case "天":
            realm_e += 18;
            break;  
        case "云":
            realm_e += 27;
            break;  
        case "领":
            realm_e += 36;
            break;  
        case "世":
            realm_e += 45;
            break;  
    }
    switch (realm_l){
		case "峰": realm_e += 9; break; // 或者根据你的预期设定合理的数值
        case "初":
            realm_e += 0;
            break;
        case "中":
            realm_e += 1;
            break;
        case "高":
            realm_e += 1;
            break;
        case "巅":
            realm_e += 9;
            break;
        case "一":
            realm_e += 0;
            break;
        case "二":
            realm_e += 1;
            break;  
        case "三":
            realm_e += 2;
            break;  
        case "四":
            realm_e += 3;
            break;  
        case "五":
            realm_e += 4;
            break;  
        case "六":
            realm_e += 5;
            break;  
        case "七":
            realm_e += 6;
            break;  
        case "八":
            realm_e += 7;
            break; 
		case "九":
            realm_e += 8;
            break; 	
    }
    if(realm_l == "高" && realm_e == 1) realm_e += 1;//微尘高级 特判
    if(realm_l == "巅" && realm_e >= 11) realm_e += 6;//大地级以上巅峰指九阶而不是三阶
    return realm_e;
}
function update_neko_realm()
{
    inf_combat.RM = inf_combat.RM || 0;
    let S_level = skills["Neko_Realm"].current_level;
    if(S_level >= 10 && inf_combat.RM < 1)
    {
        add_to_character_inventory([{item: getItem({...item_templates["燃灼术"], quality: 130}), count: 1}]);
        log_message(`获取新领悟 [燃灼术]！`, "location_unlocked");
        inf_combat.RM = 1;
    }
    else if(S_level >= 20 && inf_combat.RM < 2)
    {
        add_to_character_inventory([{item: getItem({...item_templates["火灵幻海[领域一重]"], quality: 160}), count: 1}]);
        
        log_message(`火红色的六芒星缓缓升起，`, "gathered_loot");
        log_message(`这片区域的温度急剧上升，`, "gathered_loot");
        log_message(`连舰船的地面，都被高温烤得似乎扭曲了起来。`, "gathered_loot");
        log_message(`获取新领悟 [火灵幻海]！`, "location_unlocked");
        inf_combat.RM = 2;
    }
    else if(S_level >= 30 && inf_combat.RM < 3)
    {
        add_to_character_inventory([{item: getItem({...item_templates["焰海霜天[领域二重]"], quality: 200}), count: 1}]);
        log_message(`水，滋润万物，温和优雅……`, "gathered_loot");
        log_message(`火，残酷暴戾，却照耀一切，点燃希望。`, "gathered_loot");
        log_message(`获取新领悟 [焰海霜天]！`, "location_unlocked");
        log_message(`[极寒相变引擎] - [焰海] / [霜天] 环境 现已解锁！`, "location_unlocked");
        inf_combat.RM = 3;
    }
    else if(S_level >= 35 && inf_combat.RM < 4)
    {
        add_to_character_inventory([{item: getItem({...item_templates["焰海霜天[领域三重]"], quality: 200}), count: 1}]);
        log_message(`领域【焰海霜天】晋升为第三重！请检查装备栏查看详情！`, "location_unlocked");
        inf_combat.RM = 4;
    }
    else if(S_level >= 40 && inf_combat.RM < 5)
    {
        add_to_character_inventory([{item: getItem({...item_templates["出云落月[领域四重]"], quality: 240}), count: 1}]);
        log_message(`领悟了第四重领域【出云落月】！请检查装备栏查看详情！`, "location_unlocked");
        inf_combat.RM = 5;
    }
    else if(S_level >= 45 && inf_combat.RM < 6)
    {
        add_to_character_inventory([{item: getItem({...item_templates["出云落月[领域五重]"], quality: 240}), count: 1}]);
        log_message(`领域【出云落月】晋升为第五重！请检查装备栏查看详情！`, "location_unlocked");
        inf_combat.RM = 6;
    }
    else if(S_level >= 55 && inf_combat.RM < 7)
    {
        add_to_character_inventory([{item: getItem({...item_templates["出云落月[领域六重]"], quality: 240}), count: 1}]);
        log_message(`领域【出云落月】晋升为第六重！请检查装备栏查看详情！`, "location_unlocked");
        inf_combat.RM = 7;
    }
}
function get_spirit_buff(S3_sp){
    
    if(locations["幻境核心 - B1"]) locations["幻境核心 - B1"].is_unlocked = (inf_combat.S3.b1 != 0);
    if(locations["幻境核心 - B2"]) locations["幻境核心 - B2"].is_unlocked = (inf_combat.S3.b2 != 0);
    if(locations["幻境核心 - B3"]) locations["幻境核心 - B3"].is_unlocked = (inf_combat.S3.b3 != 0);
    //判定自选关解锁
    if(S3_sp == 5){
        log_message(`${character.name} 生命上限提升了20%！`,"enemy_enhanced");
        active_effects["灵魂之力 I"] = new ActiveEffect({...effect_templates["灵魂之力 I"], duration: 99999999});
    }
    if(S3_sp == 10){
        log_message(`${character.name} 生命上限提升了20%！`,"enemy_enhanced");
        active_effects["灵魂之力 II"] = new ActiveEffect({...effect_templates["灵魂之力 II"], duration: 99999999});
    }
    if(S3_sp == 15){
        log_message(`${character.name} 攻防敏提升了1亿！`,"enemy_enhanced");
        active_effects["灵魂之力 III"] = new ActiveEffect({...effect_templates["灵魂之力 III"], duration: 99999999});
    }
    if(S3_sp == 20){
        log_message(`${character.name} 攻防敏提升了1亿！`,"enemy_enhanced");
        active_effects["灵魂之力 IV"] = new ActiveEffect({...effect_templates["灵魂之力 IV"], duration: 99999999});
    }
    if(S3_sp >= 25){
        if(locations["幻境核心 - X"]) locations["幻境核心 - X"].is_unlocked = true;
        log_message(`【左阿】封印完成，全属性降低10081倍！`,"enemy_enhanced");
        log_message(`${character.name} 将全身心的灵魂力量投入幻境！ 攻防敏提升了5亿！`,"enemy_enhanced");
        active_effects["灵魂之力 V"] = new ActiveEffect({...effect_templates["灵魂之力 V"], duration: 99999999});
    }
    
                        character.stats.add_active_effect_bonus();
                        update_character_stats();
                        update_displayed_effect_durations();
                        update_displayed_effects();
}

// ★ 新增：通用的敌人死亡处理函数
function handle_enemy_death(target, damage_dealt) {
    // 防止重复结算
    if (!target || !target.stats || target.stats.health > 0 || target.death_processed) {
        return;
    }
    // ★ 确保 spec 数组存在（避免 spec_value 等被提前清空）
    if (!Array.isArray(target.spec)) {
        target.spec = [];
    }
    target.death_processed = true;

    damage_dealt = Math.max(damage_dealt, target.stats.max_health); // 防止超杀伤害计算出错，或直接给最大血量作为经验基数
    total_kills++;
    if(target.spec.includes(61)){total_kills += 9;}
    if(target.spec.includes(64)){total_kills += 99;}

    target.stats.health = 0; // 防止血量显示负数

    let xp_reward = target.xp_value * (current_enemies.length**0.3334);
    let realm_diff = get_enemy_realm(target) - character.get_hero_realm();
    let realm_mul = realm_diff >= 0 ? Math.pow(1.25,realm_diff) : Math.pow(5,realm_diff);
    xp_reward *= realm_mul;
    add_xp_to_character(xp_reward, true);

    let xp_display = xp_reward * character.get_xp_bonus();
    let tooltip_ex = "";
    if(realm_mul > 1) tooltip_ex = "(越级+" + format_number((realm_mul - 1)*100) + "%)";
    if(realm_mul < 1) tooltip_ex = "(压级-" + format_number((1 - realm_mul)*100) + "%)";

    log_message(target.name + " 被打败,获取 " + format_number(xp_display) + " 经验值" + tooltip_ex, "enemy_defeated");

    // 系统技能经验
    let system_xp = Math.floor(Math.sqrt((target.stats.attack || 0) + (target.stats.defense || 0) + (target.stats.agility || 0)));
    if (target.spec.includes(64)) system_xp *= 100;
    else if (target.spec.includes(61)) system_xp *= 10;
    add_xp_to_skill({skill: skills["system"], xp_to_add: system_xp, should_info: true, use_bonus: true});

    // 敌人亡语判定区
    if(target.spec.includes(56)) {
        log_message(`${character.name} 获取了60s【迟缓】效果！`,"enemy_enhanced");
        active_effects["迟缓"] = new ActiveEffect({...effect_templates["迟缓"], duration:60});
        inf_combat.S3.b1 -= 1;
    }
if(target.spec.includes(57))
            {
                log_message(`场上增加了3只【心之灵·暴走】！`,"enemy_enhanced");
                inf_combat.S3.b2 -= 1;
                inf_combat.S3.b3 += 3;
            }//滋生
            if(target.spec.includes(58))
            {
                log_message(`【心之灵·暴走】的攻击与血量提高了5%！`,"enemy_enhanced");
                //计算公式:((8-inf_combat.S3.b2)*3-inf_combat.S3.b3)*0.05)
                inf_combat.S3.b3 -= 1;
            }//暴走
            if(target.spec.includes(59))
            {
                log_message(`获取了1点【灵魂之力】！`,"enemy_enhanced");
                inf_combat.S3.sp += 1;
                get_spirit_buff(inf_combat.S3.sp);
            }//心之力
            if(target.spec.includes(62))
            {
                
                if(character.equipment.props?.name == "凝滞力场"){
                    log_message(`${character.name} 获取了20s【死线】效果！`,"enemy_enhanced");
                    active_effects["死线"] = new ActiveEffect({...effect_templates["死线"], duration:20});
                }
                else{
                    log_message(`${character.name} 获取了60s【死线】效果！`,"enemy_enhanced");
                    active_effects["死线"] = new ActiveEffect({...effect_templates["死线"], duration:60});
                }
            }//死线(1/3)
            if(target.rank >= 3100 && target.rank <= 3200){
                inf_combat.B3 = inf_combat.B3 || 0;
                log_message(`沼泽辐射扩散: ${format_number(inf_combat.B3)} % -> ${format_number(inf_combat.B3 + 0.004)} % `,"enemy_defeated");
                inf_combat.B3 += 0.004;
            }//3-1的怪


            var loot = target.get_loot();
            if(loot.length > 0) {
                log_loot(loot);
                add_to_character_inventory(loot);
            }
            
            if(target.name == "地宫养殖者[BOSS]")//没收姐姐
            {
                if(character.equipment.special?.name == "纳娜米")
                {
                    character.equipment.special = null;
                    log_message(`装备槽里的姐姐回家了！`,"enemy_enhanced");
                    
                    update_displayed_equipment(); 
                    character.stats.add_all_equipment_bonus();
                    update_displayed_stats();
                }
                else if(character.is_in_inventory_nanami("{\"id\":\"纳娜米\",\"quality\":100}"))
                {
                    remove_from_character_inventory([{item_key:"{\"id\":\"纳娜米\",\"quality\":100}"}]);
                    log_message(`物品栏里的姐姐回家了！`,"enemy_enhanced");
                }
                else if(enemy_killcount["地宫养殖者[BOSS]"] <= 1)
                {
                    log_message(`[纱雪]诶诶，怎么哪里都找不到姐姐啊。`,"sayuki");
                    log_message(`[纱雪]真的打掉了那只100倍属性的地宫耶！好厉害！`,"sayuki");
                    log_message(`[纱雪]那么，作为给胜利者的小奖励，`,"sayuki");
                    log_message(`[纱雪]这-9999极的经验就送你啦。`,"sayuki");
                    //character.xp.total_xp = -9.999e51;
                    character.xp.current_xp = -9.999e51;
                    character.xp.xp_level = 0;
                    update_displayed_character_xp(true);
                }
                
                update_displayed_character_inventory({was_anything_new_added:true});
                //unlock_location("荒兽森林营地");

            }
            if(target.name == "舰船中枢B6[BOSS]")//没收姐姐2.0
            {
                if(character.equipment.special?.name == "纳娜米(飞船)")
                {
                    character.equipment.special = null;
                    log_message(`装备槽里的姐姐回家了！`,"enemy_enhanced");
                    
                    update_displayed_equipment(); 
                    character.stats.add_all_equipment_bonus();
                    update_displayed_stats();
                }
                else if(character.is_in_inventory_nanami("{\"id\":\"纳娜米(飞船)\",\"quality\":130}"))
                {
                    remove_from_character_inventory([{item_key:"{\"id\":\"纳娜米(飞船)\",\"quality\":130}"}]);
                    log_message(`物品栏里的姐姐回家了！`,"enemy_enhanced");
                }
                else if(enemy_killcount["舰船中枢B6[BOSS]"] <= 1)
                {
                    log_message(`[纱雪]诶诶，怎么哪里都找不到姐姐啊。`,"sayuki");
                    log_message(`[纱雪]真的打掉了那只4200亿血的中枢耶！好厉害！`,"sayuki");
                    log_message(`[纱雪]那么，作为给胜利者的小奖励，`,"sayuki");
                    log_message(`[纱雪]这只姐姐就留给你保管啦。`,"sayuki");
                }
                
                update_displayed_character_inventory({was_anything_new_added:true});
                //unlock_location("荒兽森林营地");
                if(enemy_killcount["舰船中枢B6[BOSS]"] <= 1){
                    current_game_time.go_up(1080000);
                    log_message(`[纱雪]为性能考虑，【地宫养殖者】前的商人将不再进货。`,"sayuki");
                    //2年
                }
            }
            if(target.name == "左阿(垂死)[BOSS]" && locations["幻境核心·出口"]){
                locations["幻境核心 - B1"].is_unlocked = false;
                locations["幻境核心 - B2"].is_unlocked = false;
                locations["幻境核心 - B3"].is_unlocked = false;
                inf_combat.S3.live = false;
                locations["幻境核心·决战"].is_unlocked = false;
                locations["幻境核心·出口"].is_unlocked = true;
                change_location("幻境核心·出口");
                
                log_message(`击败左阿！自动切换地图【幻境核心·出口】！`,"enemy_enhanced");
                log_message(`【幻境核心·决战】已封锁且无法进入！`,"enemy_enhanced");
                log_message(`所有状态效果已清除！`,"enemy_enhanced");
                Object.keys(active_effects).forEach(key => {
                    delete active_effects[key];
                });
                log_message(`[纱雪]为性能考虑，【舰船中枢B6】前的商人将不再进货。`,"sayuki");

            }
            kill_enemy(target);
}

function do_character_combat_action({target, attack_power}, target_num,c_atk_mul,c_hint) {
    // ★ 新增：目标已死亡或数据已清空，直接返回，防止空指针异常
    if (!target || !target.is_alive || !target.stats) {
        return;
    }

    // ★ v0.10 词条【一闪】：蓄势 3 次 → 一次必定暴击的群体伤害
    if(heroHasTrait("flash")) {
        const now = Date.now();
        if(now - flash_last_action_at < 100) return; // 同一轮攻击里只处理一次
        flash_last_action_at = now;
        if(flash_charge < 3) {
            flash_charge++;
            log_message(`【一闪】蓄势 ${flash_charge}/3`, "hero_regened");
            return;
        }
        flash_charge = 0;
        const alive = current_enemies.filter(e => e && e.is_alive && e.stats);
        log_message("【一闪】蓄势完成——一闪而出！", "hero_attacked_critically");
        for(const enemy of alive) {
            if(!enemy.stats) continue;
            const raw = attack_power * c_atk_mul * 3 * (character.stats.full.crit_multiplier || 1.5);
            const dmg = enemyIncomingDamage(enemy, raw);
            enemy.stats.health -= dmg;
            log_message(`【一闪】对 ${enemy.name} 造成 ${format_number(dmg)} 点伤害[必暴]`, "enemy_attacked_critically");
            if(enemy.stats.health <= 0) handle_enemy_death(enemy, dmg);
        }
        if(current_enemies) update_displayed_health_of_enemies();
        return;
    }
    
    // ★ 记录本次攻击是否打死目标（延迟处理，避免中途 dispose 导致 target.stats 为 null 崩溃）
    let target_is_dead = false;

    let satk_mul = 1;//角色攻击乘数
    let sdmg_mul = 1;//角色伤害乘数
    let Spec_E = c_hint;
    if(target.spec.includes(8)) satk_mul *= (1 - 0.01*target.spec_value[8]);//衰弱
    if(target.spec.includes(9)) satk_mul *= character.stats.full.defense / character.stats.full.attack_power;//反转
    if(target.spec.includes(27)) satk_mul *= 0.9;//柔骨
    
    if(target.spec.includes(23))
    {
        if(character.stats.full.attack_power > target.stats.attack){
            Spec_E += "[灵闪·免疫]";
        }
        else{
            Spec_E += "[灵闪]";
            sdmg_mul = 1 - (target.stats.defense / character.stats.full.defense / 2);
        }
    }//灵闪

    if(target.spec.includes(37))
    {
        Spec_E += "[散华]";
        satk_mul *= 1 - target.stats.health / character.stats.full.health;
        satk_mul = Math.max(satk_mul,0);
    }//散华
    if(target.spec.includes(68))
    {
        Spec_E += "[散华]";
        satk_mul *= 1 - 0.1 * target.stats.health / character.stats.full.health;
        satk_mul = Math.max(satk_mul,0);
    }//散华·改
    if(target.spec.includes(63)){
        if(character.stats.full.attack_power > character.stats.full.defense){
            satk_mul = character.stats.full.defense / character.stats.full.attack_power;
            Spec_E += "[硬化]";
        }
        else spec_hint  += "[硬化·免疫]"
    }//硬化

    // ★ v0.10 词条【凌弱】：对攻防敏总和低于自身的敌人伤害提高 25%
    if(heroHasTrait("bully")) {
        const heroSum = character.stats.full.attack_power + character.stats.full.defense + character.stats.full.agility;
        const enemySum = (target.stats.attack || 0) + (target.stats.defense || 0) + (target.stats.agility || 0);
        if(heroSum > enemySum) {
            sdmg_mul *= 1.25;
            Spec_E += "[凌弱+25%]";
        }
    }
    // ★ v0.10 词条【千机伞】：所有伤害 -30%
    sdmg_mul *= heroTraitDamageMul();
    // ★ v0.10 词条【时封】：每层伤害翻倍（并刷新生命上限缩减）
    timesealRefresh();
    const ts_mul = timesealDamageMul();
    if(ts_mul > 1) Spec_E += `[时封x${ts_mul}]`;

    const hero_base_damage = attack_power * satk_mul * c_atk_mul * ts_mul;

    let damage_dealt;
    let b_health = 0; // ★ v0.10 记录出手前血量（超杀结算溢出）
    
    let critted = false;
    
    let hit_agi_modifier = current_enemies.filter(enemy => enemy.is_alive).length**(1/3); //more enemies will be easier to hit
    
    //it will be changed with environment or spec stat.

    add_xp_to_skill({skill: skills["Combat"], xp_to_add: target.xp_value});
    let enemy_agi_modifier = 1;
    if(target.spec.includes(65)) enemy_agi_modifier = 1 + target.stats.health / target.stats.max_health * 99;
    if(active_effects["血遁 C6"]!=undefined) hit_agi_modifier *= 1 + character.stats.full.health / character.stats.full.max_health * 2.5;

	// 命中率修正
	if(heroWeaponIs("bow") 
	   && global_flags.is_bow_focus_unlocked) {
		const lv = skills["Bows"].current_level + (character.skill_evo_levels?.Bows || 0);
		hit_agi_modifier *= 1 + (5 + lv * 0.5) / 100;
	}
    
    const hit_chance = get_hit_chance(character.stats.full.agility * hit_agi_modifier, target.stats.agility * enemy_agi_modifier);
    
    if(hit_chance > Math.random()) {//hero's attack hits
		// ★ 集中攻速 buff
		if(heroWeaponIs("bow") 
		   && global_flags.is_bow_focus_unlocked) {
			const lv = skills["Bows"].current_level + (character.skill_evo_levels?.Bows || 0);
			const spd = 3 + lv * 0.1;
			if(!character.runtime_buffs) character.runtime_buffs = {};
			character.runtime_buffs.bow_focus = {
				mult: 1 + spd / 100,
				until: Date.now() + 3000,
			};
		}
        damage_dealt = hero_base_damage;
        let vibra_damage = (1.2 - Math.random() * 0.4);//0.8-1.2倍率浮动
        if(character.equipment.weapon != null) {
            add_xp_to_skill({skill: skills[weapon_type_to_skill[character.equipment.weapon.weapon_type]], xp_to_add: target.xp_value}); 
        } else {
            add_xp_to_skill({skill: skills['Unarmed'], xp_to_add: target.xp_value});
        }//武器技能+空手技能
        if(character.equipment.method != null){
            if(character.equipment.method.id=="三月断宵") add_xp_to_skill({skill: skills['3Moon/Night'], xp_to_add: target.xp_value});
            if(character.equipment.method.id=="星解之术") add_xp_to_skill({skill: skills['StarDestruction'], xp_to_add: target.xp_value});
            if(character.equipment.method.id=="映星紫华") add_xp_to_skill({skill: skills['ReflectStarVioletLight'], xp_to_add: target.xp_value});
        }
        if(character.stats.full.crit_rate > Math.random()) {
            vibra_damage *= character.stats.full.crit_multiplier;
            critted = true;
        }
        else {
            critted = false;
        }
		// ★ 先把防御按破甲调整
		let effective_defense = target.stats.defense;
		if(heroHasTrait("破甲")) {
			effective_defense *= 0.8;
			Spec_E += "[破甲]";
		}
		
		if(heroHasTrait("衰弱")) {
			effective_defense *= 0.9;
			Spec_E += "[衰弱]";
		}
		
		if(active_effects["异界之门 B9"]!=undefined || heroHasTrait("异界之门"))
		{
			target.stats.spec_value ||= {};
			// 用同一个计数器，两个来源共用
			target.stats.spec_value[-1] ??= 0;                 // 累计"击数"
			const mult = (target.stats.spec_value[-1] + 1) * 0.1;  // 0.1x, 0.2x, 0.3x...
			sdmg_mul *= mult;
			target.stats.spec_value[-1] += 1;
			Spec_E += "[异界之门]";
		}
		
		// ★ 只减一次防
		let proto_d = damage_dealt;
		damage_dealt = Math.ceil(10*Math.max(damage_dealt - effective_defense, 0))/10;

        if(active_effects["魔攻 A9"]!=undefined && damage_dealt < proto_d * 0.1)
        {
            damage_dealt = proto_d * 0.1;
            Spec_E += "[魔攻]";
        }
        if(active_effects["烈日祝福·坎"]!=undefined && damage_dealt < proto_d * 0.2)
        {
            damage_dealt = proto_d * 0.1;
            Spec_E += "[魔攻·祝福]";
        }
        if(active_effects["牵制 A9"]!=undefined)
        {
            sdmg_mul *= Math.min(character.stats.full.defense / (target.stats.defense + 0.0001) * 0.6,10);
            Spec_E += "[牵制]";
        }
        if(active_effects["烈日祝福·巽"]!=undefined)
        {
            sdmg_mul *= Math.min(character.stats.full.defense / (target.stats.defense + 0.0001) * 0.8,10);
            Spec_E += "[牵制·祝福]";
        }
		
        if(active_effects["压制 C6"]!=undefined)
        {
            sdmg_mul *= 1.25 * (character.stats.full.defense+character.stats.full.attack_power) / (target.stats.defense+target.stats.attack);
            
            if(sdmg_mul == Infinity) sdmg_mul = 9999.99;//防止除以0
        }
 

        if(target.spec.includes(1))
        {
            if(character.equipment.special?.name == "纳娜米"){
                damage_dealt=Math.min(damage_dealt,4.0);//坚固
                Spec_E += "[坚固·削弱]"
            }
            else{
                damage_dealt=Math.min(damage_dealt,1.0);//坚固
                Spec_E += "[坚固]"
            }
        }
        // 血纹术师：第一阶段护体。这里与影步/一闪的承伤辅助函数同口径。
        if(target.spec.includes(94) && target.stats.health > target.stats.max_health * 0.7){
            damage_dealt *= 0.75;
            Spec_E += "[血纹护体-25%]";
        }
        if(target.spec.includes(8)) Spec_E += "[衰弱]";
        if(target.spec.includes(9)) Spec_E += "[反转]";
        if(target.spec.includes(27)) Spec_E += "[柔骨]";
        if(satk_mul != 1) Spec_E += `[ATK${format_number(satk_mul * 100)}%]`;
        if(sdmg_mul != 1)
        {
            Spec_E += `[DMG${format_number(sdmg_mul * 100)}%]`;
            damage_dealt *= sdmg_mul;
        }
        damage_dealt *= vibra_damage;
        // v0.14.1【96·镜返】：只对暴击的最终伤害削减18%，不会反伤秒杀玩家。
        if(critted && target.spec.includes(96)) {
            damage_dealt *= 0.82;
            Spec_E += "[镜返-18%]";
        }
        // v0.14.1【97·节拍反制】：高攻速攻击造成的单击伤害小幅衰减，最多14%。
        if(target.spec.includes(97) && character.stats.full.attack_speed > 1.4) {
            const rate = Math.min(0.14, 0.06 + (character.stats.full.attack_speed - 1.4) * 0.10);
            damage_dealt *= (1 - rate);
            Spec_E += `[节拍反制-${Math.round(rate*100)}%]`;
        }
        // 98·零号：不同伤害途径都检查记录核心，不在面板上做虚假的防御修改。
        if(target.spec.includes(98)) {
            const factor=archiveDefenseMul(target,critted);
            damage_dealt *= factor;
            if(factor!==1) Spec_E += `[归档护盾-${Math.round((1-factor)*100)}%]`;
        }
        if(target.spec.includes(99)) {
            const factor=lostnameDamageMultiplier(target);
            damage_dealt *= factor;
            if(factor>1) Spec_E += `[超载易伤+${Math.round((factor-1)*100)}%]`;
            else if(factor<1) Spec_E += `[审查护持-${Math.round((1-factor)*100)}%]`;
        }
        // ★ v0.08 守护：每有一只存活的魔犬，受到的伤害降低20%（最多80%）
        if(target.spec.includes(72)){
            const dogs = current_enemies ? current_enemies.filter(e => e && e.is_alive && e.spec && e.spec.includes(71)).length : 0;
            if(dogs > 0){
                const reduce = Math.min(0.8, 0.2 * dogs);
                damage_dealt *= (1 - reduce);
                Spec_E += `[守护${Math.round(reduce * 100)}%]`;
            } else {
                Spec_E += "[守护·失效]";
            }
        }
        let A_mul = (character.stats.full.attack_mul || 1)
        if(A_mul > 1)
        {
            damage_dealt *= A_mul;
            Spec_E += `[x${format_number(A_mul)}]`;
        }
        let b_health_before = target.stats.health;
        b_health = b_health_before;
        target.stats.health -= damage_dealt;
        if(target.stats.health > 0 && target.spec.includes(95)) updateStarGateAdaptation(target);
        if(target.stats.health > 0 && target.spec.includes(98)) updateArchiveBossPhase(target);
        if(target.stats.health > 0 && target.spec.includes(99)) updateLostnameBossPhase(target);

        // ★ 只记录死亡状态，不立即处理；等到函数末尾统一处理
        target_is_dead = (target.stats.health <= 0);

        // ★ v0.10 词条【眩晕】：10% 概率把敌人行动条打回原点
        if(!target_is_dead && heroHasTrait("stun") && Math.random() < 0.10) {
            if(typeof cur_cd[target_num] === "number") {
                cur_cd[target_num] = 0;
                update_enemy_attack_bar(target_num, 0);
                log_message(`【眩晕】${target.name} 的行动条被打回原点！`, "enemy_enhanced");
            }
        }

		// ★ 新增：武器词条 - 流血（目标还活着才挂）
		if(!target_is_dead && target.stats.health > 0 && target.is_alive) {
			const weapon = character.equipment.weapon;
			if(weapon?.hasTrait?.("bleed")) {
				const bleed = weapon.getTrait("bleed");
				if(bleed?.params) {
					target.bleed_effect = {
						remaining: bleed.params.duration,
						percent:   bleed.params.percent,
					};
				}
			}
		}
		
        let filter = false;
        if(options.option_combat_filter && ((damage_dealt == 0) || target_is_dead)) filter = true;
        if(critted) {
            if(!filter) log_message(target.name + " 受到了 " + format_number(damage_dealt) + " 伤害[暴击]" + Spec_E, "enemy_attacked_critically");
        }
        else {
            if(!filter) log_message(target.name + " 受到了 " + format_number(damage_dealt) + " 伤害" + Spec_E, "enemy_attacked");
        }
        
		update_displayed_health_of_enemies();       
        
		if(!target_is_dead && active_effects["吹火 C6"]!=undefined){
            cur_cd[target_num] -= 500 / target.stats.attack_speed;
            log_message(`${character.name} 将 ${target.name} 的攻击 延迟了0.5轮![吹火 C6].`,"hero_regened");
        }//吹火 C6
        const effect = document.getElementById(`E${target_num}_effect`);
            effect.classList.add('active');
                effect.addEventListener('animationend', () => {
                       effect.classList.remove('active');
                }, { once: true });
                //受击动画

        update_displayed_health_of_enemies();
      

        //和造成伤害有关的判定区(反伤，吸血，领域)
        if(global_flags.is_realm_enabled)
        {
            let Realm_XP = damage_dealt / 100;
            if(skills["Neko_Realm"].current_level < 39) Realm_XP *= (skills["AquaElement"].get_coefficient("multiplicative") || 1);
            else Realm_XP *= (skills["AquaElement"].get_coefficient("multiplicative") || 1) ** 0.5;
            add_xp_to_skill({skill: skills['Neko_Realm'], xp_to_add: Realm_XP});//战斗领悟(领域)
            update_neko_realm();
        }
		
		let extract_blood = 0;
		let ls_label = "";
		if(current_stance == 'SR_Blood') {
			extract_blood = skills["ReflectStarSkyRainbow"].current_level * 0.001 + 0.01;
			ls_label = `[吸血${(1+skills["ReflectStarSkyRainbow"].current_level*0.1).toFixed(1)}%]`;
		} else if(heroHasTrait("吸血")) {
			const ls = character.equipment.weapon.getTrait("吸血");
			extract_blood = ls?.params?.percent ?? 0.05;
			ls_label = `[吸血·武器]`;
		}

		if(extract_blood > 0) {
			let pre_health = character.stats.full.health;
			character.stats.full.health = Math.min(
				character.stats.full.health + damage_dealt * extract_blood,
				character.stats.full.max_health
			);
			log_message(`${character.name} 恢复了 ${format_number(character.stats.full.health - pre_health)} 点血量${ls_label}`, "hero_regened");
		}

		if(!target_is_dead && target.is_alive && target.spec.includes(32)){
            let {damage_taken, fainted} = character.take_damage([],{damage_value: damage_dealt*0.2},0);
            
            log_message(character.name + "受到了" + format_number(damage_taken) + "点伤害[反戈]", "hero_attacked");
            update_displayed_health();
            if(fainted)
            {
                faint(" 被反伤击败");
            }
        }//反戈
    } else {
        const effect = document.getElementById(`E${target_num}_effect`);
            effect.classList.add('evade');
                effect.addEventListener('animationend', () => {
                       effect.classList.remove('evade');
                }, { once: true });

        //闪避
        if(target.spec.includes(29)){
            let {damage_taken, fainted} = character.take_damage([],{damage_value: target.spec_value[29]},0);
            update_displayed_health();
            log_message(character.name + " 未命中,并受到了" + format_number(damage_taken) + "点伤害[阻击]", "hero_missed");
            if(fainted) faint(" 被阻击击败")
        }
        else if(!options.option_combat_filter) log_message(character.name + " 未命中", "hero_missed");
    }
    if(target.is_alive && target.spec.includes(35)){
        let {damage_taken, fainted} = character.take_damage([],{damage_value: Math.max(target.spec_value[35]-character.stats.full.agility,0)},0);
        update_displayed_health();
        log_message(character.name + "受到了" + format_number(damage_taken) + "点伤害[领域]", "hero_attacked");
        if(fainted) faint(" 被领域击败")
    }//领域
    
    // ★ v0.10 词条【超杀】：普通攻击致死溢出的 60% 溅射给随机一个存活敌人
    if(target_is_dead && target.is_alive && heroHasTrait("overkill") && b_health > 0 && damage_dealt > b_health) {
        const overflow = damage_dealt - b_health;
        const others = current_enemies.filter(e => e && e.is_alive && e !== target && e.stats);
        if(others.length > 0 && overflow > 0) {
            const victim = others[Math.floor(Math.random() * others.length)];
            const splash = enemyIncomingDamage(victim, overflow * 0.6);
            victim.stats.health -= splash;
            log_message(`【超杀】溢出的伤害溅射到 ${victim.name}，造成 ${format_number(splash)} 点伤害`, "enemy_attacked_critically");
            update_displayed_health_of_enemies();
            if(victim.stats.health <= 0) handle_enemy_death(victim, splash);
        }
    }

    // ★ 最终统一处理死亡：所有需要读 target.stats 的逻辑都已执行完毕，现在才能安全 dispose
    if(target_is_dead && target.is_alive) {
        handle_enemy_death(target, damage_dealt);
    }
}

/**
 * sets enemy to dead, disabled their attack, checks if that was the last enemy in group
 * @param {Enemy} enemy 
 * @return {Boolean} if that was the last of an enemy group
 */
function kill_enemy(target) {
    target.is_alive = false;
    if(target.add_to_bestiary) {
        if(enemy_killcount[target.name] >= 0) {
            enemy_killcount[target.name] += 1;
            update_bestiary_entry(target.name);
        } else {
            enemy_killcount[target.name] = 1;
            create_new_bestiary_entry(target.name);
            add_bestiary_zones(target.name);
        }
    }
    const enemy_id = current_enemies.findIndex(enemy => enemy===target);
    clear_enemy_attack_loop(enemy_id);

    //彻底清理敌人的数据！
    target.dispose();

}


/**
 * adds xp to skills, handles their levelups and tooltips
 * @param skill - skill object 
 * @param {Number} xp_to_add 
 * @param {Boolean} should_info 
 */
function add_xp_to_skill({skill, xp_to_add = 1, should_info = true, use_bonus = true})
{
    let leveled = false;
    if(xp_to_add == 0) {
        return leveled;
    } else if(xp_to_add < 0) {
        console.error(`Tried to add negative xp to skill ${skill.skill_id}`);
        return leveled;
    }

    if(use_bonus) {
        xp_to_add = xp_to_add * get_skill_xp_gain(skill.skill_id);

        if(skill.parent_skill) {
            xp_to_add *= skill.get_parent_xp_multiplier();
        }
    }
    
    const prev_name = skill.name();
    const was_hidden = skill.visibility_treshold > skill.total_xp;
    
	const result = skill.add_xp({xp_to_add: xp_to_add});
	if (!result) {
		return leveled;  // 如果返回 undefined，直接跳过，不执行后续逻辑
	}
	const {message, gains, unlocks} = result;
	const new_name = skill.name();
    if(skill.parent_skill) {
        if(skill.total_xp > skills[skill.parent_skill].total_xp) {
            /*
                add xp to parent if skill would now have more than the parent
                calc xp ammount so that it's no more than the difference between child and parent
            */
            let xp_for_parent = Math.min(skill.total_xp - skills[skill.parent_skill].total_xp, xp_to_add);
            add_xp_to_skill({skill: skills[skill.parent_skill], xp_to_add: xp_for_parent, should_info, use_bonus: false});
        }
    }

    const is_visible = skill.visibility_treshold <= skill.total_xp;

    if(was_hidden && is_visible) 
    {
        create_new_skill_bar(skill);
        update_displayed_skill_bar(skill, false);
        
        if(typeof should_info === "undefined" || should_info) {
            log_message(`解锁新技能: ${skill.name()}`, "skill_raised");
        }
    } 

    if(gains) { 
        character.stats.add_skill_milestone_bonus(gains);
        if(skill.skill_id === "Unarmed") {
            character.stats.add_all_equipment_bonus();
        }
    }
    
    if(is_visible) 
    {
        if(typeof message !== "undefined"){ 
        //not undefined => levelup happened and levelup message was returned
            leveled = true;

		// ★ system 技能升级时，解锁「查看系统词条」里对应的词条说明
			if(skill.skill_id === "system") {
				if(skill.current_level >= 2) {
					const line = dialogues["查看系统词条"]?.textlines["实时翻译"];
					if(line && !line.is_unlocked) {
						line.is_unlocked = true;
						log_message("系统词条解锁：实时翻译", "activity_unlocked");
					}
				}
				if(skill.current_level >= 3) {
					const line = dialogues["查看系统词条"]?.textlines["混沌灵根"];
					if(line && !line.is_unlocked) {
						line.is_unlocked = true;
						log_message("系统词条解锁：混沌灵根", "activity_unlocked");
					}
				}
				if(skill.current_level >= 4) {
					const line = dialogues["查看系统词条"]?.textlines["灵田"];
					if(line && !line.is_unlocked) {
						line.is_unlocked = true;
						log_message("系统词条解锁：灵田", "activity_unlocked");
					}
				}
				if(skill.current_level >= 5) {
					const line = dialogues["查看系统词条"]?.textlines["空间锚点"];
					if(line && !line.is_unlocked) {
						line.is_unlocked = true;
						log_message("系统词条解锁：空间锚点", "activity_unlocked");
					}
					// ★ 新增：真正解锁空间锚点地点
					if(!locations["空间锚点"].is_unlocked) {
						locations["空间锚点"].is_unlocked = true;
						log_message("【空间锚点】已激活！可通过任意特定地点进入。", "location_unlocked");
					}
				}
				if(skill.current_level >= 6) {
					repair_skill_evo_unlock();
				}
			}

            update_displayed_skill_bar(skill, true);

            if(typeof should_info === "undefined" || should_info)
            {
                log_message(message, "skill_raised");
                update_character_stats();
            }

            if(typeof skill.get_effect_description !== "undefined")
            {
                update_displayed_skill_description(skill);
            }

            if(skill.is_parent) {
                update_all_displayed_skills_xp_gain();
            }
            else {
                update_displayed_skill_xp_gain(skill);
            }

            //no point doing any checks for optimization

            for(let i = 0; i < unlocks?.skills?.length; i++) {
                const unlocked_skill = skills[unlocks.skills[i]];
                
                if(which_skills_affect_skill[unlocks.skills[i]]) {
                    if(!which_skills_affect_skill[unlocks.skills[i]].includes(skill.skill_id)) {
                        which_skills_affect_skill[unlocks.skills[i]].push(skill.skill_id);
                    }
                } else {
                    which_skills_affect_skill[unlocks.skills[i]] = [skill.skill_id];
                }

                if(unlocked_skill.is_unlocked) {
                    continue;
                }
                
                unlocked_skill.is_unlocked = true;
        
                create_new_skill_bar(unlocked_skill);
                update_displayed_skill_bar(unlocked_skill, false);
                
                if(typeof should_info === "undefined" || should_info) {
                    log_message(`解锁新技能: ${unlocked_skill.name()}`, "skill_raised");
                }
            }

            if(prev_name !== new_name) {
                if(which_skills_affect_skill[skill.skill_id]) {
                    for(let i = 0; i < which_skills_affect_skill[skill.skill_id].length; i++) {
                        update_displayed_skill_bar(skills[which_skills_affect_skill[skill.skill_id][i]], false);
                    }
                }

                if(!was_hidden && (typeof should_info === "undefined" || should_info)) {
                    log_message(`技能 ${prev_name} 升级为 ${new_name}`, "skill_raised");
                }

                if(current_location?.connected_locations) {
                    for(let i = 0; i < current_location.activities.length; i++) {
                        if(activities[current_location.activities[i].activity_name].base_skills_names.includes(skill.skill_id)) {
                            update_gathering_tooltip(current_location.activities[i]);
                        }
                    }
                }
            }

        } else {
            update_displayed_skill_bar(skill, false);
        }
    } else {
        //
    }

    return leveled;
}

/**
 * 敌人入场 / 换波时触发的武器词条
 * 在 set_new_combat 里、cooldown 初始化之前调用
 */
function apply_weapon_spawn_traits() {
    const weapon = character.equipment.weapon;
    if(!weapon || !weapon.traits || weapon.traits.length === 0) return;
    if(!current_enemies || current_enemies.length === 0) return;

    // 狩猎
    if(weapon.hasTrait("hunt")) {
        const hunt = weapon.getTrait("hunt");
        if(hunt?.params?.multiplier) {
            const atk = character.get_attack_power();
            const rawDmg = atk * hunt.params.multiplier;
            let anyHit = false;
            current_enemies.forEach(enemy => {
                if(!enemy || !enemy.is_alive || !enemy.stats) return;
                // 保 1 血，避免绕过击杀流程
                const actual = Math.min(rawDmg, enemy.stats.health - 1);
                if(actual > 0) {
                    enemy.stats.health -= actual;
                    log_message(`${enemy.name} 因【狩猎】受到 ${format_number(actual)} 点伤害`,
                                "enemy_attacked_critically");
                    anyHit = true;
                }
            });
            if(anyHit) update_displayed_health_of_enemies();
        }
    }
}

/**
 * 每秒结算敌人身上的流血 DoT
 */
function processBleedEffects() {
    if(!current_enemies || current_enemies.length === 0) return;
    let anyChange = false;
    for(const enemy of current_enemies) {
        if(!enemy || !enemy.is_alive || !enemy.stats) continue;
        if(!enemy.bleed_effect) continue;
        if(enemy.stats.health <= 0) continue;

        const dmg = enemy.stats.max_health * enemy.bleed_effect.percent;
        enemy.stats.health -= dmg; 
        log_message(`${enemy.name} 因【流血】受到 ${format_number(dmg)} 点伤害`, "enemy_attacked");
        anyChange = true;

        // ★ 修复：如果流血击杀敌人，结算死亡后立即 continue，防止访问已经被 dispose 清空的 bleed_effect
        if(enemy.stats.health <= 0) {
            handle_enemy_death(enemy, dmg); 
            continue; 
        }

        enemy.bleed_effect.remaining -= 1;
        if(enemy.bleed_effect.remaining <= 0) {
            delete enemy.bleed_effect;
        }
    }
    if(anyChange) update_displayed_health_of_enemies();
}

/**
 * adds xp to character, handles levelups
 * @param {Number} xp_to_add 
 * @param {Boolean} should_info 
 */
function add_xp_to_character(xp_to_add, should_info = true, use_bonus,ingore_cap) {
    
    const level_up = character.add_xp({xp_to_add, use_bonus}, ingore_cap);
    
    if(level_up) {
        if(should_info) {
            log_message(level_up, "level_up");
        }
        if(!level_up.includes("瓶颈")) character.stats.full.health = character.stats.full.max_health; //free healing on level up, because it's a nice thing to have
        update_character_stats();
    }

    update_displayed_character_xp(level_up);
}


function get_spec_rewards(money){
    if(money == 11037){
        global_flags["is_evolve_studied"] = true;
        log_message(`${flag_unlock_texts["is_evolve_studied"]}`, "activity_unlocked");
        return;
    }
    if(money == 11038){
        add_to_character_inventory([{item: getItem({...item_templates["星解之术"], quality: 160}), count: 1}]);
        log_message(`获取了 星解之术`, "activity_unlocked");
        return;
    }
    if(money == 11039){
        if(Math.random() < 0.05)
        {
            add_to_character_inventory([{ "item": getItem(item_templates["中等进化结晶碎片"]), "count": 1 }]);
            log_message(`在古墓里发现了一颗中等进化结晶碎片！`, "activity_unlocked");
        }
        return;
    }
    if(money == 216){
        add_xp_to_skill({skill: skills["Moonwheels"],xp_to_add: 9999e12,should_info:true,use_bonus:false},);
        log_message(`峰大哥演示了月轮的使用方法，【银霜月轮】获取了9999兆 经验！`, "activity_unlocked");
        return;
    }
    let RNG_M = Math.pow(Math.max(Math.random(),1e-6),-1.5)
    log_message(`搜刮废墟，获取了 ${format_money(Math.floor(RNG_M * money))} .`, "location_reward");
    
    character.money += Math.floor(RNG_M * money);
    update_displayed_money();
    if(money >= 1e9) return;
    const trader = traders["废墟商人"];
    if(!trader.is_unlocked) {
        if(Math.random() >= money * 2e-7) {//4% 8% 12% 16% 20%
            trader.is_unlocked = true;
            log_message(`解锁了 [废墟商人]`, "location_reward");
        }
        else if(Math.random() >= money * 5e-7){
            log_message(`${character.name} 感到附近有财富与交易的气息 ....`, "location_reward");
        }//6 12 18 24 30
    }

}
/**
 * @param {Location} location game Location object
 * @description handles all the rewards for clearing location (both first and subsequent clears), adding xp and unlocking stuff
 */
function get_location_rewards(location) {

    let should_return = false;
        if(location.is_challenge) {
            location.is_finished = true;
            if(location.name.includes("幻境核心 - B")){
                location.is_finished = false;
                should_return = true;
                //特判：幻境核心自选打怪虽然是挑战区域但是不会清空
                //挑战区域仅仅为了避开楼层手册
            }
        }
    update_displayed_combat_location(location,true);
    if(location.repeatable_reward.money && typeof location.repeatable_reward.money === "number") {
        get_spec_rewards(location.repeatable_reward.money);//2-5搜刮钱
    }
    if(location.enemy_groups_killed == location.enemy_count) { //first clear

        should_return = true;

    if(location.first_reward.xp && typeof location.first_reward.xp === "number") {
            create_new_levelary_entry(location.name);
            log_message(`首次通过 ${location.name} ，获取 ${format_number(location.first_reward.xp)} 经验 `, "location_reward");
            add_xp_to_character(location.first_reward.xp,true,false,false);
            if(location.name == "荒兽森林 - 1"){
                log_message(`在战斗中，${character.name} 获取了突破大地级的感悟。`, "enemy_enhanced");
                add_to_character_inventory([{item: item_templates["凝实荒兽森林感悟"], count: 1}]);
            }
        }
    } else if(location.repeatable_reward.xp && typeof location.repeatable_reward.xp === "number") {
        log_message(`通过 ${location.name} ，获取额外 ${format_number(location.repeatable_reward.xp)} 经验 `, "location_reward");
        add_xp_to_character(location.repeatable_reward.xp,true,false,false);
        if(location.name.includes("荒兽森林") && (Math.random()<0.1) && character.xp.current_level <= 8){
            log_message(`在战斗中，${character.name} 再次随机地获取了突破大地级的感悟。`, "enemy_enhanced");
            add_to_character_inventory([{item: item_templates["凝实荒兽森林感悟"], count: 1}]);
        }
        
    }


    //all below: on each clear, so that if something gets added after location was cleared, it will still be unlockable

    location.otherUnlocks();

    for(let i = 0; i < location.repeatable_reward.locations?.length; i++) { //unlock locations
        if(!location.repeatable_reward.locations[i].required_clears || location.enemy_groups_killed/location.enemy_count >= location.repeatable_reward.locations[i].required_clears){
            unlock_location(locations[location.repeatable_reward.locations[i].location]);
        }
    }

    for(let i = 0; i < location.repeatable_reward.traders?.length; i++) { //unlock traders
        const trader = traders[location.repeatable_reward.traders[i].traders];
        if(!trader.is_unlocked) {
            trader.is_unlocked = true;
            log_message(`解锁新商人: ${trader.name}`, "activity_unlocked");
        }
    }
    
    for(let i = 0; i < location.repeatable_reward.flags?.length; i++) {
        global_flags[location.repeatable_reward.flags[i]] = true;
    }

	for(let i = 0; i < location.repeatable_reward.textlines?.length; i++) { //unlock textlines
		var any_unlocked = false;
		const dialogue_key = location.repeatable_reward.textlines[i].dialogue;

		// ★ 顺带解锁 dialogue 本身（修复"对话锁着但 textline 已解锁"的存档兼容问题）
		if(dialogues[dialogue_key] && !dialogues[dialogue_key].is_unlocked) {
			dialogues[dialogue_key].is_unlocked = true;
			any_unlocked = true;
			log_message(`You can now talk with ${dialogues[dialogue_key].name}`, "activity_unlocked");
		}

		for(let j = 0; j < location.repeatable_reward.textlines[i].lines.length; j++) {
			if(dialogues[dialogue_key].textlines[location.repeatable_reward.textlines[i].lines[j]].is_unlocked == false) {
				any_unlocked = true;
				dialogues[dialogue_key].textlines[location.repeatable_reward.textlines[i].lines[j]].is_unlocked = true;
			}
		}
		if(any_unlocked) {
			log_message(`你应该与 ${dialogue_key} 对话`, "dialogue_unlocked");
			//maybe do this only when there's just 1 dialogue with changes?
		}
	}

    for(let i = 0; i < location.repeatable_reward.dialogues?.length; i++) { //unlocking dialogues
        const dialogue = dialogues[location.repeatable_reward.dialogues[i]]
        if(!dialogue.is_unlocked) {
            dialogue.is_unlocked = true;
            log_message(`You can now talk with ${dialogue.name}`, "activity_unlocked");
        }
    }

    //activities
    for(let i = 0; i < location.repeatable_reward.activities?.length; i++) {
        const act_entry = location.repeatable_reward.activities[i];

        // ★ 防御性检查：避免引用了不存在的地点/活动
        if(!act_entry || !act_entry.location || !act_entry.activity) {
            console.warn(`[get_location_rewards] 无效的 activity 引用（缺少 location 或 activity 字段）:`, act_entry, `来自 ${location.name}`);
            continue;
        }

        const act_loc = locations[act_entry.location];
        if(!act_loc) {
            console.warn(`[get_location_rewards] 引用了不存在的地点 "${act_entry.location}"（来自 ${location.name} 的 repeatable_reward.activities）`);
            continue;
        }
        if(!act_loc.activities) {
            console.warn(`[get_location_rewards] 地点 "${act_entry.location}" 没有 activities 字段（来自 ${location.name}）`);
            continue;
        }

        const act_def = act_loc.activities[act_entry.activity];
        if(!act_def) {
            console.warn(`[get_location_rewards] 地点 "${act_entry.location}" 中不存在 activity "${act_entry.activity}"（来自 ${location.name}）。已定义的活动:`, Object.keys(act_loc.activities));
            continue;
        }

        if(act_def.tags?.gathering && !global_flags.is_gathering_unlocked) {
            return;
        }

        unlock_activity({location: act_loc.name, activity: act_def});
    }

    if(location.name == "纳家秘境 - ∞" && Math.floor(inf_combat.A6.cur * 1.25) > inf_combat.A6.cap){
        inf_combat.A6.cap = Math.floor(inf_combat.A6.cur * 1.25);
        log_message(`灵阵强度上限解放： ${inf_combat.A6.cur} -> ${inf_combat.A6.cap} ！`, "dialogue_unlocked");
    }

    if(should_return) {
        change_location(current_location.parent_location.name); //go back to parent location, only on first clear
    }
}

/**
 * 
 * @param location game location object 
 */
function unlock_location(location,skip_chance = false) {
    if(!location.is_unlocked){
        location.is_unlocked = true;
        const message = location.unlock_text || `解锁地点 ${location.name}`;
        if(location.spec_hint != undefined)
        {
            log_message(location.spec_hint, "sayuki")
        }
        log_message(message, "location_unlocked") 

        //reloads the location (assumption is that a new one was unlocked by clearing a zone)
        if(!current_dialogue && !skip_chance) {
            change_location(current_location.name);
        }
    }
}

function clear_enemies() {
    current_enemies = null;
    clear_arrow_rain_support();
    arrow_rain_announced = false;
    // ★ v0.10 词条：战斗结束，清掉蓄势层数与时封状态
    flash_charge = 0;
    flash_last_action_at = 0;
    combat_started_at = 0;
    timeseal_stacks = 0;
    if(active_effects["时封"]) {
        delete active_effects["时封"];
        character.stats.add_active_effect_bonus();
        update_character_stats();
        update_displayed_effects();
    }
}

let latest_comp = "";

function use_recipe(target,stated = false) {
    const category = target.parentNode.parentNode.dataset.crafting_category;
    const subcategory = target.parentNode.parentNode.dataset.crafting_subcategory;
    const recipe_id = target.parentNode.dataset.recipe_id;
    const station_tier = current_location.crafting.tiers[category];
    let stated_f = 0;

    if(!category || !subcategory || !recipe_id) {
        //shouldn't be possible to reach this
        throw new Error(`Tried to use a recipe but either category, subcategory, or recipe id was not passed: ${category} - ${subcategory} - ${recipe_id}`);
    } else if(!recipes[category][subcategory][recipe_id]) {
        //shouldn't be possible to reach this
        throw new Error(`Tried to use a recipe that doesn't exist: ${category} -> ${subcategory} -> ${recipe_id}`);
    } else {
        const selected_recipe = recipes[category][subcategory][recipe_id];
        const recipe_div = document.querySelector(`[data-crafting_category="${category}"] [data-crafting_subcategory="${subcategory}"] [data-recipe_id="${recipe_id}"]`);
        let leveled = false;
        let result;
        if(subcategory.includes("items")) {
            if(selected_recipe.get_availability()) {
                total_crafting_attempts++;
                const success_chance = selected_recipe.get_success_chance(station_tier);
                result = selected_recipe.getResult();
                const {result_id, count} = result;
                
                for(let i = 0; i < selected_recipe.materials.length; i++) {
                    const key = item_templates[selected_recipe.materials[i].material_id].getInventoryKey();
                    if(!stated) remove_from_character_inventory([{item_key: key, item_count: selected_recipe.materials[i].count}]);
                    else character.remove_from_inventory([{item_key: key, item_count: selected_recipe.materials[i].count}]);
                } 
                const exp_value = get_recipe_xp_value({category, subcategory, recipe_id});
                let success;
                if(success_chance>=0.999) success=true;
                else success = (Math.random() < success_chance)
                if(success) {
                    total_crafting_successes++;
                    if(selected_recipe.Q_able != undefined){
                        if(!stated) add_to_character_inventory([{item: getItem({...item_templates[result_id], quality: selected_recipe.Q_able}), count: count}]);
                        else character.add_to_inventory([{item: getItem({...item_templates[result_id], quality: selected_recipe.Q_able}), count: count}]);
                    }
                    else{
                        if(!stated) add_to_character_inventory([{item: item_templates[result_id], count: count}]);
                        else character.add_to_inventory([{item: item_templates[result_id], count: count}]);
                    }//批量制作不要特喵刷新物品栏！！
                    //带品质的物品(标准方案)
                    //燃灼术/星解之术/2-4后道具均为蓝色130%
                    if(!stated) log_message(`制造了 ${item_templates[result_id].getName()} x${count}`, "crafting");
                    else stated_f +=1;
                    leveled = add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: exp_value});
                } else {
                    if(!stated) log_message(`制造 ${item_templates[result_id].getName()} 失败!`, "crafting");

                    leveled = add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: exp_value/2});
                }
                if(!stated){
                    update_item_recipe_visibility();
                    update_item_recipe_tooltips();
                }
                //do those two wheter success or fail since materials get used either way

                if(leveled) {
                    //todo: reload all recipe tooltips of matching category
                }
            } else {
                console.warn(`Tried to use an unavailable recipe!`);
            }
            if(stated) return stated_f;
            
        } else if(subcategory === "components" || selected_recipe.recipe_type === "component" ) {
            //read the selected material, pass it as param

            const material_div = recipe_div.children[1].querySelector(".selected_material");
            if(!material_div) {
                console.log("div not found")
                return -1;
            } else {
                const material_1_key = material_div.dataset.item_key;
                let H_q = 0;
                const {id} = JSON.parse(material_1_key);
                const recipe_material = selected_recipe.materials.filter(x=> x.material_id===id)[0];

                if(recipe_material.count <= character.inventory[material_1_key]?.count) {
                    total_crafting_attempts++;
                    total_crafting_successes++;
                    result = selected_recipe.getResult(character.inventory[material_1_key].item, station_tier);
                    if(!stated){
                        add_to_character_inventory([{item: result, count: 1}]);
                        remove_from_character_inventory([{item_key: material_1_key, item_count: recipe_material.count}]);
                    }
                    else{
                        character.add_to_inventory([{item: result, count: 1}]);
                        character.remove_from_inventory([{item_key: material_1_key, item_count: recipe_material.count}]);
                    }
                    if(!stated) log_message(`制造了 ${result.getName()} [品质 ${result.quality}%]`, "crafting");
                    else H_q = result.quality;
                    latest_comp = result.getName();
                    const exp_value = get_recipe_xp_value({category, subcategory, recipe_id, material_count: recipe_material.count, rarity_multiplier: rarity_multipliers[result.getRarity()], result_tier: result.component_tier});
                    
                    leveled = add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: exp_value});
                    if(!stated) material_div.classList.remove("selected_material");
                    if(character.inventory[material_1_key]) { 
                        //if item is still present in inventory + if there's not enough of it = change recipe color
                        if(recipe_material.count > character.inventory[material_1_key].count) { 
                            material_div.classList.add("recipe_unavailable");
                        }
                    } else if(!stated){
                        material_div.remove();
                    }
                    if(!stated) update_displayed_material_choice({category, subcategory, recipe_id, refreshing: true});
                    //update_displayed_crafting_recipes();
                } else {
                    console.log("Tried to create an item without having necessary materials");
                    H_q = -1;
                    if(stated)
                    {
                        
                        if(!character.inventory[material_1_key]) material_div.remove();
                        material_div.classList.remove("selected_material");
                        update_displayed_material_choice({category, subcategory, recipe_id, refreshing: true});
                    }
                }
                if(stated) return H_q;
            }
            
        } else if(subcategory === "equipment") {
            //read the selected components, pass them as params
            
            let component_1_key = recipe_div.children[1].children[0].children[1].querySelector(".selected_component")?.dataset.item_key;
            
            let component_2_key = recipe_div.children[1].children[1].children[1].querySelector(".selected_component")?.dataset.item_key;
            if(!component_1_key && (recipe_div.children[1].children[0].children[1].children[0] !== undefined))
            {
                
                recipe_div.children[1].children[0].children[1].children[0].classList.add('selected_component');
                component_1_key = recipe_div.children[1].children[0].children[1].querySelector(".selected_component")?.dataset.item_key;
                if(!stated) log_message(`自动切换材料: ${component_1_key}`, "crafting");
            }
            if(!component_2_key && (recipe_div.children[1].children[1].children[1].children[0] !== undefined))
            {
                
                recipe_div.children[1].children[1].children[1].children[0].classList.add('selected_component');
                component_2_key = recipe_div.children[1].children[1].children[1].querySelector(".selected_component")?.dataset.item_key;
                if(!stated) log_message(`自动切换材料: ${component_2_key}`, "crafting");
            }
            if(!component_1_key || !component_2_key) {
                return -1;
            } else {
                let H_q = 0;
                if(!character.inventory[component_1_key] || !character.inventory[component_2_key]) {
                    throw new Error(`Tried to create item with components that are not present in the inventory!`);
                } else {
                    let E_ttl = Math.min(character.inventory[component_1_key]?.count,character.inventory[component_2_key]?.count);
                    let E_range,E_base,E_imp1,E_cur,E_q,E_exp;
                    if(E_ttl >= 100 && stated){
                        const id_1 = JSON.parse(component_1_key).id;
                        const id_2 = JSON.parse(component_2_key).id;
                    //console.log("reached 3");

                        total_crafting_attempts+=E_ttl;
                        total_crafting_successes+=E_ttl;
                        E_range = selected_recipe.get_quality_range(selected_recipe.get_component_quality_weighted(character.inventory[component_1_key].item, character.inventory[component_2_key].item), (station_tier-Math.max(character.inventory[component_1_key].item.component_tier, character.inventory[component_2_key].item.component_tier)) || 0);
                        E_base = Math.floor(1e-10 + E_ttl / (E_range[1] - E_range[0] + 1));
                        E_imp1 = E_ttl - E_base * (E_range[1] - E_range[0] + 1) + E_range[0];
                        H_q = E_range[1] + 1e4 * E_ttl;
                        E_exp = 0;
                        for(E_q = E_range[0];E_q <= E_range[1];E_q += 1){
                            E_cur = E_base + ((E_q < E_imp1)?1:0) ;
                            result = selected_recipe.getResultWithFixedQuality(character.inventory[component_1_key].item, character.inventory[component_2_key].item, E_q);
                            
                            character.add_to_inventory([{item: result,count: E_cur}]);

                            E_exp += get_recipe_xp_value({category, subcategory, recipe_id, selected_components: [item_templates[id_1], item_templates[id_2]], rarity_multiplier: rarity_multipliers[result.getRarity()]})
                        }
                        remove_from_character_inventory([{item_key: component_1_key,item_count:E_ttl}, {item_key: component_2_key,item_count:E_ttl}]);
                        add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: E_exp * E_ttl});

                        
                    }//装备真·批量(两个部件都超过100件且在批量模式激活)
                    else{
                        total_crafting_attempts++;
                        total_crafting_successes++;
                        result = selected_recipe.getResult(character.inventory[component_1_key].item, character.inventory[component_2_key].item, station_tier);
                        if(!stated) {
                            remove_from_character_inventory([{item_key: component_1_key}, {item_key: component_2_key}]);
                            add_to_character_inventory([{item: result}]);
                        }
                        else{
                            character.remove_from_inventory([{item_key: component_1_key}, {item_key: component_2_key}]);
                            character.add_to_inventory([{item: result}]);
                        }

                        
                        if(!stated) log_message(`制造了 ${result.getName()} [品质 ${result.quality}%]`, "crafting");
                        else H_q = result.quality;
                    
                        const id_1 = JSON.parse(component_1_key).id;
                        const id_2 = JSON.parse(component_2_key).id;

                        const exp_value = get_recipe_xp_value({category, subcategory, recipe_id, selected_components: [item_templates[id_1], item_templates[id_2]], rarity_multiplier: rarity_multipliers[result.getRarity()]})
                        
                        leveled = add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: exp_value});
                        
                    }
                    

                    const component_keys = {};
                    component_keys[component_1_key] = true;
                    component_keys[component_2_key] = true;
                    update_displayed_component_choice({category, recipe_id, component_keys});
                }
                if(stated) return H_q;
            }
            //update_displayed_crafting_recipes();
        }  
    }
}

function use_recipe_max(target) {
    const category = target.parentNode.parentNode.dataset.crafting_category;
    const subcategory = target.parentNode.parentNode.dataset.crafting_subcategory;
    const recipe_id = target.parentNode.dataset.recipe_id;
    const station_tier = current_location.crafting.tiers[category];
    if(!category || !subcategory || !recipe_id) {
        //shouldn't be possible to reach this
        throw new Error(`Tried to use a recipe but either category, subcategory, or recipe id was not passed: ${category} - ${subcategory} - ${recipe_id}`);
    } else if(!recipes[category][subcategory][recipe_id]) {
        //shouldn't be possible to reach this
        throw new Error(`Tried to use a recipe that doesn't exist: ${category} -> ${subcategory} -> ${recipe_id}`);
    } else {
        const selected_recipe = recipes[category][subcategory][recipe_id];
        const recipe_div = document.querySelector(`[data-crafting_category="${category}"] [data-crafting_subcategory="${subcategory}"] [data-recipe_id="${recipe_id}"]`);
        let leveled = false;
        let result;
        if(subcategory.includes("items")) {
            let cnt = 0;
            let cnt_s = 0;
            let S_chance = selected_recipe.get_success_chance(station_tier);
            if(S_chance != 1){
                while(selected_recipe.get_availability() && cnt <= 1000) {
                    cnt++;
                    cnt_s += use_recipe(target,true);
                }
                result = selected_recipe.getResult();
                const {result_id, count} = result;
                update_displayed_character_inventory();
                update_item_recipe_visibility();
                update_item_recipe_tooltips();
                log_message(`批量制造了 ${item_templates[result_id].getName()} ,其中 ${cnt_s}/${cnt} 成功`, "crafting");
            }//伪批量(不足100%,上限1000)
            else{
                let max_todo = 1e308;
                for(let i = 0; i < selected_recipe.materials.length; i++) {
                    const key = item_templates[selected_recipe.materials[i].material_id].getInventoryKey();
                    max_todo = Math.min(max_todo,Math.floor((character.inventory[key]?.count || 0) / selected_recipe.materials[i].count));
                } //检查批量数量
                for(let i = 0; i < selected_recipe.materials.length; i++) {
                    const key = item_templates[selected_recipe.materials[i].material_id].getInventoryKey();
                    remove_from_character_inventory([{item_key: key, item_count: selected_recipe.materials[i].count * max_todo}]);
                } //扣除物品
                const exp_value = get_recipe_xp_value({category, subcategory, recipe_id});
                total_crafting_attempts += max_todo;
                total_crafting_successes += max_todo;

                result = selected_recipe.getResult();
                const {result_id, count} = result;
                //读取结果
                if(selected_recipe.Q_able != undefined){
                    add_to_character_inventory([{item: getItem({...item_templates[result_id], quality: selected_recipe.Q_able}), count: count * max_todo}]);
                    
                    //console.log("试做了",result_id,count,max_todo);
                }
                else{
                    add_to_character_inventory([{item: item_templates[result_id], count: count * max_todo}]); 
                }//给予物品
                log_message(`真·批量制造了 ${item_templates[result_id].getName()} x${count}(${max_todo}轮)`, "crafting");
                add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: exp_value * max_todo});
                update_displayed_character_inventory();
                update_item_recipe_visibility();
                update_item_recipe_tooltips();
            }//真·批量(100%,9e15前不会出事)

        } else if(subcategory === "components" || selected_recipe.recipe_type === "component" ) {
        
            let cnt = 0;
            let cnt_b = 0;
            let cnt_f = 0;
            const material_div = recipe_div.children[1].querySelector(".selected_material");
            const material_1_key = material_div.dataset.item_key;
            const {id} = JSON.parse(material_1_key);
            const recipe_material = selected_recipe.materials.filter(x=> x.material_id===id)[0];
            if(recipe_material.count * 1000 >= character.inventory[material_1_key]?.count) {
                while(cnt_f != -1)
                {
                    cnt++;
                    cnt_f = use_recipe(target,true)
                    cnt_b = Math.max(cnt_b,cnt_f);
                }
                update_displayed_character_inventory();
                log_message(`批量制造了 ${latest_comp} * ${cnt - 1} ,其中最高品质为 ${cnt_b} %`, "crafting");
            }//伪·批量(<=1000)
            else{
                let c_ttl = Math.floor(character.inventory[material_1_key]?.count / recipe_material.count)
                let c_base = Math.floor(c_ttl/100);
                let c_imp1 = c_ttl - c_base * 100;
                let c_cur,result;
                let proto_result = selected_recipe.getResult(character.inventory[material_1_key].item, station_tier);//quality字段仍需改动
                let q_range,q_groups,q_base,q_imp1,q_cur,q_exp;
                //每轮制作c_base个物品，如果轮数<=c_imp1则制作c_base+1个
                
                for(let c_cnt = 1;c_cnt <= 100;c_cnt += 1){
                    c_cur = c_base + ((c_cnt <= c_imp1)?1:0);
                    //c_cur即为本轮制作部件数
                    //轮内细分
                    q_range = selected_recipe.get_quality_range(station_tier - proto_result.component_tier);
                    q_groups = (q_range[1]-q_range[0])/4 + 1;
                    q_base = Math.floor(c_cur/q_groups + 1e-10);
                    q_imp1 = q_range[0] + 4*(c_cur - q_base * q_groups);
                    q_exp = 0;
                    for(let c_quality = q_range[0];c_quality <= q_range[1];c_quality += 4)
                    {//按品质:优先供给低品质，同时每个品质都滚一遍，分别计算经验等
                        q_cur = q_base + ((c_quality < q_imp1)?1:0);
                        result = selected_recipe.getResultWithFixedQuality(character.inventory[material_1_key].item, c_quality);
                        character.add_to_inventory([{item: result, count: q_cur}]);
                        q_exp += get_recipe_xp_value({category, subcategory, recipe_id, material_count: recipe_material.count * q_cur, rarity_multiplier: rarity_multipliers[result.getRarity()], result_tier: result.component_tier});
                        //计算经验并给予物品
                    }
                    add_xp_to_skill({skill: skills[selected_recipe.recipe_skill], xp_to_add: q_exp});
                    //叠加经验
                }
                remove_from_character_inventory([{item_key: material_1_key, item_count: recipe_material.count * c_ttl}]);
                total_crafting_attempts += c_ttl;
                total_crafting_successes += c_ttl;
                //后拿走材料/计算总数
                update_displayed_character_inventory();
                update_item_recipe_visibility();
                update_item_recipe_tooltips();
                log_message(`真·批量制造了 ${result.id} * ${c_ttl} ,其中最高品质为 ${q_range[1]} %`, "crafting");
                material_div.classList.remove("selected_material");
                if(character.inventory[material_1_key]) { 
                    if(recipe_material.count > character.inventory[material_1_key].count) { 
                        material_div.classList.add("recipe_unavailable");
                    }
                } else material_div.remove();
                update_displayed_material_choice({category, subcategory, recipe_id, refreshing: true});
            }//部件的真·批量合成

        } else if(subcategory === "equipment") {
            let cnt = 0;
            let cnt_b = 0;
            let cnt_f = 0;
            
            while(cnt_f != -1)
            {
                cnt++;
                cnt_f = use_recipe(target,true)
                if(cnt_f >= 1e4){
                    cnt += Math.floor(cnt_f / 1e4);
                    cnt -= 1;
                    cnt_f -= 1e4 * Math.floor(cnt_f / 1e4);
                }
                cnt_b = Math.max(cnt_b,cnt_f);
            }
            
            update_displayed_character_inventory();
            if(cnt_b >= 1e12) log_message(`真·批量制造了 ${cnt - 1} 件装备 ,其中最高品质为 ${cnt_b - 1e12} %`, "crafting");
            else log_message(`批量制造了 ${cnt - 1} 件装备 ,其中最高品质为 ${cnt_b} %`, "crafting");
            
        }
    }
}

function character_equip_item(item_key) {
    equip_item_from_inventory(item_key);
    if(current_enemies) {
        reset_combat_loops();
    }
}
function character_unequip_item(item_slot) {
    // 兼容未更新 index.html 的旧法则槽 DOM ID。
    unequip_item(item_slot === "law" ? "artifact" : item_slot);
    if(current_enemies) {
        reset_combat_loops();
        //set_new_combat({enemies: current_enemies});
    }
}


function use_item(item_key,stated = false){
    const {id} = JSON.parse(item_key);
    const item_effects = item_templates[id].effects;
    const G_value = item_templates[id].gem_value;
    let C_value = item_templates[id].C_value;
    let E_value = item_templates[id].E_value;

    if(!character.is_in_inventory(item_key))
    {
        
        update_displayed_effects();
        character.stats.add_active_effect_bonus();
        update_character_stats();
        return;
    }

    let used = false;
    if(item_templates[id].spec != 0){
        let I_spec = item_templates[id].spec;
        if(I_spec == "T8-table"){
            //unlock 符文之屋
            unlock_location(locations["符文之屋"]);
            log_message(`随着符文工作台套件被摆下，一座小屋拔地而起。在这片废墟中，${character.name} 得到了一片温暖的港湾。`,"gather_loot")
        }
        else if(I_spec == "freezing_engine"){
            //unlock 极寒相变引擎
            engine_init();
            dialogues["极寒相变引擎"].textlines["engine"].is_unlocked = true;
            log_message(`旋律合金作为活塞，多孔冰晶作为隔热，冰原超流体作为热容……冰原的环境本十分恶劣，${character.name} 却掌握了巧妙利用它的方法。`,"gather_loot")
        }
        else if(I_spec == "saved_trader"){
            inf_combat.B6 = inf_combat.B6 || 0;
            inf_combat.B6 += 1;
            log_message(`释放了第${inf_combat.B6}个冰宫商人！`,"gather_loot");
            if(inf_combat.B6 <= 9999) log_message(`进货倍率 ${(inf_combat.B6 ** 0.8).toFixed(2)}x , 品质加成: ${(Math.log(inf_combat.B6) * 9).toFixed(1)}%`,"gather_loot");
            else log_message(`之前的9999个商人已经垄断了燕岗领的生意！抓来更多的也没用了！`,"gather_loot");
            //基础品质:140%~180%
            if(inf_combat.B6 == 1){
                //解锁冰宫商人！
                
                const bg_trader = traders["冰宫商人"];
                bg_trader.is_unlocked = true;
            }
        }
        else if(I_spec == "random-potion"){
            let Potion_name = {0:"B9·灵闪药剂",1:"B9·异界药剂",2:"B9·散华药剂",3:"B9·反戈药剂"}
            let Rnd = '';
            for(let cnt=1;cnt<=5;cnt++){
                Rnd = Potion_name[Math.floor(Math.random()*4)]
                //log_message(`从 B9·??药剂 中获取了 ${Rnd}! (${cnt} / 5)`,"combat_loot");
                character.add_to_inventory([{ "item": getItem(item_templates[Rnd]), "count": 1 }]);
            }
            
            update_displayed_character_inventory({was_anything_new_added:true});
        }
        else if(I_spec == "HeartDemon_nerf"){
            global_flags["qz_percent"] = (global_flags["qz_percent"] || 0) + 1;
            if(global_flags["qz_percent"]>100) global_flags["qz_percent"] = 100;
            log_message(`牵制领悟度提升到了 ${global_flags["qz_percent"]}%!`,"gather_loot");
        }
		
		else if(I_spec == "toxic_resistance_xp"){
			// 避毒丹 -> 转换为毒抗经验
			const xp_gain = 500;
			add_xp_to_skill({skill: skills["Toxic resistance"], xp_to_add: xp_gain, should_info: true, use_bonus: true});
			log_message(`通过【${item_templates[id].name}】获取了 ${xp_gain} 点【毒液抗性】经验值`, "gather_loot");
		}
		else if(I_spec === "observatory_resonance"){
            // 仅第一次使用生效，重复使用既不吞掉道具也不叠加永久属性。
            if(global_flags.observatory_resonance_awakened){
                log_message("【观星共鸣印】共鸣已完成，不能重复叠加。", "enemy_enhanced");
                return;
            }
            global_flags.observatory_resonance_awakened = true;
            character.stats.add_all_equipment_bonus(); // 立即更新已经装备中的四件套
            log_message("【观星共鸣】永久获得攻击+10000、敏捷+6000、生命上限+500000；观星4件套强化为敏捷+12%、暴击率+3个百分点、攻击+6%。", "gather_loot");
            used = true;
        }
		else if(I_spec == "pill_atk" || I_spec == "pill_def" || I_spec == "pill_agi" || I_spec == "pill_hp"){
			// 永久属性丹
			inf_combat.PILLS = inf_combat.PILLS || {atk:0, def:0, agi:0, hp:0};
			const pill_target = {
				pill_atk: {key: "atk", stat: "attack_power", per: 500, name: "攻击力"},
				pill_def: {key: "def", stat: "defense",     per: 500, name: "防御力"},
				pill_agi: {key: "agi", stat: "agility",     per: 500, name: "敏捷"},
				pill_hp:  {key: "hp",  stat: "max_health",  per: 50000, name: "生命上限"},
			};
			const target = pill_target[I_spec];
			if((inf_combat.PILLS[target.key] || 0) >= 100){
				log_message(`【${item_templates[id].name}】已达服用上限（100颗），无法继续服用！`, "enemy_enhanced");
				return;
			}
			inf_combat.PILLS[target.key] = (inf_combat.PILLS[target.key] || 0) + 1;
			character.stats.flat.pills[target.stat] = (character.stats.flat.pills[target.stat] || 0) + target.per;
			log_message(`服用了【${item_templates[id].name}】，永久获得 +${target.per} ${target.name}（累计 ${inf_combat.PILLS[target.key]}/100）`, "gather_loot");
			used = true;
		}
		else if(I_spec == "reroll_trait"){
			// ★ v0.10 词缀洗练石：随机挑一个武器部件，把词条洗成随机的新词条
			const weapon_now = character.equipment.weapon;
			if(!weapon_now || !weapon_now.components) {
				log_message("【词缀洗练石】只能对装备中的武器使用。", "enemy_enhanced");
				return;
			}
			if(!TRAITS_POOL || TRAITS_POOL.length === 0) {
				log_message("【词缀洗练石】没有可用的词条池。", "enemy_enhanced");
				return;
			}
			const parts = [weapon_now.components.head, weapon_now.components.handle].filter(Boolean);
			if(parts.length === 0) {
				log_message("【词缀洗练石】这把武器没有可洗练的部件。", "enemy_enhanced");
				return;
			}
			const part_id = parts[Math.floor(Math.random() * parts.length)];
			const picked = TRAITS_POOL[Math.floor(Math.random() * TRAITS_POOL.length)];
			character.trait_roll = character.trait_roll || {};
			character.trait_roll[part_id] = picked.name;
			log_message(`【洗练】${part_id} 的词条被重铸为【${picked.displayName}】：${picked.description}`, "activity_unlocked");
			// 重建武器对象让词条立刻生效
			const rebuilt = getItem({
				components: { ...weapon_now.components },
				quality: weapon_now.quality,
				equip_slot: "weapon",
				item_type: "EQUIPPABLE",
			});
			character.equipment.weapon = rebuilt;
			character.stats.add_all_equipment_bonus();
			update_character_stats();
			update_displayed_equipment();
			used = true;
		}
		else if(I_spec == "fruit_life"){
			// ★ v0.08 生命果：永久提升生命上限，限量20颗
			inf_combat.FRUIT = inf_combat.FRUIT || 0;
			if(inf_combat.FRUIT >= 20){
				log_message(`【${item_templates[id].name}】的药力已经无法被身体吸收了（上限20颗）。`, "enemy_enhanced");
				return;
			}
			inf_combat.FRUIT += 1;
			const life_gain = Math.round(character.stats.full.max_health * 0.02) + 50000;
			character.stats.flat.pills.max_health = (character.stats.flat.pills.max_health || 0) + life_gain;
			log_message(`服用了【生命果】，永久获得 +${format_number(life_gain)} 生命上限（累计 ${inf_combat.FRUIT}/20）`, "gather_loot");
			used = true;
		}
		else if(I_spec == "talisman_thunder" || I_spec == "talisman_fire" || I_spec == "talisman_ice"){
			// 攻击类符箓：对随机敌人造成一次伤害
			const aliveEnemies = current_enemies ? current_enemies.filter(e => e.is_alive) : [];
			if(aliveEnemies.length === 0){
				log_message(`【${item_templates[id].name}】只能在战斗中使用！`, "enemy_enhanced");
				return;
			}
			const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
			const atk = character.get_attack_power();
			let mul = 0, tag = "", base_mul = 0;
			if(I_spec == "talisman_thunder"){
				mul = 0.8; base_mul = 0.8; tag = "雷符";
				if(target.tags && target.tags["机械"]) mul *= 2;
			} else if(I_spec == "talisman_fire"){
				mul = 0.6; base_mul = 0.6; tag = "火符";
				if(target.tags && target.tags["plant"]) mul *= 2;
			} else {
				mul = 0.5; base_mul = 0.5; tag = "冰符";
				if(target.tags && target.tags["flame"]) mul *= 2;
			}
			const damage = atk * mul;
			target.stats.health -= damage;
			log_message(`使用【${tag}】，对 ${target.name} 造成了 ${format_number(damage)} 点伤害${mul !== base_mul ? "（属性克制加成！）" : ""}`, "enemy_attacked_critically");
			update_displayed_health_of_enemies();
			if(target.stats.health <= 0){
				handle_enemy_death(target, damage);
			}
			used = true;
		}
		else if(I_spec == "talisman_heal"){
			// 治愈符
			const heal = character.stats.full.max_health * 0.04;
			character.stats.full.health = Math.min(character.stats.full.health + heal, character.stats.full.max_health);
			log_message(`使用了【治愈符】，回复了 ${format_number(heal)} 点生命值`, "hero_regened");
			update_displayed_health();
			used = true;
		}		
    }
    if(item_templates[id].realmcap!=-1)
    {
        if(item_templates[id].realmcap<character.xp.current_level)
        {
            log_message(`你的境界是 <span class=realm_${window.REALMS[character.xp.current_level][5]}>${window.REALMS[character.xp.current_level][1]}</span> ,超过了 <span class=realm_${window.REALMS[item_templates[id].realmcap][5]}>${window.REALMS[item_templates[id].realmcap][1]}</span> ,因此无法使用 ${item_templates[id].name}`, `gather_loot`);
            
            remove_from_character_inventory([{item_key}]);
            return;
        }
    }
    for(let i = 0; i < item_effects.length; i++) {
        const duration = item_templates[id].effects[i].duration;
        let s_dur = duration;
        //if(!active_effects[item_effects[i].effect] || active_effects[item_effects[i].effect].duration < duration) {
        if(active_effects[item_effects[i].effect]) s_dur += (active_effects[item_effects[i].effect].duration || 0)
        active_effects[item_effects[i].effect] = new ActiveEffect({...effect_templates[item_effects[i].effect], duration:s_dur});
        used = true;
        //}
    }


    if(G_value > 0)//using gems
    {
        used=true;
        let message = `使用 ${item_templates[id].name} , `
        let SCGV = character.stats.full.SCGV;//SoftCappedGemValue
        let HPMV = 50;//HealthPointMultiplierValue
        if(G_value > 7500) HPMV *= 2;//殿堂级修正
        if(G_value > 7500e4){
            HPMV *= 2;//神话级修正
        }
        let P1,P2,P3,P4;//相对概率(修正后)
        P1=Math.pow(((character.stats.flat.gems.attack_power||0)/G_value/SCGV*30 +1),-1.5);
        if(character.stats.flat.gems.attack_power >= SCGV*G_value) P1*=0.5;
        P2=Math.pow(((character.stats.flat.gems.defense||0)/G_value/SCGV*30 +1),-1.5);
        if(character.stats.flat.gems.defense >= SCGV*G_value) P2*=0.5;
        P3=Math.pow(((character.stats.flat.gems.agility||0)/G_value/SCGV*30 +1),-1.5);
        if(character.stats.flat.gems.agility >= SCGV*G_value) P3*=0.5;
        P4=Math.pow(((character.stats.flat.gems.max_health||0)/G_value/HPMV/SCGV*30 +1),-1.5);
        if(character.stats.flat.gems.max_health >= SCGV*HPMV*G_value) P4*=0.5;
        let pa = 0;
        if(character.stats.flat.gems.max_health >= SCGV*HPMV*G_value*3)
        {
            let gem_key = "{\"id\":\"" + item_templates[id].name + "\"}";
            let gem_cnt = character.item_inventory_cnt(gem_key);
            let remain_gem = gem_cnt;
            if(gem_cnt >= 100 && stated){
                let CSCM = [character.stats.flat.gems.attack_power/SCGV/G_value , character.stats.flat.gems.defense/SCGV/G_value , character.stats.flat.gems.agility/SCGV/G_value , character.stats.flat.gems.max_health/HPMV/SCGV/G_value]
                let FSCM = [character.stats.flat.gems.attack_power/SCGV/G_value , character.stats.flat.gems.defense/SCGV/G_value , character.stats.flat.gems.agility/SCGV/G_value , character.stats.flat.gems.max_health/HPMV/SCGV/G_value];//Final Softcapped muitiplier
                let CGPR = 1;//Consumed Gems Per Row
                while(remain_gem > 0){
                    if(remain_gem >= CGPR) remain_gem -= CGPR;
                    else{
                        CGPR = remain_gem;
                        remain_gem= 0;
                    }
                    for(var sk=0;sk<=3;sk++) FSCM[sk] += Math.exp(-5 * (FSCM[sk] + 1 - 2 * Math.sqrt(FSCM[sk]))) * CGPR / 4 / SCGV;//传统软上限公式，不过按1.2倍的一段
                    CGPR *= 1.2;
                }
                log_message(`真·批量使用了 ${gem_cnt} 个 ${item_templates[id].name}`, `gather_loot`);
                log_message(`攻击 + ${format_number(G_value*SCGV*(FSCM[0] - CSCM[0]))} (软上限 ${format_number(CSCM[0])}x -> ${format_number(FSCM[0])}x)`, `gather_loot`);
                log_message(`防御 + ${format_number(G_value*SCGV*(FSCM[1] - CSCM[1]))} (软上限 ${format_number(CSCM[1])}x -> ${format_number(FSCM[1])}x)`, `gather_loot`);
                log_message(`敏捷 + ${format_number(G_value*SCGV*(FSCM[2] - CSCM[2]))} (软上限 ${format_number(CSCM[2])}x -> ${format_number(FSCM[2])}x)`, `gather_loot`);
                log_message(`血量 + ${format_number(G_value*SCGV*HPMV*(FSCM[3] - CSCM[3]))} (软上限 ${format_number(CSCM[3])}x -> ${format_number(FSCM[3])}x)`, `gather_loot`);
                remove_from_character_inventory([{item_key: gem_key, item_count: gem_cnt}]);

                character.stats.flat.gems.attack_power = FSCM[0] * SCGV * G_value;
                character.stats.flat.gems.defense = FSCM[1] * SCGV * G_value;
                character.stats.flat.gems.agility = FSCM[2] * SCGV * G_value;
                character.stats.flat.gems.max_health = FSCM[3] * SCGV * HPMV * G_value;

                update_displayed_effects();
                character.stats.add_active_effect_bonus();
                update_character_stats();
                return;
            }//剩余宝石多于100/启动宝石真批量
        }//3倍软上限
        pa = Math.random()*(P1+P2+P3+P4);
        if(id.includes("剑")) pa=0;
        if(pa<P1)//STR
        {
            message += `攻击上升了 `;
            character.stats.flat.gems.attack_power=character.stats.flat.gems.attack_power || 0;
            if(character.stats.flat.gems.attack_power < SCGV*G_value)
            {
                character.stats.flat.gems.attack_power = character.stats.flat.gems.attack_power+ G_value;
                message += `${format_number(G_value)}`;
            }
            else
            {
                let X_value = character.stats.flat.gems.attack_power/G_value/SCGV;
                let R_value = G_value * Math.exp(-5 * (X_value + 1 - 2 * Math.sqrt(X_value)));//[Softcapped]
                character.stats.flat.gems.attack_power = character.stats.flat.gems.attack_power + R_value;
                message += `${format_number(R_value)}[软上限]`;
            }
        }
        else if(pa<P1+P2)//DEF
        {
            message += `防御上升了 `;
            character.stats.flat.gems.defense=character.stats.flat.gems.defense || 0;
            if(character.stats.flat.gems.defense < SCGV*G_value)
            {
                character.stats.flat.gems.defense = character.stats.flat.gems.defense+ G_value;
                message += `${format_number(G_value)}`;
            }
            else
            {
                let X_value = character.stats.flat.gems.defense/G_value/SCGV;
                let R_value = G_value * Math.exp(-5 * (X_value + 1 - 2 * Math.sqrt(X_value)));//[Softcapped]
                character.stats.flat.gems.defense = character.stats.flat.gems.defense + R_value;
                message += `${format_number(R_value)}[软上限]`;
            }
        }
        else if(pa<P1+P2+P3)//AGI
        {
            message += `敏捷上升了 `;
            character.stats.flat.gems.agility=character.stats.flat.gems.agility || 0;
            if(character.stats.flat.gems.agility < SCGV*G_value)
            {
                character.stats.flat.gems.agility = character.stats.flat.gems.agility+ G_value;
                message += `${format_number(G_value)}`;
            }
            else
            {
                let X_value = character.stats.flat.gems.agility/G_value/SCGV;
                let R_value = G_value * Math.exp(-5 * (X_value + 1 - 2 * Math.sqrt(X_value)));//[Softcapped]
                character.stats.flat.gems.agility = character.stats.flat.gems.agility+ R_value;
                message += `${format_number(R_value)}[软上限]`;
            }
        }
        else
        {
            message += `生命上限上升了 `;
            character.stats.flat.gems.max_health=character.stats.flat.gems.max_health || 0;
            if(character.stats.flat.gems.max_health < SCGV * G_value * HPMV)
            {
                character.stats.flat.gems.max_health = character.stats.flat.gems.max_health+ G_value * HPMV;
                message += `${format_number(G_value * HPMV)}`;
            }
            else
            {
                let X_value = character.stats.flat.gems.max_health/G_value/SCGV/HPMV;
                let R_value = G_value * HPMV * Math.exp(-5 * (X_value + 1 - 2 * Math.sqrt(X_value)));//[Softcapped]
                character.stats.flat.gems.max_health = character.stats.flat.gems.max_health+ R_value;
                message += `${format_number(R_value)}[软上限]`;
            }
        }
        message += ".";
        if(!stated) log_message(message, `gather_loot`);
    }

    if(E_value != 0)
    {
        let E_modi = (C_value==2)?(0.2**(Math.max(0,character.xp.current_level-19))):(1);
        add_xp_to_character(E_value*E_modi,true,false,C_value);
        log_message(`使用了 ${item_templates[id].name} , 获取了 ${format_number(E_value*E_modi)} 经验${E_modi==1?"":`(压级-${format_number((1-E_modi)*100)}%)`}`,"gather_loot");
        if(E_modi != 1){
            if(E_value == 1e11){
                inf_combat.B3 = inf_combat.B3 || 0;
                log_message(`因能量吸收不充分，部分基因原能外溢！`,"gather_loot")
                log_message(`沼泽辐射扩散: ${format_number(inf_combat.B3 )} % -> ${format_number(inf_combat.B3 + 10 * (1 -  E_modi))} % `,"gather_loot")
                inf_combat.B3 += 10 * (1 -  E_modi);
            }
        }
    }

    if(used && !stated) {
        update_displayed_effects();
        character.stats.add_active_effect_bonus();
        update_character_stats();
    }
    if(!stated) remove_from_character_inventory([{item_key}]);
    else character.remove_from_inventory([{item_key}]);//批量情况下延迟更新，不使用打包完毕的函数
}

function use_item_max(item_key)
{
    let {id} = JSON.parse(item_key);
    let cnt=0;
    let A0,D0,G0,H0,A1,D1,G1,H1;
    A0=character.stats.flat.gems.attack_power,D0=character.stats.flat.gems.defense,G0=character.stats.flat.gems.agility,H0=character.stats.flat.gems.max_health;
    if(id == 'B9·??药剂' && character.item_inventory_cnt(item_key) >= 100){
        let B9_all = character.item_inventory_cnt(item_key) * 5;
        let B9_per = Math.floor(B9_all / 4 + 1e-6);
        let B9_res = B9_all - B9_per * 4;
        //console.log(item_key);
        remove_from_character_inventory([{item_key: "{\"id\":\"B9·??药剂\"}", item_count: Math.round(B9_all/5)}]);
        add_to_character_inventory([{item: getItem(item_templates["B9·散华药剂"]),count:(B9_per + (B9_res>0?1:0))}]);
        add_to_character_inventory([{item: getItem(item_templates["B9·反戈药剂"]),count:(B9_per + (B9_res>1?1:0))}]);
        add_to_character_inventory([{item: getItem(item_templates["B9·灵闪药剂"]),count:(B9_per + (B9_res>2?1:0))}]);
        add_to_character_inventory([{item: getItem(item_templates["B9·异界药剂"]),count:(B9_per)}]);
        log_message(`批量使用了 ${Math.round(B9_all/5)} 个 B9·??药剂。`,`gather_loot`);
        log_message(`因数量过多(>100)，直接均分到了4种药剂上。`,`gather_loot`);
        update_displayed_character_inventory(character_sorting);
        return;
    }//特判:B9药剂解包

	let safety = 0;
	while(character.is_in_inventory(item_key) && safety < 10000)
	{
		const before = character.inventory[item_key]?.count || 0;
		use_item(item_key,true);
		const after = character.inventory[item_key]?.count || 0;
		if(after >= before) break; // 未被消耗，跳出避免死循环
		cnt++;
		safety++;
	}
	
    update_displayed_character_inventory(character_sorting);
    character.stats.add_active_effect_bonus();
    update_character_stats();
    A1=character.stats.flat.gems.attack_power,D1=character.stats.flat.gems.defense,G1=character.stats.flat.gems.agility,H1=character.stats.flat.gems.max_health;
    if(!(id.includes("宝石") && cnt == 1)) log_message(`批量使用了 ${cnt} 个 ${id}.`, `gather_loot`);
    A0=A0||0,A1=A1||0,D0=D0||0,D1=D1||0,G0=G0||0,G1=G1||0,H0=H0||0,H1=H1||0;
    if(A1!=A0||D1!=D0||G1!=G0||H1!=H0) log_message(`获取了${format_number((A1-A0)||0)}点攻击，${format_number((D1-D0)||0)}点防御，${format_number((G1-G0)||0)}点敏捷，${format_number((H1-H0)||0)}点生命。`, `gather_loot`);
    return;
}



function get_date() {
    const date = new Date();
    const year = date.getFullYear();
    const month_num = date.getMonth()+1;
    const month = month_num > 9 ? month_num.toString() : "0" + month_num.toString();
    const day = date.getDate() > 9 ? date.getDate().toString() : "0" + date.getDate().toString();
    const hour = date.getHours() > 9 ? date.getHours().toString() : "0" + date.getHours().toString();
    const minute = date.getMinutes() > 9 ? date.getMinutes().toString() : "0" + date.getMinutes().toString();
    const second = date.getSeconds() > 9 ? date.getSeconds().toString() : "0" + date.getSeconds().toString();
    return `${year}-${month}-${day} ${hour}_${minute}_${second}`;
}

function is_on_dev() {
    return window.location.href.endsWith("-dev/");
}

function is_JSON(str) {
    try {
        return (JSON.parse(str) && !!str);
    } catch (e) {
        return false;
    }
}

/**
 * puts all important stuff into a string
 * @returns string with save data
 */
function create_save() {
    try{
        const save_data = {};
        save_data["game version"] = game_version;
        save_data["current time"] = current_game_time;
        save_data.saved_at = get_date();
        save_data.total_playtime = total_playtime;
        save_data.total_deaths = total_deaths;
        save_data.total_crafting_attempts = total_crafting_attempts;
        save_data.total_crafting_successes = total_crafting_successes;
        save_data.total_kills = total_kills;
        save_data.global_flags = global_flags;
        save_data.gem_stats = character.stats.flat.gems;//存储宝石属性
        save_data.inf_combat = inf_combat;//无限秘境
        save_data.family_data = family_data;//家族系统
        
        save_data["character"] = {
                                name: character.name, titles: character.titles, 
                                bonus_skill_levels:  character.bonus_skill_levels,
                                inventory: {}, equipment: character.equipment,
                                money: character.money, 
                                C_scaling: character.C_scaling,
                                trait_roll: character.trait_roll,
                                xp: {
                                total_xp: 0,
                                current_xp: character.xp.current_xp,
                                current_level: character.xp.current_level,
                                },
                                hp_to_full: character.stats.full.max_health - character.stats.full.health,
                            };
                            
        //no need to save all stats; on loading, base stats will be taken from code and then additional stuff will be calculated again (in case anything changed)
        Object.keys(character.inventory).forEach(key =>{
            save_data["character"].inventory[key] = {count: character.inventory[key].count};
        });
       
        //Object.keys(character.equipment).forEach(key =>{
            //save_data["character"].equipment[key] = true;
            //todo: need to rewrite equipment loading first
        //});

        save_data["skills"] = {};
        Object.keys(skills).forEach(function(key) {
            if(!skills[key].is_parent)
            {
                save_data["skills"][skills[key].skill_id] = {total_xp: skills[key].total_xp}; 
                //a bit redundant, but keep it in case key in skills is different than skill_id
            }
        }); //only save total xp of each skill, again in case of any changes
        
        save_data["current location"] = current_location.name;

        save_data["locations"] = {};
        Object.keys(locations).forEach(function(key) { 
            save_data["locations"][key] = {};
            if(locations[key].is_unlocked) {      
                save_data["locations"][key].is_unlocked = true;
            }
            if(locations[key].is_finished) {      
                save_data["locations"][key].is_finished = true;
            }

            if("parent_location" in locations[key]) { //combat zone
                save_data["locations"][key]["enemy_groups_killed"] = locations[key].enemy_groups_killed;
            }

            if(locations[key].activities) {
                save_data["locations"][key]["unlocked_activities"] = []
                Object.keys(locations[key].activities).forEach(activity_key => {
                    if(locations[key].activities[activity_key].is_unlocked) {
                        save_data["locations"][key]["unlocked_activities"].push(activity_key);
                    }
                });
            }
        }); //save locations' (and their activities') unlocked status and their killcounts

        save_data["activities"] = {};
        Object.keys(activities).forEach(function(activity) {
            if(activities[activity].is_unlocked) {
                save_data["activities"][activity] = {is_unlocked: true};
            }
        }); //save activities' unlocked status (this is separate from unlock status in location)

        if(current_activity) {
            save_data["current_activity"] = {activity_id: current_activity.id, 
                                             working_time: current_activity.working_time, 
                                             earnings: current_activity.earnings,
                                             gathering_time: current_activity.gathering_time,
                                             done_actions: current_activity.done_actions,
                                            };
        }
        
        save_data["dialogues"] = {};
        Object.keys(dialogues).forEach(function(dialogue) {
            save_data["dialogues"][dialogue] = {is_unlocked: dialogues[dialogue].is_unlocked, is_finished: dialogues[dialogue].is_finished, textlines: {}};
            if(dialogues[dialogue].textlines) {
                Object.keys(dialogues[dialogue].textlines).forEach(function(textline) {
                    save_data["dialogues"][dialogue].textlines[textline] = {is_unlocked: dialogues[dialogue].textlines[textline].is_unlocked,
                                                                is_finished: dialogues[dialogue].textlines[textline].is_finished};
                });
            }
        }); //save dialogues' and their textlines' unlocked/finished statuses

        save_data["traders"] = {};
        Object.keys(traders).forEach(function(trader) {
            if(traders[trader].is_unlocked) {
                if(traders[trader].last_refresh == -1 || traders[trader].can_refresh()) {
                    //no need to save inventory, as trader would be anyway refreshed on any visit
                    save_data["traders"][trader] = {last_refresh: -1,
                                                    is_unlocked: traders[trader].is_unlocked};
                } else {
                    const t_inventory = {};
                    Object.keys(traders[trader].inventory).forEach(key =>{
                        t_inventory[key] = {count: traders[trader].inventory[key].count};
                    });
                    save_data["traders"][trader] = {inventory: t_inventory, 
                                                    last_refresh: traders[trader].last_refresh, 
                                                    is_unlocked: traders[trader].is_unlocked
                                                };
                }
            }
        });

        save_data["books"] = {};
        Object.keys(book_stats).forEach(book => {
            if(book_stats[book].accumulated_time > 0 || book_stats[book].is_finished) {
                //check both conditions, on loading set as finished if either 'is_finished' or has enough time accumulated
                save_data["books"][book] = {
                    accumulated_time: book_stats[book].accumulated_time,
                    is_finished: book_stats[book].is_finished
                };
            }
        });

        save_data["is_reading"] = is_reading;

        save_data["is_sleeping"] = is_sleeping;

        save_data["active_effects"] = active_effects;

        save_data["enemy_killcount"] = enemy_killcount;

        save_data["loot_sold_count"] = loot_sold_count;
		
		// ★ 新增：保存配方解锁状态
		save_data["recipe_unlocks"] = {};
		Object.keys(recipes).forEach(category => {
			Object.keys(recipes[category]).forEach(subcategory => {
				Object.keys(recipes[category][subcategory]).forEach(recipe_id => {
					if(recipes[category][subcategory][recipe_id].is_unlocked) {
						save_data["recipe_unlocks"][recipe_id] = true;
					}
				});
			});
		});
		
        save_data["last_combat_location"] = last_combat_location;
        save_data["last_location_with_bed"] = last_location_with_bed;

        save_data["options"] = options;

        save_data["stances"] = {};
        Object.keys(stances).forEach(stance => {
            if(stances[stance].is_unlocked) {
                save_data["stances"][stance] = true;
            }
        }) 
        save_data["current_stance"] = current_stance;
        save_data["selected_stance"] = selected_stance;
        save_data["faved_stances"] = faved_stances;

        save_data["message_filters"] = {
            unlocks: document.documentElement.style.getPropertyValue('--message_unlocks_display') !== "none",
            events: document.documentElement.style.getPropertyValue('--message_events_display') !== "none",
            combat: document.documentElement.style.getPropertyValue('--message_combat_display') !== "none",
            loot: document.documentElement.style.getPropertyValue('--message_loot_display') !== "none",
            background: document.documentElement.style.getPropertyValue('--message_background_display') !== "none",
            crafting: document.documentElement.style.getPropertyValue('--message_crafting_display') !== "none",
        };

        return JSON.stringify(save_data);
    } catch(error) {
        console.error("Something went wrong on saving the game!");
        console.error(error);
        log_message("FAILED TO CREATE A SAVE FILE, PLEASE CHECK CONSOLE FOR ERRORS AND REPORT IT", "message_critical");
    }
} 

/**
 * called from index.html
 * @returns save string encoded to base64
 */
function save_to_file() {
    
    const encodedContent = encodeURIComponent(create_save());
    return btoa(encodedContent);
}

/**
 * saves game state to localStorage, on manual saves also logs message about it being done
 * @param {Boolean} is_manual 
 */
function save_to_localStorage({key, is_manual}) {
    const save = create_save();
    if(locations["系统空间"].is_unlocked)
    {
        if(save) {
            localStorage.setItem(key, save);
        }
        
        if(is_manual) {
            log_message("手动保存游戏");
            save_counter = 0;
        }

        return JSON.parse(save).saved_at;
    }
    else
    {
        log_message("已阻止生成不安全的存档");
        save_counter = 0;
        return 0;
    }
}

function save_progress() {
    if(is_on_dev()) {
        save_to_localStorage({key: dev_save_key, is_manual: true});
    } else {
        save_to_localStorage({key: save_key, is_manual: true});
    }
}

function load(save_data) {
    //single loading method
    // v0.14.4 旧原型地图永久退役：先修复存档，再做任何图鉴/地点/活动还原。
    // 这里只硬重置位置，不触碰角色属性、装备、货币和主线完成标记。
    const oldName = save_data?.["current location"];
    if (is_retired_location_name(oldName) || !locations[oldName]) {
        console.warn(`[地图兼容] 旧地点 ${String(oldName)} 已不可用，角色送回未知平原。`);
        save_data["current location"] = "未知平原";
        save_data.current_activity = null;
        save_data.is_sleeping = false;
        save_data.is_reading = false;
    }
    if (is_retired_location_name(save_data.last_combat_location) ||
        (save_data.last_combat_location && !locations[save_data.last_combat_location])) {
        save_data.last_combat_location = null;
    }
    if (is_retired_location_name(save_data.last_location_with_bed) ||
        (save_data.last_location_with_bed && !locations[save_data.last_location_with_bed])) {
        save_data.last_location_with_bed = "未知平原";
    }
    if (save_data.locations) {
        for (const name of Object.keys(save_data.locations)) {
            if (is_retired_location_name(name)) delete save_data.locations[name];
        }
    }
    
    //current enemies are not saved

    current_game_time.load_time(save_data["current time"]);
    time_field.innerHTML = current_game_time.toString();
    //set game time

    Object.keys(save_data.global_flags||{}).forEach(flag => {
        global_flags[flag] = save_data.global_flags[flag];
    });

    total_playtime = save_data.total_playtime || 0;
    total_deaths = save_data.total_deaths || 0;
    total_crafting_attempts = save_data.total_crafting_attempts || 0;
    total_crafting_successes = save_data.total_crafting_successes || 0;
    inf_combat = save_data.inf_combat || {"A6":{cur:6,cap:8},"A7":{cur:0},"VP":{num:0}};//无限秘境
    // v0.12 读档兼容：旧存档的请柬可能还要等30天，缩短为现在可领取。
    // 旧版已拿到二级徽章、却未记录送达日期的存档也可以补排投递。
    // 只改待投递的截止时间，不自动领取、也不重复发邀请函。
    if(!global_flags.alchemy_letter_sent){
        const has_second_badge = (save_data.character?.inventory?.['{"id":"二级炼丹师徽章"}']?.count || 0) > 0;
        if((Number.isFinite(inf_combat.ALCHEMY_MEET_DAY) &&
            inf_combat.ALCHEMY_MEET_DAY > current_game_time.day_count) ||
           (!Number.isFinite(inf_combat.ALCHEMY_MEET_DAY) && has_second_badge)){
            inf_combat.ALCHEMY_MEET_DAY = current_game_time.day_count;
        }
    }
    family_data = save_data.family_data || {};
    name_field.value = save_data.character.name;
    character.name = save_data.character.name;
    character.bonus_skill_levels = save_data.character.bonus_skill_levels;
    character.stats.flat.gems = save_data.gem_stats;
	
	// ★ 重建永久属性丹加成
	character.stats.flat.pills = {};
	if(inf_combat.PILLS) {
		if(inf_combat.PILLS.atk) character.stats.flat.pills.attack_power = inf_combat.PILLS.atk * 500;
		if(inf_combat.PILLS.def) character.stats.flat.pills.defense      = inf_combat.PILLS.def * 500;
		if(inf_combat.PILLS.agi) character.stats.flat.pills.agility      = inf_combat.PILLS.agi * 500;
		if(inf_combat.PILLS.hp)  character.stats.flat.pills.max_health   = inf_combat.PILLS.hp  * 50000;
	}
	
    last_location_with_bed = save_data.last_location_with_bed;
    last_combat_location = save_data.last_combat_location;

    options.uniform_text_size_in_action = save_data.options?.uniform_text_size_in_action;
    option_uniform_textsize(options.uniform_text_size_in_action);

    options.auto_return_to_bed = save_data.options?.auto_return_to_bed;
    option_bed_return(options.auto_return_to_bed);

    options.disable_combat_autoswitch = save_data.options?.disable_combat_autoswitch;
    option_combat_autoswitch(options.disable_combat_autoswitch);

    options.remember_message_log_filters = save_data.options?.remember_message_log_filters;
    
    if(save_data.message_filters) {
        Object.keys(message_log_filters).forEach(filter => {
            message_log_filters[filter] = save_data.message_filters[filter] ?? true;
        })
    }
    option_remember_filters(options.remember_message_log_filters);

    options.option_combat_filter = save_data.options?.option_combat_filter;
    option_combat_filter(options.option_combat_filter);

    options.option_format_change = save_data.options?.option_format_change;
    option_format_change(options.option_format_change);


    //this can be removed at some point
    const is_from_before_eco_rework = compare_game_version("v0.3.5", save_data["game version"]) == 1;
    setLootSoldCount(save_data.loot_sold_count || {});

    update_displayed_family();
    update_displayed_family_members();
    document.getElementById("baby_born_num").value = family_data.baby;
    //重载家族

    character.money = (save_data.character.money || 0) * ((is_from_before_eco_rework == 1)*10 || 1);
    update_displayed_money();

    if(save_data.character.C_scaling != undefined) character.C_scaling = save_data.character.C_scaling;
    else character.C_scaling = {};
    // ★ v0.10 词缀洗练结果必须在装备重建之前恢复，否则词条不生效
    character.trait_roll = save_data.character.trait_roll || {};
    character.xp.current_level = save_data.character.xp.current_level || 0;
    character.xp.current_xp = save_data.character.xp.current_xp;
    //add_xp_to_character(save_data.character.xp.current_xp || 0, false);
    for(let realm = 1;realm <= character.xp.current_level || 0;realm ++)
    {
        let this_realm = window.REALMS[realm];
        let realm_spd_gain = 0;
        if(this_realm[0]==3) realm_spd_gain = 0.1;
        if(this_realm[0]==6) realm_spd_gain = 0.15;
        character.stats.flat.level.max_health = (character.stats.flat.level.max_health || 0) + this_realm[3];
        character.stats.flat.level.health = character.stats.flat.level.max_health;
        character.stats.flat.level.agility = (character.stats.flat.level.agility || 0) + this_realm[2];
        character.stats.flat.level.defense = (character.stats.flat.level.defense || 0) + this_realm[2];
        character.stats.flat.level.attack_power = ( character.stats.flat.level.attack_power || 0) + this_realm[2] * 2; 
        character.stats.flat.level.attack_speed = ( character.stats.flat.level.attack_speed || 0) + realm_spd_gain;
        if(this_realm[0]>=9 && this_realm[0]<=17){
            let A_mul_gain = (this_realm[0]==9?0.2:0.1);
            character.stats.flat.level.attack_mul = ( character.stats.flat.level.attack_mul || 0) + A_mul_gain;}
        if(this_realm[0]>=19 && this_realm[0]<=27){
            let Luck_gain = (this_realm[0]==19?0.2:0.1);
            character.stats.flat.level.luck = ( character.stats.flat.level.luck || 0) + Luck_gain;
        }
        if(this_realm[0]>=29 && this_realm[0]<=37){
            let SCGV_gain = (this_realm[0]==29?4:2);
            character.stats.flat.level.SCGV = ( character.stats.flat.level.SCGV || 0) + SCGV_gain;
        }
        if(this_realm[0]==19){
            character.stats.multiplier.level.crit_rate = 0.25;
            character.stats.multiplier.level.crit_multiplier = 4;
        }
        let total_skill_xp_multiplier = 1.1;
        if(this_realm[0]>=3) total_skill_xp_multiplier += 0.05;
        if(this_realm[0]>=6) total_skill_xp_multiplier += 0.05;
        if(this_realm[0]>=9) total_skill_xp_multiplier += 0.05;
        if(this_realm[0]>=19) total_skill_xp_multiplier += 0.15;
        if(this_realm[0]>=29) total_skill_xp_multiplier += 0.20;
        character.xp_bonuses.multiplier.levels.all_skill = (character.xp_bonuses.multiplier.levels.all_skill || 1) * total_skill_xp_multiplier;
        //复制粘贴的升级代码，只不过没有提示
        //注：以后升级代码需要在这里多写一份。
    }
    
    update_displayed_character_xp(true);
    if(save_data.character.xp.total_xp != 0) add_xp_to_character(save_data.character.xp.total_xp, false);
        const E_body = document.body;
    if(character.xp.current_level >= 29) E_body.classList.add('cloudy_root');
    if(character.xp.current_level >= 19 && character.xp.current_level <= 28) E_body.classList.add('sky_root');
    else if(character.xp.current_level >= 9 && character.xp.current_level <= 18) E_body.classList.add('terra_root');


    Object.keys(save_data.skills).forEach(function(key){ 
        if(key === "Literacy") {
            return; //done separately, for compatibility with older saves (can be eventually remove)
        }
        if(skills[key] && !skills[key].is_parent){
            if(save_data.skills[key].total_xp > 0) {
                add_xp_to_skill({skill: skills[key], xp_to_add: save_data.skills[key].total_xp, 
                                    should_info: false, use_bonus: false
                                });
            }
        } else if(save_data.skills[key].total_xp > 0) {
                console.warn(`Skill "${key}" couldn't be found!`);
        }
    }); //add xp to skills

    if(save_data.books) {
        let total_book_xp = 0;
        const literacy_xp = save_data.skills["Literacy"].total_xp;
        Object.keys(save_data.books).forEach(book=>{
            if(!item_templates[book]) {
                console.warn(`Book ${book} couldn't be found and was skipped!`);
            }

            if(save_data.books[book].accumulated_time > 0) {
                if(save_data.books[book].is_finished) {
                    item_templates[book].setAsFinished();
                    total_book_xp += book_stats[book].required_time * book_stats[book].literacy_xp_rate;
                } else {
                    item_templates[book].addProgress(save_data.books[book].accumulated_time);
                    total_book_xp += book_stats[book].accumulated_time * book_stats[book].literacy_xp_rate;
                }
            }
        });
        if(total_book_xp > literacy_xp) {
            add_xp_to_skill({skill: skills["Literacy"], should_info: false, xp_to_add: total_book_xp, use_bonus: false});
            console.warn(`Saved XP for "Literacy skill" was less than it should be based on progress with books (${literacy_xp} vs ${total_book_xp}), so it was adjusted to match it!`);
        } else {
            add_xp_to_skill({skill: skills["Literacy"], should_info: false, xp_to_add: literacy_xp, use_bonus: false});
        }
    }

    if(save_data["stances"]) {
        Object.keys(save_data["stances"]).forEach(stance => {
            if(save_data["stances"]) {
                stances[stance].is_unlocked = true;
            } 
        });
    }
    update_displayed_stance_list();
    if(save_data.current_stance) {
        current_stance = save_data.current_stance;
        selected_stance = save_data.selected_stance;
        change_stance(selected_stance);
    }
    
    if(save_data.faved_stances) {
        Object.keys(save_data.faved_stances).forEach(stance_id=> {
            if(stances[stance_id] && stances[stance_id].is_unlocked) {
                fav_stance(stance_id);
            }
        });
    }

    Object.keys(save_data.character.equipment).forEach(function(key){
        if(save_data.character.equipment[key] != null) {
            const quality_mult = compare_game_version("v0.4.4", save_data["game version"]) == 1?100:1; //x100 if its from before quality rework
            try{
                if(key === "weapon") {
                    const {quality, equip_slot} = save_data.character.equipment[key];
                    let components;
                    if(save_data.character.equipment[key].components) {
                        components = save_data.character.equipment[key].components
                    } else {
                        const {head, handle} = save_data.character.equipment[key];
                        components = {head, handle};
                    }

                    if(!item_templates[components.head]){
                        console.warn(`Skipped item: weapon head component "${components.head}" couldn't be found!`);
                    } else if(!item_templates[components.handle]) {
                        console.warn(`Skipped item: weapon handle component "${components.handle}" couldn't be found!`);
                    } else {
                        const item = getItem({components, quality:quality*quality_mult, equip_slot, item_type: "EQUIPPABLE"});
                        equip_item(item);
                    }
                } else if(key === "off-hand") {
                    const {quality, equip_slot} = save_data.character.equipment[key];
                    let components;
                    if(save_data.character.equipment[key].components) {
                        components = save_data.character.equipment[key].components
                    } else {
                        const {shield_base, handle} = save_data.character.equipment[key];
                        components = {shield_base, handle};
                    }

                    if(!item_templates[components.shield_base]){
                        console.warn(`Skipped item: shield base component "${components.shield_base}" couldn't be found!`);
                    } else if(!item_templates[components.handle]) {
                        console.warn(`Skipped item: shield handle "${components.handle}" couldn't be found!`);
                    } else {
                        const item = getItem({components, quality:quality*quality_mult, equip_slot, item_type: "EQUIPPABLE"});
                        equip_item(item);
                    }
                } else if(save_data.character.equipment[key].equip_slot === "artifact" || save_data.character.equipment[key].equip_slot === "arti'fact") {
                    const saved = save_data.character.equipment[key];
                    const template = item_templates[saved.id || saved.name];
                    if(template?.equip_slot === "artifact") {
                        equip_item(getItem({...template, quality:saved.quality || 100}));
                    } else {
                        equip_item(getItem({...saved, equip_slot:"artifact"}));
                    }
                } else if(save_data.character.equipment[key].tags?.tool) {
                    equip_item(getItem(save_data.character.equipment[key]));
                } else { //armor
                    
                    const {quality, equip_slot} = save_data.character.equipment[key];
                    
                    if(save_data.character.equipment[key].components && save_data.character.equipment[key].components.internal.includes(" [component]")) {
                        //compatibility for armors from before v0.4.3
                        const item = getItem({...item_templates[save_data.character.equipment[key].components.internal.replace(" [component]","")], quality:quality*quality_mult});
                        equip_item(item);
                    }
                    else if(save_data.character.equipment[key].components) {
                        let components = save_data.character.equipment[key].components;
                        if(!item_templates[components.internal]){
                            console.warn(`Skipped item: internal armor component "${components.internal}" couldn't be found!`);
                        } else if(components.external && !item_templates[components.external]) {
                            console.warn(`Skipped item: external armor component "${components.external}" couldn't be found!`);
                        } else {
                            const item = getItem({components, quality:quality*quality_mult, equip_slot, item_type: "EQUIPPABLE"});
                            equip_item(item);
                        }
                    } else {
                        const item = getItem({...item_templates[save_data.character.equipment[key].name], quality:quality*quality_mult});
                        equip_item(item);
                    }

                }
            } catch (error) {
                console.error(error);
            }
        }
    }); //equip proper items

    if(character.equipment.weapon === null) {
        equip_item(null);
    }

    const item_list = [];

    Object.keys(save_data.character.inventory).forEach(function(key){
        if(is_JSON(key)) {
            //case where this is False is left as compatibility for saves before v0.4.4
            let {id, components, quality} = JSON.parse(key);
            if(id && !quality) { 
                //id is just a key of item_templates
                //if it's present, item is "simple" (no components)
                //and if it has no quality, it's something non-equippable
                if(item_templates[id]) {
                    if(save_data.character.inventory[key].count >= 1) item_list.push({item: getItem(item_templates[id]), count: save_data.character.inventory[key].count});
                    else console.warn(`Illegal value of ${key} x ${save_data.character.inventory[key].count} in inventory, item was deleted`);
                } else {
                    console.warn(`Inventory item "${key}" from save on version "${save_data["game version"]} couldn't be found!`);
                    return;
                }
            } else if(components) {
                const {head, handle, shield_base, internal, external} = components;
                if(head) { //weapon
                    if(!item_templates[head]){
                        console.warn(`Skipped item: weapon head component "${head}" couldn't be found!`);
                        return;
                    } else if(!item_templates[handle]) {
                        console.warn(`Skipped item: weapon handle component "${handle}" couldn't be found!`);
                        return;
                    } else {
                        const item = getItem({components, quality, equip_slot: "weapon", item_type: "EQUIPPABLE"});
                        item_list.push({item, count: save_data.character.inventory[key].count});
                    }
                } else if(shield_base){ //shield
                    if(!item_templates[shield_base]){
                        console.warn(`Skipped item: shield base component "${shield_base}" couldn't be found!`);
                        return;
                    } else if(!item_templates[handle]) {
                        console.warn(`Skipped item: shield handle component "${handle}" couldn't be found!`);
                        return;
                    } else {
                        const item = getItem({components, quality, equip_slot: "off-hand", item_type: "EQUIPPABLE"});
                        item_list.push({item, count: save_data.character.inventory[key].count});
                    }
                } else if(internal) { //armor
                    if(!item_templates[internal]){
                        console.warn(`Skipped item: internal armor component "${internal}" couldn't be found!`);
                        return;
                    } else if(!item_templates[external]) {
                        console.warn(`Skipped item: external armor component "${external}" couldn't be found!`);
                        return;
                    } else {
                        let equip_slot = getArmorSlot(internal);
                        if(!equip_slot) {
                            return;
                        }
                        const item = getItem({components, quality, equip_slot, item_type: "EQUIPPABLE"});
                        item_list.push({item, count: save_data.character.inventory[key].count});
                    }
                } else {
                    console.error(`Intentory key "${key}" from save on version "${save_data["game version"]} seems to refer to non-existing item type!`);
                }
            } else if(quality) { //no comps but quality (clothing / artifact?)
                const item = getItem({...item_templates[id], quality});
                item_list.push({item, count: save_data.character.inventory[key].count});
            } else {
                console.error(`Intentory key "${key}" from save on version "${save_data["game version"]} is incorrect!`);
            }
            
        } else {
            if(Array.isArray(save_data.character.inventory[key])) { //is a list of unstackable items (equippables or books), needs to be added 1 by 1
                for(let i = 0; i < save_data.character.inventory[key].length; i++) {
                    try{
                        if(save_data.character.inventory[key][i].item_type === "EQUIPPABLE" )
                        {
                            if(save_data.character.inventory[key][i].equip_slot === "weapon") {
                                
                                const {quality, equip_slot} = save_data.character.inventory[key][i];
                                let components;
                                if(save_data.character.inventory[key][i].components) {
                                    components = save_data.character.inventory[key][i].components
                                } else {
                                    const {head, handle} = save_data.character.inventory[key][i];
                                    components = {head, handle};
                                }
    
                                if(!item_templates[components.head]){
                                    console.warn(`Skipped item: weapon head component "${components.head}" couldn't be found!`);
                                } else if(!item_templates[components.handle]) {
                                    console.warn(`Skipped item: weapon handle component "${components.handle}" couldn't be found!`);
                                } else {
                                    const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                    item_list.push({item, count: 1});
                                }
                            } else if(save_data.character.inventory[key][i].equip_slot === "off-hand") {
                                const {quality, equip_slot} = save_data.character.inventory[key][i];
                                let components;
                                if(save_data.character.inventory[key][i].components) {
                                    components = save_data.character.inventory[key][i].components
                                } else {
                                    const {shield_base, handle} = save_data.character.inventory[key][i];
                                    components = {shield_base, handle};
                                }
    
                                if(!item_templates[components.shield_base]){
                                    console.warn(`Skipped item: shield base component "${components.shield_base}" couldn't be found!`);
                                } else if(!item_templates[components.handle]) {
                                    console.warn(`Skipped item: shield handle "${components.handle}" couldn't be found!`);
                                } else {
                                    const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                    item_list.push({item, count: 1});
                                }
                            } else if(save_data.character.inventory[key][i].equip_slot === "artifact") {
                                item_list.push({item: getItem(save_data.character.inventory[key][i]), count: 1});
                            } else { //armor
                                const {quality, equip_slot} = save_data.character.inventory[key][i];
    
                                if(save_data.character.inventory[key][i].components && save_data.character.inventory[key][i].components.internal.includes(" [component]")) {
                                    //compatibility for armors from before v0.4.3
                                    const item = getItem({...item_templates[save_data.character.inventory[key][i].components.internal.replace(" [component]","")], quality: quality});
                                    item_list.push({item, count: 1});
                                }
                                else if(save_data.character.inventory[key][i].components) {
                                    let components = save_data.character.inventory[key][i].components;
                                    if(!item_templates[components.internal]){
                                        console.warn(`Skipped item: internal armor component "${components.internal}" couldn't be found!`);
                                    } else if(components.external && !item_templates[components.external]) {
                                        console.warn(`Skipped item: external armor component "${components.external}" couldn't be found!`);
                                    } else {
                                        const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                        item_list.push({item, count: 1});
                                    }
                                } else {
                                    const item = getItem({...item_templates[save_data.character.inventory[key][i].id], quality: quality*100});
                                    item_list.push({item, count: 1});
                                }
                            }
                        } else {
                            item_list.push({item: getItem({...item_templates[save_data.character.inventory[key][i].id], quality: save_data.character.inventory[key][i].quality*100}), count: 1});
                        }
                    } catch (error) {
                        console.error(error);
                    }
                }
            }
            else { //is stackable 
                if(item_templates[key]) {
                    item_list.push({item: getItem(item_templates[save_data.character.inventory[key].item.name]), count: save_data.character.inventory[key].count});
                } else {
                    console.warn(`Inventory item "${key}" from save on version "${save_data["game version"]}" couldn't be found!`);
                    return;
                }
            }
        }
    }); //add all loaded items to list
    add_to_character_inventory(item_list); // and then to inventory

    Object.keys(save_data.dialogues).forEach(function(dialogue) {
        if(dialogues[dialogue]) {
            dialogues[dialogue].is_unlocked = save_data.dialogues[dialogue].is_unlocked;
            dialogues[dialogue].is_finished = save_data.dialogues[dialogue].is_finished;
        } else {
            console.warn(`Dialogue "${dialogue}" couldn't be found!`);
            return;
        }
        if(save_data.dialogues[dialogue].textlines) {  
            Object.keys(save_data.dialogues[dialogue].textlines).forEach(function(textline){
                if(dialogues[dialogue].textlines[textline]) {
                    dialogues[dialogue].textlines[textline].is_unlocked = save_data.dialogues[dialogue].textlines[textline].is_unlocked;
                    dialogues[dialogue].textlines[textline].is_finished = save_data.dialogues[dialogue].textlines[textline].is_finished;
                } else {
                    console.warn(`Textline "${textline}" in dialogue "${dialogue}" couldn't be found!`);
                    return;
                }
            }); 
        }
    }); //load for dialogues and their textlines their unlocked/finished status


    

    Object.keys(save_data.locations).forEach(function(key) {
        if(locations[key]) {
            if(save_data.locations[key].is_unlocked) {
                locations[key].is_unlocked = true;
            }
            if(save_data.locations[key].is_finished) {
                locations[key].is_finished = true;
            }
            if("parent_location" in locations[key]) { // if combat zone
                locations[key].enemy_groups_killed = save_data.locations[key].enemy_groups_killed || 0;   
            }

            //unlock activities
            if(save_data.locations[key].unlocked_activities) {
                for(let i = 0; i < save_data.locations[key].unlocked_activities.length; i++) {
                    if(!locations[key].activities[save_data.locations[key].unlocked_activities[i]]) {
                        continue;
                    }
                    if(save_data.locations[key].unlocked_activities[i] === "plowing the fields") {
                        locations[key].activities["fieldwork"].is_unlocked = true;
                    } else {
                        locations[key].activities[save_data.locations[key].unlocked_activities[i]].is_unlocked = true;
                    }
                }
            }
        } else {
            console.warn(`Location "${key}" couldn't be found!`);
            return;
        }
    }); //load for locations their unlocked status and their killcounts


    Object.keys(save_data.traders).forEach(function(trader) { 
        let trader_item_list = [];
        if(traders[trader]){

            //set as unlocked (it must have been unlocked to be saved, so no need to check the actual value)
            traders[trader].is_unlocked = true;

            if(save_data.traders[trader].inventory) {
                Object.keys(save_data.traders[trader].inventory).forEach(function(key){
                    if(is_JSON(key)) {
                        //case where this is False is left as compatibility for saves before v0.4.4
                        let {id, components, quality} = JSON.parse(key);
                        if(id && !quality) { 
                            //id is just a key of item_templates
                            //if it's present, item is "simple" (no components)
                            //and if it has no quality, it's something non-equippable
                            if(item_templates[id]) {
                                if(save_data.traders[trader].inventory[key] == undefined){
                                     console.warn(`undefined of ${id} in traders , item was deleted`);
                                }
                                else{
                                    if(save_data.traders[trader].inventory[key].count >= 1) trader_item_list.push({item: getItem(item_templates[id]), count: save_data.traders[trader].inventory[key].count});
                                    else console.warn(`Illegal value of ${id} x ${save_data.traders[trader].inventory[key].count} in traders , item was deleted`);
                                }
                            } else {
                                console.warn(`Inventory item "${key}" from save on version "${save_data["game version"]} couldn't be found!`);
                                return;
                            }
                        } else if(components) {
                            const {head, handle, shield_base, internal, external} = components;
                            if(head) { //weapon
                                if(!item_templates[head]){
                                    console.warn(`Skipped item: weapon head component "${head}" couldn't be found!`);
                                    return;
                                } else if(!item_templates[handle]) {
                                    console.warn(`Skipped item: weapon handle component "${handle}" couldn't be found!`);
                                    return;
                                } else {
                                    const item = getItem({components, quality, equip_slot: "weapon", item_type: "EQUIPPABLE"});
                                    trader_item_list.push({item, count: 1});
                                }
                            } else if(shield_base){ //shield
                                if(!item_templates[shield_base]){
                                    console.warn(`Skipped item: shield base component "${shield_base}" couldn't be found!`);
                                    return;
                                } else if(!item_templates[handle]) {
                                    console.warn(`Skipped item: shield handle component "${handle}" couldn't be found!`);
                                    return;
                                } else {
                                    const item = getItem({components, quality, equip_slot: "off-hand", item_type: "EQUIPPABLE"});
                                    trader_item_list.push({item, count: 1});
                                }
                            } else if(internal) { //armor
                                if(!item_templates[internal]){
                                    console.warn(`Skipped item: internal armor component "${internal}" couldn't be found!`);
                                    return;
                                } else if(!item_templates[external]) {
                                    console.warn(`Skipped item: external armor component "${external}" couldn't be found!`);
                                    return;
                                } else {
                                    let equip_slot = getArmorSlot(internal);
                                    if(!equip_slot) {
                                        return;
                                    }
                                    const item = getItem({components, quality, equip_slot, item_type: "EQUIPPABLE"});
                                    trader_item_list.push({item, count: 1});
                                }
                            } else {
                                console.error(`Intentory key "${key}" from save on version "${save_data["game version"]} seems to refer to non-existing item type!`);
                            }
                        } else if(quality) { //no comps but quality (clothing / artifact?)
                            const item = getItem({...item_templates[id], quality});
                            trader_item_list.push({item, count: save_data.traders[trader].inventory[key].count});
                        } else {
                            console.error(`Intentory key "${key}" from save on version "${save_data["game version"]} is incorrect!`);
                        }
                        
                    } else {
                        if(Array.isArray(save_data.traders[trader].inventory[key])) { //is a list of unstackable (equippable or book) item, needs to be added 1 by 1
                            for(let i = 0; i < save_data.traders[trader].inventory[key].length; i++) {
                                try{
                                    if(save_data.traders[trader].inventory[key][i].item_type === "EQUIPPABLE"){
                                        if(save_data.traders[trader].inventory[key][i].equip_slot === "weapon") {
                                            const {quality, equip_slot} = save_data.traders[trader].inventory[key][i];
                                            let components;
                                            if(save_data.traders[trader].inventory[key][i].components) {
                                                components = save_data.traders[trader].inventory[key][i].components
                                            } else {
                                                const {head, handle} = save_data.traders[trader].inventory[key][i];
                                                components = {head, handle};
                                            }
    
                                            if(!item_templates[components.head]){
                                                console.warn(`Skipped item: weapon head component "${components.head}" couldn't be found!`);
                                            } else if(!item_templates[components.handle]) {
                                                console.warn(`Skipped item: weapon handle component "${components.handle}" couldn't be found!`);
                                            } else {
                                                const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                                trader_item_list.push({item, count: 1});
                                            }
                                        } else if(save_data.traders[trader].inventory[key][i].equip_slot === "off-hand") {
                                            
                                            const {quality, equip_slot} = save_data.traders[trader].inventory[key][i];
                                            let components;
                                            if(save_data.traders[trader].inventory[key][i].components) {
                                                components = save_data.traders[trader].inventory[key][i].components
                                            } else {
                                                const {shield_base, handle} = save_data.traders[trader].inventory[key][i];
                                                components = {shield_base, handle};
                                            }
    
                                            if(!item_templates[components.shield_base]){
                                                console.warn(`Skipped item: shield base component "${components.shield_base}" couldn't be found!`);
                                            } else if(!item_templates[components.handle]) {
                                                console.warn(`Skipped item: shield handle "${components.handle}" couldn't be found!`);
                                            } else {
                                                const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                                trader_item_list.push({item, count: 1});
                                            }
                                        } else { //armor
    
                                            const {quality, equip_slot} = save_data.traders[trader].inventory[key][i];
                                            if(save_data.traders[trader].inventory[key][i].components && save_data.traders[trader].inventory[key][i].components.internal.includes(" [component]")) {
                                                //compatibility for armors from before v0.4.3
                                                const item = getItem({...item_templates[save_data.traders[trader].inventory[key][i].components.internal.replace(" [component]","")], quality: quality*100});
                                                trader_item_list.push({item, count: 1});
                                            } else if(save_data.traders[trader].inventory[key][i].components) {
                                                let components = save_data.traders[trader].inventory[key][i].components;
                                                if(!item_templates[components.internal]){
                                                    console.warn(`Skipped item: internal armor component "${components.internal}" couldn't be found!`);
                                                } else if(components.external && !item_templates[components.external]) {
                                                    console.warn(`Skipped item: external armor component "${components.external}" couldn't be found!`);
                                                } else {
                                                    const item = getItem({components, quality: quality*100, equip_slot, item_type: "EQUIPPABLE"});
                                                    trader_item_list.push({item, count: 1});
                                                }
                                            } else {
                                                const item = getItem({...item_templates[save_data.traders[trader].inventory[key][i].name], quality: quality*100});
                                                trader_item_list.push({item, count: 1});
                                            }
                                        }
                                    } else {
                                        console.warn(`Skipped item, no such item type as "${0}" could be found`)
                                    }
                                } catch (error) {
                                    console.error(error);
                                }
                            }
                        }
                        else {
                            save_data.traders[trader].inventory[key].item.value = item_templates[key].value;
                            if(item_templates[key].item_type === "EQUIPPABLE") {
                                save_data.traders[trader].inventory[key].item.equip_effect = item_templates[key].equip_effect;
                            } else if(item_templates[key].item_type === "USABLE") {
                                save_data.traders[trader].inventory[key].item.use_effect = item_templates[key].use_effect;
                            }
                            trader_item_list.push({item: getItem(item_templates[save_data.traders[trader].inventory[key].item.name]), count: save_data.traders[trader].inventory[key].count});
                        }
                    }
                });
                
            }
			// Restore trader state
			traders[trader].inventory = {};
			traders[trader].last_refresh =
				save_data.traders[trader].last_refresh ?? -1;

			if (save_data.traders[trader].inventory) {
				// Save contains an actual trader inventory, restore it directly.
				add_to_trader_inventory(trader, trader_item_list);
			} else {
				// Inventory was intentionally not saved because this trader
				// was due for refresh.
				traders[trader].refresh();
			}
        }
        else {
            console.warn(`Trader "${trader} couldn't be found!`);
            return;
        }
    }); //load trader inventories

    Object.keys(save_data.activities).forEach(function(activity) {
        if(activities[activity]) {
            activities[activity].is_unlocked = save_data.activities[activity].is_unlocked || false;
        } else if(activity === "plowing the fields") {
            activities["fieldwork"].is_unlocked = save_data.activities[activity].is_unlocked || false;
        } else {
            console.warn(`Activity "${activity}" couldn't be found!`);
        }
    });

    setLootSoldCount(save_data.loot_sold_count || {});

    //load active effects if save is not from before their rework
    if(compare_game_version(save_data["game version"], "v0.4.4") >= 0){
        Object.keys(save_data.active_effects).forEach(function(effect) {
            active_effects[effect] = save_data.active_effects[effect];
        });
    }
    
    if(save_data.character.hp_to_full == null || save_data.character.hp_to_full >= character.stats.full.max_health) {
        character.stats.full.health = 1;
    } else {
        character.stats.full.health = character.stats.full.max_health - save_data.character.hp_to_full;
    }
    //if missing hp is null (save got corrupted) or its more than max_health, set health to minimum allowed (which is 1)
    //otherwise just do simple substraction
    //then same with s.t.a.m.i.n.a below

    // if(character.stats.flat.gems.attack_power >= 1939.88e8 || character.stats.flat.gems.defense >= 1939.88e8 || character.stats.flat.gems.agility >= 1939.88e8 || character.stats.flat.gems.max_health >= 38.7978e12){
    //     character.stats.flat.gems.attack_power = character.stats.flat.gems.defense = character.stats.flat.gems.agility = character.stats.flat.gems.max_health = 0;
        
    //     log_message("[纱雪]宝石的力量超越了极限……触发了【大坍缩】！","sayuki");
    //     log_message("你已获取1无限点，请移步AntiNeko Dimensions 领取。","sayuki");
    //     log_message("宝石提供的所有属性已经清空！","sayuki");
    // }


    character.stats.add_active_effect_bonus();
    character.stats.add_gem_bonus();

    update_character_stats();
    update_displayed_character_inventory();

    update_displayed_health();
    //load current health
    
    update_displayed_effects();
    if(save_data["enemy_killcount"]) {
        
        add_bestiary_lines(11);
        Object.keys(save_data["enemy_killcount"]).forEach(enemy_name => {
            enemy_killcount[enemy_name] = save_data["enemy_killcount"][enemy_name];
            create_new_bestiary_entry(enemy_name);
            add_bestiary_zones(enemy_name);

        });
    }


    Object.keys(save_data.locations).forEach(level_name => {
        if(save_data.locations[level_name].enemy_groups_killed >= 2)
        {
            document.getElementById("levelary_box_div").style.display = "none";
            create_new_levelary_entry(level_name);
        } 
    });

	// ★ 新增：恢复配方解锁状态
	if(save_data["recipe_unlocks"]) {
		Object.keys(save_data["recipe_unlocks"]).forEach(recipe_id => {
			let found = false;
			// 遍历寻找对应的配方并解锁
			Object.keys(recipes).forEach(category => {
				Object.keys(recipes[category]).forEach(subcategory => {
					if(recipes[category][subcategory][recipe_id]) {
						recipes[category][subcategory][recipe_id].is_unlocked = true;
						found = true;
					}
				});
			});
		});
	}

	// 重新渲染配方界面
    create_displayed_crafting_recipes();
    // 老档补：栖息地已开但兽群图还锁着（要在切换地点之前修，列表才会重绘）
    repair_habitat_unlock();
    ensure_blackwater_entrance();
    repair_train_defense_routes();
    repair_observatory_unlocks();
    repair_echo_unlocks();
    repair_lostname_unlocks();
    change_location(save_data["current location"]);

    //set activity if any saved
    if(save_data.current_activity) {
        //search for it in location from save_data
        const activity_id = save_data.current_activity.activity_id;
        if(typeof activity_id !== "undefined" && current_location.activities[activity_id] && activities[activity_id]) {
            
            start_activity(activity_id);
            if(activities[activity_id].type === "JOB") {
                current_activity.working_time = save_data.current_activity.working_time;
                current_activity.earnings = save_data.current_activity.earnings * ((is_from_before_eco_rework == 1)*10 || 1);
                document.getElementById("action_end_earnings").innerHTML = `(earnings: ${format_money(current_activity.earnings)})`;
            }

            current_activity.gathering_time = save_data.current_activity.gathering_time;
            current_activity.done_actions = save_data.current_activity.done_actions;
            
        } else {
            console.warn("Couldn't find saved activity! It might have been removed");
        }
    }

    if(save_data.is_sleeping) {
        start_sleeping();
    }
    if(save_data.is_reading) {
        start_reading(save_data.is_reading);
    }
	
	// 如果读档时发现既在活动又在读书，强制以读书为准，重置活动面板
    if(current_activity && is_reading) {
        end_activity();
        start_reading(save_data.is_reading);
    }
	
    repair_bloodline_unlocks();
    repair_return_shadow_unlocks();
    repair_observatory_unlocks();
    update_quests();
	// 技能进化：按存档里的加点重算属性桶
	skill_evo_recalc();
	// 老档补解锁：领过戒指但当时还没有【地精火车站】
	repair_train_unlock();
	// 契约灵宠的常驻加成
	apply_pet_bonus();
	// 老档补：栖息地已开但兽群图还锁着
	repair_habitat_unlock();
	const farm_cb = document.getElementById("options_farm_auto");
	if(farm_cb) farm_cb.checked = !!(save_data.inf_combat && save_data.inf_combat.FARM && save_data.inf_combat.FARM.auto);

    update_displayed_time();
} //core function for loading

/**
 * called from index.html
 * loads game from file by resetting everything that needs to be reset and then calling main loading method with same parameter
 * @param {String} save_string 
 */
function load_from_file(save_string) {
    try{
        if(is_on_dev()) {
            localStorage.setItem(dev_save_key, decodeURIComponent(atob(save_string)));
        } else {
            localStorage.setItem(save_key, decodeURIComponent(atob(save_string)));
        }        
        window.location.reload(true);  // 强制从服务器重新获取，忽略缓存
    } catch (error) {
        console.error("Something went wrong on preparing to load from file!");
        console.error(error);
    }
} //called on loading from file, clears everything

/**
 * loads the game from localStorage
 * it's called when page is refreshed, so there's no need for it to reset anything
 */
function load_from_localstorage() {
    try{
        
        if(is_on_dev()) {
            if(localStorage.getItem(dev_save_key)){
                load(JSON.parse(localStorage.getItem(dev_save_key)));
                log_message("Loaded dev save. If you want to use save from live version, import it through options panel or manually");
            } else {
                load(JSON.parse(localStorage.getItem(save_key)));
                log_message("Dev save was not found. Loaded live version save.");
            }
        } else {
            load(JSON.parse(localStorage.getItem(save_key)));
        }
    } catch(error) {
        console.error("Something went wrong on loading from localStorage!");
        console.error(error);
        
        console.error("❌ ERROR loading from localStorage!");
        console.error("Error details:", error);
        
        // 获取更详细的存储信息
        console.error("Storage keys:", Object.keys(localStorage));
        
        // 记录存储大小
        let totalSize = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            totalSize += key.length + value.length;
        }
        console.error(`Total localStorage size: ~${Math.round(totalSize / 1024)}KB`);
        
        // 用户友好的错误信息
        const errorMsg = `Failed to load save data: ${error.message || 'Unknown error'}`;
        log_message(errorMsg, "error");
        
        //尝试恢复
        console.warn("Attempting to load empty state...");
        // window.location.reload();
        // load_from_localstorage();
    }
}

function load_backup() {
    try{
        if(is_on_dev()) {
            if(localStorage.getItem(dev_backup_key)){
                localStorage.setItem(dev_save_key, localStorage.getItem(dev_backup_key));
                window.location.reload(true);  // 强制从服务器重新获取，忽略缓存
            } else {
                console.log("Can't load backup as there is none yet.");
                log_message("Can't load backup as there is none yet.");
            }
        } else {
            if(localStorage.getItem(backup_key)){
                localStorage.setItem(save_key, localStorage.getItem(backup_key));
                window.location.reload(true);  // 强制从服务器重新获取，忽略缓存
            } else {
                console.log("Can't load backup as there is none yet.")
                log_message("Can't load backup as there is none yet.");
            }
        }
        
    } catch(error) {
        console.error("Something went wrong on loading from localStorage[BACKUP]!");
        console.error(error);
    }
}

function load_other_release_save() {
    try{
        if(is_on_dev()) {
            if(localStorage.getItem(save_key)){
                localStorage.setItem(dev_save_key, localStorage.getItem(save_key));
                window.location.reload(true);  // 强制从服务器重新获取，忽略缓存
            } else {
                console.log("There are no saves on the other release.")
                log_message("There are no saves on the other release.");
            }
        } else {
            if(localStorage.getItem(dev_save_key)){
                localStorage.setItem(save_key, localStorage.getItem(dev_save_key));
                window.location.reload(true);  // 强制从服务器重新获取，忽略缓存
            } else {
                console.log("There are no saves on the other release.");
                log_message("There are no saves on the other release.");
            }
        }
    } catch(error) {
        console.error("Something went wrong on loading from localStorage[REALESE]!");
        console.error(error);
    }
}

//update game time
function get_time_passed(){

    let time_passed = 6;
    if((character.xp.current_level>=19)) time_passed = 48;
    if((character.xp.current_level>=29)) time_passed = 288;
    if(is_sleeping){
        time_passed *= 5;
        if(skills["Sleeping"].current_level >= 50){
            time_passed *= 2;
        }
    }
    if(current_location?.name.includes("水牢")) time_passed /= 3;
    time_passed = Math.ceil(time_passed);
    return time_passed;
}

function update_timer() {
    let D_C = current_game_time.day_count;
    current_game_time.go_up(get_time_passed());
    update_character_stats(); //done every second, mostly because of daynight cycle; gotta optimize it at some point
    if(global_flags['is_family_enabled']) update_displayed_family();
    update_displayed_time();
    //update_family_daily();
    if(D_C != current_game_time.day_count){
        
        inf_combat.B3 = inf_combat.B3 || 0;
        if(inf_combat.B3 > 0.01){
            let B3_after = inf_combat.B3 * 0.99 - 1;
            B3_after = Math.max(B3_after,0) 
            log_message(`新的一天开始了！原能辐射浓度略有下降。`,"gather_loot")
            log_message(`沼泽辐射扩散: ${format_number(inf_combat.B3)} % -> ${format_number(B3_after)} % `,"gather_loot")
            inf_combat.B3 = B3_after;
        }
        if(global_flags['is_family_enabled']) update_family_daily();
    }
    
}
let MouseDown = false;
    let mousePos = { clientX: 0, clientY: 0 };   // 全局保存最新鼠标位置
function setupMouseControl() {
    document.addEventListener('pointerdown', () => {
        MouseDown = true;
    });

    document.addEventListener('pointerup', () => {
        MouseDown = false;
    });

    document.addEventListener('pointercancel', () => {
        MouseDown = false;
    });

    document.addEventListener('pointerleave', () => {
        MouseDown = false;
    });
    window.addEventListener('blur', () => {
        MouseDown = false;
    });

// 这个监听器非常轻，只负责更新坐标
    document.addEventListener('mousemove', (e) => {
    mousePos.clientX = e.clientX;
    mousePos.clientY = e.clientY;
}, { passive: true });   // passive: true 性能更好
}
setupMouseControl();

const action_div = document.getElementById("location_actions_div");
const fish_div = document.getElementById("fish_div");
const fish_progress_bar = document.getElementById("fish_progress_bar");
const fish_game_div = document.getElementById("fish_game_div");
const fish_rod_div = document.getElementById("fish_rod_div");
let fish_v = 0,fish_x = 100;
let rod_v = 0,rod_x = 100;
let bar_health = 25;
let rod_length = 40;
let fishs = {1:{name:"湖鲤鱼",str:40},2:{name:"青花鱼",str:100},3:{name:"冰柱鱼",str:180}}
function update_displayed_fish()
{
    fish_progress_bar.style.height = bar_health.toFixed(0) + "%";
    fish_progress_bar.style.top = (100-bar_health).toFixed(0) + "%";
    fish_progress_bar.style.background = `rgb(${Math.min((100 - bar_health)*5.1,255)},${Math.min((bar_health)*5.1,255)},0)`

    fish_game_div.style.bottom = fish_x + "px";
    fish_rod_div.style.bottom = rod_x + "px";
}



function start_fishing_minigame()
{
    fish_div.style.display ="inherit";
    action_div.style.display = "none";
    let FishRNG = (get_total_skill_level("Fishing") * 0.2) * Math.random();
    let cur_fish = fishs[1];
    if(FishRNG > 0.5) cur_fish = fishs[2];
    if(FishRNG > 1.8) cur_fish = fishs[3];
    bar_health = 25;
    rod_length = 40 + get_total_skill_level("Fishing") * 4;
    fish_rod_div.style.height = rod_length + "px";
    fish_v = 0,fish_x = 40;
    rod_v = 0,rod_x = 30;
    let movinginterval = Math.round(3000 / cur_fish.str);
    let remaininterval = 1;
    let frametime = 0.03;


    //游戏初始化
    const fishId = setInterval(() => {
        
        if(fish_x + 12 < rod_x + rod_length && rod_x < fish_x + 12) bar_health += 0.4;//鱼，上钩
        else bar_health -= 0.3;//鱼，脱钩
        remaininterval -= 1;
        if(remaininterval <= 0){
            remaininterval = movinginterval;
            fish_v += (Math.random()*2-0.9)*cur_fish.str;
        }//鱼，扑腾
        fish_x += fish_v * frametime;//鱼，移动
        fish_v -= 3 * frametime;//感受到了重力
        if((fish_x <= 0 && fish_v < 0)||(fish_x >= 290 && fish_v > 0)){
            fish_v = fish_v * -0.7;
        }//鱼，反弹
        fish_v = fish_v * 0.99;//鱼，受阻。

        if(MouseDown) rod_v += 250 * frametime;
        else rod_v -= 120 * frametime;
        rod_x += rod_v * frametime;
        rod_v *= 0.99;
        //条，移动
        if((rod_x + rod_length >= 318 && rod_v > 0)){
            rod_v = rod_v * -0.4;
            rod_x = 318 - rod_length;
        }//条，反弹(上)
        if((rod_x <= 0 && rod_v < 0)){
            rod_v = rod_v * -0.8;
            rod_x = 0;
        }//条，反弹(下)

        update_displayed_fish();
        if (bar_health >= 100) {
            log_message(cur_fish.name + " 上钩了！","enemy_defeated");
            action_div.style.display = "inherit";
            fish_div.style.display = "none";
            add_xp_to_skill({skill: skills["Fishing"], xp_to_add: cur_fish.str / 20});
            add_to_character_inventory([{item: item_templates[cur_fish.name], count: 1}]);
            clearInterval(fishId);
        }
        if (bar_health <= 0) {
            log_message(cur_fish.name + " 逃跑了！","enemy_enhanced");
            action_div.style.display = "inherit";
            fish_div.style.display = "none";
            clearInterval(fishId);
        }
        current_activity.gathering_time = 0;
        //不准继续！

    },frametime * 1000)
}//完整钓鱼小游戏




const fish_changed_div = document.getElementById("fish_changed_div");
const fish_progress_changed_bar = document.getElementById("fish_progress_changed_bar");
const fish_game_changed_div = document.getElementById("fish_game_changed_div");
const fish_rod_changed_div = document.getElementById("fish_rod_changed_div");
const fish_rod_2nd_div = document.getElementById("fish_rod_2nd_div");
let fish_vx = 0,fish_xx = 100;
let rod_vx = 0,rod_xx = 100;
let fish_vy = 0,fish_xy = 100;
let rod_vy = 0,rod_xy = 100;
let center_x,center_y,offset_x,offset_y;
let rod_diff = 0.750;//操控力度
let fishs_changed = {1:{name:"冰柱鱼",str:80},2:{name:"血莲鱼",str:120},3:{name:"冰柱鱼王",str:160}}
//bar_health rod_length保留
function update_displayed_fish_changed()
{
    fish_progress_changed_bar.style.height = bar_health.toFixed(0) + "%";
    fish_progress_changed_bar.style.top = (100-bar_health).toFixed(0) + "%";
    fish_progress_changed_bar.style.background = `rgb(${Math.min((100 - bar_health)*5.1,255)},${Math.min((bar_health)*5.1,255)},0)`

    fish_game_changed_div.style.bottom = fish_xx + "px";
    fish_rod_changed_div.style.bottom = rod_xx + "px";
    fish_game_changed_div.style.left = fish_xy + "px";
    fish_rod_changed_div.style.left = rod_xy + "px";
    fish_rod_2nd_div.style.bottom = rod_xx - rod_length * 0.3 + "px";
    fish_rod_2nd_div.style.left = rod_xy - rod_length * 0.3 + "px";
}


function start_fishing_minigame_changed()
{
    fish_changed_div.style.display ="inherit";
    action_div.style.display = "none";
    let FishRNG = (get_total_skill_level("Fishing") * 0.2) * Math.random();
    let cur_fish = fishs_changed[1];
    if(FishRNG > 2.5) cur_fish = fishs_changed[2];
    if(FishRNG > 4.0) cur_fish = fishs_changed[3];
    bar_health = 25;
    rod_length = 30 + get_total_skill_level("Fishing") * 3;
    fish_rod_changed_div.style.height = rod_length + "px";
    fish_rod_changed_div.style.width = rod_length + "px";
    fish_rod_2nd_div.style.height = rod_length * 1.6 + "px";
    fish_rod_2nd_div.style.width = rod_length * 1.6 + "px";
    fish_vx = 0,fish_xx = 40;
    rod_vx = 0,rod_xx = 30;
    fish_vy = 0,fish_xy = 40;
    rod_vy = 0,rod_xy = 30;
    rod_diff = Math.min(1.00,get_total_skill_level("Fishing") * 0.05);
    let movinginterval = Math.round(3000 / cur_fish.str);
    let remaininterval = 1;
    let frametime = 0.03;


    //游戏初始化
    const fishId = setInterval(() => {
        
        if((fish_xx + 12 < rod_xx + rod_length && rod_xx < fish_xx + 12) && (fish_xy + 12 < rod_xy + rod_length && rod_xy < fish_xy + 12)) bar_health += 0.4;//鱼，上钩
        else if((fish_xx + 12 < rod_xx + rod_length * 1.3 && rod_xx - rod_length * 0.3 < fish_xx + 12) && (fish_xy + 12 < rod_xy + rod_length * 1.3 && rod_xy - rod_length * 0.3 < fish_xy + 12)) bar_health += 0;//鱼，不动
        else bar_health -= 0.3;//鱼，脱钩
        remaininterval -= 1;
        if(remaininterval <= 0){
            remaininterval = movinginterval;
            fish_vx += (Math.random()*2-0.9)*cur_fish.str;
            fish_vy += (Math.random()*2-1)*cur_fish.str;
        }//鱼，扑腾(水平方向没有倾向)
        fish_xx += fish_vx * frametime;
        fish_xy += fish_vy * frametime;//鱼，移动
        fish_vx -= 60 * frametime;//感受到了重力
        if((fish_xx <= 0 && fish_vx < 0)||(fish_xx >= 290 && fish_vx > 0)){
            fish_vx = fish_vx * -0.7;
        }//鱼，反弹(X)
        if((fish_xy <= 0 && fish_vy < 0)||(fish_xy >= 290 && fish_vy > 0)){
            fish_vy = fish_vy * -0.9;
        }//鱼，反弹(Y)
        fish_vx = fish_vx * 0.99;
        fish_vy = fish_vy * 0.99;//鱼，受阻。

        if(MouseDown){
            center_x = rod_xx + rod_length / 2;
            center_y = rod_xy + rod_length / 2;
            offset_x = - mousePos.clientY - center_x + 731.5;
            offset_y = mousePos.clientX - center_y - 483.5;

            rod_vx += offset_x * rod_diff * frametime;
            rod_vy += offset_y * rod_diff * frametime;

            
        }
        rod_vx -= 60 * frametime;


        rod_xx += rod_vx * frametime;
        rod_xy += rod_vy * frametime;
        rod_vx *= 0.99,rod_vy *= 0.99;
        //条，移动
        if((rod_xx + rod_length >= 318 && rod_vx > 0)){
            rod_vx = rod_vx * -0.4;
            rod_xx = 318 - rod_length;
        }//条，反弹(上)
        if((rod_xx <= 0 && rod_vx < 0)){
            rod_vx = rod_vx * -0.8;
            rod_xx = 0;
        }//条，反弹(下)
        if((rod_xy + rod_length >= 318 && rod_vy > 0)){
            rod_vy = rod_vy * -0.9;
            rod_xy = 318 - rod_length;
        }//条，反弹(右)
        if((rod_xy <= 0 && rod_vy < 0)){
            rod_vy = rod_vy * -0.9;
            rod_xy = 0;
        }//条，反弹(左)
        //注意左右弹性系数0.9 上0.4下0.8

        update_displayed_fish_changed();
        if (bar_health >= 100) {
            log_message(cur_fish.name + " 上钩了！","enemy_defeated");
            action_div.style.display = "inherit";
            fish_changed_div.style.display = "none";
            add_xp_to_skill({skill: skills["Fishing"], xp_to_add: cur_fish.str / 5});//四倍经验
            add_to_character_inventory([{item: item_templates[cur_fish.name], count: 1}]);
            clearInterval(fishId);
        }
        if (bar_health <= 0) {
            log_message(cur_fish.name + " 逃跑了！","enemy_enhanced");
            action_div.style.display = "inherit";
            fish_changed_div.style.display = "none";
            clearInterval(fishId);
        }
        current_activity.gathering_time = 0;
        //不准继续！

    },frametime * 1000)
}//完整钓鱼小游戏·改


function grass_add(a, b) {
    inf_combat.GR.grass.add([a, b]);  
}
function grass_remove(a, b) {
    for (const pair of inf_combat.GR.grass) {
        if (pair[0] === a && pair[1] === b) {
            inf_combat.GR.grass.delete(pair);
            return true;
        }
    }
    return false;
}
function grass_check(cursorX,cursorY) {
    for (const [a, b] of inf_combat.GR.grass) {
        if(((cursorX-a)**2+(cursorY-b)**2)**0.5 < 20 + skills["GrassCutting"].current_level * 2)
        {
            grass_remove(a,b);
            add_to_character_inventory([{ "item": getItem(item_templates["绝音蕨"]), "count": 1 }]);
            let light_chance = Math.floor(inf_combat.GR.eff_lvl ** 0.7 * 500);//
            let light_rnd = Math.floor(Math.random() * 1e6);
            if(light_rnd <= light_chance){
                log_message(`收割检定:1d1000000=${light_rnd}/${light_chance} `,"combat_loot");
                log_message(`成功!已获取【噬芒兰】*1.`,"combat_loot");
                add_to_character_inventory([{ "item": getItem(item_templates["噬芒兰"]), "count": 1 }]);
            }
            //nf_combat.GR.harvested += 1;
            add_xp_to_skill({skill: skills["GrassCutting"], xp_to_add: 1,should_info:true,use_bonus:true});
        }
    }
}
function grass_drew(callback) {
    for (const [a, b] of tupleSet) {
        callback(a, b);
    }
}
const grass_div = document.getElementById("grass_div");
const grass_canvas = document.getElementById('grassCanvas');
const ctx = grass_canvas.getContext('2d');
let grass_able = true;
const GRASS_SIZE = 7;
function grass_clear() {
    inf_combat.GR.grass.clear();
}
function grass_init(){
    //主要内容：草的位置，草的总数，当前收割半径等
    inf_combat.GR = {}
    inf_combat.GR.grass = new Set();
    inf_combat.GR.radius = 20;
    inf_combat.GR.grass_amount = 0;
    inf_combat.GR.grass_cap = 100;
    inf_combat.GR.eff_lvl = 0;
    inf_combat.GR.harvested = 0;//已弃用
}
function redraw_grass(){
    ctx.clearRect(0, 0, grass_canvas.width, grass_canvas.height);
    
    ctx.fillStyle = '#0f0';
    ctx.strokeStyle = '#464';
    ctx.lineWidth = 2;
    
    for (const [x, y] of inf_combat.GR.grass) {
        ctx.beginPath();
        ctx.arc(x, y, GRASS_SIZE, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.5;
    
    offset_x =  mousePos.clientX - 435;
    offset_y = mousePos.clientY - 431;
    ctx.beginPath();
    ctx.arc(offset_x , offset_y, inf_combat.GR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    grass_check(offset_x,offset_y);
}
const grassfield_current = document.getElementById("grassfield_current");
const grassfield_cap = document.getElementById("grassfield_cap");
const grasstimer_current = document.getElementById("grasstimer_current");
const grasstimer_cap = document.getElementById("grasstimer_cap");
const grass_harvested = document.getElementById("grass_harvested");

let grass_spawn_cooldown = 1.00;
let grass_cur_cooldown = 0.00;
function update_displayed_grass(){
    
    redraw_grass();
    grassfield_current.innerText = inf_combat.GR.grass.size.toFixed(0);
    grassfield_cap.innerText = inf_combat.GR.grass_cap.toFixed(0);
    grasstimer_current.innerText = grass_cur_cooldown.toFixed(2);
    grasstimer_cap.innerText = grass_spawn_cooldown.toFixed(2);
    if((character.inventory[`{"id":"绝音蕨"}`]?.count) != undefined) grass_harvested.innerText = (character.inventory[`{"id":"绝音蕨"}`]?.count).toFixed(0);
    else grass_harvested.innerText = 0;
    //inf_combat.GR.harvested 弃用，直接读取物品栏
    //更新收割圆环形状
    //更新储存草量
    //主要内容：更新草场，更新收割圆环，更新目前储存的草
    
}
function start_grass_minigame(){

    grass_able = true;
    grass_div.style.display ="inherit";
    action_div.style.display = "none";
    let frametime = 0.04;
    if(inf_combat.GR == undefined) grass_init();
    if(inf_combat.GR.grass.size == undefined) grass_init();
    redraw_grass();
    grass_spawn_cooldown = 1.00;
    grass_cur_cooldown = 0.00;
    const GrassId = setInterval(() => {
        inf_combat.GR.eff_lvl = skills["GrassCutting"].current_level + ((character.equipment.sickle?.name == "死神之镰")?4:0);
        inf_combat.GR.radius = inf_combat.GR.eff_lvl * 1.5 + 15;
        grass_spawn_cooldown = 10.0 / (5 + inf_combat.GR.eff_lvl);
        inf_combat.GR.grass_cap = Math.floor((inf_combat.GR.eff_lvl + 1) ** 1.5 * 10);
        
        grass_cur_cooldown += frametime;
        if(grass_cur_cooldown > grass_spawn_cooldown){
            grass_cur_cooldown -= grass_spawn_cooldown;
            if(inf_combat.GR.grass.size < inf_combat.GR.grass_cap){
                let X_grass = Math.round(Math.random()*(384-2*GRASS_SIZE) + GRASS_SIZE);
                let Y_grass = Math.round(Math.random()*(320-2*GRASS_SIZE) + GRASS_SIZE);
                grass_add(X_grass,Y_grass);
            }
        }
        if (!grass_able) {
            action_div.style.display = "inherit";
            grass_div.style.display = "none";
            clearInterval(GrassId);
        }
        update_displayed_grass();
    },frametime * 1000);
}

function leave_grass()
{
    grass_able = false;
    
}
window.leave_grass = leave_grass;
//割草小游戏

let digging_able = true;
const dig_loots = [[0,60,15,2,"极冰骨髓"],[0.7,85,3,4,"灵蓝补给品"],[1.0,135,1,8,"焚血花王"],[1.199,360,1,960,"峰"]]
//[0]:RNG需要量,[1]:移动速度，[2]:一次获取量，[3]:回收速度/伸长的速度
//spec/fishmark_lootX.png，格式统一
let fish_cd = 1.00;
let fish_id = 0;
const digging_div = document.getElementById("digging_div");
const digging_field_div = document.getElementById("digging_field_div");
const digging_claw = document.getElementById("digging_claw");
const claw_line = document.getElementById("claw_line");
let fish_list = [];
let claw_op = 1;
let claw_angle = 0.00;//弧度制，75°~-75°
let claw_length = 0.00,claw_x = 200,claw_y = 0;
let claw_fish = -1;
let angle_time = 0.00;//记录上面那个生成函数的输入
function summon_fish(){
    fish_id += 1;
    let NewFish = {id:fish_id};
    let RNG_index =  Math.random() * Math.random() + skills["GroundDigging"].current_level * 0.01;//初始状态18%出二阶，最终状态50%一阶42%二阶8%三阶
    for(let f=0;f<=3;f+=1){
        if(RNG_index >= dig_loots[f][0]) NewFish.tier = f;
    }
    NewFish.vx = Math.random()>0.5?(1):(-1);//决定方向
    NewFish.px = NewFish.vx>0?-32:432;//从边界外40px处移来
    NewFish.vx *= dig_loots[NewFish.tier][1];//鱼速乘数
    NewFish.vx *= Math.random()*0.4+0.8;//随机生成
    NewFish.py = Math.random()*250 + 50;//0~320边界，16px半径->8~312.保险起见50~300可以生成。
    fish_list.push(NewFish);
    //console.log('编号为',NewFish.id,"的鱼已经被生成");
}
function update_displayed_digging_minigame(){
    let fish_display = ``;
    Object.keys(fish_list).forEach(skey => {
        let sfish = fish_list[skey];
        fish_display += `<div class="digging_fish" style="position: absolute;top:${sfish.py-16}px;left:${sfish.px-16}px"><img src='image/spec/fishmark_loot${sfish.tier}.png'></div>`
    })
    digging_claw.style.transform = 'rotate(' + (claw_angle * 360 / 6.283 + 45) + 'deg)';
    digging_claw.style.top = (91+claw_y) + 'px';
    digging_claw.style.left = claw_x + 'px';

    claw_line.style.transform = 'rotate(' + (claw_angle * 360 / 6.283 + 90) + 'deg)';
    claw_line.style.width = (claw_length + 4) + 'px';

    if(claw_fish != -1) fish_display += `<div class="digging_fish" style="position: absolute;top:${claw_y-16+40*Math.cos(claw_angle)}px;left:${claw_x-24-40*Math.sin(claw_angle)}px ;transform-origin:center;transform:rotate(${claw_angle*360/6.283-45}deg)"><img src='image/spec/fishmark_loot${claw_fish}.png'></div>`;//绘制被抓到的鱼

    digging_field_div.innerHTML = fish_display;
}
function start_digging_minigame(){
    
    digging_able = true;
    digging_div.style.display ="inherit";
    action_div.style.display = "none";
    let frametime = 0.01;
    let vf = 0;
    fish_cd = 1.00,fish_id = 0,fish_list = [];
    claw_angle = 0.00,angle_time = 0,claw_op = 1;//三角函数模式，每秒运行2pi(0.2+0.02*value)
    claw_length = 0.00,claw_x = 200,claw_y = 0;
    claw_fish = -1;
    const DiggingId = setInterval(() => {
        fish_cd -= frametime;
        if(fish_cd <= 0){
            fish_cd += 3 - skills["GroundDigging"].current_level * 0.1;
            summon_fish();
        }//生成鱼
        Object.keys(fish_list).forEach(sfish => {
            fish_list[sfish].px += fish_list[sfish].vx * frametime;

            if(fish_list[sfish].px>432&&fish_list[sfish].vx>0 || fish_list[sfish].px<-32&&fish_list[sfish].vx<0){
                
                //console.log('编号为',fish_list[sfish].id,"的鱼已经被销毁");
                delete fish_list[sfish];
                //销毁鱼
            }
        })
        //移动鱼
        if(claw_op == 1){
            angle_time += 6.283 * (0.2 + 0.02 * skills["GroundDigging"].current_level) * frametime;
            claw_angle = Math.sin(angle_time) * 3.14159 * 5 / 12;//±75° 
        }//待机/不断旋转
        if(claw_op == 3){
            let reco_nerf = claw_fish==-1?1:dig_loots[claw_fish][3];
            claw_length -= frametime * (character.stats.full.agility/1e8)**(2/3) * (1 + 0.1 * skills["GroundDigging"].current_level) / reco_nerf;
            //缩短爪子
            if(claw_length < 0 ){
                claw_length = 0;
                claw_op = 1;
                if(claw_fish != -1){
                    add_xp_to_skill({skill: skills["GroundDigging"], xp_to_add: (dig_loots[claw_fish][3]/2)**2,should_info:true,use_bonus:true});
                    add_to_character_inventory([{ "item": getItem(item_templates[dig_loots[claw_fish][4]]), "count": dig_loots[claw_fish][2] }]);
                    
                    log_message("钻探地层，发掘出了" + dig_loots[claw_fish][2] + " 个 " + dig_loots[claw_fish][4] + "！","enemy_defeated");
                }

                claw_fish = -1;
            }
            claw_y = claw_length * Math.cos(claw_angle);
            claw_x = claw_length * Math.sin(-claw_angle) + 200;
            
        }
        if(claw_op == 2){
            claw_length += frametime * (character.stats.full.agility/1e6)**0.4;
            //伸长爪子
            claw_y = claw_length * Math.cos(claw_angle);
            claw_x = claw_length * Math.sin(-claw_angle) + 200;
            if(claw_x >= 392 || claw_x <= 8|| claw_y >= 320) claw_op = 3;//反弹
            let caught_fish = -1;
            Object.keys(fish_list).forEach(skey => {
                let sfish = fish_list[skey];
                if(caught_fish == -1 && ((sfish.px - claw_x - Math.sin(-claw_angle) * 32)**2 + (sfish.py - claw_y - Math.cos(claw_angle) * 32)**2 < (16+0.5*skills["GroundDigging"].current_level)**2)){//距离判定(钳子中心点碰触)
                    caught_fish = sfish.tier;
                    delete fish_list[skey];//鱼被抓走了！
                }
            })
            if(caught_fish != -1){
                claw_fish = caught_fish;
                claw_op = 3;
                //抓到了！立刻折返
            }
        }
        vf += 1;
        if(vf % 4 == 0) update_displayed_digging_minigame();
        if (!digging_able) {
            action_div.style.display = "inherit";
            digging_div.style.display = "none";
            clearInterval(DiggingId);
        }
    },frametime * 1000);
}
function leave_digging()
{
    digging_able = false;
}
function claw_use()
{
    if(claw_op == 1) claw_op = 2;
}
window.leave_digging = leave_digging;
window.claw_use = claw_use;
//地层钻探小游戏

// ======================================================================
// 灵田种植小游戏
// ======================================================================

// 作物配置。time 单位秒（会被灵田等级的时间倍率修正）。
// count 是每次收获的数量范围 [min, max]。
const FARM_CROPS = [
    { name: "灵血草种子", time: 60,   crop: "灵血草", count: [2, 3], xp: 10,   unlock_level: 1 },
    { name: "木根须种子", time: 120,  crop: "木根须", count: [2, 3], xp: 20,   unlock_level: 1 },
    { name: "绝音蕨种子", time: 180,  crop: "绝音蕨", count: [1, 2], xp: 150,   unlock_level: 3 },
    { name: "噬芒兰种子", time: 210,  crop: "噬芒兰", count: [1, 1], xp: 160,  unlock_level: 3 },
    { name: "大力参种子", time: 180,  crop: "大力参", count: [1, 2], xp: 150,   unlock_level: 3 },
    { name: "虎骨藤种子", time: 210,  crop: "虎骨藤", count: [1, 2], xp: 160,  unlock_level: 3 },
    { name: "铁线草种子", time: 180,  crop: "铁线草", count: [1, 2], xp: 150,   unlock_level: 3 },
	{ name: "生命木树种", time: 240, crop: "生命木", count: [1, 3], xp: 600,  unlock_level: 5 },
	{ name: "常青藤种子", time: 240, crop: "常青藤", count: [1, 3], xp: 600,  unlock_level: 5 },
    { name: "沼泽蔓藤种子", time: 300, crop: "沼泽蔓藤", count: [2, 4], xp: 1200, unlock_level: 7 },
    { name: "毒腺草种子", time: 360, crop: "毒腺草", count: [1, 3], xp: 2200, unlock_level: 7 },
    { name: "荒古莲种子", time: 480, crop: "荒古莲", count: [1, 2], xp: 4000, unlock_level: 8 },
    // ★ v0.11 丹盟二层商铺的种子（二级考核后开放）
    { name: "凝元草种子", time: 300, crop: "凝元草", count: [1, 3], xp: 1500, unlock_level: 1 },
    { name: "雪参种子",   time: 420, crop: "雪参",   count: [1, 2], xp: 3000, unlock_level: 1 },];

// 升级到下一级的消耗。key 是当前等级。
const FARM_UPGRADES = {
    1:  { money: 1000,    crops: [["灵血草", 5]] },
    2:  { money: 2000,   crops: [["灵血草", 15], ["木根须", 10]] },
    3:  { money: 4000,  crops: [["木根须", 20], ["绝音蕨", 5]] },
    4:  { money: 8000, crops: [["绝音蕨", 15], ["噬芒兰", 3]] },
    5:  { money: 16000,     crops: [["噬芒兰", 10], ["生命木", 3]] },
    6:  { money: 32000,     crops: [["生命木", 20]] },
    7:  { money: 96000,     crops: [["沼泽蔓藤", 10], ["毒腺草", 5]] },
    8:  { money: 288000,    crops: [["毒腺草", 15], ["荒古莲", 3]] },
    9:  { money: 864000,    crops: [["荒古莲", 10]] },
    // ★ v0.11 10/11 级用丹盟二层的凝元草/雪参升级
    10: { money: 2592000,   crops: [["凝元草", 20], ["雪参", 10]] },
    11: { money: 7776000,   crops: [["凝元草", 40], ["雪参", 20]] },
};
const FARM_MAX_LEVEL = 12;

const farm_div = document.getElementById("farm_div");
let farm_ui_interval = null;

function farm_get_size(level) {
    // 初始 3x3，每 3 级增加 1 行 1 列
    return 3 + Math.floor((level - 1) / 3);
}
function farm_get_time_mult(level) {
    // 每级减少 5% 时间，最低 30%
    return Math.max(0.3, Math.pow(0.95, level - 1));
}

function farm_init() {
    if(!inf_combat.FARM) {
        inf_combat.FARM = { level: 1, plots: [], auto: false, no_seed_warned: false };
    }
    const size = farm_get_size(inf_combat.FARM.level);
    const total = size * size;
    if(!Array.isArray(inf_combat.FARM.plots) || inf_combat.FARM.plots.length !== total) {
        const old = Array.isArray(inf_combat.FARM.plots) ? inf_combat.FARM.plots : [];
        inf_combat.FARM.plots = new Array(total).fill(null);
        for(let i = 0; i < Math.min(old.length, total); i++) inf_combat.FARM.plots[i] = old[i];
    }
    if(typeof inf_combat.FARM.auto !== "boolean") inf_combat.FARM.auto = false;
    if(typeof inf_combat.FARM.no_seed_warned !== "boolean") inf_combat.FARM.no_seed_warned = false;
}

function start_farm_minigame() {
    farm_init();
    farm_div.style.display = "inherit";
    action_div.style.display = "none";
    // 同步 options 复选框状态
    const cb = document.getElementById("options_farm_auto");
    if(cb) cb.checked = !!inf_combat.FARM.auto;

    farm_refresh_seed_select();
    farm_render();
    if(farm_ui_interval) clearInterval(farm_ui_interval);
    farm_ui_interval = setInterval(farm_render, 500);
}

function leave_farm() {
    if(farm_ui_interval) {
        clearInterval(farm_ui_interval);
        farm_ui_interval = null;
    }
    farm_div.style.display = "none";
    action_div.style.display = "";
    reload_normal_location();
}

function farm_refresh_seed_select() {
    const sel = document.getElementById("farm_seed_select");
    if(!sel) return;
    const level = inf_combat.FARM.level;
    const oldVal = sel.value;
    sel.innerHTML = "";
    FARM_CROPS.forEach((crop, idx) => {
        // 等级达到 + 种子物品存在，才显示
        if(crop.unlock_level <= level && item_templates[crop.name]) {
            const opt = document.createElement("option");
            opt.value = idx;
            const have = character.inventory[item_templates[crop.name].getInventoryKey()]?.count || 0;
            opt.textContent = `${crop.name}（${crop.time}s, 持有 ${have}）`;
            sel.appendChild(opt);
        }
    });
    if(oldVal !== "" && Array.from(sel.options).some(o => o.value === oldVal)) {
        sel.value = oldVal;
    } else if(sel.options.length > 0) {
        sel.value = sel.options[0].value;
    }
}

function farm_render() {
    if(!inf_combat.FARM) return;
    const grid = document.getElementById("farm_grid");
    if(!grid) return;
    const size = farm_get_size(inf_combat.FARM.level);
    // ★ 田越大格子越小，6x6 也能塞进 411px 的面板里（配合 index.html 的 --farm_cell）
	// ===== 修改后 =====
    const cell = size >= 6 ? 36 : (size === 5 ? 42 : 48);
    grid.style.setProperty("--farm_cell", cell + "px");
    grid.style.gridTemplateColumns = `repeat(${size}, ${cell}px)`;
    grid.style.gap = "3px";
    grid.innerHTML = "";

    const now = Date.now();
    const mult = farm_get_time_mult(inf_combat.FARM.level);

    for(let i = 0; i < size * size; i++) {
        const plot = document.createElement("div");
        plot.className = "farm_plot";
        plot.dataset.plot_index = i;
        const state = inf_combat.FARM.plots[i];
        if(state) {
            const crop = FARM_CROPS[state.crop_index];
            if(now >= state.mature_at) {
                plot.classList.add("mature");
                plot.innerHTML = `<div class="farm_plot_label">${crop.name}<br>[成熟]</div>`;
            } else {
                const total = state.mature_at - state.planted_at;
                const pct = Math.max(0, Math.min(100, 100 * (now - state.planted_at) / total));
                const left = Math.ceil((state.mature_at - now) / 1000);
                plot.classList.add("seeded");
                plot.innerHTML = `<div class="farm_plot_label">${crop.name}<br>${left}s</div>
                    <div class="farm_progress" style="width:${pct}%"></div>`;
            }
			// 在 farm_render 的 for 循环里，空地块的显示可以改为：
			} else {
				plot.innerHTML = `<div class="farm_plot_label" style="color:#888;">空</div>`;
			}
        grid.appendChild(plot);
    }

    document.getElementById("farm_level").innerText = inf_combat.FARM.level;
    document.getElementById("farm_size_display").innerText = `${size} x ${size}`;
    document.getElementById("farm_time_mult").innerText = `${Math.round(mult * 100)}%`;

    farm_render_upgrade_info();
}

function farm_render_upgrade_info() {
    const el = document.getElementById("farm_upgrade_info_div");
    if(!el) return;
    const level = inf_combat.FARM.level;
    if(level >= FARM_MAX_LEVEL) {
        el.innerHTML = "<span style='color:gold'>灵田已达到最高等级</span>";
        return;
    }
    const up = FARM_UPGRADES[level];
    if(!up) {
        el.innerHTML = "<span style='color:red'>下一级升级数据未定义</span>";
        return;
    }
    let s = `升级到 Lv.${level + 1}: 花费 ${format_money(up.money)}`;
    for(const [crop, cnt] of up.crops) {
        s += ` + ${crop} x${cnt}`;
    }
    el.innerHTML = s;
}
function farm_sow_all(silent = false) {
    farm_init();

    const sel = document.getElementById("farm_seed_select");
    let start_idx = -1;
    if(sel && sel.value !== "") start_idx = Number(sel.value);
    if(start_idx < 0 || !FARM_CROPS[start_idx]) start_idx = 0;

    const now = Date.now();
    const grow_ms_mult = 1000 * farm_get_time_mult(inf_combat.FARM.level);

    // 本地模拟一份"种子的剩余量"，避免每播一株就改一次真实背包
    const seed_pool = {};    // seed_key -> 剩余数量
    for(let i = 0; i < FARM_CROPS.length; i++) {
        const c = FARM_CROPS[i];
        if(!item_templates[c.name]) continue;
        if(c.unlock_level > inf_combat.FARM.level) continue;
        const key = item_templates[c.name].getInventoryKey();
        if(seed_pool[key] === undefined) {
            seed_pool[key] = character.inventory[key]?.count || 0;
        }
    }

    const used_seeds = {};   // seed_key -> 本次消耗的数量
    let sown = 0;

    for(let plot_i = 0; plot_i < inf_combat.FARM.plots.length; plot_i++) {
        if(inf_combat.FARM.plots[plot_i]) continue;

        // 从 start_idx 开始循环查找第一个还有库存的种子
        let found_idx = -1;
        let found_key = null;
        for(let k = 0; k < FARM_CROPS.length; k++) {
            const i = (start_idx + k) % FARM_CROPS.length;
            const c = FARM_CROPS[i];
            if(!item_templates[c.name]) continue;
            if(c.unlock_level > inf_combat.FARM.level) continue;
            const key = item_templates[c.name].getInventoryKey();
            if((seed_pool[key] || 0) > 0) {
                found_idx = i;
                found_key = key;
                break;
            }
        }
        if(found_idx < 0) break; // 所有种子都用完了

        const crop = FARM_CROPS[found_idx];
        inf_combat.FARM.plots[plot_i] = {
            crop_index: found_idx,
            planted_at: now,
            mature_at: now + crop.time * grow_ms_mult,
        };
        seed_pool[found_key]--;
        used_seeds[found_key] = (used_seeds[found_key] || 0) + 1;
        sown++;

        // 下一次继续优先用同一种；如果刚好用完，下一次循环会自动往后找
        start_idx = found_idx;
    }

    if(sown > 0) {
        const removal = [];
        const parts = [];
        for(const key of Object.keys(used_seeds)) {
            const id = JSON.parse(key).id;
            removal.push({ item_key: key, item_count: used_seeds[key] });
            parts.push(`${id} x${used_seeds[key]}`);
        }
        remove_from_character_inventory(removal);
        log_message(`种植了 ${sown} 株作物（${parts.join("，")}）。`, "gather_loot");

        // 有种子可用，重置"无种子"一次性提示
        inf_combat.FARM.no_seed_warned = false;

        if(!silent) {
            farm_refresh_seed_select();
            farm_render();
        }
    } else {
        if(!silent) {
            log_message("没有种子或空地可以播种。", "enemy_enhanced");
        } else {
            // auto 模式：只在"有地、完全没种子"的情况下提示一次
            const has_empty_plot = inf_combat.FARM.plots.some(p => !p);
            if(has_empty_plot && !inf_combat.FARM.no_seed_warned) {
                log_message("[灵田] 所有种子已用完，自动播种已停止。请补充种子。", "enemy_enhanced");
                inf_combat.FARM.no_seed_warned = true;
            }
        }
    }
}

function farm_harvest_all(silent = false) {
    farm_init();
    const now = Date.now();
    const harvest_items = {};
    let total_xp = 0;
    let count = 0;
    for(let i = 0; i < inf_combat.FARM.plots.length; i++) {
        const state = inf_combat.FARM.plots[i];
        if(state && now >= state.mature_at) {
            const crop = FARM_CROPS[state.crop_index];
            const cnt = crop.count[0] + Math.floor(Math.random() * (crop.count[1] - crop.count[0] + 1));
            harvest_items[crop.crop] = (harvest_items[crop.crop] || 0) + cnt;
            total_xp += crop.xp;
            inf_combat.FARM.plots[i] = null;
            count++;
        }
    }
    if(count > 0) {
        for(const [id, cnt] of Object.entries(harvest_items)) {
            add_to_character_inventory([{ item: item_templates[id], count: cnt }]);
        }
        add_xp_to_skill({ skill: skills["Farming"], xp_to_add: total_xp });
        // ★ 无论 silent 与否都提示
        log_message(`收获了 ${count} 株作物，获得 ${total_xp} 点种植经验。`, "combat_loot");
        if(!silent) farm_render();
    } else if(!silent) {
        log_message("没有成熟的作物。", "enemy_enhanced");
    }
}

function farm_upgrade() {
    farm_init();
    const level = inf_combat.FARM.level;
    if(level >= FARM_MAX_LEVEL) {
        log_message("灵田已达最高等级。", "enemy_enhanced");
        return;
    }
    const up = FARM_UPGRADES[level];
    if(!up) {
        log_message("升级数据未定义。", "enemy_enhanced");
        return;
    }
    if(character.money < up.money) {
        log_message(`金钱不足！需要 ${format_money(up.money)}。`, "enemy_enhanced");
        return;
    }
    const need_check = [];
    for(const [crop, cnt] of up.crops) {
        const key = item_templates[crop].getInventoryKey();
        const have = character.inventory[key]?.count || 0;
        if(have < cnt) {
            log_message(`缺少 ${crop} x${cnt - have}，无法升级。`, "enemy_enhanced");
            return;
        }
        need_check.push([key, cnt]);
    }
    character.money -= up.money;
    update_displayed_money();
    for(const [key, cnt] of need_check) {
        remove_from_character_inventory([{ item_key: key, item_count: cnt }]);
    }
    inf_combat.FARM.level += 1;
    log_message(`灵田升级到 Lv.${inf_combat.FARM.level}！（区域 ${farm_get_size(inf_combat.FARM.level)}x${farm_get_size(inf_combat.FARM.level)}，时间倍率 ${Math.round(farm_get_time_mult(inf_combat.FARM.level)*100)}%）`, "location_unlocked");
    farm_init();
    farm_refresh_seed_select();
    farm_render();
}

// 后台自动模式：即使玩家不打开灵田界面，也会自动收获/播种
function farm_auto_tick() {
    if(!inf_combat || !inf_combat.FARM || !inf_combat.FARM.auto) return;
    farm_init();

    // silent=true 只跳过 UI 重绘，日志照常输出
    farm_harvest_all(true);
    farm_sow_all(true);

    // 玩家正好开着灵田界面，同步刷新
    if(farm_div && farm_div.style.display !== "none") {
        farm_refresh_seed_select();
        farm_render();
    }
}

window.leave_farm = leave_farm;
window.farm_sow_all = farm_sow_all;
window.farm_harvest_all = farm_harvest_all;
window.farm_upgrade = farm_upgrade;
window.option_farm_auto = option_farm_auto;
//种田结束


const reactor_div = document.getElementById("reactor_div");
let reactor_able = true;
function reactor_init()
{
    inf_combat.RT = {};
    inf_combat.RT.B1=0;
    inf_combat.RT.A7=0;
    inf_combat.RT.LD=0;
    inf_combat.RT.ER=1;
    inf_combat.RT.temp=20;
    inf_combat.RT.power=0;//类似中子
    inf_combat.RT.rad = 0;//累积辐射
}
const B1_num = document.getElementById("B1_core_num");
const A7_num = document.getElementById("A7_core_num");
const LD_num = document.getElementById("LD_core_num");
const ER_num = document.getElementById("ER_core_num");
const B1_bar = document.getElementById("reactor_B1_bar_current");
const A7_bar = document.getElementById("reactor_A7_bar_current");
const LD_bar = document.getElementById("reactor_LD_bar_current");
const ER_bar = document.getElementById("reactor_ER_bar_current");
const temp_num = document.getElementById("temp_num");
const temp_bar = document.getElementById("temp_bar_current");
const rad_num = document.getElementById("rad_num");
const rad_quality = document.getElementById("rad_quality");
const rad_bar = document.getElementById("rad_bar_current");
const evolve = document.getElementById("reactor_evolve");
const B1_diff = document.getElementById("B1_core_diff");
const A7_diff = document.getElementById("A7_core_diff");
const temp_diff = document.getElementById("temp_diff");
const rad_diff = document.getElementById("rad_diff");
function update_displayed_reactor()
{
    if(inf_combat.RT == undefined) reactor_init();
    if(inf_combat.RT.rad == undefined) reactor_init();
    B1_num.innerText = format_number(inf_combat.RT.B1);
    A7_num.innerText = format_number(inf_combat.RT.A7);
    LD_num.innerText = format_number(inf_combat.RT.LD);
    ER_num.innerText = format_number(inf_combat.RT.ER);
    B1_bar.style.width = (Math.log10(Math.min(inf_combat.RT.B1,9999)+1)*25).toString() +"%";
    A7_bar.style.width = (Math.log10(Math.min(inf_combat.RT.A7,9999)+1)*25).toString() +"%";
    LD_bar.style.width = (Math.log10(Math.min(inf_combat.RT.LD,9999)+1)*25).toString() +"%";
    ER_bar.style.width = (Math.log10(Math.min(inf_combat.RT.ER,9999)+1)*25).toString() +"%";
    temp_num.innerText = format_number(inf_combat.RT.temp);
    rad_num.innerText = format_number(inf_combat.RT.rad);
    rad_quality.innerText = format_number(Math.log(inf_combat.RT.rad + 1) * 15 + 100);
    temp_bar.style.width = (100-inf_combat.RT.temp/100).toString() +"%";
    rad_bar.style.width = (100-Math.log(Math.min(inf_combat.RT.rad,1202604)+1)*100/14).toString() +"%";

    evolve.style.display = global_flags["is_evolve_studied"]?"inline-block":"none";

    let frametime = 0.03;
    B1_diff.innerText = "消耗:" + format_number(Math.log10(inf_combat.RT.B1+1)*0.4*inf_combat.RT.power/8000) +"/s "+"临界度:"+format_number(Math.log10(inf_combat.RT.B1+1)*40) + "%";
    A7_diff.innerText = "消耗:" + format_number(Math.sqrt(inf_combat.RT.A7*inf_combat.RT.power)*0.4/20) + "/s";
    temp_diff.innerText = `(+${format_number(inf_combat.RT.power * 100 / inf_combat.RT.ER)}/s,-${format_number((inf_combat.RT.temp - ((inf_combat.RT.temp-20)*(1-(frametime/((100*inf_combat.RT.ER)**0.333)))+20))/frametime)}/s)`
    rad_diff.innerText = `(+${format_number(inf_combat.RT.power)}/s)`

    
}
function start_reactor_minigame()
{
    update_displayed_reactor()
    reactor_able = true;
    reactor_div.style.display ="inherit";
    action_div.style.display = "none";
    let frametime = 0.03;
    let power_d = 0;
    const ReactorId = setInterval(() => {
        power_d = inf_combat.RT.power;
        inf_combat.RT.power = 0;
        inf_combat.RT.rad += power_d * frametime;//辐照量+=中子通量
        //power不/frametime，而是裸数值。
        //计算增殖燃料：B1·能量核心
        if(inf_combat.RT.B1 > 1e-4)
        {
            inf_combat.RT.power += Math.log10(inf_combat.RT.B1+1)*0.4*power_d;
            inf_combat.RT.B1 -= Math.log10(inf_combat.RT.B1+1)*0.4*power_d*frametime / 8000;
            if(inf_combat.RT.B1 < 0) inf_combat.RT.B1 = 0;
        }//B1的热值是8000，根据储量决定线性系数
        //B1在316颗进入超临界。

        //计算普通燃料：A7·能量核心
        if(inf_combat.RT.A7 > 1e-4)
        {
            inf_combat.RT.power += Math.sqrt(inf_combat.RT.A7*power_d)*0.4;
            inf_combat.RT.A7 -= Math.sqrt(inf_combat.RT.A7*power_d)*0.4*frametime/20;
            if(inf_combat.RT.A7 < 0) inf_combat.RT.A7 = 0;
        }//A7的热值是20，稳态焚烧速度是每秒焚烧目前1/50的A7

        //计算中子源：雷电加护
        if(inf_combat.RT.LD > 1e-4)
        {
            inf_combat.RT.power += 0.001*inf_combat.RT.LD;
            inf_combat.RT.LD *= 1-0.001*frametime;
            if(inf_combat.RT.LD < 0) inf_combat.RT.LD = 0;
        }
        //雷电的热值只有1，以1/1000的速度释放中子

        inf_combat.RT.temp += inf_combat.RT.power * 100 * frametime / inf_combat.RT.ER;
        //灌满了凝胶，一管子温度也只能有100w辐照...
        inf_combat.RT.temp = (inf_combat.RT.temp-20)*(1-(frametime/((100*inf_combat.RT.ER)**0.333)))+20;
        //灌的越多冷却越慢。最多的时候需要100s来冷却到1/e.
        //即初始连续可容忍通量为100，最多凝胶为10000.

        if(inf_combat.RT.temp > 10000)
        {
            reactor_able = false;
            log_message("反应堆因温度过高熔毁了！！！","enemy_attacked_critically");
            active_effects["辐射"] = new ActiveEffect({...effect_templates["辐射"], duration:Math.round(100 * inf_combat.RT.ER ** 0.333)});
            update_displayed_effects();
            character.stats.add_active_effect_bonus();
            update_character_stats();
            reactor_init();
        }

        if (!reactor_able) {
            action_div.style.display = "inherit";
            reactor_div.style.display = "none";
            clearInterval(ReactorId);
        }
        update_displayed_reactor();
    },frametime * 1000)
        
}//反应堆小游戏

function reactor(item_id,count)
{
    if(inf_combat.RT == undefined) reactor_init();
    if(inf_combat.RT.power == undefined) reactor_init();
    let item_map = {1:"B1·能量核心",2:"A7·能量核心",3:"雷电加护",4:"高能凝胶"};
    //检查物品是否足够，扣除物品，如果不够就返回
    let key = "{\"id\":\""+item_map[item_id]+"\"}";
    if(character.inventory[key] != undefined)
    {
        if(character.inventory[key].count >= count)
        {
            remove_from_character_inventory([{ 
                item_key: key,           
                item_count: count,
            }]);
        }
        else return;
    }
    else return;
    let key_map = {1:"B1",2:"A7",3:"LD",4:"ER"};
    if(item_id==1) inf_combat.RT.B1 += count;
    if(item_id==2) inf_combat.RT.A7 += count;
    if(item_id==3) inf_combat.RT.LD += count;
    if(item_id==4){
        inf_combat.RT.ER += count;
        inf_combat.RT.temp -= (inf_combat.RT.temp - 20) * count / inf_combat.RT.ER;
        //外来凝胶-降温
    }
}

function engine(item_id,count){
    let item_map = {1:"冰原超流体",2:"多孔冰晶"};
    //检查物品是否足够，扣除物品，如果不够就返回
    let key = "{\"id\":\""+item_map[item_id]+"\"}";
    if(count==-2){
        count = inf_combat.FE.IM.num - 1;
        inf_combat.FE.IM.num = 1;
        log_message("提取了 多孔冰晶 * " + count,"combat_loot");
        add_to_character_inventory([{ "item": getItem(item_templates["多孔冰晶"] ), "count": count}]);
        return;
    }
    if(character.inventory[key] != undefined)
    {
        if(count==-1) count = character.inventory[key].count;
        if(character.inventory[key].count >= count)
        {
            remove_from_character_inventory([{ 
                item_key: key,           
                item_count: count,
            }]);
        }
        else return;
    }
    else return;
    if(item_id==1){
        inf_combat.FE.SF.num += count;
        inf_combat.FE.SF.temp += (inf_combat.FE.outer_temp - inf_combat.FE.SF.temp) * (count / inf_combat.FE.SF.num);
    }
    if(item_id==2) inf_combat.FE.IM.num += count;
}

function leave_reactor()
{
    reactor_able = false;
}
function extract_reactor()
{
    if(inf_combat.RT.ER < 10)
    {
        log_message("反应堆内部的凝胶不足","enemy_attacked_critically");
    }
    else{
        inf_combat.RT.ER *= 0.8;
        let RB_quality = Math.round(Math.log(inf_combat.RT.rad + 1) * 15 + 100);
        inf_combat.RT.rad = 0;
        let result =  new WeaponComponent({...item_templates["凝胶剑柄"], quality: RB_quality});
        log_message("获取了 凝胶剑柄 (品质 " + RB_quality + " )","combat_loot");
        add_to_character_inventory([{item: result}]);
        //获取一个凝胶剑柄
        //getresult的结果
    }
}
function extract_evolve()
{
    if(inf_combat.RT.rad < 1000000) log_message("反应堆内部的原能不足","enemy_attacked_critically");
    else{
        // inf_combat.RT.ER *= 0.01;
        // inf_combat.RT.ER = Math.max(inf_combat.RT.ER,1);
        inf_combat.RT.power = 0;
        inf_combat.RT.rad -= 1000000;
        log_message("获取了 初等进化结晶(反应堆内辐射已清除)","combat_loot");
        add_to_character_inventory([{ "item": getItem(item_templates["初等进化结晶"])}]);
    }
}

window.reactor =  reactor;
window.leave_reactor =  leave_reactor;
window.extract_reactor =  extract_reactor;
window.extract_evolve =  extract_evolve;
window.engine = engine;

//极寒引擎minigame！
let engine_able = true;

function engine_init()
{
    inf_combat.FE = {};//FreezingEngine,更准确的名称是[极寒二阶相变引擎]/FreezingSecondOrderPhaseTransformationEngine
    inf_combat.FE.IA = {};//IcelandAir
    inf_combat.FE.SF = {};//SuperFuild
    inf_combat.FE.IM = {};//IsolationMaterial
    inf_combat.FE.FR = {};
    //为了避免进一步的麻烦，以下内容将尽可能遵守【SI纯粹主义】
    inf_combat.FE.power = 0;//喵可做功速度(W)
    inf_combat.FE.outer_temp = 240;
    inf_combat.FE.fruit = -1;//-1代表未放入，反之代表玄冰果实中积累的冰元素
    inf_combat.FE.piston = 1;//0:隔热袋内，1:环境中。默认在1.
    inf_combat.FE.piston_mode = 0;
    inf_combat.FE.IA.num = 150000000;//物质的量(mol)
    inf_combat.FE.IA.volume = 30.000;//体积(m^3),也作为活塞推入百分比依据
    inf_combat.FE.IA.temp = 240.0;//温度(K)
    inf_combat.FE.IA.pressure = 9977.4e6;//压强(Pa)，作为导出单位
    inf_combat.FE.SF.num = 25;//加入的25单位超流体，每个单位是1m^3
    inf_combat.FE.SF.ice = 0;//冰元素积累量
    inf_combat.FE.SF.temp = 240.0;//同样是温度
    inf_combat.FE.SF.surface = 41.347;//按m^2计的表面积
    inf_combat.FE.IM.num = 15;//加入的15单位多孔冰晶 每10单位为1m^3
    inf_combat.FE.IM.thickness = 0.0356;//冰晶厚度[M]
    engine_able = true;
}
const engine_div = document.getElementById("engine_div");
const sas_div = document.getElementById("skills_and_stances_div");
const lr_div = document.getElementById("location_related_div");
const piston_div = document.getElementById("engine_piston");
const piston_mode = document.getElementById("piston_mode");
const piston_temp = document.getElementById("piston_temp");
const piston_pressure = document.getElementById("piston_pressure");
const piston_volume = document.getElementById("piston_volume");
const neko_power = document.getElementById("neko_power");
const piston_pt2 = document.getElementById("piston_pt2");
const container_circle = document.getElementById("container_circle");
const container_square = document.getElementById("container_square");
const container_sf = document.getElementById("container_sf");
const container_sf_S = document.getElementById("container_sf_S");
const container_temp = document.getElementById("container_temp");
const container_temp_change = document.getElementById("container_temp_change");
const container_isolate = document.getElementById("container_isolate");
const container_isolate_thickness = document.getElementById("container_isolate_thickness");
const container_element = document.getElementById("container_element");
const container_element_max = document.getElementById("container_element_max");
const container_element_speed = document.getElementById("container_element_speed");
const container_element_time = document.getElementById("container_element_time");
const container_element_bar = document.getElementById("engine_element_bar_current");
const engine_result_name = document.getElementById("engine_result_name");
const engine_result_fruit_status = document.getElementById("engine_result_fruit_status");
const engine_result_temp = document.getElementById("engine_result_temp");
const engine_env1 = document.getElementById("engine_env1");
const engine_env2 = document.getElementById("engine_env2");



function update_displayed_engine(){
    engine_result_name.innerText = (inf_combat.FE.SF.num * 999.999 - inf_combat.FE.SF.ice < 0)?"万载冰髓锭":"冰原超流体";
    engine_result_fruit_status.innerText = (inf_combat.FE.fruit == -1)?"未放入":`觉醒${(inf_combat.FE.fruit / 1e4).toFixed(4)}%`
    engine_result_temp.innerText = (inf_combat.FE.outer_temp.toFixed(0)) + 'K / '+ ((inf_combat.FE.outer_temp/240)**2*12).toFixed(2) + 'MPa';
    engine_env1.style.display = (character.equipment.realm?.name == "焰海霜天[领域二重]" || character.equipment.realm?.name == "焰海霜天[领域三重]")?"inline-block":"none";
    engine_env2.style.display = (character.equipment.realm?.name == "焰海霜天[领域二重]" || character.equipment.realm?.name == "焰海霜天[领域三重]")?"inline-block":"none";


    piston_div.style.left = Math.round(120 * (1+Math.cos(3.1415927*(1+inf_combat.FE.piston))) + 64) + 'px';
    let modemap = {0:"摸鱼ing",1:"压缩内部气体",2:"内部气体自由膨胀",3:"向内部充入气体",4:"释放内部气体"};
    piston_mode.innerText = modemap[inf_combat.FE.piston_mode];
    piston_temp.innerText = inf_combat.FE.IA.temp.toFixed(2);
    let pres = inf_combat.FE.IA.pressure;
    if(pres <= 1e9) piston_pressure.innerText = (pres/1e3).toFixed(0) + ' kPa';
    else if(pres <= 1e12) piston_pressure.innerText = (pres/1e6).toFixed(0) + ' MPa';
    else if(pres <= 1e15) piston_pressure.innerText = (pres/1e9).toFixed(0) + ' GPa';
    else if(pres <= 1e18) piston_pressure.innerText = (pres/1e12).toFixed(0) + ' TPa';
    else piston_pressure.innerText = (pres/1e17).toFixed(2) + ' TBar';
    //动态单位:1GPa以下kPa,……1000000TPa以下TPa，以上TBar。
    piston_volume.innerText = inf_combat.FE.IA.volume.toFixed(3);
    neko_power.innerText = (character.stats.full.attack_power ** 1.5 / 1e9).toFixed(1);
    piston_pt2.style.left = Math.round(10 + 100 * (inf_combat.FE.IA.volume / 30)) + 'px';
    container_square.style.width = Math.round(100 * (inf_combat.FE.IA.volume / 30)) + 'px';

    let transparenty = Math.log10(inf_combat.FE.IA.num / inf_combat.FE.IA.volume / 1e4) / 6;
    transparenty = Math.min(1,Math.max(0,transparenty));
    //1e10mol/m^3时完全不透明，1e4mol/m^3时完全透明。
    //我知道后者已经是液体而前者是简并物质，但游戏性需要。
    let temp_index = inf_combat.FE.IA.temp ** 0.5 / 15.4919;
    temp_index = Math.min(temp_index,3);
    if(temp_index <= 1) container_square.style.backgroundColor = `rgb(${Math.round(255*temp_index)},255,255,${transparenty.toFixed(3)})`;
    else container_square.style.backgroundColor = `rgb(255,${Math.round(Math.max(255*(4-temp_index)/2,0))},${Math.round(Math.max(255*(2-temp_index),0))},${transparenty.toFixed(3)})`;
    //气体颜色：
    //0K纯青色，240K纯白色，960K纯黄色，2240K纯橙色。
    //不符合黑体辐射，但是符合对温度的直观感受
    temp_index = inf_combat.FE.SF.temp ** 0.5 / 15.4919;
    temp_index = Math.min(temp_index,3);
    if(temp_index <= 1) container_circle.style.backgroundColor = `rgb(${Math.round(255*temp_index)},255,255,1.0)`;
    else container_circle.style.backgroundColor = `rgb(255,${Math.round(Math.max(255*(4-temp_index)/2,0))},${Math.round(Math.max(255*(2-temp_index),0))},1.0)`;
    //对于球


    container_sf.innerText = inf_combat.FE.SF.num;
    container_sf_S.innerText = inf_combat.FE.SF.surface.toFixed(2);
    container_temp.innerText = inf_combat.FE.SF.temp.toFixed(1);
    container_isolate.innerText = inf_combat.FE.IM.num;
    container_isolate_thickness.innerText = inf_combat.FE.IM.thickness.toFixed(4);
    container_element.innerText = format_number(inf_combat.FE.SF.ice);
    container_element_max.innerText = format_number(inf_combat.FE.SF.num * 1000);
    container_element_bar.style.width = Math.min(inf_combat.FE.SF.ice / (inf_combat.FE.SF.num * 10),100).toFixed(1)  + "%" ;
    let outer_temp = inf_combat.FE.outer_temp;//调整外界温度
    let SF_heat = (outer_temp - inf_combat.FE.SF.temp) * inf_combat.FE.SF.surface / inf_combat.FE.SF.num / inf_combat.FE.IM.thickness * 0.001;
    if(inf_combat.FE.piston == 0) SF_heat += 0.5 * (inf_combat.FE.IA.temp - inf_combat.FE.SF.temp) * ((inf_combat.FE.IA.num * inf_combat.FE.SF.num * 1e7)/(inf_combat.FE.IA.num + inf_combat.FE.SF.num * 1e7)) / (inf_combat.FE.SF.num * 1e7);
    container_temp_change.innerText = SF_heat.toFixed(2);
    let ice_speed = inf_combat.FE.SF.surface * 3.4764e-14 * Math.exp(2623.17 / inf_combat.FE.SF.temp);
    container_element_speed.innerText = ice_speed.toFixed(2);
    let ice_time = (inf_combat.FE.SF.num * 1000 - inf_combat.FE.SF.ice) / ice_speed;
    ice_time = Math.max(ice_time,0);
    if(ice_time <= 60) container_element_time.innerText = ice_time.toFixed(1) + '秒';
    else if(ice_time <= 3600) container_element_time.innerText = (ice_time/60).toFixed(1) + '分钟';
    else if(ice_time <= 86400) container_element_time.innerText = (ice_time/3600).toFixed(2) + '小时';
    else if(ice_time <= 31557020) container_element_time.innerText = (ice_time/86400).toFixed(2) + '天';
    else container_element_time.innerText = (ice_time/31557020).toFixed(2) + '年';
}

function start_engine_minigame()
{
    //设定1：冰原的外界气压为1.2 MPa！
    if(inf_combat.FE == undefined) engine_init();
    if(inf_combat.FE.SF.temp != inf_combat.FE.SF.temp ||inf_combat.FE.IA.temp != inf_combat.FE.IA.temp) engine_init();
    update_displayed_engine()
    engine_able = true;
    engine_div.style.display ="inherit";
    sas_div.style.display = "none";
    lr_div.style.display = "none";
    let frametime = 0.005;
    let dP,dV,dN,dT,P_index;
    let cnt=0;
    let outer_temp = inf_combat.FE.outer_temp;
    let outer_pressure = 12e6;
    const EngineId = setInterval(() => {
        outer_temp = inf_combat.FE.outer_temp;//调整外界温度
        outer_pressure = ((inf_combat.FE.outer_temp/240)**2*12e6);
        inf_combat.FE.IA.pressure = inf_combat.FE.IA.num * inf_combat.FE.IA.temp * 8.3144626 / inf_combat.FE.IA.volume;
        // nRT / V
        if(inf_combat.FE.IA.pressure <= outer_pressure)
        {
            inf_combat.FE.IA.num = outer_pressure * inf_combat.FE.IA.volume /  inf_combat.FE.IA.temp / 8.3144626;
            inf_combat.FE.IA.pressure = inf_combat.FE.IA.num * inf_combat.FE.IA.temp * 8.3144626 / inf_combat.FE.IA.volume;
        }//内压小于外压就内压=外压！高压锅！
        if(inf_combat.FE.piston_mode == 1){
            dP = inf_combat.FE.IA.pressure - outer_pressure;
            dV = (character.stats.full.attack_power ** 1.5) / dP * frametime * 3/5;
            if(dV >= frametime * inf_combat.FE.IA.volume) dV = frametime * inf_combat.FE.IA.volume;
            if(inf_combat.FE.IA.volume - dV < 0.3){
                dV = inf_combat.FE.IA.volume - 0.3;
            }//设定：极限压缩是0.01m^3.
            if(dV < 1e-8){
                inf_combat.FE.piston_mode = 0;//已经压缩到极限了，结束压缩
                dV = 0;
            }
            dT = inf_combat.FE.IA.temp * ( 2/3 ) * dV / inf_combat.FE.IA.volume;

            inf_combat.FE.IA.temp += dT;
            inf_combat.FE.IA.volume -= dV;
        }//压缩气体
        if(inf_combat.FE.piston_mode == 2){
            P_index = (inf_combat.FE.IA.pressure - 1.2) / (inf_combat.FE.IA.pressure);//膨胀系数
            dV = inf_combat.FE.IA.volume * frametime * P_index;
            if(dV + inf_combat.FE.IA.volume >= 30) dV = 30 - inf_combat.FE.IA.volume;
            if(dV < 1e-8){
                inf_combat.FE.piston_mode = 0;//已经膨胀到极限了，结束膨胀
                dV = 0;
            }
            dT = inf_combat.FE.IA.temp * ( 2/3 ) * dV / inf_combat.FE.IA.volume;
            
            inf_combat.FE.IA.temp -= dT;
            inf_combat.FE.IA.volume += dV;
        }//膨胀气体
        if(inf_combat.FE.piston_mode == 3){
            //Pdt/(RT1(25/6(p2/p1)^0.4-2.5))
            dN = (character.stats.full.attack_power ** 1.5) * frametime / (8.3144626 * outer_temp * (25/6 * (inf_combat.FE.IA.pressure / outer_pressure) ** 0.4 - 2.5))  ;
            if(dN >= frametime * inf_combat.FE.IA.num) dN = frametime * inf_combat.FE.IA.num;
            dT = (dN / inf_combat.FE.IA.num ) * (5/3*outer_temp*(inf_combat.FE.IA.pressure / outer_pressure) ** 0.4  -  inf_combat.FE.IA.temp);
            if(dN<1e-8){
                dN = 0;
                inf_combat.FE.piston_mode = 0;//已经膨胀到极限了，结束膨胀
            }

            inf_combat.FE.IA.num += dN;
            inf_combat.FE.IA.temp += dT;
            inf_combat.FE.IA.temp = (inf_combat.FE.IA.temp * inf_combat.FE.IA.num + outer_temp * dN) / (dN + inf_combat.FE.IA.num);
            //+混合冷却
        }
        if(inf_combat.FE.piston_mode == 4){
            P_index = (inf_combat.FE.IA.pressure - outer_pressure) / (inf_combat.FE.IA.pressure);//散逸
            dN = inf_combat.FE.IA.num * frametime * P_index;
            inf_combat.FE.IA.num -= dN;
        }
        //设定2：膨胀，压缩速度不能超过每秒1倍自然对数
        //设定3：冰原空气是单原子气体，绝热系数5/3

        if(inf_combat.FE.piston == 1){
            let dT = frametime * 0.1 * (inf_combat.FE.IA.temp - outer_temp);
            //热传导(低温主导)
            inf_combat.FE.IA.temp -= dT;
        }
        else if(inf_combat.FE.piston == 0){
            let heat_changed = frametime * 0.5 * (inf_combat.FE.IA.temp - inf_combat.FE.SF.temp) * ((inf_combat.FE.IA.num * inf_combat.FE.SF.num * 1e7)/(inf_combat.FE.IA.num + inf_combat.FE.SF.num * 1e7))
            //使用约化质量 1份超流体视为10M mol冰原空气
            //空气温度>流体温度时heat_changed为正
            inf_combat.FE.IA.temp -= heat_changed / inf_combat.FE.IA.num;
            inf_combat.FE.SF.temp += heat_changed / (inf_combat.FE.SF.num * 1e7);
            //与隔热袋换热
        }
        //V=4pi/3 r^3,S=4pir^2,所以S=(6pi^0.5V)^2/3
        inf_combat.FE.SF.surface = 4.835975862 * (inf_combat.FE.SF.num ** (2/3));
        inf_combat.FE.IM.thickness = (0.2387324 * (inf_combat.FE.IM.num * 0.1 + inf_combat.FE.SF.num)) ** (1/3) - (0.2387324 * (inf_combat.FE.SF.num)) ** (1/3);
        //两球体积之差即为厚度

        inf_combat.FE.SF.temp += (outer_temp - inf_combat.FE.SF.temp) * inf_combat.FE.SF.surface / inf_combat.FE.SF.num / inf_combat.FE.IM.thickness * 0.001 * frametime;
        //隔热袋与外界换热 开局条件下是0.05倍/s

        inf_combat.FE.SF.ice += frametime * inf_combat.FE.SF.surface * 3.4764e-14 * Math.exp(2623.17 / inf_combat.FE.SF.temp);

        if(inf_combat.FE.SF.ice >= inf_combat.FE.SF.num * 1000) inf_combat.FE.SF.ice = 1000 * inf_combat.FE.SF.num;

        if(inf_combat.FE.fruit != -1 && inf_combat.FE.fruit < 1000000){
            let dI = inf_combat.FE.SF.ice * frametime;
            if(inf_combat.FE.fruit + dI > 1000000) dI = 1000000 - inf_combat.FE.fruit;
            inf_combat.FE.fruit += dI;
            inf_combat.FE.SF.ice -= dI;
        }
        
        if (!engine_able) {
            lr_div.style.display = "block";
            sas_div.style.display = "block";
            engine_div.style.display = "none";
            clearInterval(EngineId);
        }
        cnt++;
        if(cnt%5==0) update_displayed_engine();
    },frametime * 1000);

}
let piston_changing = 0;
function changePistonStatus(){
    if(piston_changing != 0) return;
    let frametime = 0.025;
    piston_changing = 1 - inf_combat.FE.piston * 2;
    const PistonId = setInterval(() => {
        inf_combat.FE.piston += piston_changing * frametime;
        if(inf_combat.FE.piston <= 0){
            inf_combat.FE.piston = 0;
            piston_changing = 0;
            clearInterval(PistonId);
        } 
        else if(inf_combat.FE.piston >= 1){
            inf_combat.FE.piston = 1;
            piston_changing = 0;
            clearInterval(PistonId);
        }
    },frametime * 1000);
}
function changePistonMode(mode){
    if(inf_combat.FE.piston_mode != mode)
        inf_combat.FE.piston_mode = mode;
    else
        inf_combat.FE.piston_mode = 0;
}

function engine_r(item_id,count){
    let r_id = (inf_combat.FE.SF.num * 999.999 - inf_combat.FE.SF.ice < 0)?"万载冰髓锭":"冰原超流体";
    let key = "{\"id\":\""+r_id+"\"}";
    if(count == -1 && inf_combat.FE.SF.num > 1){
        count = inf_combat.FE.SF.num - 1;
    }
    else if(count > inf_combat.FE.SF.num - 1) return;
    inf_combat.FE.SF.ice *= (inf_combat.FE.SF.num - count) / inf_combat.FE.SF.num;
    inf_combat.FE.SF.num -= count;
    log_message(`提取了 ${r_id} x ${count} !`,"combat_loot");

    add_to_character_inventory([{ "item": getItem(item_templates[r_id]), "count": count}]);
    update_displayed_character_inventory();

}
function engine_f(oper){
    if(oper==1 && inf_combat.FE.fruit == -1){
        let fr_key = "{\"id\":\""+"玄冰果实"+"\"}";//应为玄冰果实
        if(character.inventory[fr_key] != undefined){
            remove_from_character_inventory([{ 
                item_key: fr_key,           
                item_count: 1,
            }]);
            inf_combat.FE.fruit = 0;
            log_message(`玄冰果实 已开始吸取冰元素 !`,"enemy_defeated");
        }
        //拿走玄冰果实
    }
    if(oper==2 && inf_combat.FE.fruit != -1){
        //根据是否抵达1e6判定取出什么
        let q_id = inf_combat.FE.fruit > 999900 ? "玄冰果实·觉醒" : "玄冰果实" ;
        log_message(`提取了 ${q_id} !`,"combat_loot");

        add_to_character_inventory([{ "item": getItem(item_templates[q_id]), "count": 1}]);
        update_displayed_character_inventory();
        inf_combat.FE.fruit = -1;
    }
}
function engine_e(e_temp){
    if(e_temp != -1) inf_combat.FE.outer_temp = e_temp;
    else{
        
            if(character.equipment.special?.name == "飞船之心")
            {
                character.equipment.special = null;
                add_to_character_inventory([{item: item_templates["飞船之心·材"], count: 1}]);
                update_displayed_equipment(); 
                character.stats.add_all_equipment_bonus();
                update_displayed_stats();
                log_message("你的【飞船之心】已经被转化为【飞船之心·材】，","combat_loot");
                log_message("可以继续升级为【冰原之心】。","combat_loot");
            }
            else log_message("请将【飞船之心】佩戴后再次尝试！`","combat_looot");
            //借用代码……
    }
}
function engine_l(){
    engine_able = false;
}

window.changePistonStatus = changePistonStatus;
window.changePistonMode = changePistonMode;
window.engine_r = engine_r;
window.engine_f = engine_f;
window.engine_e = engine_e;
window.engine_l = engine_l;

function unlock_influ_related(influ){
    if(influ>1 && !locations["城门战 - 歧路"].is_unlocked){
        
        log_message(`<span class='realm_sky'>[百方]</span>：苦苦追寻这些年，总算让我找到了……`,"activity_money");
        log_message(`纳可老祖，被族人簇拥的滋味好受吗？`,"activity_money");
        log_message(`现在关于你的消息可是不胫而走哦？`,"activity_money");
        log_message(`要不是在荒兽森林我抢来了牵制药水的配方，`,"activity_money");
        log_message(`或许我也和炎塔他们一样，`,"activity_money");
        log_message(`成为十三斧下的亡魂了吧。`,"activity_money");
        log_message(`多说无益！来战！！`,"activity_money");
        unlock_location(locations["城门战 - 歧路"]);
    };
    if(influ>50 && locations["古墓战 - 2"].is_unlocked && !locations["古墓战 - I"].is_unlocked){
        
        log_message(`<span class='realm_cloudy'>[枫杏红]</span>：苦苦追寻这些年，总算让我找到了……`,"activity_money");
        log_message(`等会，有话好好说，先别拔月轮，我不是来找事的！`,"activity_money");
        log_message(`如此如此，这般这般……总之纳家先祖于我有救命之恩，无以为报。`,"activity_money");
        log_message(`小友这些日子也闯出了些名气，不如和我切磋一场？`,"activity_money");
        log_message(`我观小友困在<span class='realm_sky'>天空级破限</span>也有些时日了。`,"activity_money");
        log_message(`<img src='image/item/evolve_1e16_shard.png'>中等进化结晶碎片本身不足打破境界壁垒，`,"activity_money");
        log_message(`又不好轻易熔炼成完整的<img src='image/item/evolve_1e17.png'>中等进化结晶，很困扰吧？`,"activity_money");
        log_message(`我只用六成力量，如果让我满意，就教你一种全新的突破思路~`,"activity_money");
        unlock_location(locations["古墓战 - I"]);
    };


}


const baby_num = document.getElementById("baby_born_num");
baby_num.addEventListener("change", () => family_data.baby = (Number(baby_num.value)!=Number(baby_num.value))?0:baby_num.value);
const realm_rate =[
    [1.0,2e-4,0.01,"凡人境一层","realm_basic"],
    [0.4,2e-4,0.0215,"凡人境二层","realm_basic"],
    [0.15,2e-4,0.0465,"凡人境三层","realm_basic"],
    [0.05,2e-4,0.1,"凡人境四层","realm_basic"],
    [0.02,2e-4,0.215,"凡人境五层","realm_basic"],
    [0.01,2e-4,0.465,"凡人境六层","realm_basic"],
    [4e-3,2e-4,1.0,"凡人境七层","realm_basic"],
    [1e-3,2e-4,2.15,"凡人境八层","realm_basic"],
    [1e-4,2e-4,4.65,"凡人境九层","realm_basic"],
	[1e-4,2e-4,4.65,"凡人境巅峰","realm_basic"],
    [3e-4,2e-5,100,"大地级一阶","realm_terra"],
    [3e-4,2e-5,215,"大地级二阶","realm_terra"],
    [3e-4,2e-5,465,"大地级三阶","realm_terra"],
    [1e-4,2e-5,1e3,"大地级四阶","realm_terra"],
    [1e-4,2e-5,2.15e3,"大地级五阶","realm_terra"],
    [1e-4,2e-5,4.65e3,"大地级六阶","realm_terra"],
    [4e-5,2e-5,10e3,"大地级七阶","realm_terra"],
    [4e-5,2e-5,21.5e3,"大地级八阶","realm_terra"],
    [4e-6,2e-5,46.5e3,"大地级巅峰","realm_terra"],
    [2e-5,2e-6,1e6,"天空级一阶","realm_sky"],
    [2e-5,2e-6,2.15e6,"天空级二阶","realm_sky"],
    [2e-5,2e-6,4.65e6,"天空级三阶","realm_sky"],
    [6e-6,2e-6,10e6,"天空级四阶","realm_sky"],
    [6e-6,2e-6,21.5e6,"天空级五阶","realm_sky"],
    [6e-6,2e-6,46.5e6,"天空级六阶","realm_sky"],
    [2e-6,2e-6,100e6,"天空级七阶","realm_sky"],
    [2e-6,2e-6,215e6,"天空级八阶","realm_sky"],
    [1e-7,2e-6,465e6,"天空级巅峰","realm_sky"],
    [1e-6,2e-7,10e9,"云霄级一阶","realm_cloudy"],
    [1e-6,2e-7,21.5e9,"云霄级二阶","realm_cloudy"],
    [1e-6,2e-7,46.5e9,"云霄级三阶","realm_cloudy"],
    [3.5e-7,2e-7,100e9,"云霄级四阶","realm_cloudy"],
    [3.5e-7,2e-7,215e9,"云霄级五阶","realm_cloudy"],
    [3.5e-7,2e-7,465e9,"云霄级六阶","realm_cloudy"],
    [1.2e-7,2e-7,1e12,"云霄级七阶","realm_cloudy"],
    [1.2e-7,2e-7,2.15e12,"云霄级八阶","realm_cloudy"],
    [4e-9,2e-7,4.65e12,"云霄级巅峰","realm_cloudy"],
    [0,2e-8,100e12,"领域级一阶","realm_domain"],

 


]
//0位是升级率，1位是暴毙率，2位是赚钱速度
//3位名称，4位颜色
//不含破限，不能和角色等级混用
function binary_distri(num,prob){
    if(prob >= 1) return num;
    if(num*prob >= 10){
        let N_RNG = Math.sqrt(-2 * Math.log(Math.random())) * Math.cos(2 * Math.PI * Math.random());
        let expection = num*prob;
        let sigma = Math.sqrt(prob*(1-prob)*num);
        let redirected_RNG = Math.round(expection + sigma * N_RNG);//标准正态分布化
        if(redirected_RNG>num) redirected_RNG=num;
        if(redirected_RNG<0) redirected_RNG=0;
        return redirected_RNG;
        //正态分布模拟
    }
    if(num>=200){
        let lmd = num * prob;
        let pb = [],pb_len = 0,pb_pointer = 1;
        let fr = [];//前缀和
        while(true){
            pb[pb_len] = Math.exp(-lmd)*(lmd**pb_len)/pb_pointer;//期望
            fr[pb_len] = (pb_len==0?0:fr[pb_len - 1]) + pb[pb_len];
            if(pb_len > 10 && pb[pb_len]<1e-8) break;//舍去尾部
            pb_len += 1;
            pb_pointer *= pb_len;//计算阶乘
        }
        let pb_RNG = Math.random();
        for(let q=0;q<=pb_len;q+=1){
            if(pb_RNG * fr[pb_len] <= fr[q]) return Math.min(q,num);
        }
        return Math.min(pb_len,num);
        //泊松分布模拟
    }
    //直接模拟
    
    let ans=0;
    for(let q=1;q<=num;q+=1) ans+=(Math.random()<prob)?1:0;
    return ans;
}
let mem_data = {vis:false,num:0.0,break:0,die:0,ali:2};
function init_family(){
    console.log("family inited!");
    family_data = {
    unlocked:true,
    baby:0,
    mem:[],
    re_gain:0,
    re_influ:0,
    influ:0,
    }
    for(let r = 1; r <= 99 ; r += 1){ family_data.mem[r] = {vis:false,num:0.0,break:0,die:0,ali:2};}
    //console.log(family_data.mem[r])}
    //console.log(family_data);
    family_data.mem[0]={vis:true,num:0.0,break:-1,die:-1,ali:2}; 
    //console.log(family_data);
}
function update_family_data_sign(num,realm,op)//num当前【出事】人数，realm境界，op:1突破2暴毙
{
    if(!family_data.mem[realm].vis) return;//不显示自然无需统计生死
    if(op==1){
        if(num!=0) family_data.mem[realm].break = num;
        else if(family_data.mem[realm].break>0) family_data.mem[realm].break = -1;
        else if(family_data.mem[realm].break<0) family_data.mem[realm].break -= 1;
    }
    if(op==2){
        if(num!=0) family_data.mem[realm].die = num;
        else if(family_data.mem[realm].die>0) family_data.mem[realm].die = -1;
        else if(family_data.mem[realm].die<0) family_data.mem[realm].die -= 1;
    }
}
function get_baby_cost(num){
    if(num<=1e4) return 1e5 * num;
    if(num<=1e8) return 1e3 * num ** 1.5;
    if(num<=1e12) return 10 * num ** 1.75;
    return 0.01 * num ** 2;
}
let ali_data = [[],
[0.4,1,1],
[1,3,5],
[2,5,15],
[5,10,60],
[20,30,300],
]//5个档次
function update_family_daily(){
    //realm_rate;//0突破率 1暴毙率 2赚钱率
    //每个境界先计算暴毙，再计算突破:
    family_data.mem[0].break -= 1;
    for(let r=0;r<=99;r+=1){
        if(family_data.mem[r].vis){
            
            let rel_die = binary_distri(family_data.mem[r].num,realm_rate[r][1] * ali_data[family_data.mem[r].ali][2])
            if(rel_die > family_data.mem[r].num) rel_die = family_data.mem[r].num;//死掉的人不能比原来活着的人多！\o/
            family_data.mem[r].num -= rel_die;
            update_family_data_sign(rel_die,r,2);
        }
    }//暴毙计算
    for(let r=99;r>=1;r-=1){
        if(family_data.mem[r-1].vis){
            if(r>27 && character.xp.current_level < r) continue;
            //本次要突破的境界超过【云霄级一阶】云霄1 r=27 29时最多可以允许r=28

            let rel_break = binary_distri(family_data.mem[r-1].num,realm_rate[r-1][0] * ali_data[family_data.mem[r-1].ali][1])
            
            if(rel_break > family_data.mem[r-1].num) rel_break = family_data.mem[r-1].num;
            family_data.mem[r].num += rel_break;
            family_data.mem[r-1].num -= rel_break;

            if(rel_break > 0 && (!family_data.mem[r].vis)){
                family_data.mem[r].vis = true;//解锁新境界
                console.log("unlocked",r);
                log_message(`夺位之后${family_data.mem[0].break * -1}天，首位纳家天骄子弟重回<span class='${realm_rate[r][4]}'>${realm_rate[r][3]}！`,"activity_money");
                if(character.inventory[`{"id":"冰家玉简"}`]?.count == 1){
                    if(r==25){
                        log_message(`<span class='realm_sky'>秋兴【天空级八阶】</span>加入了新纳家！`,"activity_money");
                        family_data.mem[r].num += 1;
                        rel_break += 1;
                    }
                    if(r==26){
                        log_message(`<span class='realm_sky'>冰蓝【天空级巅峰】</span>加入了新纳家！`,"activity_money");
                        log_message(`或许你可以考虑把玉简卖了。`,"activity_money");
                        family_data.mem[r].num += 1;
                        rel_break += 1;
                    }
                }
                if(r==21){
                    log_message(`<span class='realm_sky'>纳娜米【天空级四阶】</span>加入了新纳家！`,"activity_money");
                    family_data.mem[r].num += 1;
                    rel_break += 1;
                }
            }

            update_family_data_sign(rel_break,r,1);
        }
    }//突破计算
    family_data.re_gain = 0;
    for(let r=1;r<=99;r+=1){
        if(family_data.mem[r].vis){
            //console.log(r,realm_rate,realm_rate[r]);
            family_data.re_gain += family_data.mem[r].num * realm_rate[r][2] * ali_data[family_data.mem[r].ali][0];
        }
    }//算钱
    if(character.money + family_data.re_gain < 0)
    {
        log_message(`因开了太多的[1]常规工作，家族净利润仅为 ${format_money(family_data.re_gain)} ，纳可破产了！`,"activity_money");
        log_message(`所有[1]常规工作 已经改为 [2]秘境试炼！`,"activity_money");
        
        for(let r=0;r<=99;r+=1){
            if(family_data.mem[r].vis){
                if(family_data.mem[r].alt == 1){
                    family_data.mem[r].alt = 2;

                }
            }
        }
    }
    else character.money += family_data.re_gain;

    family_data.re_influ = 0;
    family_data.influ ||= 0;
    
    for(let r=1;r<=99;r+=1){
        if(family_data.mem[r].vis){
            family_data.re_influ += (family_data.mem[r].num ** 0.5) * realm_rate[r][2] * (ali_data[family_data.mem[r].ali][0] ** 2)/ 1e8;
        }
    }//影响力(被策略影响^2)

    family_data.influ += family_data.re_influ;

    unlock_influ_related(family_data.influ);




    if(!(family_data.baby >= 0)){
        
        log_message(`哪个天才想出来的要${family_data.baby}个孩子！`,"message_sayuki");
        log_message(`计划每日新生儿数目已经自动归零！`,"message_sayuki");
        document.getElementById("baby_born_num").value = 0;
        family_data.baby = 0;
    }
    if((Math.round(family_data.baby) != family_data.baby) && family_data.baby < 1e9){
        
        log_message(`要${family_data.baby}个孩子又是什么个思路啊！`,"message_sayuki");
        log_message(`多出来的是${((family_data.baby-Math.floor(family_data.baby))*5)}条悟吗！`,"message_sayuki");
        log_message(`计划每日新生儿数目已经自动取整到${Math.round(family_data.baby)}！`,"message_sayuki");
        document.getElementById("baby_born_num").value = Math.round(family_data.baby);
        family_data.baby = Math.round(family_data.baby);
    }
    if(character.money < get_baby_cost(family_data.baby))
    {
        log_message(`因无力负担 ${format_number(family_data.baby )} 个新生儿产生的 ${format_money(get_baby_cost(family_data.baby))} 费用，纳可破产了！`,"activity_money");
        log_message(`计划每日新生儿数目已经归零！`,"activity_money");
        family_data.baby = 0;
        document.getElementById("baby_born_num").value = 0;
    }

    family_data.mem[0].num = Number(family_data.mem[0].num) + Number(family_data.baby);//获取新生儿
    if(family_data.mem[0].num>0 && !family_data.mem[0].vis){
        family_data.mem[0].vis = true;
    }
    
    character.money -= get_baby_cost(family_data.baby);
    



    update_displayed_family_members();
    update_displayed_money();
}


document.getElementById("family_member_list").addEventListener('change',function(c_ali){
    const target = c_ali.target.closest('select[id$="_family_ali"]');
    if(target){
        //console.log(target.id,target.value);
        family_data.mem[Number(target.id[0]+target.id[1])].ali = Number(target.value);
    }
})


function GetSaveRewards() {
    let time = (new Date()).valueOf();
    inf_combat.ST = inf_combat.ST || 0;
    if(time - inf_combat.ST >= 3.6e6)//1h
    {
        //获取灵感
        active_effects["灵感"] = new ActiveEffect({...effect_templates["灵感"], duration:900});
        character.stats.add_active_effect_bonus();
        update_character_stats();
        update_displayed_effect_durations();
        update_displayed_effects();
        inf_combat.ST = time;
    }


}
window.GetSaveRewards = GetSaveRewards;

function update() {
    setTimeout(function()
    {
        end_date = Date.now(); 
        //basically when previous tick ends

        time_variance_accumulator += ((end_date - start_date) - 1000/tickrate);
        //duration of previous tick, minus time it was supposed to take
        //important to keep it between setting end_date and start_date, so they are 2 completely separate values

        start_date = Date.now();
        /*
        basically when current tick starts
        so before this assignment, start_date is when previous tick started
        and end_date is when previous_tick ended
        */

        const prev_day = current_game_time.day;
        update_timer();

        const curr_day = current_game_time.day;
        if(curr_day > prev_day) {
            recoverItemPrices();
            update_displayed_character_inventory();
        }

        if("parent_location" in current_location){ //if it's a combat_zone
            //nothing here i guess?
			processBleedEffects();   // ★ 新增
        } else { //everything other than combat
			if(is_sleeping) {
				do_sleeping();
				add_xp_to_skill({skill: skills["Sleeping"], xp_to_add: current_location.sleeping?.xp});
				if(current_location.sleeping?.xp >= 10){
					add_xp_to_character(Math.pow(current_location.sleeping?.xp,2),false);
				}
				// ★ 聚灵阵：仅在"你的住宅"生效
				inf_combat.formation = inf_combat.formation || {level: 0};
				if(inf_combat.formation.level > 0 && current_location.name === "你的住宅"){
					const pill_xp = 100 * inf_combat.formation.level * inf_combat.formation.level;
					add_xp_to_character(pill_xp, false);
				}
			}
            else {
                if(is_resting) {
                    do_resting();
                }
                if(is_reading) {
                    do_reading();
                }
            } 

            if(selected_stance !== current_stance) {
                change_stance(selected_stance);
            }

            if(current_activity) { //in activity

                //add xp to all related skills
                if(activities[current_activity.activity_name].type !== "GATHERING"){
                    for(let i = 0; i < activities[current_activity.activity_name].base_skills_names?.length; i++) {
                        add_xp_to_skill({skill: skills[activities[current_activity.activity_name].base_skills_names[i]], xp_to_add: current_activity.skill_xp_per_tick});
                    }
                }
                // ★ v0.12 大会前布置：这两项行动会推进准备进度
                if(current_activity.id === "meet_formation_help" || current_activity.id === "meet_talisman_help") {
                    meet_prep_tick(current_activity.id);
                }

                current_activity.gathering_time += 1;
                if(current_activity.gained_resources)
                {
                    if(current_activity.gathering_time >= current_activity.gathering_time_needed) { 
                        
                        if(current_activity.exp_scaling)
                        {
                            current_activity.done_actions += 1;
                            character.C_scaling[current_activity.scaling_id] = current_activity.done_actions;
                            activities[current_activity.activity_name].done_actions += 1;
                        }
                        const {gathering_time_needed, gained_resources} = current_activity.getActivityEfficiency();
                        current_activity.gathering_time_needed = gathering_time_needed;

                        const items = [];
                        if(current_activity.activity_name == "fishing")
                        {
                            if(current_activity.skill_xp_per_tick == 1) start_fishing_minigame();
                            else start_fishing_minigame_changed();
                            //把鱼丢到物品栏里
                            //log_loot
                        }
                        else
                        {

                            for(let i = 0; i < gained_resources.length; i++) {
                                if(Math.random() > (1-gained_resources[i].chance)) {
                                    const count = Math.floor(Math.random()*(gained_resources[i].count[1]-gained_resources[i].count[0]+1))+gained_resources[i].count[0];
                                    items.push({item: item_templates[gained_resources[i].name], count: count});
                                }
                            }
                        }//常规loot

                        if(items.length > 0) {
                            
                            log_loot(items, false);
                            add_to_character_inventory(items);
                        }

                        let leveled = false;
                        if(activities[current_activity.activity_name].type === "GATHERING"){
                            for(let i = 0; i < activities[current_activity.activity_name].base_skills_names?.length; i++) {
                                leveled = add_xp_to_skill({skill: skills[activities[current_activity.activity_name].base_skills_names[i]], xp_to_add: current_activity.skill_xp_per_tick}) || leveled;
                            }
                            
                            //if(leveled) {
                                update_gathering_tooltip(current_activity);
                            //}
                        }

                        current_activity.gathering_time = 0;
                    }
                }

                //if job: payment
                if(activities[current_activity.activity_name].type === "JOB") {
                    current_activity.working_time += 1;

                    if(current_activity.working_time % current_activity.working_period == 0) { 
                        //finished working period, add money
                        current_activity.earnings += current_activity.get_payment();
                    }
                    update_displayed_ongoing_activity(current_activity, true);
                    
                    if(!can_work(current_activity)) {
                        end_activity();
                    }
                } else {
                    update_displayed_ongoing_activity(current_activity, false);
                }

                //if gathering: add drops to inventory

            } else {
                const divs = document.getElementsByClassName("activity_div");
                for(let i = 0; i < divs.length; i++) {
                    const activity = current_location.activities[divs[i].getAttribute("data-activity")];

                    if(activities[activity.activity_name].type === "JOB") {
                        if(can_work(activity)) {
                            divs[i].classList.remove("activity_unavailable");
                            divs[i].classList.add("start_activity");
                        } else {
                            divs[i].classList.remove("start_activity");
                            divs[i].classList.add("activity_unavailable");
                        }
                        
                    }
                }
            }

            const sounds = current_location.getBackgroundNoises();
            if(sounds.length > 0){
                if(Math.random() < 1/600) {
                    log_message(`"${sounds[Math.floor(Math.random()*sounds.length)]}"`, "background");
                }
            }
        }

        Object.keys(active_effects).forEach(key => {
            active_effects[key].duration--;
            if(active_effects[key].duration <= 0) {
                delete active_effects[key];
                character.stats.add_active_effect_bonus();
                update_character_stats();
            }
        });
        update_displayed_effect_durations();
        update_displayed_effects();
        // ===== 生命恢复平衡 v1：轮回技能与存档属性不变 =====
        const regen_sealed = active_effects["禁疗"] != undefined;
        const wound_eff = active_effects["重伤"];
        // 契约灵宠：净化之角，按当前培养阶段的间隔削减一层重伤
        if(global_flags.pet_contract && global_flags.pet_mode === "cleanse"
            && wound_eff && in_game_pet_cleanse_tick() ) {
            wound_eff.stacks = Math.max(0, (wound_eff.stacks || 1) - 1);
            if(wound_eff.stacks === 0) delete active_effects["重伤"];
        }
        const current_wound = active_effects["重伤"];
        const wound_stacks = current_wound
            ? Math.min(5, Math.max(1, current_wound.stacks || 1)) : 0;
        const wound_mult = 1 - 0.12 * wound_stacks;
        const in_combat = Array.isArray(current_enemies) &&
            current_enemies.some(e => e && e.is_alive);
        const combat_regen_mult = in_combat ? 0.6 : 1;
        const flat_regen = character.stats.full.health_regeneration_flat || 0;
        const raw_percent = Math.max(0, character.stats.full.health_regeneration_percent || 0);
        const effective_percent = raw_percent / (1 + raw_percent / 3);
        const percent_regen = character.stats.full.max_health * effective_percent / 100;
        if (!regen_sealed) {
            character.stats.full.health +=
                (flat_regen + percent_regen) * combat_regen_mult * wound_mult;
        }
        // ★ 毒液伤害：独立计算，不受生命恢复的倍率影响
        if(character.stats.environment_toxic_damage && character.stats.environment_toxic_damage > 0) {
            character.stats.full.health -= character.stats.environment_toxic_damage;
        }
        if(character.stats.full.health > character.stats.full.max_health) {
            character.stats.full.health = character.stats.full.max_health
        }
        
        if(character.stats.full.health <= 0) faint(" 失血过多而昏迷");


        if(character.stats.full.health_regeneration_flat || character.stats.full.health_regeneration_percent) {
            update_displayed_health();
        }
        
        save_counter += 1;
        if(save_counter >= save_period*tickrate) {
            save_counter = 0;
            if(is_on_dev()) {
                save_to_localStorage({key: dev_save_key});
            } else {
                save_to_localStorage({key: save_key});
            }
            console.log("Auto-saved the game!");
        } //save in regular intervals, irl time independent from tickrate

        backup_counter += 1;
        if(backup_counter >= backup_period*tickrate) {
            backup_counter = 0;
            let saved_at;
            if(is_on_dev()) {
                saved_at = save_to_localStorage({key: dev_backup_key});
            } else {
                saved_at = save_to_localStorage({key: backup_key});
            }

            if(saved_at) {
                update_backup_load_button(saved_at);
            }
            console.log("Created an automatic backup!");
        }

        if(!is_sleeping && current_location && current_location.light_level === "normal" && (current_game_time.hour >= 150 || current_game_time.hour <= 30)) 
        {
            add_xp_to_skill({skill: skills["Night vision"], xp_to_add: 1});
        }
		if(locations["系统空间"].is_unlocked){
			add_xp_to_skill({skill: skills["breathe"], xp_to_add: 1,should_info:true,use_bonus:true},);
		}
        //add xp to proper skills based on location types
        if(current_location) {
            const skills = current_location.gained_skills;
            let leveled = false;
            for(let i = 0; i < skills?.length; i++) {
                leveled = add_xp_to_skill({skill: current_location.gained_skills[i].skill, xp_to_add: current_location.gained_skills[i].xp}) || leveled;
            }
            if(leveled){
                update_displayed_location_types(current_location);
            }
        }

        //limiting maximum adjustment, to avoid any absurd results;
        if(time_variance_accumulator <= 100/tickrate && time_variance_accumulator >= -100/tickrate) {
            time_adjustment = time_variance_accumulator;
        }
        else {
            if(time_variance_accumulator > 100/tickrate) {
                time_adjustment = 100/tickrate;
            }
            else {
                if(time_variance_accumulator < -100/tickrate) {
                    time_adjustment = -100/tickrate;
                }
            }
        }

        total_playtime += 1/tickrate;
        update();
    }, 1000/tickrate - time_adjustment);//100更为1000
    //uses time_adjustment based on time_variance_accumulator for more precise overall stabilization
    //(instead of only stabilizing relative to previous tick, it stabilizes relative to sum of deviations)
    //probably completely unnecessary lol, but hey, it sounds cool
}

// ★ 启动补丁：拥有岩心但还没解锁升级对话的老存档，自动解锁
(function(){
    const hasRockHeart = character.is_in_inventory("{\"id\":\"岩心\"}");
    const upgradeLine = dialogues["与周远航对话"]?.textlines?.["升级魔力抵消器"];
    if(hasRockHeart && upgradeLine && !upgradeLine.is_unlocked) {
        upgradeLine.is_unlocked = true;
        console.log("[补丁] 检测到老存档已拥有岩心，已自动解锁【升级魔力抵消器】对话");
    }
})();

function run() {
    if(typeof current_location === "undefined") {
        change_location("未知平原");
    } 
    
    update_displayed_health();
        
    start_date = Date.now();
    update();   
}

function update_quests(){
    const quests = document.getElementById("quest_list");
    if(character.xp.current_level <= 8){
        quests.innerHTML = "<span class='realm_terra'>大地级一阶</span>解锁心之境界 - 一重！"
    }
    else{
        let R=255,G=255,B=255;
        inf_combat.VP = inf_combat.VP || {num:0};
        inf_combat.MP = inf_combat.MP || 0;
        let lgVP = Math.log10(inf_combat.VP.num+1);
        //lgVP = 3;
        if(lgVP <= 10){
            R = B = Math.round(255-lgVP*25.5)
        }//FFFFFF~00FF00
        else if(lgVP <= 20){
            R = Math.round((lgVP - 10) * 12.75);
            G = Math.round((20 - lgVP ) * 12.75 + 127.5);
            B = Math.round((lgVP - 10) * 25.5);
        }//00FF00~8080FF
        else if(lgVP <= 30){
            R = Math.round((lgVP - 10) * 12.75);
            G = 128;
            B = 255;
        }//8080FF~FF80FF
        let s_color = `<span style="color:rgb(${R},${G},${B})">`


        quests.innerHTML = `<b>${s_color}宝石吞噬者</span> </b> - 吞噬宝石，提供全局技能经验加成<br>`;
        
        quests.innerHTML += "<div id = 'gem_consumer' class = 'gem_consume_button' onclick='gem_consume()'>吞噬物品栏中全部宝石</div>"
        quests.innerHTML += `当前吞噬价值点:${s_color}${format_number(inf_combat.VP.num)}</span> <br>(加成:${s_color}${format_number(Math.pow(inf_combat.VP.num+1,0.07)*100-100)}%</span>)<br><br><br><br>`;
        if(character.xp.current_level <= 18){
            quests.innerHTML += "<span class='realm_sky'>天空级一阶</span>解锁心之境界 - 二重！"
        }
        else{
            quests.innerHTML += `<b><span style="color:cyan">贪婪之神</span> </b> - 献祭金钱，提供全局运气加成<br>`;
            quests.innerHTML += "<div id = 'coin_consumer' class = 'coin_consume_button' onclick='coin_consume()'>献祭物品栏中宝钱以上货币</div>"
            quests.innerHTML += `当前献祭金额:<span style="color:cyan">${format_money(inf_combat.MP*1e12)}</span> <br>(加成:<span style="color:cyan">${(format_number((Math.pow(inf_combat.MP+1,0.10)-1)*100))}%</span>)<br><br><br><br>`;
            //心境二重
            if(character.xp.current_level <= 28){
                quests.innerHTML += "<span class='realm_cloudy'>云霄级一阶</span>解锁心之境界 - 三重！"
            }
            else{
                inf_combat.InP = inf_combat.InP || 0;
                quests.innerHTML += `<b><span style="color:#ff11dd">信仰祭坛</span> </b> - 炼化影响力<img src='image/item/B9_soul.png'>，延后宝石软上限<br>`;
                quests.innerHTML += "<div id = 'influ_consumer' class = 'influ_consume_button' onclick='influ_consume()'>炼化1%的纳家影响力</div>"
                quests.innerHTML += `<span style="color:lightskyblue">已炼化的影响力:${format_number(inf_combat.InP)}<img src='image/item/B9_soul.png'></span> <br>(加成 : <span style="color:#ff11dd">+${(format_number(0.5*(Math.log10(inf_combat.InP+1) ** 1.5)))}</span>)<br><br><br><br>`;
                //心境三重
            }
        }
    }
}

function gem_consume(){
    inf_combat.VP = inf_combat.VP || {num:0};
    Object.keys(character.inventory).forEach(key =>{
        if(character.inventory[key].item.gem_value != 0)
        {
            inf_combat.VP.num += Math.pow(character.inventory[key].item.gem_value,2) * character.inventory[key].count / 10000;
            remove_from_character_inventory([{ 
                item_key: key,           
                item_count: character.inventory[key].count,
            }
        ]);
        }
    });
    update_quests();
    update_displayed_character_inventory();
    character.stats.add_gem_bonus();
    update_character_stats();
}

function coin_consume(){
    inf_combat.MP = inf_combat.MP || 0;
    Object.keys(character.inventory).forEach(key =>{
        if(character.inventory[key].item.name == "紫色刀币" || character.inventory[key].item.name?.includes("宇宙币"))
        {
            inf_combat.MP += character.inventory[key].count * character.inventory[key].item.value / 1e12;
            remove_from_character_inventory([{ 
                item_key: key,           
                item_count: character.inventory[key].count,
            }
        ]);
        }
    });//吃宇宙币，宝钱
    update_quests();
    update_displayed_character_inventory();
    character.stats.add_gem_bonus();
    update_character_stats();
}


function influ_consume(){
    inf_combat.InP = inf_combat.InP || 0;
    
    inf_combat.InP += family_data.influ * 0.01;
    family_data.influ *= 0.99;


    document.getElementById("family_influ").innerHTML = format_number(family_data.influ);
    update_quests();
    character.stats.add_gem_bonus();
    update_character_stats();
}

function get_money(coin_type,coin_num)
{
    let value = 1000**coin_type * coin_num;
    if(character.money < value)
    {
        log_message(`余额不足! (${format_money(character.money)} / ${format_money(value)})`,"activity_money");
    }
    else
    {
        log_message(`钱包: ${format_money(character.money)} -> ${format_money(character.money - value)} `,"activity_money");
        character.money -= value;
        let coin_map = {1:"红色刀币",2:"黑色刀币",3:"绿色刀币",4:"紫色刀币",5:"宇宙币",6:"宇宙币堆",7:"宇宙币山"}
        let coin = coin_map[coin_type];
        log_message(`获取了 ${coin} x ${coin_num} !`,"combat_loot");
        add_to_character_inventory([{ "item": getItem(item_templates[coin]), "count": coin_num }]);
        update_displayed_character_inventory();
        update_displayed_money();
    }
}


window.gem_consume = gem_consume;
window.coin_consume = coin_consume;
window.influ_consume = influ_consume;
window.get_money = get_money;

window.equip_item = character_equip_item;
window.unequip_item = character_unequip_item;

window.change_location = change_location;
window.reload_normal_location = reload_normal_location;

window.start_dialogue = start_dialogue;
window.end_dialogue = end_dialogue;
window.start_textline = start_textline;

window.update_displayed_location_choices = update_displayed_location_choices;

window.start_activity = start_activity;
window.end_activity = end_activity;

window.start_sleeping = start_sleeping;
window.end_sleeping = end_sleeping;

window.start_reading = start_reading;
window.end_reading = end_reading;

window.start_trade = start_trade;
window.exit_trade = exit_trade;
window.add_to_buying_list = add_to_buying_list;
window.remove_from_buying_list = remove_from_buying_list;
window.add_to_selling_list = add_to_selling_list;
window.remove_from_selling_list = remove_from_selling_list;
window.cancel_trade = cancel_trade;
window.accept_trade = accept_trade;
window.is_in_trade = is_in_trade;

window.format_money = format_money;
window.get_character_money = character.get_character_money;

window.use_item = use_item;
window.use_item_max = use_item_max;

window.do_enemy_combat_action = do_enemy_combat_action;

window.sort_displayed_inventory = sort_displayed_inventory;
window.update_displayed_character_inventory = update_displayed_character_inventory;
window.update_displayed_trader_inventory = update_displayed_trader_inventory;

window.sort_displayed_skills = sort_displayed_skills;

window.change_stance = change_stance;
window.fav_stance = fav_stance;

window.openCraftingWindow = open_crafting_window;
window.closeCraftingWindow = close_crafting_window;
window.switchCraftingRecipesPage = switch_crafting_recipes_page;
window.switchCraftingRecipesSubpage = switch_crafting_recipes_subpage;
window.useRecipe = use_recipe;
window.useRecipemax = use_recipe_max;
window.updateDisplayedComponentChoice = update_displayed_component_choice;
window.updateDisplayedMaterialChoice = update_displayed_material_choice;
window.updateRecipeTooltip = update_recipe_tooltip;

window.option_uniform_textsize = option_uniform_textsize;
window.option_bed_return = option_bed_return;
window.option_combat_autoswitch = option_combat_autoswitch;
window.option_combat_filter = option_combat_filter;
window.option_format_change = option_format_change;
window.option_remember_filters = option_remember_filters;

window.getDate = get_date;

window.saveProgress = save_progress;
window.save_to_file = save_to_file;
window.load_progress = load_from_file;
window.loadBackup = load_backup;
window.importOtherReleaseSave = load_other_release_save;
window.get_game_version = get_game_version;

if(save_key in localStorage || (is_on_dev() && dev_save_key in localStorage)) {
    load_from_localstorage();
    update_character_stats();
    update_displayed_xp_bonuses();
}
else {
    add_to_character_inventory([
		//{item: getItem(item_templates["铜板"]), count: 32},
		//{item: getItem(item_templates["坚硬石块"]), count: 1},
		//{item: getItem(item_templates["魔力碎晶"]), count: 3},
		//设定上这些是纳可捡来的漂亮石头和零花钱.
		//开局啥都没有
	]);

    //equip_item_from_inventory({item_name: "Cheap iron sword", item_id: 0});
    //equip_item_from_inventory({item_name: "Cheap leather pants", item_id: 0});
    //这个，不需要了
    add_xp_to_character(0);
    character.money = 0;
    update_displayed_money();
    update_character_stats();

    update_displayed_stance_list();
    change_stance("normal");
    create_displayed_crafting_recipes();
    change_location("未知平原");
} //checks if there's an existing save file, otherwise just sets up some initial equipment

document.getElementById("loading_screen").style.visibility = "hidden";


function add_stuff_for_testing() {
    add_to_character_inventory([
        {item: getItem({...item_templates["Iron spear"], quality: 1}), count: 100},
        {item: getItem({...item_templates["Iron spear"], quality: 2}), count: 100},
        {item: getItem({...item_templates["Iron spear"], quality: 1}), count: 1},
    ]);
}

function add_all_stuff_to_inventory(){
    Object.keys(item_templates).forEach(item => {
        add_to_character_inventory([
            {item: getItem({...item_templates[item]}), count: 5},
        ]);
    })
}

//add_to_character_inventory([{item: getItem(item_templates["ABC for kids"]), count: 10}]);
//add_stuff_for_testing();
//add_all_stuff_to_inventory();

update_displayed_equipment();
sort_displayed_inventory({sort_by: "price", target: "character"});


// ======================================================================
// v0.08 剧情辅助函数（沼泽搜索 / 精灵治疗 / 封印 / 商会推广）
// ======================================================================

/**
 * 邪恶沼泽的搜索动作。step 1 为长时间的全面搜索，step 2 为顺着血迹的快速追踪。
 * 返回要追加显示在对话里的文字。
 */
function swamp_search_step(step){
    let text = "";
    if(step === 1){
        // 耗时较长：直接推进游戏内时间
        const hours = 4;
        current_game_time.go_up(hours * 60);
        update_displayed_time?.();
        log_message(`在沼泽里搜寻了 ${hours} 个小时……`, "background");
        text += "<br><br>你把沼泽的每一寸烂泥都翻了一遍。<br>";
        text += "毒瘴压得人喘不过气，脚下的淤泥时不时陷到膝盖，吸血藤从背后搭上来又被你一剑斩断。<br>";
        text += "四个小时过去，你在一处被踩塌的芦苇丛里，发现了一角挂在断枝上的布。<br>";
        text += "布是深灰色的，被血浸透又风干，硬得像块木板。边上有一道焦黑的灼痕——不是刀剑留下的，倒像是被人用术法一点点烤过。<br>";
        text += "这布料，你在影部见过一次。";
        add_to_character_inventory([{ item: getItem(itemTemplate("带血的布片")), count: 1 }]);
        log_message("获得了【带血的布片】。", "gather_loot");
        unlock_textline("沼泽搜索", "搜索二");
    } else if(step === 2){
        const minutes = 40;
        current_game_time.go_up(minutes);
        update_displayed_time?.();
        text += "<br><br>血迹断断续续，一路往沼泽深处去。<br>";
        text += `你顺着血迹走了不到一个时辰（约 ${minutes} 分钟），脚下的地面忽然硬了——是被人刻意夯实过的干地。<br>`;
        text += "前面有声音。<br>";
        text += "是锁链拖过泥地的声音，还有……有人在低声念着什么。<br>";
        text += "你伏在草丛里往前看。<br>";
        text += "四个精灵被围在中间，身上缠着发黑的锁链。四头魔犬绕着他们打转，口水滴在地上，泥土立刻变了颜色。<br>";
        text += "一个黑袍人站在外围，念的正是你听不懂的祷词。<br>";
        text += "「别急着动手！」一只被绑住的女精灵忽然压着声音喊，「那些魔犬身上有禁疗的咒印——被它们碰到，你的恢复会失效！」<br>";
        text += "她叫艾莉希尔，是这支小队的队长。";
        unlock_location(locations["邪恶沼泽 - 精灵踪迹"], true);
        log_message("前方发现了精灵小队和邪教的人！", "enemy_enhanced");
    }
    return text;
}

/** 精灵领队为玩家回满血 */
function elf_thanks_restore(){
    const before = character.stats.full.health;
    character.stats.full.health = character.stats.full.max_health;
    update_displayed_health();
    const healed = character.stats.full.health - before;
    if(healed > 0){
        log_message(`${character.name} 恢复了 ${format_number(healed)} 点生命。`, "hero_regened");
    }
    character.money += 1200000;
    update_displayed_money();
    log_message("获得 120万 的谢礼。", "location_reward");
    return `<br><br><span style="color:lime">生命值已完全恢复。精灵小队凑了 120万 作为谢礼交给了你。</span>`;
}

/** 校长为残图加上封印阵法 */
function seal_map_note(){
    log_message("韩墨白在残图上布下了一层封印阵法。", "location_unlocked");
    return `<br><br><span style="color:#9ad">【封印阵法】已附着在两块残图上。邪教的追查之术从现在起查不到你。</span>`;
}

/** 精灵商会替你的店铺做推广（一次性；没开店时会提示，开店后可以再来找商会） */
function elf_promo(){
    if(global_flags.elf_promo_done){
        return `<br><br><span style="color:#888">（商会已经替你的铺子宣传过了，再宣传也拉不动更多的人了。）</span>`;
    }
    shop_init();
    const S = inf_combat.SHOP;
    if(!global_flags.shop_opened){
        return `<br><br><span style="color:#888">（商会的人提到宣传，你却还没有自己的铺子。等铺子开张了再来找他们一次。）</span>`;
    }
    global_flags.elf_promo_done = true;
    const before = S.traffic;
    S.traffic = Math.min(shop_traffic_cap(), S.traffic + 15);
    const gained = S.traffic - before;
    log_message(`精灵商会替【石记杂货】做了宣传，客流量 +${gained}（当前 ${S.traffic}）。`, "location_reward");
    return `<br><br><span style="color:#9f9">【石记杂货】的客流量 +${gained}（当前 ${S.traffic}）。</span>`;
}

// ======================================================================
// v0.08 战斗机制：场外箭雨支援（spec 73）
// ======================================================================
function start_arrow_rain_support(){
    clear_arrow_rain_support();
    if(!current_enemies || !Array.isArray(current_enemies)) return;
    const has_support = current_enemies.some(e => e && Array.isArray(e.spec) && e.spec.includes(73));
    if(!has_support) return;

    if(!arrow_rain_announced){
        arrow_rain_announced = true;
        log_message("[艾莉希尔]我们的人还在外面！每隔一阵子会有箭雨落下来——你自己看着躲！", "hero_regened");
    }

    arrow_rain_interval = setInterval(() => {
        if(!current_enemies){
            clear_arrow_rain_support();
            return;
        }
        const alive = current_enemies.filter(e => e && e.is_alive && e.stats);
        if(alive.length === 0){
            clear_arrow_rain_support();
            return;
        }
        log_message("[精灵小队]箭雨——！", "hero_regened");
        for(const enemy of alive){
            if(!enemy.stats) continue;
            const dmg = enemy.stats.max_health * 0.1;
            enemy.stats.health -= dmg;
            log_message(`箭雨对 ${enemy.name} 造成了 ${format_number(dmg)} 点伤害`, "enemy_attacked");
            if(enemy.stats.health <= 0){
                handle_enemy_death(enemy, dmg);
            }
        }
        if(current_enemies) update_displayed_health_of_enemies();
    }, 10000);
}

function clear_arrow_rain_support(){
    if(arrow_rain_interval){
        clearInterval(arrow_rain_interval);
        arrow_rain_interval = null;
    }
}

/** 安全取模板（避免拼错物品名时整个流程崩掉） */
function itemTemplate(name){
    if(!item_templates[name]){
        console.warn(`[v0.08] 缺少物品模板 "${name}"`);
        return item_templates["止血丹"];
    }
    return item_templates[name];
}

/** 安全解锁某条对话选项 */
function unlock_textline(dialogue_name, line_name){
    const d = dialogues?.[dialogue_name];
    if(!d){ console.warn(`[v0.08] 缺少对话 "${dialogue_name}"`); return; }
    if(!d.textlines[line_name]){ console.warn(`[v0.08] 对话 "${dialogue_name}" 缺少选项 "${line_name}"`); return; }
    if(!d.textlines[line_name].is_unlocked){
        d.textlines[line_name].is_unlocked = true;
        log_message(`你应该与 ${dialogue_name} 对话`, "dialogue_unlocked");
    }
}

// ======================================================================
// v0.08 石记杂货：后台自动增长收入的商铺
// ======================================================================
const SHOP_MAX_LEVEL = 10;
const shop_div = document.getElementById("shop_div");
let shop_ui_interval = null;

function shop_init(){
    if(!inf_combat.SHOP){
        inf_combat.SHOP = {
            level: 1,
            traffic: 10,        // 客流量
            beauty: 5,          // 美观度
            pending: 0,         // 未领取的收益
            boost_mult: 1,      // 塞货带来的临时倍率
            boost_until: 0,
        };
    }
    const S = inf_combat.SHOP;
    if(typeof S.level !== "number" || S.level < 1) S.level = 1;
    if(typeof S.traffic !== "number") S.traffic = 10;
    if(typeof S.beauty !== "number") S.beauty = 5;
    if(typeof S.pending !== "number") S.pending = 0;
    if(typeof S.boost_mult !== "number") S.boost_mult = 1;
    if(typeof S.boost_until !== "number") S.boost_until = 0;
    return S;
}

function shop_traffic_cap(){
    return 15 * shop_init().level;
}
function shop_beauty_cap(){
    return 12 * shop_init().level;
}

/** 每秒基础收入（未计塞货加成） */
function shop_base_rate(){
    const S = shop_init();
    return (1000 + 1200 * S.level) * (1 + S.traffic / 60) * (1 + S.beauty / 60);
}

/** 当前每秒实际收入 */
function shop_rate_per_sec(){
    const S = shop_init();
    const mult = Date.now() < S.boost_until ? S.boost_mult : 1;
    return shop_base_rate() * mult;
}

/** 后台累计收入，每秒调用一次 */
function shop_tick(){
    if(!inf_combat || !inf_combat.SHOP) return;
    const S = shop_init();
    const cap = shop_rate_per_sec() * 43200; // 最多累计12小时
    if(S.pending < cap){
        S.pending = Math.min(cap, S.pending + shop_rate_per_sec());
    }
}

function shop_level_up_cost(level){
    return Math.round(200000 * level * level);
}

function start_shop_minigame(){
    shop_init();
    if(!shop_div) return;
    shop_div.style.display = "inherit";
    action_div.style.display = "none";
    shop_refresh_deposit_select();
    shop_render();
    if(shop_ui_interval) clearInterval(shop_ui_interval);
    shop_ui_interval = setInterval(shop_render, 500);
}

function leave_shop(){
    if(shop_ui_interval){
        clearInterval(shop_ui_interval);
        shop_ui_interval = null;
    }
    if(shop_div) shop_div.style.display = "none";
    action_div.style.display = "";
    reload_normal_location();
}

function shop_render(){
    if(!inf_combat.SHOP || !shop_div || shop_div.style.display === "none") return;
    const S = shop_init();
    const mult = Date.now() < S.boost_until ? S.boost_mult : 1;

    // ★ 钱数用的是带金币图标的 HTML，必须用 innerHTML 写进去
    const setHTML = (id, val) => { const el = document.getElementById(id); if(el) el.innerHTML = val; };
    const setText = (id, val) => { const el = document.getElementById(id); if(el) el.innerText = val; };
    setText("shop_level", S.level);
    setText("shop_traffic", `${S.traffic} / ${shop_traffic_cap()}`);
    setText("shop_beauty", `${S.beauty} / ${shop_beauty_cap()}`);
    setHTML("shop_rate", format_money(Math.round(shop_rate_per_sec())) + "/秒");
    setHTML("shop_pending", format_money(Math.round(S.pending)));
    setText("shop_boost", mult > 1 ? `x${mult.toFixed(2)}（${Math.max(0, Math.ceil((S.boost_until - Date.now()) / 1000))}秒）` : "无");

    const up = document.getElementById("shop_upgrade_info_div");
    if(up){
        if(S.level >= SHOP_MAX_LEVEL){
            up.innerHTML = "<span style='color:gold'>店铺已达到最高等级</span>";
        } else {
            const need_traffic = 10 * S.level;
            const need_beauty = 8 * S.level;
            const c1 = S.traffic >= need_traffic;
            const c2 = S.beauty >= need_beauty;
            up.innerHTML =
                `升级到 Lv.${S.level + 1}: 花费 ${format_money(shop_level_up_cost(S.level))}` +
                ` | 客流量 ${S.traffic}/${need_traffic} <span style="color:${c1 ? '#6f6' : '#f66'}">${c1 ? "✔" : "✘"}</span>` +
                ` | 美观度 ${S.beauty}/${need_beauty} <span style="color:${c2 ? '#6f6' : '#f66'}">${c2 ? "✔" : "✘"}</span>`;
        }
    }
}

function shop_refresh_deposit_select(){
    const sel = document.getElementById("shop_deposit_select");
    if(!sel) return;
    const old = sel.value;
    sel.innerHTML = "";
    Object.keys(character.inventory).forEach(key => {
        const entry = character.inventory[key];
        if(!entry || !entry.item || entry.count <= 0) return;
        const item = entry.item;
        if(!item.tags || !item.tags.item) return;
        if(item.tags.equippable) return; // 装备不塞货架
        const opt = document.createElement("option");
        opt.value = key;
        // <option> 里不能放 HTML，这里用纯数字（金币图标放到按钮旁边说明）
        opt.textContent = `${item.name} ×${entry.count}（价值 ${format_number(item.getValue())} C）`;
        sel.appendChild(opt);
    });
    if(old && Array.from(sel.options).some(o => o.value === old)){
        sel.value = old;
    }
}

function shop_advertise(){
    const S = shop_init();
    const cost = 50000 * S.level;
    if(S.traffic >= shop_traffic_cap()){
        log_message("客流量已经到这家店能接待的上限了，先升级店铺吧。", "enemy_enhanced");
        return;
    }
    if(character.money < cost){
        log_message(`宣传需要 ${format_money(cost)}，你的钱不够。`, "enemy_enhanced");
        return;
    }
    character.money -= cost;
    update_displayed_money();
    const gain = 2 + Math.floor(Math.random() * 3);
    const before = S.traffic;
    S.traffic = Math.min(shop_traffic_cap(), S.traffic + gain);
    log_message(`花钱宣传了一轮：客流量 ${before} → ${S.traffic}。`, "location_reward");
    shop_render();
}

function shop_decorate(){
    const S = shop_init();
    const cost = 80000 * S.level;
    if(S.beauty >= shop_beauty_cap()){
        log_message("铺子已经装得很体面了，再装下去石猛该心疼了。", "enemy_enhanced");
        return;
    }
    if(character.money < cost){
        log_message(`装修需要 ${format_money(cost)}，你的钱不够。`, "enemy_enhanced");
        return;
    }
    character.money -= cost;
    update_displayed_money();
    const gain = 1 + Math.floor(Math.random() * 2);
    const before = S.beauty;
    S.beauty = Math.min(shop_beauty_cap(), S.beauty + gain);
    log_message(`重新拾掇了一遍铺面：美观度 ${before} → ${S.beauty}。`, "location_reward");
    shop_render();
}

function shop_upgrade(){
    const S = shop_init();
    if(S.level >= SHOP_MAX_LEVEL){
        log_message("石记杂货已经是主城第一块招牌了。", "enemy_enhanced");
        return;
    }
    const cost = shop_level_up_cost(S.level);
    if(S.traffic < 10 * S.level){
        log_message(`客流量不足（需要 ${10 * S.level}），多宣传宣传吧。`, "enemy_enhanced");
        return;
    }
    if(S.beauty < 8 * S.level){
        log_message(`美观度不足（需要 ${8 * S.level}），先把店面收拾好。`, "enemy_enhanced");
        return;
    }
    if(character.money < cost){
        log_message(`升级需要 ${format_money(cost)}，你的钱不够。`, "enemy_enhanced");
        return;
    }
    character.money -= cost;
    update_displayed_money();
    S.level += 1;
    log_message(`【石记杂货】升级到 Lv.${S.level}！收入上限与客流量上限都提高了。`, "location_unlocked");
    shop_render();
}

function shop_collect(){
    const S = shop_init();
    const amount = Math.floor(S.pending);
    if(amount <= 0){
        log_message("还什么都没卖出去呢。", "enemy_enhanced");
        return;
    }
    S.pending -= amount;
    character.money += amount;
    update_displayed_money();
    log_message(`从【石记杂货】取回 ${format_money(amount)}。`, "location_reward");
    shop_render();
}

function shop_deposit(){
    const S = shop_init();
    const sel = document.getElementById("shop_deposit_select");
    if(!sel || sel.value === ""){
        log_message("没有可以摆上货架的东西。", "enemy_enhanced");
        return;
    }
    const key = sel.value;
    const entry = character.inventory[key];
    if(!entry || entry.count <= 0) return;

    const item = entry.item;
    const value = item.getValue();
    // 货物越值钱，拉动的收入越高（相当于"一分钟的营业额"，上限 +1.5 倍）
    const add = Math.max(0.05, Math.min(1.5, value / Math.max(1, shop_rate_per_sec() * 60)));
    S.boost_mult = Math.min(4, (Date.now() < S.boost_until ? S.boost_mult : 1) + add);
    S.boost_until = Date.now() + 120000;

    remove_from_character_inventory([{ item_key: key, item_count: 1 }]);
    log_message(`把【${item.name}】摆上了货架：收入 x${S.boost_mult.toFixed(2)}，持续 120 秒。`, "location_reward");

    shop_refresh_deposit_select();
    shop_render();
}

window.leave_shop = leave_shop;
window.shop_advertise = shop_advertise;
window.shop_decorate = shop_decorate;
window.shop_upgrade = shop_upgrade;
window.shop_collect = shop_collect;
window.shop_deposit = shop_deposit;
window.start_shop_minigame = start_shop_minigame;

// 商铺后台收入（即使不打开界面也会累积）
setInterval(shop_tick, 1000);

// 灵田后台自动模式的定时器
setInterval(() => {
    if(inf_combat && inf_combat.FARM && inf_combat.FARM.auto) {
        farm_auto_tick();
    }
}, 3000);

run();

//Verify_Game_Objects();
//window.Verify_Game_Objects = Verify_Game_Objects;

if(is_on_dev()) {
    log_message("It looks like you are playing on the dev release. It is recommended to keep the developer console open (in Chrome/Firefox/Edge it's at F12 => 'Console' tab) in case of any errors/warnings appearing in there.", "notification");

    if(localStorage[dev_backup_key]) {
        update_backup_load_button(JSON.parse(localStorage[dev_backup_key]).saved_at);
    } else {
        update_backup_load_button();
    }

    if(localStorage[save_key]) {
        update_other_save_load_button(JSON.parse(localStorage[save_key]).saved_at || "", true);
    } else {
        update_other_save_load_button(null, true);
    }
} else {
    if(localStorage[backup_key]) {
        update_backup_load_button(JSON.parse(localStorage[backup_key]).saved_at);
    } else {
        update_backup_load_button();
    }

    if(localStorage[dev_save_key]) {
        update_other_save_load_button(JSON.parse(localStorage[dev_save_key]).saved_at || "");
    } else {
        //update_other_save_load_button();
    }
}

export { current_enemies, can_work, 
        current_location, active_effects, 
        enough_time_for_earnings, add_xp_to_skill, 
        get_current_book, unlock_location,get_enemy_killcount,
        last_location_with_bed, 
        last_combat_location, 
        inf_combat,
        current_stance, selected_stance,
        faved_stances, options,
        update_quests,
        global_flags,
        total_crafting_successes,total_crafting_attempts,
        get_time_passed,family_data,init_family,
        realm_rate,
        character_equip_item, get_baby_cost,
        // ★ v0.10 词条相关（供调试/测试调用）
        enemyIncomingDamage, heroWeaponIs, heroTraitDamageMul,
        // ★ v0.12 炼丹大会布置（供调试/测试调用）
        meet_prep_tick, repair_meet_dialogue,
        // ★ v0.11 序 审问后续（供调试/测试调用）
        sync_interrogation_clue, quest_hint_text,
        // ★ v0.11 常驻委托批量交付（供调试/测试调用）
        repeat_turnin,
        // ★ v0.11 技能进化（供调试/测试调用）
        skill_evo_status, skill_evo_buy, skill_evo_add, skill_evo_reset,
        skill_evo_recalc, skill_evo_next_cost, SKILL_EVO_NODES,
        repair_skill_evo_unlock, refresh_skill_evo_labels, enemy_killcount,
        repair_train_unlock, repair_train_defense_routes, repair_return_shadow_unlocks, pet_awakening,
        // ★ v0.11 批次① 火车剧情（供调试/测试调用）
        train_board_enter, train_alarm_start, train_arrive_finish,
        train_to_habitat, habitat_purify, pet_contract, apply_pet_bonus,
        repair_habitat_unlock };