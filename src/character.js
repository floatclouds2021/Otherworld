"use strict";

import { InventoryHaver } from "./inventory.js";
import { skills, weapon_type_to_skill } from "./skills.js";
import { update_displayed_character_inventory, update_displayed_equipment, 
         update_displayed_stats,
         format_number,log_message , 
         update_displayed_health, 
         update_displayed_skill_xp_gain, update_all_displayed_skills_xp_gain,
         update_displayed_xp_bonuses,reload_bestiary} from "./display.js";
import { active_effects, current_location, current_stance, update_quests, inf_combat,
        add_xp_to_skill
} from "./main.js";
import { current_game_time } from "./game_time.js";
import { stances } from "./combat_stances.js";
import {item_templates} from "./items.js";

import {get_unlocked_skill_rewards, get_next_skill_milestone } from "./skills.js";

// ======================================================================
// 护甲套装效果
// key 必须与 Armor.getSetName() 返回的字符串一致
// thresholds: 件数 -> { stats: {...}, description: "..." }
// stats 格式与技能里程碑一致：{ flat, multiplier }
// 只对 head / torso / legs / feet 4 个槽生效
// ======================================================================
const ARMOR_SETS = {
    // 观星偏进攻/机动，与黑铁的防御+生命路线错开；4件档包含2件档，不重复叠加。
    "观星": {name:"观星套装", thresholds:{
        2:{stats:{agility:{multiplier:1.05},crit_rate:{flat:0.01}},description:"敏捷 +5%，暴击率 +1个百分点"},
        4:{stats:{agility:{multiplier:1.10},crit_rate:{flat:0.02},attack_power:{multiplier:1.04}},description:"敏捷 +10%，暴击率 +2个百分点，攻击 +4%（含两件套）"}
    }},
    "回声": {name:"回声套装", thresholds:{
        2:{stats:{defense:{multiplier:1.08},max_health:{multiplier:1.04}},
           description:"防御 +8%，生命上限 +4%"},
        4:{stats:{defense:{multiplier:1.12},max_health:{multiplier:1.08},agility:{multiplier:1.04}},
           description:"防御 +12%，生命上限 +8%，敏捷 +4%（含两件套）"}
    }},
    "黑铁": {name:"黑铁套装", thresholds:{
        2:{stats:{defense:{multiplier:1.15},max_health:{multiplier:1.05}},description:"防御 +15%，生命上限 +5%"},
        4:{stats:{defense:{multiplier:1.25},max_health:{multiplier:1.15}},description:"防御 +25%，生命上限 +15%（含两件套）"}
    }},
    "木": {
        name: "木甲套装",
        thresholds: {
            2: {
                stats: { max_health: { flat: 20 } },
                description: "生命上限 +20",
            },
            4: {
                stats: { max_health: { flat: 50 }, defense: { flat: 3 } },
                description: "生命上限 +50，防御 +3",
            },
        },
    },
    "生命木": {
        name: "生命木套装",
        thresholds: {
            2: {
                stats: { max_health: { flat: 150 } },
                description: "生命上限 +100",
            },
            4: {
                stats: { max_health: { flat: 300 }, health_regeneration_flat: { flat: 40 } },
                description: "生命上限 +300，生命回复 +40",
            },
        },
    },
    "铁制": {
        name: "铁制套装",
        thresholds: {
            2: {
                stats: { defense: { flat: 50 } },
                description: "防御力 +50",
            },
            4: {
                stats: { defense: { flat: 150 }},
                description: "防御力 +150",
            },
        },
    },	
    // ★ v0.09 晶化铁套：偏全属性
    "晶铁": {
        name: "晶铁套装",
        thresholds: {
            2: {
                stats: {
                    attack_power: { flat: 500 },
                    defense:      { flat: 500 },
                    agility:      { flat: 500 },
                    max_health:   { flat: 5000 },
                },
                description: "攻击/防御/敏捷 +500，生命上限 +5000",
            },
            4: {
                stats: {
                    attack_power: { flat: 1000 },
                    defense:      { flat: 1000 },
                    agility:      { flat: 1000 },
                    max_health:   { flat: 10000 },
                },
                description: "攻击/防御/敏捷 +1000，生命上限 +10000",
            },
        },
    },
    // 想加更多套装，照这个格式继续写就行
    // 例如给"铁制"系列在 items.js 里加 set_name: "铁制"，然后这里加一条：
    // "铁制": {
    //     name: "铁制套装",
    //     thresholds: {
    //         2: { stats: { defense: { flat: 5 } }, description: "防御 +5" },
    //         4: { stats: { defense: { flat: 15 }, max_health: { flat: 100 } }, description: "防御 +15，生命上限 +100" },
    //     },
    // },
};

class Hero extends InventoryHaver {
        constructor() {
                super();
        }
}

const base_block_chance = 0.75; //+20 from the skill

const character = new Hero();
character.name = "异界来客";
character.titles = {};
character.base_stats = {
        max_health: 50, 
        health: 50,
        health_regeneration_flat: 0, //in combat
        health_regeneration_percent: 0, //too op
       
        attack_power: 1, 
        defense: 0,
        agility: 1, 
        attack_speed: 1, 
        crit_rate: 0.01, 
        crit_multiplier: 1.5,


        block_strength: 0,
        block_chance: 0,
        evasion_points: 0, //EP
        attack_points: 0, //AP
        strength: 10, 
        dexterity: 10, 
        intuition: 10,
        attack_mul: 1,
        luck:1,
        SCGV:30,
};


character.stats = {};
character.stats.full = {...character.base_stats};
character.stats.environment_toxic_damage = 0;
character.stats.total_flat = {};
character.stats.total_multiplier = {};
/*
max_health: 0, 
health_regeneration_flat: 0, //in combat
agility: 0, 
attack_speed: 0, 
crit_rate: 0, 
crit_multiplier: 0,
attack_power: 0, 
defense: 0,

characters.stats.flat为加算加成，multiplier为乘算加成。
其中有细分加成的来源。
*/
character.stats.flat = {
    level: {},
    skills: {},
    equipment: {},
    skill_milestones: {},
    books: {},
    light_level: {},
    environment: {},
    gems: {},
    coins: {},
    pills: {},   // ★ 新增：永久属性丹提供的加成	
};

character.stats.multiplier = {
    skills: {},
    skill_milestones: {},
    equipment: {},
    books: {},
    stance: {},
    light_level: {},
    environment: {},
    level: {},
    coins: {},
};

// 套装加成：独立于上面的 flat/multiplier，各自也是 { stat: number } 结构
character.stats.flat.armor_set = {};
character.stats.multiplier.armor_set = {};
// 观星共鸣印为一次性永久属性来源，按存档标记即时计算。
character.stats.flat.observatory_resonance = {};

// 当前激活的套装（{ set_name: { count, threshold, description } }）
character.active_armor_sets = {};

character.xp_bonuses = {};

character.bonus_skill_levels = {};
// ★ v0.11 技能进化：三个武器被动的额外等级（main.js 的 skill_evo_recalc 写入）
character.skill_evo_levels = {};
character.xp_bonuses.total_multiplier = {
        hero: 1,
        all: 1,
        all_skill: 1,
};

character.xp_bonuses.multiplier = {
        levels: {},
        skills: {},
        skill_milestones: {},
        equipment: {},
        books: {},
        gems: {},
};

character.equipment = {
        head: null, torso: null, 
        arms: null, ring: null, 
        weapon: null, "off-hand": null,
        legs: null, feet: null, 
        amulet: null, artifact: null,

        axe: null, 
        pickaxe: null,
        sickle: null,
};
character.money = 0;

// ★ v0.10 词缀洗练结果：部件id -> 词条name（Weapon 构造时优先读取）
character.trait_roll = {};

character.C_scaling = {
        "40G":0,
        "THU":0,
};

const base_xp_cost = 10;
character.xp = {
        current_level: 0, total_xp: 0, current_xp: 0, xp_to_next_lvl: base_xp_cost, 
        total_xp_to_next_lvl: base_xp_cost, base_xp_cost: base_xp_cost, xp_scaling: 1.8
};
character.starting_xp = character.xp;
character.get_xp_bonus = function(){
        return (character.xp_bonuses.total_multiplier.hero || 1) * (character.xp_bonuses.total_multiplier.all || 1) * (character.stats.full.luck || 1);
}
character.get_hero_realm = function(){
        if(character.xp.current_level >= 28) return character.xp.current_level - 2;//天空级破限[28]记为天空巅峰[26]。
        if(character.xp.current_level >= 18) return character.xp.current_level - 1;//大地级破限[18]记为大地巅峰[17]。
        return character.xp.current_level;
}
character.upgrade_effects = function(lvl){
        if(lvl == 9){
                const effect = document.getElementById('screen_effect');
                effect.classList.add('active');
                effect.addEventListener('animationend', () => {
                       effect.classList.remove('active');
                }, { once: true });
                const E_body = document.body;
                E_body.classList.add('terra_root');
        }//大地1
        else if(lvl==12){
                const effect = document.getElementById('screen_effect');
                effect.classList.add('orbit-single');
                effect.addEventListener('animationend', () => {
                effect.classList.remove('orbit-single');}, { once: true });
        }//大地4
        else if(lvl==15){
                const effect = document.getElementById('screen_effect');
                effect.classList.add('orbit-double');
                effect.addEventListener('animationend', () => {
                effect.classList.remove('orbit-double');}, { once: true });
        }//大地7
        if(lvl == 19){
                const effect = document.getElementById('sky_effect');
                effect.classList.add('sky-break');
                effect.addEventListener('animationend', () => {
                       effect.classList.remove('sky-break');
                }, { once: true });
                const E_body = document.body;
                E_body.classList.add('sky_root');
        }//天空1
        if(lvl == 29){
                const effect = document.getElementById('cloudy_effect');
                effect.classList.add('cloudy-break');
                const main = document.getElementById('global_content');
                main.classList.add('cloudy-break');
                effect.addEventListener('animationend', () => {
                       effect.classList.remove('cloudy-break');
                       main.classList.remove('cloudy-break');
                        E_body.classList.add('cloudy_root');
                }, { once: true });
                
                const E_body = document.body;
                E_body.classList.remove('sky_root');
                E_body.classList.add('cloudy_root_proto');

        }//云霄1
}

character.add_xp = function ({xp_to_add, use_bonus = true},ignore_cap) {
        if(use_bonus) {
                xp_to_add *= character.get_xp_bonus();
        }
        //character.xp.total_xp += xp_to_add;
        ignore_cap = ignore_cap || 0;

    
        character.xp.current_xp += xp_to_add;//获取经验值
        //levelup
        let levelupresult = "";
        while(character.xp.current_xp >= window.REALMS[character.xp.current_level+1][4])
        {
                let gains = "";
                if(character.xp.current_level == 9){
                        //character.xp.total_xp -= character.xp.current_xp - 99999999 ;
                        if(ignore_cap <= 0){
                                character.xp.current_xp = 59999999;
                                return `<b>被<span class="realm_terra">纳气境瓶颈</span>限制 - 经验已锁定</b>`
                        }
                        else character.upgrade_effects(10);
                }
                if(character.xp.current_level == 19){
                        //character.xp.total_xp -= character.xp.current_xp - 99999999 ;
                        if(ignore_cap <= 1){
                                character.xp.current_xp = 9999.9999e8;
                                return `<b>被<span class="realm_sky">天空级瓶颈</span>限制 - 经验已锁定</b>`
                        }
                        else character.upgrade_effects(20);
                }
                if(character.xp.current_level == 28){
                        //character.xp.total_xp -= character.xp.current_xp - 99999999 ;
                        if(ignore_cap <= 2){
							character.xp.current_xp = 21.5999e16;   // [29][4] 稍微减一点
							return `<b>被<span class="realm_cloudy">云霄级瓶颈</span>限制 - 经验已锁定</b>`
                        }
                        else character.upgrade_effects(29);
                }
                character.xp.current_level += 1;
                if(character.xp.current_level>9) character.upgrade_effects(character.xp.current_level);
                let this_realm = window.REALMS[character.xp.current_level];
                let realm_spd_gain = 0;
                if(this_realm[0]==3) realm_spd_gain = 0.1;
                if(this_realm[0]==6) realm_spd_gain = 0.15;//两个分境界的攻速提升

                character.xp.current_xp -= this_realm[4];
                //真实-提高属性
                character.stats.flat.level.max_health = (character.stats.flat.level.max_health || 0) + this_realm[3];
                character.stats.flat.level.health = character.stats.flat.level.max_health;
                character.stats.flat.level.agility = (character.stats.flat.level.agility || 0) + this_realm[2];
                character.stats.flat.level.defense = (character.stats.flat.level.defense || 0) + this_realm[2];
                character.stats.flat.level.attack_power = ( character.stats.flat.level.attack_power || 0) + this_realm[2] * 2; 
                character.stats.flat.level.attack_speed = ( character.stats.flat.level.attack_speed || 0) + realm_spd_gain;
                
                let total_skill_xp_multiplier = 1.1;
                if(this_realm[0]>=3) total_skill_xp_multiplier += 0.05;
                if(this_realm[0]>=6) total_skill_xp_multiplier += 0.05;
                //升级之后技能领悟力变强，境界越高越明显
                if(this_realm[0]>=9) total_skill_xp_multiplier += 0.05;
                if(this_realm[0]>=19) total_skill_xp_multiplier += 0.15;
                if(this_realm[0]>=29) total_skill_xp_multiplier += 0.20;
                //微尘10% 万物15% 潮汐20% 大地25% 天空40% 云霄60%
                character.xp_bonuses.multiplier.levels.all_skill = (character.xp_bonuses.multiplier.levels.all_skill || 1) * total_skill_xp_multiplier;

                //显示-提高属性
                gains += `攻击提高了${format_number(this_realm[2] * 2)}<br>`;
                gains += `防御,敏捷提高了${format_number(this_realm[2])}<br>`;
                gains += `生命上限提高了${format_number(this_realm[3])}<br>`;
                if(realm_spd_gain != 0) gains += `小阶段突破，攻击速度额外增加${realm_spd_gain}<br>`;
                if(this_realm[0]==10)
                {
                        //add_to_character_inventory([{item: item_templates["微火"], count: 1}]);
                        gains += `大境界突破，获取特殊能力<span style="color:#ff8080">【微火】</span>！<br>`;
                        gains += `角色属性<span style="color:#66ccff">【普攻倍率】</span>现已解锁！<br>`;
                        add_to_character_inventory([{item: item_templates["微火"], count: 1}]);
                        gains += `心之境界一重 - 宝石吞噬者 现已解锁！<br>`;
                }
                if(this_realm[0]>=9 && this_realm[0]<=17)
                {
                        let A_mul_gain = (this_realm[0]==9?0.2:0.1);
                        character.stats.flat.level.attack_mul = ( character.stats.flat.level.attack_mul || 0) + A_mul_gain;
                        gains += `<span style="color:#66ccff">普攻倍率</span>增加了${A_mul_gain.toFixed(2)}<br>`;
                }
                if(this_realm[0]==20)
                {
                        //add_to_character_inventory([{item: item_templates["微火"], count: 1}]);
                        if(skills["Neko_Realm"].current_level <= 20){
                                gains += `大境界突破，【燃灼术】获取了9999兆经验！<br>`;
                        }
                        else{
                                gains += `大境界突破，【火灵幻海】获取了9999兆经验...?<br>`;
                                gains += `怎么领悟已经突破了哇。也太能刷了叭。<br>`;
                        }
                        add_xp_to_skill({skill: skills["Neko_Realm"], xp_to_add: 9999e12,should_info:true,use_bonus:false},);
                        gains += `角色属性<span style="color:#ffee11">【幸运】</span>现已解锁！<br>`;
                        gains += `同时，【暴击】属性被浓缩了！<br>【暴击概率】降低为四分之一，【暴击伤害】提高了四倍！<br>`;
                        character.stats.multiplier.level.crit_rate = 0.25;
                        character.stats.multiplier.level.crit_multiplier = 4;
                        gains += `心之境界二重 - 贪婪之神 现已解锁！<br>`;
                        gains += `基础时间流速: 6min -> 48min!<br>`;
                }
                if(this_realm[0]==29)
                {
                        if(skills["Neko_Realm"].current_level <= 44){
                                gains += `大境界突破，【出云落月[领域四重]】获取了9999秭经验！<br>`;
                        }
                        else{
                                gains += `大境界突破，【出云落月[领域五重]】获取了9999秭经验...?<br>`;
                                gains += `怎么领悟已经突破了哇。也太能刷了叭。<br>`;
                        }
                        add_xp_to_skill({skill: skills["Neko_Realm"], xp_to_add: 9999e24,should_info:true,use_bonus:false},);
                        gains += `所有状态效果已清除！<br>`;

                        Object.keys(active_effects).forEach(key => {
                        delete active_effects[key];
                        });

                        gains += `角色属性<span style="color:#ff11dd">【宝石软上限起始倍率(SCGV)】</span>现已解锁！<br>`;
                        gains += `心之境界三重 - 信仰祭坛 现已解锁！ <br>`;
                        gains += `基础时间流速: 48min -> 288min!<br>`;
                }


                if(this_realm[0]>=19 && this_realm[0]<=27)
                {
                        let Luck_gain = (this_realm[0]==19?0.2:0.1);
                        character.stats.flat.level.luck = ( character.stats.flat.level.luck || 0) + Luck_gain;
                        gains += `<span style="color:#ffee11">幸运</span>增加了${Luck_gain.toFixed(2)}<br>`;
                }

                if(this_realm[0]>=29 && this_realm[0]<=37)
                {
                        let SCGV_gain = (this_realm[0]==29?4:2);
                        character.stats.flat.level.SCGV = ( character.stats.flat.level.SCGV || 0) + SCGV_gain;
                        gains += `<span style="color:#ff11dd"> SCGV </span>增加了${SCGV_gain.toFixed(2)}<br>`;
                }


                gains += `技能经验倍率提高了${Math.round(total_skill_xp_multiplier*100-100)}%<br>`;
                gains += `生命值完全恢复了<br>`;
                let lvl_display = this_realm[1];
                if(this_realm[0]<=8) lvl_display=`<span class="realm_basic">${this_realm[1]}</span>`;
                if(this_realm[0]>=9) lvl_display=`<span class="realm_terra">${this_realm[1]}</span>`;
                if(this_realm[0]>=19) lvl_display=`<span class="realm_sky">${this_realm[1]}</span>`;
                if(this_realm[0]>=29) lvl_display=`<span class="realm_cloudy">${this_realm[1]}</span>`;
                
                levelupresult += `${character.name} 境界突破，达到 ${lvl_display} <br>${gains}`;
                update_quests();
        }
        if(levelupresult != ""){
                return levelupresult;
        }
        
}

/**
 * gets bonuses to stats based on current level and level passed as param
 * @param {Number} level 
 * @returns stats bonuses from leveling
 */

/**
 * adds skill milestone bonuses to character stats
 * called when a new milestone is reached
 * @param {{flats, multipliers}} bonuses 
 */
character.stats.add_skill_milestone_bonus = function ({stats = {}, xp_multipliers = {}}) {
        Object.keys(stats).forEach(stat => {
                if(stats[stat].flat) {
                        character.stats.flat.skill_milestones[stat] = (character.stats.flat.skill_milestones[stat] || 0) + stats[stat].flat;
                }
                if(stats[stat].multiplier) {
                        character.stats.multiplier.skill_milestones[stat] = (character.stats.multiplier.skill_milestones[stat] || 1) * stats[stat].multiplier;
                }
        });

        if(xp_multipliers?.hero) {
                character.xp_bonuses.multiplier.skills.hero = (character.xp_bonuses.multiplier.skills.hero || 1) * xp_multipliers.hero;
        }
        if(xp_multipliers?.all) {
                character.xp_bonuses.multiplier.skills.all = (character.xp_bonuses.multiplier.skills.all || 1) * xp_multipliers.all;
        }
        if(xp_multipliers?.all_skill) {
                character.xp_bonuses.multiplier.skills.all_skill = (character.xp_bonuses.multiplier.skills.all_skill || 1) * xp_multipliers.all_skill;
        }

        Object.keys(skills).forEach(skill => {
                if(xp_multipliers[skill]) {
                        character.xp_bonuses.multiplier.skills[skill] = (character.xp_bonuses.multiplier.skills[skill] || 1) * xp_multipliers[skill];
                }
        });
}

/**
 * adds skill milestone bonuses to character stats
 * called when a new milestone is reached
 * @param {{flats, multipliers}} bonuses 
 */
character.stats.add_book_bonus = function ({multipliers = {}, xp_multipliers = {}}) {
        Object.keys(character.base_stats).forEach(stat => {
                if(multipliers[stat]) {
                        character.stats.multiplier.books[stat] = (character.stats.multiplier.books[stat] || 1) * multipliers[stat];
                }
        });
       
        if(xp_multipliers?.hero) {
                character.xp_bonuses.multiplier.skills.hero = (character.xp_bonuses.multiplier.skills.hero || 1) * xp_multipliers.hero;
        }
        if(xp_multipliers?.all) {
                character.xp_bonuses.multiplier.skills.all = (character.xp_bonuses.multiplier.skills.all || 1) * xp_multipliers.all;
        }
        if(xp_multipliers?.all_skill) {
                character.xp_bonuses.multiplier.skills.all_skill = (character.xp_bonuses.multiplier.skills.all_skill || 1) * xp_multipliers.all_skill;
        }

        Object.keys(skills).forEach(skill => {
                if(xp_multipliers[skill]) {
                        character.xp_bonuses.multiplier.skills[skill] = (character.xp_bonuses.multiplier.skills[skill] || 1) * xp_multipliers[skill];
                }
        });
}

character.stats.add_active_effect_bonus = function() {
        character.stats.flat.active_effect = {};
        character.stats.multiplier.active_effect = {};
        Object.values(active_effects).forEach(effect => {
                for(const [key, value] of Object.entries(effect.effects.stats)) {
                        if(value.flat) {
                                character.stats.flat.active_effect[key] = (character.stats.flat.active_effect[key] || 0) + value.flat;
                        }

                        if(value.multiplier) {
                                character.stats.multiplier.active_effect[key] = (character.stats.multiplier.active_effect[key] || 1) * value.multiplier;
                        }
                }
        });
}

character.stats.add_gem_bonus = function(){
        inf_combat.VP =inf_combat.VP || {num:0};
        inf_combat.MP = inf_combat.MP || 0;
        inf_combat.InP = inf_combat.InP || 0;
        character.xp_bonuses.multiplier.gems.all_skill = Math.pow(inf_combat.VP.num+1,0.07) || 1;
        character.stats.multiplier.coins.luck = Math.pow(inf_combat.MP+1,0.10);
        character.stats.flat.coins.SCGV = 0.5*(Math.log10(inf_combat.InP+1) ** 1.5);
        //luck bonus
        //函数:心境1-3重载
}

//新增
character.stats.add_armor_set_bonus = function() {
    const prev_sets = character.active_armor_sets || {};

    // 清空旧加成
    character.stats.flat.armor_set = {};
    character.stats.multiplier.armor_set = {};

    // 统计 4 个主防具槽的套装件数
    const set_counts = {};
    const armor_slots = ["head", "torso", "legs", "feet"];
    for(const slot of armor_slots) {
        const item = character.equipment[slot];
        if(!item || typeof item.getSetName !== "function") continue;
        const set_name = item.getSetName();
        if(!set_name) continue;
        set_counts[set_name] = (set_counts[set_name] || 0) + 1;
    }

    // 对每个达到阈值的套装，取"最高的达成档位"，应用其 stats
    const new_sets = {};
    for(const set_name in set_counts) {
        const set_def = ARMOR_SETS[set_name];
        if(!set_def) continue;
        const count = set_counts[set_name];
        const tiers = Object.keys(set_def.thresholds).map(Number).sort((a, b) => b - a);
        for(const threshold of tiers) {
            if(count >= threshold) {
                const base_tier = set_def.thresholds[threshold];
                const resonated = set_name === "观星" && threshold === 4 &&
                    !!window.global_flags?.observatory_resonance_awakened;
                const applied = resonated ? {
                    stats:{agility:{multiplier:1.12},crit_rate:{flat:0.03},attack_power:{multiplier:1.06}},
                    description:"【观星共鸣】敏捷 +12%，暴击率 +3个百分点，攻击 +6%（含两件套）"
                } : base_tier;
                new_sets[set_name] = { count, threshold, description: applied.description };

                const stats = applied.stats || {};
                for(const stat in stats) {
                    if(stats[stat].flat) {
                        character.stats.flat.armor_set[stat] = (character.stats.flat.armor_set[stat] || 0) + stats[stat].flat;
                    }
                    if(stats[stat].multiplier) {
                        character.stats.multiplier.armor_set[stat] = (character.stats.multiplier.armor_set[stat] || 1) * stats[stat].multiplier;
                    }
                }
                break; // 只取最高的一档
            }
        }
    }

    // 对比前后状态，只在真正变化时打 log
    for(const set_name in new_sets) {
        const prev = prev_sets[set_name];
        const curr = new_sets[set_name];
        if(!prev) {
            const set_def = ARMOR_SETS[set_name];
            log_message(`[${set_def.name}] 激活 ${curr.threshold} 件套：${curr.description}`, "location_unlocked");
        } else if(prev.threshold !== curr.threshold) {
            const set_def = ARMOR_SETS[set_name];
            const verb = curr.threshold > prev.threshold ? "提升到" : "降低为";
            log_message(`[${set_def.name}] 套装效果${verb} ${curr.threshold} 件套：${curr.description}`, "location_unlocked");
        } else if(prev.description !== curr.description) {
            // 已穿齐四件套时使用共鸣印，不需要重穿装备即可更新说明与属性。
            log_message(`[${ARMOR_SETS[set_name].name}] 套装共鸣已更新：${curr.description}`, "location_unlocked");
        }
    }
    for(const set_name in prev_sets) {
        if(!new_sets[set_name]) {
            const set_def = ARMOR_SETS[set_name];
            log_message(`[${set_def?.name || set_name}] 套装效果消失`, "enemy_enhanced");
        }
    }

    character.active_armor_sets = new_sets;
};

/**
 * add all stat bonuses from equipment, including def/atk
 * called on equipment changes
 */
character.stats.add_all_equipment_bonus = function() {
        
        //reset as they will be recalculated
        character.stats.flat.equipment = {};
        character.stats.multiplier.equipment = {};
        character.bonus_skill_levels = {};

        //iterate over slots
        Object.keys(character.equipment).forEach(slot => {
                if(!character.equipment[slot]) {
                        return;
                }
                
                if(character.equipment[slot].getDefense) {
                        character.stats.flat.equipment.defense = (character.stats.flat.equipment.defense || 0) + character.equipment[slot].getDefense();
                }
                let stats = character.equipment[slot].getStats()

                //iterate over stats in slotted item
                Object.keys(stats).forEach(stat => {
                        if(stats[stat].flat) {
                                character.stats.flat.equipment[stat] = (character.stats.flat.equipment[stat] || 0) + stats[stat].flat;
                        }

                        if(stats[stat].multiplier) {
                                character.stats.multiplier.equipment[stat] = (character.stats.multiplier.equipment[stat] || 1) * stats[stat].multiplier;
                        }
                });

                let S_levels = character.equipment[slot].bonus_skill_levels;
                
                Object.keys(S_levels).forEach(S_name => {
                        
                        if(S_levels[S_name] > 0) {
                                if(character.bonus_skill_levels[S_name] == undefined)
                                {
                                        character.bonus_skill_levels[S_name] = S_levels[S_name];
                                }
                                else
                                {
                                        character.bonus_skill_levels[S_name] += S_levels[S_name];
                                }
                        }

                });
        });

        character.stats.add_weapon_type_bonuses();
        //add weapon speed bonus (technically a bonus related to equipment, so its in this function)


		character.stats.add_armor_set_bonus();   // ★ 新增这一行       

}




character.stats.add_weapon_type_bonuses = function() {
        
        character.stats.multiplier.skills.attack_power = 1;
        character.stats.multiplier.skills.attack_speed = skills["Running"].get_coefficient("multiplicative");
        if(character.equipment.weapon == null) {
                //没有武器 = 加成很少 Unarmed可以去死了！
                character.stats.multiplier.skills.crit_rate = (skills["Unarmed"].get_coefficient());
                character.stats.multiplier.skills.attack_mul = 1;
        } else {
                character.stats.multiplier.skills.crit_rate = skills[weapon_type_to_skill[character.equipment.weapon.weapon_type]].get_coefficient();
                character.stats.multiplier.skills.attack_mul = 1;
                if(character.equipment.weapon.weapon_type == "moonwheel")
                {
                        let phase = Math.floor(skills["Moonwheels"].current_level / 20);
                        let phase_mul = {0:1,1:3,2:6,3:10,4:16,5:24,6:32};
                        character.stats.multiplier.skills.attack_mul = phase_mul[phase];
                }
                //character.stats.multiplier.skills.attack_points = skills[weapon_type_to_skill[character.equipment.weapon.weapon_type]].get_coefficient()**0.3333;
        }
		// 【千机伞】的 weapon_type 仍是实际武器类型；带伞词条也应享受剑心被动。
		const weapon = character.equipment.weapon;
		const countsAsSword = weapon?.weapon_type === "sword" ||
			!!weapon?.traits?.some(trait => trait?.name === "umbrella");
		if(countsAsSword && window.global_flags?.is_sword_heart_unlocked) {
			const lv = skills["Swords"].current_level + (character.skill_evo_levels?.Swords || 0);
			const mul = 1 + lv * 0.005; // 每级+0.5%
			character.stats.multiplier.skills.attack_power = (character.stats.multiplier.skills.attack_power || 1) * mul;
			character.stats.multiplier.skills.defense = (character.stats.multiplier.skills.defense || 1) * mul;
			character.stats.multiplier.skills.agility = (character.stats.multiplier.skills.agility || 1) * mul;
			character.stats.multiplier.skills.max_health = (character.stats.multiplier.skills.max_health || 1) * mul;
		}		
}

/**
 * add all non-milestone stat bonuses from skills
 * called in update_stats()
 * only a few skills really matter here
 */

character.stats.add_realm_bonus = function(){
        
        let R_value = 0;
        let R_level = skills["Neko_Realm"].current_level;
        if(R_level<10) R_value = 1000 * R_level;
        else if(R_level<20) R_value = 1.5e4 * (R_level - 8);
        else if(R_level<30) R_value = 15e4 * (R_level - 18);
        else if(R_level<35) R_value = 121.5e4 * (R_level - 24);
        else if(R_level<40) R_value = 486e4 * (R_level - 29);
        else if(R_level<45) R_value = 2.048e8 * (R_level - 38);
        else if(R_level<55) R_value = 20.28e8 * (R_level - 42);
        else if(R_level<69) R_value = 324e8 * (R_level - 51);
        return R_value;
}


character.stats.add_all_skill_level_bonus = function() {
        character.stats.multiplier.skills.defense = 1 + skills["Iron skin"].get_level_bonus();
        character.stats.multiplier.skills.attack_speed = skills["Running"].get_coefficient("multiplicative");
        character.stats.multiplier.skills.strength = skills["Weightlifting"].get_coefficient("multiplicative");
        character.stats.multiplier.skills.block_strength = 1 + 5*skills["Shield blocking"].get_level_bonus();
        character.stats.multiplier.skills.agility = skills["Combat"].get_coefficient("multiplicative")/*skills["Equilibrium"].get_coefficient("multiplicative")*/;
        
        character.stats.multiplier.skills.max_health = skills["Swimming"].get_coefficient("multiplicative");
        
        character.stats.flat.skills.attack_power = character.stats.flat.skills.defense = character.stats.flat.skills.agility = character.stats.add_realm_bonus();

        character.stats.add_weapon_type_bonuses();
}

/**
 * add all stat bonuses/penalties from stances
 * called in update_stats()
 * multipliers only 
 */
character.stats.add_all_stance_bonus = function() {
        const multipliers = stances[current_stance].getStats();
        Object.keys(character.base_stats).forEach(stat => {
                if(multipliers[stat]) {
                        character.stats.multiplier.stance[stat] = multipliers[stat] || 1;
                        //replacing instead of multiplying, since these come from singular source
                } else {
                        character.stats.multiplier.stance[stat] = 1;
                }
        });
}
/**
 * only supports multiplicative penalties for now
 */
character.stats.add_location_penalties = function() {
        let effects = {};
        let light_modifier = 1;
        
        if(current_location) {
                if(!("connected_locations" in current_location)) {
                        effects = current_location.get_total_effect().hero_penalty.multipliers;
                }

                if(current_location.light_level === "dark" || current_location.light_level === "normal" && (current_game_time.hour >= 150 || current_game_time.hour <= 30)) {
                        light_modifier = 0.8 + 0.2*skills["Night vision"].current_level/skills["Night vision"].max_level;
                        character.stats.multiplier.light_level.agility = light_modifier;
                        character.stats.multiplier.light_level.attack_speed = light_modifier**0.5;
                        
                } else {
                        character.stats.multiplier.light_level.agility = 1;
                        character.stats.multiplier.light_level.attack_speed = 1;
                }
                character.stats.flat.environment.health_regeneration_flat = 0;
		}
        

        character.stats.multiplier.environment = {};
        Object.keys(effects).forEach(effect => {
                character.stats.multiplier.environment[effect] = effects[effect];
        });

}

/**
 * full stat recalculation, call whenever something changes
 */
character.update_stats = function () {
    const missing_health = Math.max((character.stats.full["max_health"] - character.stats.full["health"]), 0) || 0;   
    //to avoid fully restoring all whenever this function is called

    character.stats.add_all_skill_level_bonus();
    character.stats.add_all_stance_bonus();
    // 读档、装备变化、使用共鸣印时自动按永久 flag 重建属性，避免重复叠加。
    character.stats.flat.observatory_resonance = window.global_flags?.observatory_resonance_awakened
        ? {attack_power:10000, agility:6000, max_health:500000} : {};
    //adding weapons and armors
    //character.stats.flat.equipment.attack_power = character.stats.flat.equipment.attack_power + character.equipment.weapon.getAttack();
    Object.keys(character.stats.full).forEach(function(stat){
        let stat_sum = 0;
        let stat_mult = 1;
        if(stat === "block_chance") {
                stat_sum = base_block_chance + Math.round(skills["Shield blocking"].get_level_bonus() * 10000)/10000;
        }else {
                //just sum all flats
                Object.values(character.stats.flat).forEach(piece => {
                        stat_sum += (piece[stat] || 0);
                });
        }

        Object.values(character.stats.multiplier).forEach(piece => {
                stat_mult *= (piece[stat] || 1);
        });
        character.stats.full[stat] = (character.base_stats[stat] + stat_sum) * stat_mult;
        
        character.stats.total_flat[stat] =  character.base_stats[stat] + stat_sum;
        character.stats.total_multiplier[stat] = stat_mult || 1;

        if(stat === "health") {
                character.stats.full["health"] = Math.max(1, character.stats.full["max_health"] - missing_health);
        }
    });

     
    if(character.equipment.weapon != null) { 
        character.stats.full.attack_power += character.equipment.weapon.getAttack() * character.stats.total_multiplier.attack_power;
    } 


    
    character.stats.total_flat.attack_power = character.stats.full.attack_power/character.stats.total_multiplier.attack_power;
    Object.keys(character.xp_bonuses.total_multiplier).forEach(bonus_target => {
        character.xp_bonuses.total_multiplier[bonus_target] = (character.xp_bonuses.multiplier.levels[bonus_target] || 1) * (character.xp_bonuses.multiplier.skills[bonus_target] || 1) * (character.xp_bonuses.multiplier.books[bonus_target] || 1) * (character.xp_bonuses.multiplier.gems[bonus_target] || 1); 
        //only this 4 sources as of now

        const bonus = character.xp_bonuses.total_multiplier[bonus_target];

        if(bonus != 1){
                if (bonus_target !== "hero") {
                        if(bonus_target === "all" || bonus_target === "all_skill") {
                                update_all_displayed_skills_xp_gain();
                        } else {
                                update_displayed_skill_xp_gain(skills[bonus_target]);
                        }
                }
                if(bonus_target === "hero" || bonus_target === "all") {
                        update_displayed_xp_bonuses();
                }
        }
    });
	
    // ★ 毒液伤害：基于最终的 max_health 计算，不受任何倍率影响
    // 公式：最大生命 × 3% × (1 - 毒抗等级 × 4%)
    character.stats.environment_toxic_damage = 0;
    if(current_location && Array.isArray(current_location.types)) {
        for(let i = 0; i < current_location.types.length; i++) {
            if(current_location.types[i].type === 'toxic') {
                const base = character.stats.full.max_health * 0.03;
                const reduction = Math.min(skills["Toxic resistance"].current_level * 0.04, 1);
                character.stats.environment_toxic_damage = base * (1 - reduction);
                break; // 只算一次
            }
        }
    }
	
}


character.get_attack_speed = function () {
        let spd = character.stats.full.attack_speed;
        return spd;
}

character.get_attack_power = function () {
        return character.stats.full.attack_power;
}

character.wears_armor = function () {
        if(
                (!character.equipment.head || character.equipment.head.getDefense() == 0) &&
                (!character.equipment.torso || character.equipment.torso.getDefense() == 0) &&
                (!character.equipment.arms || character.equipment.arms.getDefense() == 0) &&
                (!character.equipment.legs || character.equipment.legs.getDefense() == 0) &&
                (!character.equipment.feet || character.equipment.feet.getDefense() == 0)
        )
        {
                return false;
        } else {
                return true;
        }
}

/**
 * 
 * @param {*}
 * @returns [actual damage taken; Boolean if character should faint] 
 */
character.take_damage = function (enemy_spec = [0],{damage_value, can_faint = true, give_skill_xp = true},def_mul = 1) {
        /*
        TODO:
                - damage types: "physical", "elemental", "ma.gic"
                - each with it's own defense on equipment (and potentially spells)
                - damage elements (for elemental damage type)
                - resistance skills
        */
        let fainted;

        let damage_taken;

        if(enemy_spec.includes(0)){
                // ★ v0.08 魔力抵消器实装：受到魔攻时，用护甲抵消部分伤害，再按等级削减最终魔攻伤害
                let magic_damage = Math.max(damage_value, 0);
                const ma_off = character.equipment.special;
                const MA_OFF_TABLE = {
                        "魔力抵消器":   { armor: 0.25, final: 0.00 },
                        "魔力抵消器·壹": { armor: 0.25, final: 0.05 },
                        "魔力抵消器·贰": { armor: 0.30, final: 0.08 },
                        "魔力抵消器·叁": { armor: 0.35, final: 0.11 },
                        "魔力抵消器·肆": { armor: 0.40, final: 0.14 },
                };
                if(ma_off && ma_off.name && MA_OFF_TABLE[ma_off.name]){
                        const cfg = MA_OFF_TABLE[ma_off.name];
                        // 抵消量 = 护甲 × 转化率，但最多抵消掉这一击的90%
                        const absorb = Math.min(character.stats.full.defense * cfg.armor, magic_damage * 0.9);
                        magic_damage = Math.max(magic_damage - absorb, 0) * (1 - cfg.final);
                        if(absorb > 0 && magic_damage >= character.stats.full.max_health * 0.02){
                                log_message(`【${ma_off.name}】以护甲抵消了 ${format_number(absorb)} 点魔攻伤害，并削弱了 ${Math.round(cfg.final * 100)}% 的剩余伤害。`, "hero_regened");
                        }
                }
                damage_taken = Math.ceil(10*magic_damage)/10;//魔攻，无视普通防御，但会被魔力抵消器削减
        }
        else{
                // ★ v0.10 词条【武器格挡】：受到非魔攻伤害时，有 20% 概率格挡，结算时防御额外加上攻击力
                let effective_defense = character.stats.full.defense * def_mul;
                if(character.equipment.weapon?.hasTrait?.("weaponblock") && Math.random() < 0.2) {
                        effective_defense += character.stats.full.attack_power;
                        log_message(`【武器格挡】架住了这一击！（防御结算额外 +${format_number(character.stats.full.attack_power)}）`, "hero_regened");
                }
                damage_taken = Math.ceil(10*Math.max(damage_value - effective_defense,0))/10;
                
        }

        
        if(active_effects["坚固 A9"]!=undefined && damage_taken > character.stats.full.max_health * 0.05)
        {
                log_message(`坚固药剂抵挡了溢出的 ${format_number(damage_taken - character.stats.full.max_health * 0.05)} 伤害！`,"enemy_enhanced")
                damage_taken = character.stats.full.max_health * 0.0500001;
        }
        if(active_effects["烈日祝福·坤"]!=undefined && damage_taken > character.stats.full.max_health * 0.08)
        {
                log_message(`烈日祝福·坤 抵挡了溢出的 ${format_number(damage_taken - character.stats.full.max_health * 0.08)} 伤害！`,"enemy_enhanced")
                damage_taken = character.stats.full.max_health * 0.0800001;
        }


        if(active_effects["死线"]!=undefined && damage_taken != 0){
                
                if(character.equipment.props?.name == "凝滞力场"){
                        damage_taken *= 2;
                        log_message(`[死线·凝滞]受到的伤害x2！`,"enemy_enhanced");
                }
                else{
                        damage_taken *= 5;
                        log_message(`[死线]受到的伤害x5！`,"enemy_enhanced");
                }
        }//死线(2/3)

        character.stats.full.health -= damage_taken;

        if(character.stats.full.health <= 0 && can_faint) {
                fainted = true;
                character.stats.full.health = 0;
				//add_xp_to_skill({skill: skills["samsara"], xp_to_add: 10,should_info:true,use_bonus:true});
        } else {
                fainted = false;
        }

        if(give_skill_xp) {
                //TODO give xp to resistance skills when taking damge
        }


        return {damage_taken, fainted};
}

character.get_character_money = function () {
        return character.money;
}

/**
 * @param {Array} items [{item, count},...] 
 */
function add_to_character_inventory(items) {
        const was_anything_new_added = character.add_to_inventory(items);
        for(let i = 0; i < items.length; i++) {
                if(items[i].item.tags.tool && character.equipment[items[i].item.equip_slot] === null) {
                        equip_item_from_inventory(items[i].item.getInventoryKey());
                }
        }
        update_displayed_character_inventory({was_anything_new_added});
}


/**
 * Removes items from character's inventory
 * Takes an array in form of [{item_key, item_count}]
 */
function remove_from_character_inventory(items) {
        character.remove_from_inventory(items);
        update_displayed_character_inventory();
}

/**
 * @description equips passed item, doesn't do anything more with it;
 * don't call this one directly (except for when loading save data), but via equip_item_from_inventory()
 * @param: game item object
 */
function equip_item(item) {
        if(item) {
                unequip_item(item.equip_slot);
                character.equipment[item.equip_slot] = item;
        }
        update_displayed_equipment();
        update_displayed_character_inventory();
        character.stats.add_all_equipment_bonus();
        
        update_character_stats();
}

/**
 * equips item and removes it from inventory
 * @param item_key
 **/
 function equip_item_from_inventory(item_key) {
        if(item_key in character.inventory) { //check if its in inventory, just in case
            //add specific item to equipment slot
            // -> id and name tell which exactly item it is, then also check slot in item object and thats all whats needed
            equip_item(character.inventory[item_key].item);
            remove_from_character_inventory([{item_key}]);
            
            update_character_stats();
        }
}
    
function unequip_item(item_slot) {
        if(character.equipment[item_slot] != null) {
                add_to_character_inventory([{item: character.equipment[item_slot]}]);
                character.equipment[item_slot] = null;
                update_displayed_equipment();
                update_displayed_character_inventory();
                character.stats.add_all_equipment_bonus();

                update_character_stats();
        }
}

function add_location_penalties() {
        character.stats.add_location_penalties();
}

/**
 * updates character stats + their display 
 */
function update_character_stats() {
        character.stats.add_location_penalties();
        character.update_stats();

        update_displayed_stats();
        update_displayed_health();
        
}

/**
 * updates character stats related to combat, things that are more situational and/or based on other stats, kept separately from them
 */

function get_skill_xp_gain(skill_name) {
        return (character.xp_bonuses.total_multiplier.all_skill || 1) * (character.xp_bonuses.total_multiplier.all || 1) * (character.xp_bonuses.total_multiplier[skill_name] || 1);
}

function get_skills_overall_xp_gain() {
        return (character.xp_bonuses.total_multiplier.all_skill || 1) * (character.xp_bonuses.total_multiplier.all || 1)
}

function get_hero_xp_gain() {
        return (character.xp_bonuses.total_multiplier.hero || 1) * (character.xp_bonuses.total_multiplier.all || 1)
}

function get_total_skill_level(skill_id) {
        return skills[skill_id].current_level + (character.bonus_skill_levels[skill_id] || 0);
}

export {character, add_to_character_inventory, remove_from_character_inventory, equip_item_from_inventory, equip_item, 
        unequip_item, update_character_stats, get_skill_xp_gain, get_hero_xp_gain, get_skills_overall_xp_gain, add_location_penalties,get_total_skill_level};
