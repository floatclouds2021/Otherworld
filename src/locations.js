"use strict";

import { enemy_templates, Enemy } from "./enemies.js";
import { dialogues as dialoguesList} from "./dialogues.js";
import { skills } from "./skills.js";
import { current_game_time } from "./game_time.js";
import { activities } from "./activities.js";
import { inf_combat } from "./main.js";
import { format_numberL } from "./display.js";

import { book_stats, item_templates, Weapon, Armor, Shield } from "./items.js";
import { get_total_skill_level,add_to_character_inventory, remove_from_character_inventory } from "./character.js";
import { character } from "./character.js";
import { log_message , format_number, update_displayed_equipment, update_displayed_stats, create_new_bestiary_entry, add_bestiary_zones} from "./display.js";
import { enemy_killcount } from "./enemies.js";
const locations = {};
const location_types = {};
//contains all the created locations

class Location {
    constructor({
                name, 
                id,
                description, 
                connected_locations, 
                is_unlocked = true, 
                is_finished = false,
                dialogues = [], 
                traders = [],
                types = [], //{type, xp per tick}
                sleeping = null, //{text to start, xp per tick},
                light_level = "normal",
                getDescription,
                background_noises = [],
                getBackgroundNoises,
                crafting = null,
                tags = {},
                bgm = "",
            }) {
        // always a safe zone
        this.bgm = bgm;
        this.name = name; //needs to be the same as key in locations
        this.id = id || name;
        this.description = description;
        this.getDescription = getDescription || function(){return description;}
        this.background_noises = background_noises;
        this.getBackgroundNoises = getBackgroundNoises || function(){return background_noises;}
        this.connected_locations = connected_locations; //a list
        this.is_unlocked = is_unlocked;
        this.is_finished = is_finished; //for when it's in any way or form "completed" and player shouldn't be allowed back
        this.dialogues = dialogues;
        this.traders = traders;
        this.activities = {};
        this.types = types;
        this.sleeping = sleeping;
        for (let i = 0; i < this.dialogues.length; i++) {
            if (!dialoguesList[this.dialogues[i]]) {
                throw new Error(`No such dialogue as "${this.dialogues[i]}"!`);
            }
        }
        this.light_level = light_level; //not really used for this type
        this.crafting = crafting;
        this.tags = tags;
        this.tags["Safe zone"] = true;
        /* 
        crafting: {
            is_unlocked: Boolean, 
            use_text: String, 
            tiers: {
                crafting: Number,
                forging: Number,
                smelting: Number,
                cooking: Number,
                alchemy: Number,
            }
        },
         */
    }
}

class Combat_zone {
    constructor({name, 
                id,
                 description, 
                 getDescription,
                 rank = 0,
                 is_unlocked = true, 
                 is_finished = false,
                 types = [], //{type, xp_gain}
                 enemy_groups_list = [],
                 enemies_list = [], 
                 enemy_group_size = [1,1],
                 enemy_count = 30,
                 enemy_stat_variation = 0,
                 enemy_stat_halo = 0,
                 parent_location, 
                 leave_text,
                 first_reward = {},
                 repeatable_reward = {},
                 otherUnlocks,
                 unlock_text,
                 spec_hint,
                 is_challenge = false,
                 tags = {},
                 bgm = "",
                }) {

        this.name = name;
        this.bgm = bgm,
        this.id = id || name;
        this.unlock_text = unlock_text;
        this.spec_hint = spec_hint;
        this.description = description;
        this.getDescription = getDescription || function(){return description;}
        this.otherUnlocks = otherUnlocks || function() {return;}
        this.is_unlocked = is_unlocked;
        this.is_finished = is_finished;
        this.rank = rank;
        this.types = types; //special properties of the location, e.g. "narrow" or "dark"
        this.enemy_groups_list = enemy_groups_list; //predefined enemy teams, names only
        this.enemies_list = enemies_list; //possible enemies (to be used if there's no enemy_groups_list), names only
        this.enemy_group_size = enemy_group_size; // [min, max], used only if enemy_groups_list is not provided
        if(!this.enemy_groups_list){
            if(this.enemy_group_size[0] < 1) {
                this.enemy_group_size[0] = 1;
                console.error(`Minimum enemy group size in zone "${this.name}" is set to unallowed value of ${this.enemy_group_size[0]} and was corrected to lowest value possible of 1`);
            }
            if(this.enemy_group_size[0] > 8) {
                this.enemy_group_size[0] = 8;
                console.error(`Minimum enemy group size in zone "${this.name}" is set to unallowed value of ${this.enemy_group_size[0]} and was corrected to highest value possible of 8`);
            }
            if(this.enemy_group_size[1] < 1) {
                this.enemy_group_size[1] = 1;
                console.error(`Maximum enemy group size in zone "${this.name}" is set to unallowed value of ${this.enemy_group_size[1]} and was corrected to lowest value possible of 1`);
            }
            if(this.enemy_group_size[1] > 8) {
                this.enemy_group_size[1] = 8;
                console.error(`Maximum enemy group size in zone "${this.name}" is set to unallowed value of ${this.enemy_group_size[1]} and was corrected to highest value possible of 8`);
            }
        }
        this.enemy_count = enemy_count; //how many enemy groups need to be killed for the clearing reward

        if(this.enemy_groups_list.length == 0 && this.enemies_list.length == 0 ) {
            throw new Error(`No enemies provided for zone "${this.name}"`);
        }

        this.enemy_groups_killed = 0; //killcount for clearing

        this.enemy_stat_variation = enemy_stat_variation; // e.g. 0.1 means each stat can go 10% up/down from base value; random for each enemy in group
        if(this.enemy_stat_variation < 0) {
            this.enemy_stat_variation = 0;
            console.error(`Stat variation for enemies in zone "${this.name}" is set to unallowed value and was corrected to a default 0`);
        }

        this.enemy_stat_halo = enemy_stat_halo;//improving

        this.parent_location = parent_location;
        if(!locations[this.parent_location.name]) {
            throw new Error(`Couldn't add parent location "${this.parent_location.name}" to zone "${this.name}"`)
        }

        this.leave_text = leave_text; //text on option to leave
        this.first_reward = first_reward; //reward for first clear
        this.repeatable_reward = repeatable_reward; //reward for each clear, including first; all unlocks should be in this, just in case

        this.is_challenge = is_challenge;
        //challenges can be completed only once 

        //skills and their xp gain on every tick, based on location types;
        this.gained_skills = this.types
            ?.map(type => {return {skill: skills[location_types[type.type].stages[type.stage || 1].related_skill], xp: type.xp_gain}})
            .filter(skill => skill.skill);
       
        const temp_types = this.types.map(type => type.type);
        if(temp_types.includes("bright")) {
            this.light_level = "bright";
        }
        else if(temp_types.includes("dark")) {
            this.light_level = "dark";
        } else {
            this.light_level = "normal";
        }

        this.tags = tags;
        this.tags["Combat zone"] = true;
    }
    get_enemy(f_halo,f_enemy){
        
            let newEnemy;
                newEnemy = new Enemy({name: f_enemy.name, 
                    description: f_enemy.description, 
                    xp_value: f_enemy.xp_value * Math.pow(f_halo,1.5),
                    spec: f_enemy.spec,
                    spec_value:f_enemy.spec_value,
                    realm: f_enemy.realm,
                    rank:f_enemy.rank,
                    stats: {
                        health: f_enemy.stats.health * f_halo,
                        attack: f_enemy.stats.attack * f_halo,
                        agility: f_enemy.stats.agility * f_halo,
                        dexterity: f_enemy.stats.dexterity,
                        intuition: f_enemy.stats.intuition,
                        attack_speed: f_enemy.stats.attack_speed,
                        defense: f_enemy.stats.defense * f_halo
                    },
                    loot_list: f_enemy.loot_list,
                    image: f_enemy.image,
                    loot_multi: f_halo,
                    add_to_bestiary: f_enemy.add_to_bestiary,
                    size: f_enemy.size
                });
            //}
            if(newEnemy.spec.includes(19))
            {
                newEnemy.stats.attack += character.stats.full.attack_power * 0.1;
                newEnemy.stats.defense += character.stats.full.defense * 0.1;
                newEnemy.stats.agility += character.stats.full.agility * 0.1;
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.attack_power * 0.1)} 攻击，${format_number(character.stats.full.defense * 0.1)}防御 ，${format_number(character.stats.full.agility * 0.1)} 敏捷 [同调]`,"enemy_enhanced");
            }//同调
            if(newEnemy.spec.includes(53))
            {
                newEnemy.stats.attack += character.stats.full.attack_power * 2.0;
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.attack_power * 2.0)} 攻击 [同调·魔]`,"enemy_enhanced");
            }//同调
            if(newEnemy.spec.includes(24)){
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.attack_power * 0.5)} 生命 [饮剑]`,"enemy_enhanced");
                newEnemy.stats.health += character.stats.full.attack_power * 0.5;//饮剑
            }
            if(newEnemy.spec.includes(25)){ 
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.defense * 0.5)} 生命 [饮盾]`,"enemy_enhanced");
                newEnemy.stats.health += character.stats.full.defense * 0.5;//饮盾
            }
            if(newEnemy.spec.includes(46)){
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.attack_power * 2.5)} 生命 [饮剑]`,"enemy_enhanced");
                newEnemy.stats.health += character.stats.full.attack_power * 2.5;//饮剑·改
            }
            if(newEnemy.spec.includes(47)){ 
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.defense * 2.5)} 生命 [饮盾]`,"enemy_enhanced");
                newEnemy.stats.health += character.stats.full.defense * 2.5;//饮盾·改
            }
            if(newEnemy.spec.includes(30)){ 
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.agility * newEnemy.spec_value[30])} 攻击 [净化]`,"enemy_enhanced");
                newEnemy.stats.attack += character.stats.full.agility * newEnemy.spec_value[30];//净化
            }
            if(newEnemy.spec.includes(69)){ 
                log_message(`${f_enemy.name} 吸取了 ${format_number(character.stats.full.attack_power)} 攻击 [反击]`,"enemy_enhanced");
                newEnemy.stats.attack += character.stats.full.attack_power;//反击
            }
            if(newEnemy.spec.includes(58)){
                let M58 = ((8-inf_combat.S3.b2)*3-inf_combat.S3.b3)*0.05 + 1;
                newEnemy.stats.health *= M58;
                newEnemy.stats.attack *= M58;
                log_message(`${f_enemy.name} 的攻击/血量 变为 ${format_number(M58*100)}% ! [暴走]`,"enemy_enhanced");
            }//暴走-实现
            if(newEnemy.name == "地宫养殖者[BOSS]")//特判地宫养殖者
            {
                if(enemy_killcount["地宫养殖者[BOSS]"]) console.log("试图再次击杀");
                else{
                    if(character.equipment.special?.name == "纳娜米")//姐姐在！
                    {
                        log_message(`[地宫养殖者]嚯，有人闯到这里来了？`,"hero_attacked_critically");
                        log_message(`[纳娜米]我不会和你废话。说，你为什么要害我纳家！`,"enemy_defeated");
                        log_message(`[纱雪]此处省略22句关于血杀殿，地宫养殖者的广为人知的剧情。`,"sayuki");
                        log_message(`[纳娜米]既然如此，时间也差不多了……可可！`,"enemy_defeated");
                        log_message(`少女手上突然出现了一把奇异的武器。武器一米见长，前端有着深黑色的空洞。通体的质感，带来的威慑力令人窒息。`,"enemy_enhanced");
                        log_message(`几乎零点一秒之内，纳娜米手中的武器，绽放出耀眼的银白色光芒。只听轰隆一声巨响，整座地宫都似乎为之震颤！`,"enemy_enhanced");
                        log_message(`遭到反震力冲击的纳娜米吐出鲜血。反应过来的纳可，第一时间抱住了姐姐，一同抵挡着这武器带来的惊人的后坐力。`,"enemy_enhanced");
                        log_message(`[纳可]没事吧，姐姐——`,"enemy_defeated");
                        log_message(`[纳娜米]咳……还没有结束，可可。接下来，就交给你了！`,"enemy_defeated");
                        log_message(`正面被武器击中的地宫养殖者，几乎瞬间失去了半边身体，发出了怨毒的咆哮声。`,"enemy_enhanced");
                        log_message(`[地宫养殖者]啊，什么东西，不可能！！该死，中计了，我要杀了你，杀了你们，杀光你们燕岗领的人——`,"hero_attacked_critically");
                        log_message(`[纳娜米]可可，不要大意！这是天空级强者的回光返照，只要撑过这一会就足够了！`,"enemy_enhanced");
                        log_message(`[纳可]明白！`,"enemy_defeated");
                        //sleep(1000);
                        newEnemy.stats.attack *= 0.01;
                        newEnemy.stats.defense *= 0.01;
                        newEnemy.stats.agility *= 0.01;
                        newEnemy.stats.health *= 0.01;
                        log_message(`地宫养殖者已经奄奄一息！攻防敏血削弱为之前的百分之一！`,"enemy_enhanced");
                    }
                    else
                    {
                        log_message(`[地宫养殖者]嚯，有人闯到这里来了？`,"hero_attacked_critically");
                        log_message(`[???]...`,"enemy_defeated");
                        log_message(`[纱雪]高能反应！检测到纳娜米未在队伍中！`,"sayuki");
                        log_message(`地宫养殖者现在活力满满！攻防敏血都保持着之前的状态！`,"enemy_enhanced");
                    
                    }
                }
            }
            newEnemy.is_alive = true;

            
            if(newEnemy.add_to_bestiary) {
                if(enemy_killcount[newEnemy.name] >= 0) {
                    //摆烂
                } else {
                    enemy_killcount[newEnemy.name] = 0;
                    create_new_bestiary_entry(newEnemy.name);
                    add_bestiary_zones(newEnemy.name);
                }
            }
        return newEnemy;
    }

    get_next_enemies() {

        const enemies = [];
        let enemy_group = [];

        if(this.enemy_groups_list.length > 0) { // PREDEFINED GROUPS EXIST

            const index = Math.floor(Math.random() * this.enemy_groups_list.length);
            enemy_group = this.enemy_groups_list[index]; //names

        } else {  // PREDEFINED GROUPS DON'T EXIST

            const group_size =  + Math.floor(this.enemy_group_size[0] + Math.random() * (this.enemy_group_size[1] - this.enemy_group_size[0]));
            for(let i = 0; i < group_size; i++) {
                enemy_group.push(this.enemies_list[Math.floor(Math.random() * this.enemies_list.length)]);
            }
        }
 
        for(let i = 0; i < enemy_group.length; i++) {
            const enemy = enemy_templates[enemy_group[i]];
            // ★ 防御：模板不存在时，跳过并打 warn，避免崩
            if(!enemy) {
                console.error(`[${this.name}] 敌人列表中存在未定义的敌人: "${enemy_group[i]}"，已跳过`);
                continue;
            }
            if(enemy.name == undefined){
                console.error("试图在 " + this.name + " 中生成未定义的敌人 [" + enemy_group[i] + "]");
            }
            // if(this.enemy_stat_variation != 0) {

            //     const variation = Math.random() * this.enemy_stat_variation;
            //     const halo = this.enemy_stat_halo;
            //     const base = 1 + variation + halo;
            //     const vary = 2 * variation;
            //     newEnemy = new Enemy({
            //                             name: enemy.name, 
            //                             description: enemy.description, 
            //                             xp_value: enemy.xp_value,
            //                             spec: enemy.spec,
            //                             stats: {
            //                                 health: Math.round(enemy.stats.health * (base - Math.random() * vary)),
            //                                 attack: Math.round(enemy.stats.attack * (base - Math.random() * vary)),
            //                                 agility: Math.round(enemy.stats.agility * (base - Math.random() * vary)),
            //                                 dexterity: Math.round(enemy.stats.dexterity * (base - Math.random() * vary)),
            //                                 intuition: Math.round(enemy.stats.intuition * (base - Math.random() * vary)),
            //                                 attack_speed: Math.round(enemy.stats.attack_speed * (base - Math.random() * vary) * 100) / 100,
            //                                 defense: Math.round(enemy.stats.defense * (base - Math.random() * vary))
            //                             },
            //                             loot_list: enemy.loot_list,
            //                             image: enemy.image,
            //                             add_to_bestiary: enemy.add_to_bestiary,
            //                             size: enemy.size,
            //                         });

            // } else {
            let halo_fix = 0;
            let halo_mul = 1;
            if(enemy.name == "秘境心火精灵[BOSS]")//特判秘境心火
            {
                const key_id = item_templates["微花残片"].getInventoryKey();
                let key_cnt = character.inventory[key_id]?character.inventory[key_id].count:0;
                key_cnt = Math.min(key_cnt,5);
                if(key_cnt != 0)
                {
                    log_message(`由于持有 ${key_cnt} 个微花残片，光环削弱：140% -> ${140-key_cnt*8}%！`,"hero_regened");
                    halo_fix -= 0.08*key_cnt;
                }
            }
            else if(this.name == "结界湖 - X"){
                const key_id = item_templates["微花残片"].getInventoryKey();
                let key_cnt = character.inventory[key_id]?character.inventory[key_id].count:0;
                key_cnt = Math.min(key_cnt,4);
                if(key_cnt != 0)
                {
                    log_message(`由于持有 ${key_cnt} 个微花残片，光环削弱：132% -> ${132-key_cnt*8}%！`,"hero_regened");
                    halo_fix -= 0.08*key_cnt;
                }
            }
            else if(this.name == "纳家秘境 - ∞"){
                inf_combat.A6.cur = Math.min(inf_combat.A6.cur,9999);
                halo_fix = (inf_combat.A6.cur - 6) * 0.08;
            }
            else if(this.name.includes("赫尔沼泽")){
                inf_combat.B3 = inf_combat.B3 || 0;
                halo_fix = inf_combat.B3 * 0.01 - 0.01;
            }
            else if(this.name.includes("纯白冰原") && character.is_in_inventory_nanami("{\"id\":\"峰\"}")){
                remove_from_character_inventory([{item_key:"{\"id\":\"峰\"}"}]);
                log_message("[峰]终于到地方了，不枉我盯了她一路。","hero_regened");
                log_message("[峰]那么，我也差不多该走了……","hero_regened");
            }
            else if(this.name.includes("鲜血峰 - ")){
                const key_id1 = item_templates["血峰限制器"].getInventoryKey();
                let key_cnt1 = character.inventory[key_id1]?character.inventory[key_id1].count:0;
                key_cnt1 = Math.min(key_cnt1,5);
                if(key_cnt1 != 0){
                    halo_mul *= 1 - 0.2 * key_cnt1;
                }
                const key_id2 = item_templates["血峰增幅器"].getInventoryKey();
                let key_cnt2 = character.inventory[key_id2]?character.inventory[key_id2].count:0;
                key_cnt2 = Math.min(key_cnt2,999025);
                if(key_cnt2 != 0){
                    halo_mul *= 1 + 0.2 * (key_cnt2 ** 0.5);
                }
            }
            if(character.equipment.props?.name == "光环法杖"){
                if(enemy.rank >= 4000){
                    log_message("光环法杖大放光彩，随即暗淡下来……","hero_regened");
                    log_message("它的材料不足以增幅如此强大的敌人！","hero_regened");
                }
                else if(enemy.rank % 100 >= 50){
                    log_message("[光环法杖]BOSS级敌人无法被增幅!","hero_regened");
                }
                else{
                    halo_fix += 0.25;
                    log_message(`[光环法杖]光环:${format_number(100*(this.enemy_stat_halo + halo_fix - 0.25))}% -> ${format_number(100*(this.enemy_stat_halo + halo_fix))}%`,"enemy_enhanced");
                }
            }//不是云霄级以上目标(4幕以后目标)
            
            if(character.equipment.props?.name == "荒兽傀儡"){
                
                if((character.xp.current_level>=29)){
                    
                    log_message("随着一声气球漏气一样的声音，","hero_regened");
                    log_message("荒兽傀儡被纳可的云霄级威压压扁了。","hero_regened");
                    log_message("用沼泽材料搓的东西能撑到现在已经不错了啦……","hero_regened");
                    
                    character.equipment.props = null;
                    
                    update_displayed_equipment(); 
                    character.stats.add_all_equipment_bonus();
                    update_displayed_stats();
                }
            }
                
            const halo = this.enemy_stat_halo * halo_mul + 1 + halo_fix;

            enemies.push(this.get_enemy(halo,enemy)); 
            if(enemy.spec.includes(41)) {
                log_message(`召唤了 3x 紫锈胎人`,"enemy_enhanced");
                enemies.push(this.get_enemy(halo,enemy_templates["紫锈胎人"])); 
                enemies.push(this.get_enemy(halo,enemy_templates["紫锈胎人"])); 
                enemies.push(this.get_enemy(halo,enemy_templates["紫锈胎人"])); 
            }//召唤
            if(enemy.spec.includes(44)) {
                log_message(`召唤了 3x 舰船除草机B1`,"enemy_enhanced");
                enemies.push(this.get_enemy(halo,enemy_templates["舰船除草机B1"])); 
                enemies.push(this.get_enemy(halo,enemy_templates["舰船除草机B1"])); 
                enemies.push(this.get_enemy(halo,enemy_templates["舰船除草机B1"])); 
            }//召唤
            
            if(enemy.spec.includes(60)) {
                let E_name = this.enemies_list[Math.floor(Math.random() * this.enemies_list.length)];
                enemies.push(this.get_enemy(halo,enemy_templates[E_name]));
                log_message(`[败移] ${E_name} 被 ${enemy.name} 护在身前！`,"enemy_enhanced");

            }//败移
        }
        return enemies;
    }

    //calculates total penalty with and without hero skills
    //launches on every combat action
    get_total_effect() {
        const effects = {multipliers: {}};
        const hero_effects = {multipliers: {},flat:{}};
        
        //iterate over types of location
        for(let i = 0; i < this.types.length; i++) {
            const type = location_types[this.types[i].type].stages[this.types[i].stage];

            if(!type.related_skill || !type.effects) { 
                continue; 
            }

            //iterate over effects each type has 
            //(ok there's really just only 3 that make sense: attack points, evasion points, strength, though maybe also attack speed? mainly the first 2 anyway)
            Object.keys(type.effects.multipliers).forEach((effect) => { 

                effects.multipliers[effect] = (effects.multipliers[effect] || 1) * type.effects.multipliers[effect];
                
                hero_effects.multipliers[effect] = (hero_effects.multipliers[effect] || 1) * get_location_type_penalty(this.types[i].type, this.types[i].stage, effect);
            })


        }


        return {base_penalty: effects, hero_penalty: hero_effects};
    }
}


// locations.js 里
class Arena_zone extends Combat_zone {
    constructor(opts) {
        super({
            ...opts,
            enemies_list: ["__arena_placeholder__"],  // 占位，不会真正用到
            enemy_group_size: [1, 1],
        });
        this.is_arena = true;
    }

    get_next_enemies() {
        // 从 pending 里取
        const arena = inf_combat.ARENA;
        if(!arena || !arena.pending || arena.pending.length === 0) {
            // 兜底：如果 pending 为空，临时生成
            const mode = arena?.mode || "single";
            const wave = arena?.wave || 1;
            return generateArenaEnemies({mode, wave});
        }
        // 取完就清空 pending（防重复消费）
        const enemies = arena.pending;
        arena.pending = null;
        return enemies;
    }
}

class Challenge_zone extends Combat_zone {
    constructor({name, 
        description, 
        getDescription,
        is_unlocked = true, 
        types = [], //{type, xp_gain}
        enemy_groups_list = [],
        enemies_list = [], 
        enemy_group_size = [1,1],
        enemy_count = 30,
        parent_location, 
        leave_text,
        first_reward = {},
        repeatable_reward = {},
        otherUnlocks,
        is_finished,
        enemy_stat_halo,
        unlock_text,
        spec_hint,
       }) 
    {
        super(
            {   
                name, 
                description, 
                getDescription, 
                is_unlocked, 
                types, 
                enemy_groups_list, 
                enemies_list, 
                enemy_group_size, 
                enemy_count, 
                enemy_stat_variation: 0, 
                enemy_stat_halo,
                parent_location,
                leave_text,
                first_reward,
                repeatable_reward,
                is_challenge: true,
                otherUnlocks,
                is_finished,
                unlock_text,
                spec_hint,
            }
        )
    }
}

class LocationActivity{
    constructor({activity_name, 
                 starting_text, 
                 get_payment = ()=>{return 1},
                 is_unlocked = true, 
                 working_period = 60,
                 infinite = false,
                 availability_time,
                 spec = "",
                 skill_xp_per_tick = 1,
                 unlock_text,
                 gained_resources,
                 require_tool = true,
                 exp_scaling = false,
                 scaling_id = "",
                 done_actions = 0,
                 exp_o = 1.6,
                 }) 
    {
        this.activity_name = activity_name; //name of activity from activities.js
        this.starting_text = starting_text; //text displayed on button to start action

        this.get_payment = get_payment;
        this.is_unlocked = is_unlocked;
        this.spec = spec;
        this.unlock_text = unlock_text;
        this.exp_scaling = exp_scaling;
        this.scaling_id = scaling_id;
        this.done_actions = done_actions;
        this.exp_o = exp_o;
        this.working_period = working_period; //if exists -> time that needs to be worked to earn anything; only for jobs
        this.infinite = infinite; //if true -> can be done 24/7, otherwise requires availability time
        if(this.infinite && availability_time) {
            console.error("Activity is set to be available all the time, so availability_time value will be ignored!");
        }
        if(!this.infinite && !availability_time) {
            throw new Error("LocationActivities that are not infinitely available, require a specified time of availability!");
        }
        this.availability_time = availability_time; //if not infinite -> hours between which it's available
        
        this.skill_xp_per_tick = skill_xp_per_tick; //skill xp gained per game tick (default -> 1 in-game minute)

        this.require_tool = require_tool; //if false, can be started without tool equipped

        this.gained_resources = gained_resources; 
        //{scales_with_skill: boolean, resource: [{name, ammount: [[min,max], [min,max]], chance: [min,max]}], time_period: [min,max], skill_required: [min_efficiency, max_efficiency]}
        //every 2-value array is oriented [starting_value, value_with_required_skill_level], except for subarrays of ammount (which are for randomizing gained item count) and for skill_required
        //                                                                                   (ammount array itself follows the mentioned orientation)
        //value start scaling after reaching min_efficiency skill lvl, before that they are just all at min
        //skill required refers to level of every skill
        //if scales_with_skill is false, scalings will be ignored and first value will be used
        }

    getActivityEfficiency = function() {
        let skill_modifier = 1;
        if(this.gained_resources.scales_with_skill){
            let skill_level_sum = 0;
            for(let i = 0; i < activities[this.activity_name].base_skills_names?.length; i++) {
                let S_max = this.gained_resources.skill_required[1];
                let S_min = this.gained_resources.skill_required[0];
                let S_id = activities[this.activity_name].base_skills_names[i];
                skill_level_sum += Math.min(
                    S_max-S_min, Math.max(0,get_total_skill_level(S_id)-S_min)
                )/(S_max-S_min);
                
            }
            skill_modifier = (skill_level_sum/activities[this.activity_name].base_skills_names?.length) ?? 1;
        }let fixed_timemul = 1.0;
        if(this.exp_scaling)
        {
            fixed_timemul = Math.pow(this.exp_o,this.done_actions);
        }
        const gathering_time_needed = Math.floor(fixed_timemul * this.gained_resources.time_period[0]*(this.gained_resources.time_period[1]/this.gained_resources.time_period[0])**skill_modifier);
        
        const gained_resources = [];

        for(let i = 0; i < this.gained_resources.resources.length; i++) {

            const chance = this.gained_resources.resources[i].chance[0]*(this.gained_resources.resources[i].chance[1]/this.gained_resources.resources[i].chance[0])**skill_modifier;
            const min = Math.round(this.gained_resources.resources[i].ammount[0][0]*(this.gained_resources.resources[i].ammount[1][0]/this.gained_resources.resources[i].ammount[0][0])**skill_modifier);
            const max = Math.round(this.gained_resources.resources[i].ammount[0][1]*(this.gained_resources.resources[i].ammount[1][1]/this.gained_resources.resources[i].ammount[0][1])**skill_modifier);
            gained_resources.push({name: this.gained_resources.resources[i].name, count: [min,max], chance: chance});
        }

        return {gathering_time_needed, gained_resources};
    }
}

class LocationAction {
    constructor({
        action_text,
        success_text,
        failure_text,
        requirements = {},
        rewards = {},
        attempt_duration = 0,
        attempt_text = "",
        success_chance = 1,
        is_unlocked = true,
    }) {
        this.action_text = action_text;
        this.failure_text = failure_text; //text displayed on failure
        this.success_text = success_text; //text displayed on success
                                          //if action is supposed to be "impossible" for narrative purposes, just make it finish without unlocks and with text that says it failed
        this.requirements = requirements; //things needed to succeed {stats, items, money} 
        this.rewards = rewards; //mostly unlocks: {} but could be some other things
        this.completed = false;
        this.attempt_duration = attempt_duration; //0 means instantaneous, otherwise there's a progress bar
        this.attempt_text = attempt_text; //action text while attempting, useless if duration is 0
        this.success_chance = success_chance; //chance to succeed; to guarantee that multiple attempts will be needed, just make a few consecutive actions with same text
        this.is_unlocked = is_unlocked;
        this.is_finished = false;
    }

    /**
     * @returns {Boolean}
     */
    are_conditions_met() {

    }
}

class LocationType{
    constructor({name, related_skill, stages = {}}) {
        this.name = name;

        if(related_skill) {
            if(!skills[related_skill]) {
                throw new Error(`No such skill as "${related_skill}"`);
            }
            else { 
                this.related_skill = related_skill; //one per each; skill xp defined in location/combat_zone
            }
        }
        this.stages = stages; //up to 3
        /* 
        >number<: {
            description,
            related_skill,
            effects
        }

        */
    }
}

function get_location_type_penalty(type, stage, stat) {
    
    const skill = skills[location_types[type].stages[stage].related_skill];

    const base = location_types[type].stages[stage].effects.multipliers[stat];

    return base**(1- skill.current_level/skill.max_level);
}

//create location types
(function(){
    
    location_types["bright"] = new LocationType({
        name: "bright",
        stages: {
            1: {
                description: "A place that's always lit, no matter the time of the day",
            },
            2: {
                description: "An extremely bright place, excessive light makes it hard to keep eyes open",
                related_skill: "Dazzle resistance",
                effects: {
                    multipliers: {
                    }
                }
            },
            3: {
                description: "A place with so much light that an average person would go blind in an instant",
                related_skill: "Dazzle resistance",
                effects: {
                    multipliers: {
                    }
                }
            }
        }
    });
    location_types["dark"] = new LocationType({
        name: "dark",
        stages: {
            1: {
                description: "一个永远和清朗夜晚一般昏暗的地方",
                related_skill: "Night vision",
                //no effects here, since in this case they are provided via the overall "night" penalty
            },
            2: {
                description: "一个十分黑暗的地方，比大多暗夜更暗",
                related_skill: "Night vision",
                effects: {
                    multipliers: {
                        agility: 0.5,
                        attack_speed : 0.8
                        //they dont need to be drastic since they apply on top of 'night' penalty
                    }
                }
            },
            3: {
                description: "纯粹的黑暗，连一丝闪光都没有",
                related_skill: "Presence sensing",
                effects: {
                    multipliers: {
                        agility: 0.1,
                        attack_speed : 0.5
                    }
                }
            }
        }
    });
    
    location_types["stress"] = new LocationType({
        name: "stress",
        stages: {
            1: {
                description: "四周弥漫着稀薄的威压，对攻击的效力和速度产生些许影响",
                related_skill: "Resistance",
                effects: {
                    multipliers: {
                        attack_speed: 0.9,
                        attack_mul : 0.8
                    }
                }
            },
            2: {
                description: "四周弥漫着浓厚的威压，对攻击的效力和速度产生较大影响",
                related_skill: "Resistance",
                effects: {
                    multipliers: {
                        attack_speed: 0.5,
                        attack_mul : 0.25,
                    }
                }
            },
        }
    });
    location_types["narrow"] = new LocationType({
        name: "narrow",
        stages: {
            1: {
                description: "A very narrow and tight area where there's not much place for maneuvering",
                related_skill: "Tight maneuvers",
                effects: {
                    multipliers: {
                                }
                        }
                }
            }
    });
    location_types["open"] = new LocationType({
        name: "open",
        stages: {
            1: {
                description: "A completely open area where attacks can come from any direction",
                related_skill: "Spatial awareness",
                effects: {
                    multipliers: {
                    }
                }
            },
            2: {
                description: "An area that's completely open and simultanously obstructs your view, making it hard to predict where an attack will come from",
                related_skill: "Spatial awareness",
                effects: {
                    multipliers: {
                    }
                }
            }
        }
    });
    location_types["hot"] = new LocationType({
        name: "hot",
        stages: {
            1: {
                description: "High temperature makes it hard to breath",
                related_skill: "Heat resistance",
                effects: {
                    multipliers: {
                    }
                }
            },
            2: {
                description: "It's so hot that just being here is painful",
                related_skill: "Heat resistance",
                effects: {
                    multipliers: {
                    }
                }
            },
            3: {
                description: "Temperature so high that wood ignites by itself",
                related_skill: "Heat resistance",
                //TODO: environmental damage if resistance is too low
                effects: {
                    multipliers: {
                    }
                }
            }
        }
    });
    location_types["cold"] = new LocationType({
        name: "cold",
        stages: {
            1: {
                description: "Cold makes your energy seep out...",
                related_skill: "Cold resistance",
                effects: {
                    multipliers: {
                    }
                }
            },
            2: {
                description: "So cold...",
                related_skill: "Cold resistance",
                effects: {
                    multipliers: {
                    }
                }
            },
            3: {
                description: "This place is so cold, lesser beings would freeze in less than a minute...",
                related_skill: "Cold resistance",
                //TODO: environmental damage if resistance is too low (to both hp and s.t.a.m.i.n.a?)
                effects: {
                    multipliers: {
                    }
                }
            }
        }
    });
    location_types["toxic"] = new LocationType({
        name: "toxic",
        stages: {
            1: {
                description: "密林的毒虫叮咬使你疲于应对……",
                related_skill: "Toxic resistance",
                effects: {
                    multipliers: {
                        defense: 0.7,
                    }
                }
            },
        }
    });
})();

//create locations and zones
(function(){ 
    locations["Village"] = new Location({ 
        connected_locations: [], 
        getDescription: function() {
            if(locations["Infested field"].enemy_groups_killed >= 5 * locations["Infested field"].enemy_count) { 
                return "Medium-sized village, built next to a small river at the foot of the mountains. It's surrounded by many fields, a few of them infested by huge rats, which, while an annoyance, don't seem possible to fully eradicate. Other than that, there's nothing interesting around";
            }
            else if(locations["Infested field"].enemy_groups_killed >= 2 * locations["Infested field"].enemy_count) {
                return "Medium-sized village, built next to a small river at the foot of the mountains. It's surrounded by many fields, many of them infested by huge rats. Other than that, there's nothing interesting around";
            } else {
                return "Medium-sized village, built next to a small river at the foot of the mountains. It's surrounded by many fields, most of them infested by huge rats. Other than that, there's nothing interesting around"; 
            }
        },
        getBackgroundNoises: function() {
            let noises = ["*You hear some rustling*"];
            if(current_game_time.hour > 4 && current_game_time.hour <= 20) {
                noises.push("Anyone seen my cow?", "Mooooo!", "Tomorrow I'm gonna fix the roof", "Look, a bird!");

                if(locations["Infested field"].enemy_groups_killed <= 3) {
                    noises.push("These nasty rats almost ate my cat!");
                }
            }

            if(current_game_time.hour > 3 && current_game_time.hour < 10) {
                noises.push("♫♫ Heigh ho, heigh ho, it's off to work I go~ ♫♫", "Cock-a-doodle-doo!");
            } else if(current_game_time.hour > 18 && current_game_time.hour < 22) {
                noises.push("♫♫ Heigh ho, heigh ho, it's home from work I go~ ♫♫");
            } 

            return noises;
        },
        dialogues: ["village elder", "village guard", "old craftsman"],
        traders: ["village trader"],
        name: "Village", 
        crafting: {
            is_unlocked: true, 
            use_text: "Try to craft something", 
            tiers: {
                crafting: 1,
                forging: 1,
                smelting: 1,
                cooking: 1,
                alchemy: 1,
            }
        },
    });

    locations["Shack"] = new Location({
        connected_locations: [{location: locations["Village"], custom_text: "Go outside"}],
        description: "This small shack was the only spare building in the village. It's surprisingly tidy.",
        name: "Shack",
        is_unlocked: false,
        sleeping: {
            text: "Take a nap",
            xp: 1},
    })

    locations["Village"].connected_locations.push({location: locations["Shack"]});
    //remember to always add it like that, otherwise travel will be possible only in one direction and location might not even be reachable

    //NekoRPG noncombat locations below
	//locations场地，description场地说明，connected_locations连接位置，traders商人名字，dialogues事件名字（对应dialogues.js)
    locations["未知平原"] = new Location({ 
        bgm: 1,
        connected_locations:[],
        
        description: "一望无际的平原，远处可以看到果冻型的物体在移动……？",
        dialogues: ["睁开眼睛","炼丹师林"],
        name: "未知平原", 
    });//1-1
	locations["乡村小镇"] = new Location({ 
        connected_locations: [{location: locations["未知平原"], custom_text: "前往史莱姆平原"}], 
        description: "淳朴的乡村小镇，可以在此通过驿站前往主城",  
        bgm: 2,
        dialogues: ["找村民打听","和农夫交流","和炼丹师林交流","前往驿站"],
        traders: ["杂货铺"],
        is_unlocked: false,
        unlock_text: "终于离开了平原，先四处打听下了解下这个世界的情况吧",
        name: "乡村小镇", 
    });//1-2
	locations["学堂"] = new Location({ 
        connected_locations: [{location: locations["乡村小镇"], custom_text: "回到小镇"}], 
        description: "学生上课识字的地方",  
        bgm: 2,
        dialogues: ["翻书"],
        is_unlocked: false,
        name: "学堂", 
    });//1-2-1

	locations["主城"] = new Location({ 
        connected_locations: [{location: locations["斗技场大厅"], custom_text: "前往斗技场"}], 

		description: "繁荣的主城，偶尔还能在此看到一些别的种族",  
        bgm: 3,
        dialogues: ["公告栏","主城驿站","主城飞舟点","精灵商会","石猛"],
        traders: ["精灵商会","万药阁"],
        is_unlocked: false,
        name: "主城", 
    });//1-3

	locations["斗技场大厅"] = new Location({
		connected_locations: [{location: locations["主城"], custom_text: "离开斗技场"}],
		description: "斗技场大厅。这里人来人往，都是来看热闹或者准备上场的。",
		dialogues: ["斗技场管理"],
		name: "斗技场大厅",
		bgm: 3,
	});
	locations["主城"].connected_locations.push({ location: locations["斗技场大厅"] });
	
	// ============================================================
	// 斗技场战斗区（Arena_zone）
	// ============================================================
	locations["斗技场 - 单场"] = new Arena_zone({
		name: "斗技场 - 单场",
		description: "斗技场的一对一比试。入场费一经缴纳，概不退还。",
		parent_location: locations["斗技场大厅"],   // ★ 改为大厅
		enemy_count: 1,
		is_challenge: true,       // 打完自动离开，不能中途逃
		bgm: 3,                   // ← 想换别的就改这里；不想放就写 ""
		repeatable_reward: {},
	});
	locations["斗技场 - 十连"] = new Arena_zone({
		name: "斗技场 - 十连",
		description: "十波连续挑战，胜利后奖励更丰厚。",
		parent_location: locations["斗技场大厅"],   // ★ 改为大厅
		enemy_count: 1,
		is_challenge: true,
		bgm: 3,
		repeatable_reward: {},
	});

	// 把入口挂到斗技场大厅（如果斗技场大厅是主城下的一个地点，就挂到它下面）
	// 如果只是从主城进入，那就挂在主城下：
	// locations["斗技场大厅"].connected_locations.push({ location: locations["斗技场 - 单场"] });
	// locations["斗技场大厅"].connected_locations.push({ location: locations["斗技场 - 十连"] });
	
	locations["中心广场"] = new Location({ 
        connected_locations: [{location: locations["主城"], custom_text: "去其他地方看看"}], 
        description: "主城中心位置，一些重大事件会在此宣布",  
        bgm: 3,
        dialogues: ["招生人员"],
        is_unlocked: false,
        name: "中心广场", 
    });//1-3-1
	locations["丹盟"] = new Location({ 
        connected_locations: [{location: locations["主城"], custom_text: "去其他地方看看"}], 
        description: "炼丹师们的聚集地，可以参加炼丹师考核，也可在此购买一些不常见的药材",  
        bgm: 3,
        dialogues: ["与接待员对话","与林大师对话"],
		traders: ["炼丹师小铺"],
        is_unlocked: false,
        name: "丹盟", 
    });//1-3-3		一级炼丹考核
	locations["一级炼丹考核"] = new Location({ 
        connected_locations: [{location: locations["丹盟"], custom_text: "离开考场"}], 
        description: "炼丹师考核点",  
        bgm: 3,
        dialogues: ["拿起丹方","结束一级考核"],
		crafting: {
           is_unlocked: true, 
            use_text: "考核用炼丹炉", 
            tiers: {
                alchemy: 2,
            }
		},
        is_unlocked: false,
        name: "一级炼丹考核", 
    });//1-3-3	
	locations["二级炼丹考核"] = new Location({ 
        connected_locations: [{location: locations["丹盟"], custom_text: "离开考场"}], 
        description: "二级炼丹师考核点。案上摆着三份药材和一张丹方。",  
        bgm: 3,
        dialogues: ["拿起二级丹方","结束二级考核"],
		crafting: {
           is_unlocked: true, 
            use_text: "考核用炼丹炉", 
            tiers: {
                alchemy: 3,
            }
		},
        is_unlocked: false,
        name: "二级炼丹考核", 
    });
	locations["丹盟·二层"] = new Location({ 
        connected_locations: [{location: locations["丹盟"], custom_text: "下楼"}], 
        description: "丹盟二层，只有持二级以上徽章的炼丹师能上来。货架上摆着外面见不到的灵草和种子。",  
        bgm: 3,
        dialogues: [],
		traders: ["丹盟二层商铺"],
        is_unlocked: false,
        name: "丹盟·二层", 
    });

	// ==========================================================
	// v0.12 炼丹大会会场（诱饵作战的舞台）
	// ==========================================================
	locations["炼丹大会会场"] = new Location({
        connected_locations: [{location: locations["丹盟"], custom_text: "回丹盟"}],
        description: "丹盟为炼丹大会搭起来的会场。看台一圈圈围上来，中央是一片炼丹台，四周的梁柱和地面下已经埋好了阵纹与符箓。",
        bgm: 3,
        dialogues: ["炼丹大会事务", "邪教密谋"],
        crafting: {
            is_unlocked: true,
            use_text: "大会炼丹台",
            tiers: { alchemy: 5 },
        },
        is_unlocked: false,
        name: "炼丹大会会场",
    });
	locations["炼丹大会会场"].activities = {
		"meet_formation_help": new LocationActivity({
			activity_name: "FormationPrep",
			infinite: true,
			starting_text: "协助布置阵法（进度 ↑）",
			skill_xp_per_tick: 25,
			is_unlocked: false,
		}),
		"meet_talisman_help": new LocationActivity({
			activity_name: "TalismanPrep",
			infinite: true,
			starting_text: "协助绘制符箓（进度 ↑）",
			skill_xp_per_tick: 25,
			is_unlocked: false,
		}),
	};

	// ==========================================================
	// v0.11 序：主城 · 地精火车站（北上起点）
	// 领完空间戒指（beifang_depart）才会解锁
	// ==========================================================
	locations["地精火车站"] = new Location({
		connected_locations: [{ location: locations["主城"], custom_text: "回主城" }],
		description: "主城北面的车站。铁轨一直铺到看不见的地方，站台上堆着货箱，地精们正往车头里添煤。",
		bgm: 3,
		dialogues: ["地精火车站", "旅途手记"],
		is_unlocked: false,
		name: "地精火车站",
	});
	locations["主城"].connected_locations.push({ location: locations["地精火车站"] });

	// ==========================================================
	// v0.11 批次①：地精火车 · 车厢（上车后的场景）
	// ==========================================================
	locations["地精火车 - 车厢"] = new Location({
		connected_locations: [{ location: locations["地精火车站"], custom_text: "下车" }],
		description: "老式绿皮车厢，木座椅、煤烟味，窗外是往北去的荒野。洛恩坐在对面，正把一枚硬币在指节上翻来翻去。",
		bgm: 3,
		dialogues: ["地精火车车厢"],
		is_unlocked: false,
		name: "地精火车 - 车厢",
	});
	locations["地精火车站"].connected_locations.push({ location: locations["地精火车 - 车厢"], custom_text: "上车" });

	// ==========================================================
	// v0.11 批次①：火车防御战（5 波 / 10 波，每波 2~3 只犀牛）
	// ==========================================================
	locations["火车防御战 - 一"] = new Challenge_zone({
		description: "车厢外的荒野。魔化硬角犀牛一头接一头从夜色里冲出来，地精们举着撬棍和扳手挡在铁轨边。",
		enemy_count: 5,
		enemies_list: ["魔化硬角犀牛"],
		enemy_group_size: [2, 3],
		is_unlocked: false,
		is_challenge: true,
		name: "火车防御战 - 一",
		rank: 4800,
		bgm: 3,
		parent_location: locations["地精火车 - 车厢"],
		first_reward: { xp: 120000 },
		repeatable_reward: {
			flags: ["train_def1_done"],
			locations: [{location: "火车防御战 - 二"}],
			textlines: [{ dialogue: "地精火车车厢", lines: ["教学"] }],
		},
		unlock_text: "兽潮涌上来了——先挡住前五波！",
	});

	locations["火车防御战 - 二"] = new Challenge_zone({
		description: "第二波兽潮比刚才更密。远处还有更多影子在往这边聚，洛恩把刀横在身前：「别停。」",
		enemy_count: 10,
		enemies_list: ["魔化硬角犀牛"],
		enemy_group_size: [3, 3],
		is_unlocked: false,
		is_challenge: true,
		name: "火车防御战 - 二",
		rank: 4900,
		bgm: 3,
		parent_location: locations["地精火车 - 车厢"],
		first_reward: { xp: 300000 },
		repeatable_reward: {
			flags: ["train_def2_done"],
			textlines: [{ dialogue: "地精火车车厢", lines: ["感谢"] }],
		},
		unlock_text: "兽潮还没退——再来十波！",
	});

	// 防止读档后丢失动态路径：两场火车防御战是挑战区，不是“车厢”战斗图。
	// 真正的出入口由 is_unlocked/is_finished 与 main.js 的 repair_train_defense_routes() 控制。
	locations["地精火车 - 车厢"].connected_locations.push(
		{location: locations["火车防御战 - 一"], custom_text: "下车迎战（第一场）"},
		{location: locations["火车防御战 - 二"], custom_text: "继续迎战（第二场）"}
	);

	// ==========================================================
	// v0.11 批次②：魔犀栖息地（兽群 + 犀牛王）
	// ==========================================================
	locations["魔犀栖息地"] = new Location({
		connected_locations: [{ location: locations["地精火车 - 车厢"], custom_text: "回车厢" }],
		description: "火车停靠点往北的一片荒坡。草被踩得东倒西歪，地上到处是深坑和断树——这里是犀牛群平时待的地方。",
		bgm: 3,
		dialogues: ["魔犀栖息地","灵宠契约"],
		is_unlocked: false,
		name: "魔犀栖息地",
	});

	locations["魔犀栖息地 - 兽群"] = new Combat_zone({
		description: "荒坡深处，十几头魔化硬角犀牛正低着头刨地。它们没有立刻冲上来，只是不安地打着响鼻。",
		enemy_count: 8,
		enemies_list: ["魔化硬角犀牛"],
		enemy_group_size: [2, 3],
		is_unlocked: false,
		name: "魔犀栖息地 - 兽群",
		rank: 4800,
		bgm: 3,
		parent_location: locations["魔犀栖息地"],
		first_reward: { xp: 200000 },
		repeatable_reward: {
			flags: ["habitat_herd_done"],
			locations: [{location: "魔犀栖息地 - 牛王"}],
		},
		unlock_text: "先把兽群压住，才看得见后面那头大的。",
	});

	locations["魔犀栖息地 - 牛王"] = new Challenge_zone({
		description: "兽群散开，坡頂只剩一头犀牛王。它冲你吼了一声，四蹄在地上刨出两道深沟。",
		enemy_count: 1,
		enemies_list: ["魔犀牛王"],
		enemy_group_size: [1, 1],
		is_unlocked: false,
		is_challenge: true,
		name: "魔犀栖息地 - 牛王",
		rank: 5000,
		bgm: 3,
		parent_location: locations["魔犀栖息地"],
		first_reward: { xp: 500000 },
		repeatable_reward: {
			flags: ["habitat_king_done"],
			textlines: [{ dialogue: "魔犀栖息地", lines: ["牛王"] }],
		},
		unlock_text: "犀牛王就在坡顶——压制它！",
	});
	// 栖息地里的两条路（战斗图靠 is_unlocked 控制显隐）
	locations["魔犀栖息地"].connected_locations.push({ location: locations["魔犀栖息地 - 兽群"], custom_text: "往坡里走" });
	locations["魔犀栖息地"].connected_locations.push({ location: locations["魔犀栖息地 - 牛王"], custom_text: "去坡顶" });

	locations["炼丹大会 - 决赛"] = new Challenge_zone({
		description: "决赛场上，第二名忽然掀了桌子。袖口下的血纹亮起来的时候，四周的阵纹也跟着亮了。",
		enemy_count: 1,
		enemies_list: ["邪教执事[大会]"],
		enemy_group_size: [1, 1],
		is_unlocked: false,
		is_challenge: true,
		name: "炼丹大会 - 决赛",
		rank: 610,
		bgm: 3,
		parent_location: locations["炼丹大会会场"],
		first_reward: { xp: 400000 },
		repeatable_reward: {
			flags: ["alchemy_meet_done"],
			textlines: [{ dialogue: "炼丹大会事务", lines: ["颁奖"] }],
		},
		unlock_text: "第二名终于动了手——是邪教的手法！",
	});
    locations["城外墓园"] = new Location({ 
        bgm: 1,
        connected_locations: [{location: locations["主城"], custom_text: "回到主城"}], 
        description: "一处墓园，埋藏着许多枯骨，不过现在似乎有些骸骨在游荡",
		is_unlocked: false,
        name: "城外墓园", 
    });//1-3-2	
	locations["战斗学院"] = new Location({ 
		connected_locations: [],
        description: "你看到这里分了好多个部门，不同部门各司其职",  
		dialogues: ["与赵主任对话","学院飞舟点","与校长对话","开学典礼"],
        bgm: 4,
        is_unlocked: false,
        name: "战斗学院", 
    });//1-3-3
	locations["主城"].connected_locations.push({location: locations["丹盟"]});
	locations["丹盟"].connected_locations.push({location: locations["一级炼丹考核"]});
	locations["丹盟"].connected_locations.push({location: locations["二级炼丹考核"]});
	locations["丹盟"].connected_locations.push({location: locations["丹盟·二层"]});
	locations["丹盟"].connected_locations.push({location: locations["炼丹大会会场"]});
	locations["炼丹大会会场"].connected_locations.push({location: locations["炼丹大会 - 决赛"]});

// 【在 locations["战斗学院"] 的下方，新增演武楼】
	locations["演武楼"] = new Location({
		connected_locations: [{location: locations["战斗学院"], custom_text: "离开演武楼"}],
		description: "学院专属的切磋与比试场所。新生校内赛和日常切磋都在这里进行。",
		name: "演武楼",
		is_unlocked: false,
		bgm: 1,
		dialogues: ["新生校内赛助手"],
	});

	// 将演武楼连接到战斗学院
	locations["战斗学院"].connected_locations.push({location: locations["演武楼"]});

    locations["阵法楼"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "阵法楼",
        name: "阵法楼",
        is_unlocked: false,
		traders: ["阵法商人"], // ← 加这一行
        bgm: 1,
		dialogues: ["与阵法导师对话","阵法商人"], // ← 加 "阵法商人"
		traders: ["阵法商人"],   // ★ 加这行
		})
    locations["符篆楼"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "符篆楼",
        name: "符篆楼",
        is_unlocked: false,
		dialogues: ["与符篆导师对话"],
        bgm: 1,
    })
    locations["炼丹楼"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "炼丹楼",
        name: "炼丹楼",
        is_unlocked: false,
		dialogues: ["与炼丹楼导师对话"],
        bgm: 1,
    })
    locations["炼器楼"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "炼器楼",
        name: "炼器楼",
        is_unlocked: false,
		dialogues: ["与周远航对话"],
        bgm: 1,
    })
    locations["盾部"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "盾部",
        name: "盾部",
        is_unlocked: false,
        bgm: 1,
    })
    locations["影部"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "影部",
        name: "影部",
        is_unlocked: false,
		dialogues: ["与影部导师对话"],
        bgm: 1,
    })
    locations["图书馆"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "图书馆",
        name: "图书馆",
        is_unlocked: false,
		dialogues: ["用贡献点兑换物品"],
        bgm: 1,
    })
    locations["任务阁"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "任务阁",
        name: "任务阁",
        is_unlocked: false,
		dialogues: ["与任务阁学姐对话","任务阁学姐"],	
        bgm: 1,
    })
    locations["你的住宅"] = new Location({
        connected_locations: [{location: locations["战斗学院"], custom_text: "去其他地方"}],
        description: "你的住宅",
        name: "你的住宅",
        is_unlocked: false,
        bgm: 1,
        sleeping: {
            text: "睡一会",
            xp: 32},
		crafting: {
			is_unlocked: true, 
            use_text: "使用工作台[Tier+3]", 
			tiers: {
				crafting: 3,
				forging: 3,
				smelting: 3,
				cooking: 3,
				alchemy: 3,
			}
		},
		dialogues: ["度过时间，等待开学典礼开始", "布置聚灵阵","做好准备，参加新生校内赛","信箱"],
	})	

    locations["空间锚点"] = new Location({
		connected_locations: [],
        description: "空间锚点",
        name: "空间锚点",
        is_unlocked: false,
        bgm: 1,
    })

    locations["战斗学院"].connected_locations.push({location: locations["阵法楼"]});
    locations["战斗学院"].connected_locations.push({location: locations["符篆楼"]});	
    locations["战斗学院"].connected_locations.push({location: locations["炼丹楼"]});	
    locations["战斗学院"].connected_locations.push({location: locations["炼器楼"]});	
    locations["战斗学院"].connected_locations.push({location: locations["盾部"]});
    locations["战斗学院"].connected_locations.push({location: locations["影部"]});	
    locations["战斗学院"].connected_locations.push({location: locations["战斗组"]});	
    locations["战斗学院"].connected_locations.push({location: locations["图书馆"]});	
	locations["战斗学院"].connected_locations.push({location: locations["任务阁"]});
	locations["战斗学院"].connected_locations.push({location: locations["你的住宅"]});	

	// v0.11 序：把【旅途手记】挂到常去的几个地方（同一本手记，随时能翻）
	["未知平原", "乡村小镇", "主城", "中心广场", "城外墓园",
	 "战斗学院", "演武楼", "任务阁", "影部", "丹盟", "炼丹大会会场", "你的住宅"].forEach(n => {
		if(locations[n] && !locations[n].dialogues.includes("旅途手记")) {
			locations[n].dialogues.push("旅途手记");
		}
	});

	// --- 在 战斗学院 内部添加部门练级地点 ---
	locations["炼丹实训室"] = new Location({
		connected_locations: [{location: locations["炼丹楼"], custom_text: "回到炼丹楼"}],
		description: "炼丹楼的附属实训室，提供基础的炼丹设备，可以在这里练习炼丹术。",
		name: "炼丹实训室",
		bgm: 1,
		crafting: {
			is_unlocked: true,
			use_text: "使用实训室炼丹炉",
			tiers: { alchemy: 3 } // 提供较高的炼金等级加成
		},
	});

	locations["阵法演练场"] = new Location({
		connected_locations: [{location: locations["阵法楼"], custom_text: "回到阵法楼"}],
		description: "阵法楼外的演练场，这里可以练习布置阵法。",
		name: "阵法演练场",
		bgm: 1,
	});

	locations["符篆工坊"] = new Location({
		connected_locations: [{location: locations["符篆楼"], custom_text: "回到符篆楼"}],
		description: "符篆楼的工坊，在这里可以练习书写和制作符箓。",
		name: "符篆工坊",
		bgm: 1,
		crafting: {
			is_unlocked: true,
			use_text: "使用符箓工作台",
			tiers: { crafting: 3 } // 提供合成等级加成
		}
	});

	locations["炼器实训室"] = new Location({
		connected_locations: [{location: locations["炼器楼"], custom_text: "回到炼器楼"}],
		description: "炼器楼的实训室，可以在这里进行锻造和合成练习。",
		name: "炼器实训室",
		bgm: 1,
		crafting: {
			is_unlocked: true,
			use_text: "使用炼器实训台",
			tiers: { forging: 3, crafting: 3 }
		}
	});

	// 将这些地点连接到战斗学院
	locations["炼丹楼"].connected_locations.push({location: locations["炼丹实训室"]});
	locations["阵法楼"].connected_locations.push({location: locations["阵法演练场"]});
	locations["符篆楼"].connected_locations.push({location: locations["符篆工坊"]});
	locations["炼器楼"].connected_locations.push({location: locations["炼器实训室"]});

	locations["与周远航切磋 - I"] = new Challenge_zone({
		description: "周远航会压制实力到与你相近。",
		enemy_count: 1,
		enemies_list: ["周远航[压制]"],
		enemy_group_size: [1,1],
		is_unlocked: false, is_challenge: true,
		name: "与周远航切磋 - I",
		parent_location: locations["演武楼"], // 改为演武楼
		repeatable_reward: {
			textlines: [{dialogue: "与周远航对话", lines: ["win_I"]}],
		},
	});


	// ==========================================================
	// v0.08 新生校内赛 32强 -> 决赛 完整赛程
	// ==========================================================
	locations["新生校内赛 - 32强"] = new Challenge_zone({
		description: "校内赛第一轮。观众席上人声鼎沸，对面那个壮实的新生正把拳头捏得咔咔响。",
		enemy_count: 1, enemies_list: ["铁拳·石猛"],
		enemy_group_size: [1,1], is_unlocked: false, is_challenge: true,
		name: "新生校内赛 - 32强",
		parent_location: locations["演武楼"],
		first_reward: { xp: 3000 },
		repeatable_reward: {
			flags: ["arena_32_done"],
			locations: [{location: "新生校内赛 - 16强"}],
			textlines: [{dialogue: "新生校内赛助手", lines: ["next_16"]}],
		},
	});

	locations["新生校内赛 - 16强"] = new Challenge_zone({
		description: "十六强赛。对面是个使剑的少年，剑已出鞘，剑尖一点寒光不晃。",
		enemy_count: 1, enemies_list: ["快剑·沈青云"],
		enemy_group_size: [1,1], is_unlocked: false, is_challenge: true,
		name: "新生校内赛 - 16强",
		parent_location: locations["演武楼"],
		first_reward: { xp: 12000 },
		repeatable_reward: {
			flags: ["arena_16_done"],
			locations: [{location: "新生校内赛 - 8强"}],
			textlines: [{dialogue: "新生校内赛助手", lines: ["next_8"]}],
		},
	});

	locations["新生校内赛 - 8强"] = new Challenge_zone({
		description: "八强赛。白小婉绕着场地走了半圈，双刃垂在身侧，笑意里全是挑衅。",
		enemy_count: 1, enemies_list: ["灵巧·白小婉"],
		enemy_group_size: [1,1], is_unlocked: false, is_challenge: true,
		name: "新生校内赛 - 8强",
		parent_location: locations["演武楼"],
		first_reward: { xp: 30000 },
		repeatable_reward: {
			flags: ["arena_8_done"],
			locations: [{location: "新生校内赛 - 4强"}],
			textlines: [{dialogue: "新生校内赛助手", lines: ["next_4"]}],
		},
	});

	locations["新生校内赛 - 4强"] = new Challenge_zone({
		description: "四强赛。陆行舟抬手，剑上灵光凝成一线。看台下有人在低声议论「天剑」。",
		enemy_count: 1, enemies_list: ["秘法·陆行舟"],
		enemy_group_size: [1,1], is_unlocked: false, is_challenge: true,
		name: "新生校内赛 - 4强",
		parent_location: locations["演武楼"],
		first_reward: { xp: 80000 },
		repeatable_reward: {
			flags: ["arena_4_done"],
			locations: [{location: "新生校内赛 - 决赛"}],
			textlines: [{dialogue: "新生校内赛助手", lines: ["next_final"]}],
		},
		unlock_text: "四强赛开始了。对面那位天才师兄并没有把你放在眼里。",
	});

	locations["新生校内赛 - 决赛"] = new Challenge_zone({
		description: "决赛。整座演武楼安静得能听见风。顾寒山站在场地中央，从头到尾没有出过第二招。",
		enemy_count: 1, enemies_list: ["天才·顾寒山"],
		enemy_group_size: [1,1], is_unlocked: false, is_challenge: true,
		name: "新生校内赛 - 决赛",
		parent_location: locations["演武楼"],
		first_reward: { xp: 200000 },
		repeatable_reward: {
			flags: ["arena_final_done", "arena_champion"],
			textlines: [{dialogue: "新生校内赛助手", lines: ["champion"]}],
		},
		unlock_text: "决赛。赢了这一场，你就是这一届的新生第一。",
	});

	// --- 任务阁：邪恶沼泽与矿山 ---

locations["邪恶沼泽"] = new Location({
	connected_locations: [],
    description: "任务阁发布的清剿任务地点。这里弥漫着毒沼的瘴气，到处都是危险的藤蔓生物。",
    name: "邪恶沼泽",
    bgm: 15,
    dialogues: ["沼泽飞舟点", "沼泽搜索", "精灵小队"],
    is_unlocked: false,
    unlock_text: "你接受了任务阁的委托，前往邪恶沼泽清剿魔物。",
});

locations["邪恶沼泽 - 1"] = new Combat_zone({
    description: "邪恶沼泽的外围，毒沼遍布，吸血藤在暗处蠢蠢欲动。",
    enemy_count: 20,
    enemies_list: ["吸血藤", "沼泽蟒"],
    enemy_group_size: [1, 2],
    types: [{type: "toxic", stage: 1, xp_gain: 2}],
    is_unlocked: true,
    name: "邪恶沼泽 - 1",
    rank: 501,
    bgm: 15,
    parent_location: locations["邪恶沼泽"],
    first_reward: { xp: 5000 },
    repeatable_reward: {
        xp: 2000,
        locations: [{location: "邪恶沼泽 - 2"}],
    },
});

locations["邪恶沼泽 - 2"] = new Combat_zone({
    description: "邪恶沼泽的深处，魔鬼藤在这里盘踞，生命力极其顽强。",
    enemy_count: 20,
    enemies_list: ["魔鬼藤", "沼泽蟒", "腐毒花"],
    enemy_group_size: [1, 2],
    types: [{type: "toxic", stage: 1, xp_gain: 3}],
    is_unlocked: false,
    name: "邪恶沼泽 - 2",
    rank: 502,
    bgm: 15,
    parent_location: locations["邪恶沼泽"],
    first_reward: { xp: 10000 },
    repeatable_reward: {
        xp: 4000,
        locations: [{location: "邪恶沼泽 - 3"}],
    },
});

locations["邪恶沼泽 - 3"] = new Combat_zone({
    description: "沼泽中层，腐毒花遍地，空气中毒素浓郁。",
    enemy_count: 20,
    enemies_list: ["腐毒花", "魔鬼藤", "荒古莲兽"],
    enemy_group_size: [1, 2],
    types: [{type: "toxic", stage: 1, xp_gain: 4}],
    is_unlocked: false,
    name: "邪恶沼泽 - 3",
    rank: 503,
    bgm: 15,
    parent_location: locations["邪恶沼泽"],
    first_reward: { xp: 22000 },
    repeatable_reward: {
        xp: 9000,
        locations: [{location: "邪恶沼泽 - 4"}],
        activities: [{location:"邪恶沼泽", activity: "gather_seed"}],
    },
});

locations["邪恶沼泽 - 4"] = new Combat_zone({
    description: "沼泽最深处，荒古莲的气息弥漫，但魔鬼藤母体也在此处蛰伏。",
    enemy_count: 20,
    enemies_list: ["荒古莲兽", "腐毒花", "魔鬼藤"],
    enemy_group_size: [1, 2],
    types: [{type: "toxic", stage: 1, xp_gain: 5}],
    is_unlocked: false,
    name: "邪恶沼泽 - 4",
    rank: 504,
    bgm: 15,
    parent_location: locations["邪恶沼泽"],
    first_reward: { xp: 40000 },
    repeatable_reward: {
        xp: 16000,
        locations: [{location: "邪恶沼泽 - X"}],
    },
});

locations["邪恶沼泽 - X"] = new Challenge_zone({
    description: "邪恶沼泽的中心，巨大的魔鬼藤母体就在这里。",
    enemy_count: 1,
    enemies_list: ["魔鬼藤母体[BOSS]"],
    enemy_group_size: [1, 1],
    types: [{type: "toxic", stage: 1, xp_gain: 5}],
    is_unlocked: false,
    is_challenge: true,
    name: "邪恶沼泽 - X",
    rank: 509,
    bgm: 15,
    parent_location: locations["邪恶沼泽"],
    repeatable_reward: {
        locations: [{location: "邪恶沼泽 - 3"}],
    },
    unlock_text: "前方的藤蔓比树木还粗……魔鬼藤母体！",
});

locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - 1"]});
locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - 2"]});
locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - 3"]});
locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - 4"]});
locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - X"]});

// ==========================================================
// v0.08 邪恶沼泽 · 精灵踪迹（剧情战斗）
// ==========================================================
locations["邪恶沼泽 - 精灵踪迹"] = new Challenge_zone({
	description: "泥沼深处的一片干地。精灵小队被困在中央，四头魔犬绕着他们打转，一个黑袍人站在外围念念有词。",
	enemy_count: 1,
	enemy_groups_list: [["邪教执事[BOSS]", "嗜血魔犬", "嗜血魔犬", "嗜血魔犬", "嗜血魔犬"]],
	enemy_group_size: [5, 5],
	is_unlocked: false,
	is_challenge: true,
	name: "邪恶沼泽 - 精灵踪迹",
	rank: 510,
	bgm: 15,
	parent_location: locations["邪恶沼泽"],
	first_reward: { xp: 120000 },
	repeatable_reward: {
		flags: ["elf_rescued"],
		textlines: [{dialogue: "精灵小队", lines: ["感谢"]}],
	},
	unlock_text: "找到了。精灵小队就在前面——他们被邪教的人围住了！",
});
locations["邪恶沼泽"].connected_locations.push({location: locations["邪恶沼泽 - 精灵踪迹"]});

// ==========================================================
// v0.08 主城 · 石记杂货（石猛开的商铺）
// ==========================================================
locations["石记杂货"] = new Location({
	connected_locations: [{location: locations["主城"], custom_text: "回到主城"}],
	description: "主城街角的一间小铺子。柜台擦得发亮，货架摆得整整齐齐，门口挂着块新写的木牌：石记杂货。",
	name: "石记杂货",
	bgm: 3,
	is_unlocked: false,
	dialogues: ["石猛"],
});
locations["主城"].connected_locations.push({location: locations["石记杂货"]});


locations["矿山"] = new Location({
	connected_locations: [],
    description: "任务阁发布的资源采集地点。这里盛产铁矿和煤矿，但也盘踞着不少石精。",
    name: "矿山",
    bgm: 2,
    is_unlocked: false,
    unlock_text: "你接受了任务阁的委托，前往矿山采集资源。",
    dialogues: ["矿山飞舟点"],
});

locations["矿山 - 1"] = new Combat_zone({
    description: "矿山的外围区域，石精在这里游荡。",
    enemy_count: 20,
    enemies_list: ["石精", "铁矿虫"],
    enemy_group_size: [1, 2],
    is_unlocked: true,
    name: "矿山 - 1",
    rank: 511,
    bgm: 2,
    parent_location: locations["矿山"],
    first_reward: { xp: 8000 },
    repeatable_reward: {
        xp: 3000,
        locations: [{location: "矿山 - 2"}],
    },
});

locations["矿山 - 2"] = new Combat_zone({
    description: "矿山的深处，富含铁矿的石精在这里聚集。",
    enemy_count: 20,
    enemies_list: ["铁矿石精", "铁矿虫", "石精"],
    enemy_group_size: [1, 2],
    is_unlocked: false,
    name: "矿山 - 2",
    rank: 512,
    bgm: 2,
    parent_location: locations["矿山"],
    first_reward: { xp: 15000 },
    repeatable_reward: {
        xp: 6000,
        locations: [{location: "矿山 - 3"}],
    },
});

locations["矿山 - 3"] = new Combat_zone({
    description: "矿脉中层，晶石的光芒在岩壁上闪烁，危险的傀儡开始出现。",
    enemy_count: 20,
    enemies_list: ["晶石精", "铁矿虫", "矿脉傀儡"],
    enemy_group_size: [1, 2],
    is_unlocked: false,
    name: "矿山 - 3",
    rank: 513,
    bgm: 2,
    parent_location: locations["矿山"],
    first_reward: { xp: 30000 },
    repeatable_reward: {
        xp: 12000,
        locations: [{location: "矿山 - 4"}],
        activities: [{location:"矿山", activity: "mining_magnetite"}],
    },
});

locations["矿山 - 4"] = new Combat_zone({
    description: "矿脉深处，晶化岩壁散发幽光，霸主的气息已近。",
    enemy_count: 20,
    enemies_list: ["矿脉傀儡", "晶石精", "深岩守卫"],
    enemy_group_size: [1, 2],
    is_unlocked: false,
    name: "矿山 - 4",
    rank: 514,
    bgm: 2,
    parent_location: locations["矿山"],
    first_reward: { xp: 50000 },
    repeatable_reward: {
        xp: 20000,
        locations: [{location: "矿山 - X"}],
    },
});

locations["矿山 - X"] = new Challenge_zone({
    description: "矿山的最深处，一只巨大的石精霸主守护着丰富的矿脉。",
    enemy_count: 1,
    enemies_list: ["石精霸主[BOSS]"],
    enemy_group_size: [1, 1],
    is_unlocked: false,
    is_challenge: true,
    name: "矿山 - X",
    rank: 519,
    bgm: 2,
    parent_location: locations["矿山"],
    repeatable_reward: {
        locations: [{location: "矿山 - 3"}],
        traders: [{traders: "阵法商人"}],
        // ★ 新增：解锁周远航的"升级魔力抵消器"对话
        textlines: [{dialogue: "与周远航对话", lines: ["升级魔力抵消器"]}],
    },
    unlock_text: "前方传来沉重的脚步声……是石精霸主！",
});

locations["矿山"].connected_locations.push({location: locations["矿山 - 1"]});
locations["矿山"].connected_locations.push({location: locations["矿山 - 2"]});
locations["矿山"].connected_locations.push({location: locations["矿山 - 3"]});
locations["矿山"].connected_locations.push({location: locations["矿山 - 4"]});
locations["矿山"].connected_locations.push({location: locations["矿山 - X"]});

	
/*     locations["练兵场深处"] = new Location({ 
        connected_locations: [{location: locations["未知平原"], custom_text: "返回大厅"}], 
        description: "练兵场深处的一间小木屋",
        
        bgm: 1,
        
        is_unlocked: false,
        unlock_text: "前面的路似乎无人值守...会不会这里就是前往外界的通道呢？",
        name: "练兵场深处", 
    }); */



    locations["Village"].connected_locations.push({location: locations["未知平原"]});

    locations["系统空间"] = new Location({
        connected_locations: [{location: locations["未知平原"], custom_text: "离开系统空间"}],
        description: "独立空间，有一些基础的设施",
        name: "系统空间",
        is_unlocked: false,
        bgm: 1,
        sleeping: {
            text: "睡一会",
            xp: 1},
		crafting: {
			is_unlocked: true, 
			use_text: "前往工作台", 
			tiers: {
				crafting: 0,
				forging: 0,
				smelting: 0,
				cooking: 0,
				alchemy: 0,
			}
		},
		// 契约后在两个系统空间共用同一个灵宠培养界面（原栖息地入口保留）。
		dialogues: ["查看系统词条","灵田种植","技能进化","灵宠契约"],
		traders: ["I级商城"],
    })

    locations["系统空间2"] = new Location({
        connected_locations: [{location: locations["主城"], custom_text: "离开系统空间2"}],
        description: "随着你境界的提升，系统空间里上架了一些新的东西",
        name: "系统空间2",
        is_unlocked: true,
        bgm: 1,
		sleeping: {
            text: "睡一会（建议第一次进先点一下）",
            xp: 2
        },
        crafting: {
           is_unlocked: true, 
            use_text: "使用工作台[Tier+2]", 
            tiers: {
                crafting: 2,
                forging: 2,
                smelting: 2,
                cooking: 2,
                alchemy: 2,
            }
		},
		// 契约后在两个系统空间共用同一个灵宠培养界面（原栖息地入口保留）。
		dialogues: ["查看系统词条","灵田种植","技能进化","灵宠契约"],
		traders: ["II级商城"],
    })

	// —— 主城 连接（所有依赖地点已定义）——
	locations["主城"].connected_locations.push({location: locations["中心广场"], custom_text: "前往中心广场"});
	locations["主城"].connected_locations.push({location: locations["城外墓园"], custom_text: "前往城外墓园"});
	locations["主城"].connected_locations.push({location: locations["系统空间2"], custom_text: "进入系统空间"});

	// 顺手补上反向连接（原代码里"中心广场"和"系统空间2"已分别定义了自己的反向连接，可以不动）
    
    locations["Infested field"] = new Combat_zone({
        description: "Field infested with wolf rats. You can see the grain stalks move as these creatures scurry around.", 
        enemy_count: 15, 
        enemies_list: ["Starving wolf rat", "Wolf rat"],
        types: [{type: "open", stage: 1, xp_gain: 1}],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "Infested field", 
        parent_location: locations["Village"],
        first_reward: {
            xp: 10,
        },
        repeatable_reward: {
            textlines: [
                {dialogue: "village elder", lines: ["cleared field"]},
            ],
            xp: 5,
        }
    });

    
    locations["Village"].connected_locations.push({location: locations["Infested field"]});

    //NekoRPG conbat locations below

    locations["训练场"] = new Combat_zone({
        description: "训练假人立于此处",  //MT1
        enemy_count: 5, 
        enemies_list: ["训练假人"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "训练场", 
        parent_location: locations["系统空间"],
        first_reward: {
            xp: 8,
        },
        repeatable_reward: {
            xp: 4,
            locations: [{location: "未知平原 - 1"}],
            //解锁地点必须在可重复奖励
        },
        rank:1,
        bgm:1,
        
        unlock_text: "系统空间的训练场已解锁，可以先去试试手熟悉下战斗",
    });
    locations["训练场 - EX"] = new Combat_zone({
        description: "纯靶子，测试各项技能用",  //MT1
        enemy_count: 1, 
        enemies_list: ["训练假人EX"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: true, 
        name: "训练场 - EX", 
        parent_location: locations["系统空间"],
        first_reward: {
            xp: 20000,
        },
        repeatable_reward: {
            xp: 10000,
        },
        rank:1,
        bgm:1,
    });
    locations["训练场 - EX2"] = new Combat_zone({
        description: "纯靶子，测试各项技能用",  //MT1
        enemy_count: 1, 
        enemies_list: ["训练假人EX"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: true, 
        name: "训练场 - EX2", 
        parent_location: locations["系统空间2"],
        first_reward: {
            xp: 40000,
        },
        repeatable_reward: {
            xp: 20000,
        },
        rank:1,
        bgm:1,
    });	
    locations["未知平原 - 1"] = new Combat_zone({
        description: "有果冻状的物体在移动",  //MT1
        enemy_count: 20, 
        enemies_list: ["毛茸茸","武装毛茸茸","红毛茸茸"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "未知平原 - 1", 
        parent_location: locations["未知平原"],
        first_reward: {
            xp: 8,
        },
        repeatable_reward: {
            xp: 4,
            
            locations: [{location: "未知平原 - 2"}],
            //解锁地点必须在可重复奖励
        },
        rank:1,
        bgm:1,
        
        unlock_text: "带好武器，该离开这里去外面实际战斗了",
    });

    locations["未知平原 - 2"] = new Combat_zone({
        description: "不光有毛茸茸，还有飞蛾？", //MT2
        enemy_count: 20, 
        enemies_list: ["红毛茸茸","小飞蛾","武装红毛茸茸"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "未知平原 - 2", 
        parent_location: locations["未知平原"],
        first_reward: {
            xp: 12,
        },
        repeatable_reward: {
            xp: 6,
            
            locations: [{location: "未知平原 - 3"}],
        },
        
        rank:1,
        bgm:1,
        unlock_text: "还不够...不要为了击败最弱的魔物沾沾自喜啊，路还很长！",
    });

    locations["未知平原 - 3"] = new Combat_zone({
        description: "游荡的怪物越来越强了", //MT3
        enemy_count: 20, 
        enemies_list: ["小飞蛾","武装红毛茸茸","黑毛茸茸"],
        
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "未知平原 - 3", 
        parent_location: locations["未知平原"],
        first_reward: {
            xp: 16,
        },
        repeatable_reward: {
            xp: 8,
            //textlines: [{dialogue: "思考对策", lines: ["思考对策"]}],
            locations: [{location: "未知平原 - boss"}],
        },
        rank:1,
        bgm:1,

    });

    locations["未知平原 - boss"] = new Challenge_zone({
        description: "巨大的怪物立于此处，不过看起来移动并不快，或许可以偷偷溜过去？",
        enemy_count: 1, 
        bgm:1,
        enemies_list: ["史莱姆王[boss]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "未知平原 - boss", 
        parent_location: locations["未知平原"],
        repeatable_reward: {
			textlines: [{dialogue: "炼丹师林", lines: ["救命之恩"]}],
			dialogues: ["炼丹师林"],          // ← 新增
            locations: [{location: "乡村小镇"}],
        },
		unlock_text: "远处能看到一个比一般怪物更大的怪物，就是这里的领主了吧，不知道打不打得过",
    });

locations["城外墓园 - 1"] = new Combat_zone({
		description: "的确有白骨在游荡，不过这可拦不住你",  //MT1
        enemy_count: 20, 
        enemies_list: ["骸骨"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: true, 
        name: "城外墓园 - 1", 
        parent_location: locations["城外墓园"],
        first_reward: {
            xp: 40,
        },
        repeatable_reward: {
            xp: 20,
            
            locations: [{location: "城外墓园 - 2"}],
        },
        rank:2,
        bgm:2,
    });

    locations["城外墓园 - 2"] = new Combat_zone({
        description: "开始有一些白骨出现变异了", //MT2
        enemy_count: 20, 
        enemies_list: ["骸骨","聚灵骸骨"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "城外墓园 - 2", 
        parent_location: locations["城外墓园"],
        first_reward: {
            xp: 60,
        },
        repeatable_reward: {
            xp: 30,
            
            locations: [{location: "城外墓园 - 3"}],
        },
        
        rank:2,
        bgm:2,
    });

    locations["城外墓园 - 3"] = new Combat_zone({
        description: "变得更强了，是因为快要接近源头了么", //MT2
        enemy_count: 20, 
        enemies_list: ["聚灵骸骨","聚魂骸骨"],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
		enemy_group_size: [1,2],
        name: "城外墓园 - 3", 
        parent_location: locations["城外墓园"],
        first_reward: {
            xp: 80,
        },
        repeatable_reward: {
            xp: 40,
            
            locations: [{location: "城外墓园 - 4"}],
        },
        
        rank:2,
        bgm:2,
    });

    locations["城外墓园 - 4"] = new Combat_zone({
        description: "突破这里应该就能到源头了", //MT3
        enemy_count: 20, 
        enemies_list: ["聚魂骸骨","凝甲骸骨","缠绕骸骨","生灵骸骨"],
        
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
		enemy_group_size: [1,2],
        name: "城外墓园 - 4", 
        parent_location: locations["城外墓园"],
        first_reward: {
            xp: 100,
        },
        repeatable_reward: {
            xp: 50,
            locations: [{location: "城外墓园 - boss"}],
        },
        rank:2,
        bgm:2,

    });

    locations["城外墓园 - boss"] = new Challenge_zone({
        description: "看来这就是源头了，不可大意",
        enemy_count: 1, 
        bgm:2,
		enemy_groups_list : [["死灵法师[BOSS]","缠绕骸骨[BOSS]","缠绕骸骨[BOSS]"]],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        is_challenge: true,
        name: "城外墓园 - boss", 
        parent_location: locations["城外墓园"],
    });

	locations["系统空间"].connected_locations.push({location: locations["训练场"]});
 	locations["系统空间"].connected_locations.push({location: locations["训练场 - EX"]});

 	locations["系统空间2"].connected_locations.push({location: locations["训练场 - EX2"]});

	locations["城外墓园"].connected_locations.push({location: locations["城外墓园 - 1"]});
    locations["城外墓园"].connected_locations.push({location: locations["城外墓园 - 2"]});
    locations["城外墓园"].connected_locations.push({location: locations["城外墓园 - 3"]});
	locations["城外墓园"].connected_locations.push({location: locations["城外墓园 - 4"]});
    locations["城外墓园"].connected_locations.push({location: locations["城外墓园 - boss"]});

    locations["未知平原"].connected_locations.push({location: locations["未知平原 - 1"]});
    locations["未知平原"].connected_locations.push({location: locations["未知平原 - 2"]});
    locations["未知平原"].connected_locations.push({location: locations["未知平原 - 3"]});
    locations["未知平原"].connected_locations.push({location: locations["未知平原 - boss"]});

    locations["未知平原"].connected_locations.push({location: locations["系统空间"]});
    locations["未知平原"].connected_locations.push({location: locations["乡村小镇"]});

	locations["乡村小镇"].connected_locations.push({location: locations["学堂"]});





    
    locations["燕岗城"] = new Location({ 
        connected_locations: [{location: locations["练兵场深处"], custom_text: "回到纳家"}], 
        description: "熙熙攘攘的燕岗城外城。尽管是崇尚力量的世界，市民间仍然有讲不完的话题。",
        
        bgm: 2,
        dialogues: ["秘法石碑 - 1","路人甲"],
        traders: ["燕岗杂货铺"],
        is_unlocked: false,
        unlock_text: "无论见到多少次，城市的繁华仍然令人侧目。但现在，尽快出城才是最重要的！",
        name: "燕岗城", 
    });//1-2
    // locations["练兵场深处"].connected_locations.push({location: locations["燕岗城"]});

    locations["燕岗城 - 1"] = new Combat_zone({
        description: "燕岗城14环的普通街道。", //MT11-12
        enemy_count: 20, 
        enemies_list: ["试炼木偶","纳家待从","出芽红茸茸","轻型傀儡","万物级异兽"],
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: true, 
        name: "燕岗城 - 1",
        
        rank:11, 
        bgm:2,
        parent_location: locations["燕岗城"],
        first_reward: {
            xp: 75,
        },
        repeatable_reward: {
            xp: 18,
            locations: [{location: "燕岗城 - 2"}],
        },
    });

    locations["燕岗城 - 2"] = new Combat_zone({
        description: "燕岗城15环的普通街道。", //MT13-14
        enemy_count: 20, 
        enemies_list: ["出芽红茸茸","轻型傀儡","万物级异兽","高速傀儡","黄毛茸茸","纳家塑像"],
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_variation: 0.1,
        
        rank:12,
        bgm:2,
        is_unlocked: false, 
        name: "燕岗城 - 2", 
        parent_location: locations["燕岗城"],
        first_reward: {
            xp: 90,
        },
        repeatable_reward: {
            xp: 24,
            locations: [{location: "燕岗城 - 3"},{location: "燕岗城 - 秘法石碑"}],
        },
    });

    locations["燕岗城 - 秘法石碑"] = new Challenge_zone({
        description: "燕岗城主“石风雄”刻录的石碑，记载了基础的血洛秘法。",
        enemy_count: 1, 
        enemies_list: ["百家小卒[BOSS]"],
        enemy_group_size: [2,2],
        bgm:2,
        is_unlocked: false, 
        is_challenge: true,
        name: "燕岗城 - 秘法石碑", 
        leave_text: "暂时退避",
        parent_location: locations["燕岗城"],
        repeatable_reward: {
            //此处应有战斗姿态
            textlines: [{dialogue: "秘法石碑 - 1", lines: ["Power", "Speed"]}],
        },
        unlock_text: "哪来的小丫头？想参悟这里的秘法，先过了我们这关！"
    });

    locations["燕岗城 - 3"] = new Combat_zone({
        description: "燕岗城16环的普通街道。", //MT15-16
        enemy_count: 20, 
        enemies_list: ["高速傀儡","黄毛茸茸","纳家塑像","出芽橙茸茸","森林野蝠","血洛喽啰"],
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_variation: 0.1,
        
        rank: 13,
        bgm:2,
        is_unlocked: false, 
        name: "燕岗城 - 3", 
        parent_location: locations["燕岗城"],
        first_reward: {
            xp: 110,
        },
        repeatable_reward: {
            xp: 28,
            textlines: [{dialogue: "路人甲", lines: ["shop"]}],
            locations: [{location: "燕岗城 - 4"}],
        },
    });

    locations["燕岗城 - 4"] = new Combat_zone({
        description: "燕岗城17环的普通街道。", //MT17-18
        enemy_count: 20, 
        enemies_list: ["森林野蝠","血洛喽啰","百家小卒","下位佣兵","地龙荒兽","毒虫"],
        enemy_group_size: [1,2],
        types: [],
        enemy_stat_variation: 0.1,
        
        rank: 14,
        bgm:2,
        is_unlocked: false, 
        name: "燕岗城 - 4", 
        parent_location: locations["燕岗城"],
        first_reward: {
            xp: 130,
        },
        repeatable_reward: {
            xp: 32,
            locations: [{location: "燕岗城 - 5"}],
        },
        unlock_text: "从这里已经可以隐隐约约看见城门了..燕岗城共有18环，再往外就是城郊。"
    });
    
    locations["燕岗城 - 5"] = new Combat_zone({
        description: "燕岗城最外环的环城街道。", //MT17-18
        enemy_count: 20, 
        enemies_list: ["下位佣兵","地龙荒兽","毒虫","精壮青年","法师学徒","生灵骸骨"],
        enemy_group_size: [2,3],
        types: [],
        enemy_stat_variation: 0.1,
        
        rank: 15,
        bgm:2,
        is_unlocked: false, 
        name: "燕岗城 - 5", 
        parent_location: locations["燕岗城"],
        first_reward: {
            xp: 150,
        },
        repeatable_reward: {
            xp: 40,
            locations: [{location: "燕岗城 - X"}],
        },
    });

    
    locations["燕岗城 - X"] = new Challenge_zone({
        description: "燕岗城的城门，只要击败拦路的石精即可出门！",
        enemy_count: 1, 
        bgm:2,
        enemies_list: ["腐蚀质石精[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "燕岗城 - X", 
        leave_text: "暂时返回",
        parent_location: locations["燕岗城"],
        repeatable_reward: {
            locations: [{location: "燕岗近郊"}],
        },
        unlock_text: "终于到城门脚下了...<br>这成精的花岗岩是什么啊！只能先击败它了。"
    });

    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 1"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 2"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 秘法石碑"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 3"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 4"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - 5"]});
    locations["燕岗城"].connected_locations.push({location: locations["燕岗城 - X"], custom_text: "与城门下的石精战斗"});


    
    locations["燕岗近郊"] = new Location({ 
        connected_locations: [{location: locations["燕岗城"], custom_text: "回城"}], 
        description: "燕岗城外的区域。鸟语花香，绿树成荫，却潜藏着大量潮汐级魔物。",
        
        bgm: 3,
        is_unlocked: false,
        dialogues: ["百兰"],
        unlock_text: "终于出城了！现在，找个人问问一些情报吧。",//先触发百兰剧情再解锁1-3-1！
        name: "燕岗近郊", 
    });//1-3
    
    locations["燕岗城"].connected_locations.push({location: locations["燕岗近郊"]});


    locations["燕岗近郊 - 0"] = new Challenge_zone({
        description: "城门外不远处。看起来是时候给看不起人的大叔一点教训了！",//MT22
        enemy_count: 1, 
        enemies_list: ["百兰[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "燕岗近郊 - 0", 
        leave_text: "暂时返回",
        parent_location: locations["燕岗近郊"],
        repeatable_reward: {
            textlines: [{dialogue: "百兰", lines: ["defeat"]}],
        },
        bgm:3,
        unlock_text: "我说大叔，这么大年纪了欺负一个女孩子，不太好吧。看来需要一点教训呢。"
    });
    locations["燕岗近郊 - 1"] = new Combat_zone({
        description: "沿着藏宝图向前，必经之路上的魔物区域", //MT23-24
        enemy_count: 20, 
        enemies_list: ["生灵骸骨","腐蚀质石精","绿毛茸茸","切叶虫茧","荒野蜂","花灵液"],
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "燕岗近郊 - 1",
        
        rank:21, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 200,
        },
        repeatable_reward: {
            xp: 50,
            locations: [{location: "燕岗近郊 - 2"},{location:"郊区河流"}],
        },
    });
    locations["燕岗近郊 - 2"] = new Combat_zone({
        description: "沿着藏宝图向前，埋伏着不怀好意修士的区域", //MT25-26
        enemy_count: 20, 
        enemies_list: ["荒野蜂","花灵液","燕岗领从者","野生幽灵","司雍世界修士"],//荒兽尼尔在原作中就不存在
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_variation: 0.1,
        is_unlocked: false, 
        name: "燕岗近郊 - 2",
        
        rank:22, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 220,
        },
        repeatable_reward: {
            xp: 54,
            locations: [{location: "燕岗近郊 - 3"},{location:"燕岗矿井"}],
            //activities: [{location:"燕岗矿井", activity:"miningP_copper"}],
        },
    });
    locations["燕岗近郊 - 3"] = new Combat_zone({
        description: "沿着藏宝图向前，存在大量荒兽的区域", //MT27-28
        enemy_count: 20, 
        enemies_list: ["荒兽尼尔","司雍世界修士","潮汐级荒兽","掠原蝠","黑夜傀儡"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "燕岗近郊 - 3",
        
        rank:23, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 240,
        },
        repeatable_reward: {
            xp: 60,
            locations: [{location: "燕岗近郊 - 4"}],
        },
    });
    locations["燕岗近郊 - 4"] = new Combat_zone({
        description: "存在光环荒兽的区域，荒兽的整体实力被影响着上了一个台阶", //MT29-30
        enemy_count: 20, 
        enemies_list: ["掠原蝠","黑夜傀儡","来一口","绿原行者","初生鬼","灵蔓茸茸"],//16-18三只怪放在-5
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_halo: 0.1,
        is_unlocked: false, 
        name: "燕岗近郊 - 4",
        
        rank:24, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 300,
        },
        repeatable_reward: {
            xp: 80,
            locations: [{location: "燕岗近郊 - 5"}],
        },
    });
    locations["燕岗近郊 - 5"] = new Combat_zone({
        description: "更接近光环来源的区域，吸引来了大地级强者", //MT31-32
        enemy_count: 20, 
        enemies_list: ["绿原行者","初生鬼","燕岗领佣兵","冷冻火","缠绕骸骨","灵蔓茸茸"],//16-18三只怪放在-5
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_halo: 0.1,
        is_unlocked: false, 
        name: "燕岗近郊 - 5",
        
        rank:25, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 360,
        },
        repeatable_reward: {
            xp: 100,
            locations: [{location: "燕岗近郊 - 6"}],
        },
    });

    locations["燕岗近郊 - 6"] = new Combat_zone({
        description: "地宫浮现在地平线上，触手可及。不过，附近的怪物已经愈加狂暴了。", //MT33-34
        enemy_count: 20, 
        enemies_list: ["绿原行者","初生鬼","燕岗领佣兵","冷冻火","缠绕骸骨","灵蔓茸茸"],
        enemy_group_size: [1,1],
        types: [],
        enemy_stat_halo: 0.2,
        is_unlocked: false, 
        name: "燕岗近郊 - 6",
        
        rank:26, 
        bgm:3,
        parent_location: locations["燕岗近郊"],
        first_reward: {
            xp: 420,
        },
        repeatable_reward: {
            xp: 120,
            locations: [{location: "燕岗近郊 - X"}],
        },
        unlock_text: "眼前的建筑物，应该就是藏宝地了吧。前面有人，这身装束是燕岗领的佣兵？"
        
    });

    
    locations["燕岗近郊 - X"] = new Challenge_zone({
        description: "地宫的门口，狂暴气息的来源。部分着魔的佣兵滞留在此处。",
        enemy_count: 1, 
        enemies_list: ["燕岗领佣兵[BOSS]"],
        enemy_group_size: [2,2],
        is_unlocked: false, 
        is_challenge: true,
        name: "燕岗近郊 - X", 
        bgm:3,
        leave_text: "暂时返回",
        parent_location: locations["燕岗近郊"],
        repeatable_reward: {
            locations: [{location: "地宫入口"}],
        },
        unlock_text: "不对劲，这些人看向我的时候，眼神怎么这么疯狂？难道是中了邪术吗？"
    });

    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 0"], custom_text: "与百兰战斗"});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 1"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 2"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 3"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 4"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 5"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - 6"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗近郊 - X"], custom_text: "强行进入地宫"});
    
    
    
    locations["郊区河流"] = new Location({ 
        connected_locations: [{location: locations["燕岗近郊"], custom_text: "回到藏宝图的路线上"}], 
        description: "敞亮的小河，可以用于练习游泳技术！",
        
        bgm: 3,
        is_unlocked: false,
        name: "郊区河流", 
    });
    locations["燕岗矿井"] = new Location({ 
        connected_locations: [{location: locations["燕岗近郊"], custom_text: "回到藏宝图的路线上"}], 
        description: "围绕着矿井的修者聚集地，内有比练习用工作台略好的工作台，简单的休息室，地下还有部分残余的A1级金属！",
        traders: ["矿井集市"],
        
        bgm: 3,
        is_unlocked: false,
        sleeping: {
            text: "闭好门窗，睡一会",
            xp: 2
        },
        crafting: {
           is_unlocked: true, 
            use_text: "使用共享工作台[Tier+2]", 
            tiers: {
                   crafting: 2,
                forging: 2,
                smelting: 2,
                cooking: 2,
                alchemy: 2,
            }
            },
        name: "燕岗矿井", 
    });
    locations["燕岗近郊"].connected_locations.push({location: locations["郊区河流"]});
    locations["燕岗近郊"].connected_locations.push({location: locations["燕岗矿井"]});
    

    
    locations["地宫入口"] = new Location({ 
        connected_locations: [{location: locations["燕岗近郊"], custom_text: "离开地宫"}], 
        description: "地宫的入口处。宝石的气息浓郁，但有大地级三阶的敌人把守。",
        
        dialogues: ["地宫老人"],
        is_unlocked: false,
        //此处应有一个boss战和一个偷宝石的法子(10颗高级蓝宝石)
        name: "地宫入口", 
        bgm: 4,
        unlock_text: "好可怕的气息，刚进门就是这么可怕的怪物！"
    });//1-4pre
    locations["地宫 - 看门人"] = new Challenge_zone({
        description: "你确定要和它战斗吗..挨打变强现在可是削弱了哦！",
        enemy_count: 4, 
        enemies_list: ["地宫看门人[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: true, 
        is_challenge: true,
        name: "地宫 - 看门人", 
        bgm:4,
        leave_text: "离开这个是非之地",
        parent_location: locations["地宫入口"],
        repeatable_reward: {},

        //unlock_text: "不对劲，这些人看向我的时候，眼神怎么这么疯狂？难道是中了邪术吗？"
    });
    locations["地宫浅层"] = new Location({ 
        connected_locations: [{location: locations["地宫入口"], custom_text: "回到入口处"}], 
        description: "地宫的浅层。盘踞着大量荒兽，也潜藏着许多宝藏。",
        traders: ["金属批发商"],
        
        is_unlocked: true,
        name: "地宫浅层", 
        bgm: 4,
    });//1-4
    
    locations["燕岗近郊"].connected_locations.push({location: locations["地宫入口"]});
    locations["地宫入口"].connected_locations.push({location: locations["地宫浅层"]});
    locations["地宫入口"].connected_locations.push({location: locations["地宫 - 看门人"], custom_text: "与大地级三阶敌人抢夺宝石"});
    locations["地宫 - 1"] = new Combat_zone({
        description: "遍地都是大地级强者的空旷“藏宝地”。", 
        enemy_count: 20, 
        enemies_list: ["夜行幽灵","石风家族剑士","能量络合球","地宫妖偶","金衣除草者"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: true, 
        name: "地宫 - 1",
        
        rank:31, 
        bgm:4,
        parent_location: locations["地宫浅层"],
        first_reward: {
            xp: 480,
        },
        repeatable_reward: {
            xp: 160,
            locations: [{location: "地宫 - 2"}],
        },
    });
    locations["地宫 - 2"] = new Combat_zone({
        description: "充满荒兽与狂暴的人类的地宫区域，其中的人类似乎已经变成了杀戮机器。", 
        enemy_count: 20, 
        enemies_list: ["短视蝠","金衣除草者","阴暗茸茸","地宫妖偶","地宫虫卒"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫 - 2",
        
        rank:32, 
        bgm:4,
        parent_location: locations["地宫浅层"],
        first_reward: {
            xp: 540,
        },
        repeatable_reward: {
            xp: 180,
            locations: [{location: "地宫 - 3"}],
            traders: [{traders:"金属批发商"}],
        },
        unlock_text: "回去呼叫家族的人吗？恐怕要耽误太多的时间，姐姐也会有危险。不，现在不是想这些的时候。"
    });
    locations["地宫 - 3"] = new Combat_zone({
        description: "危机四伏的地宫区域。对了，地宫金属正在打折出售！", 
        enemy_count: 20, 
        enemies_list: ["地宫虫卒","短视蝠","地刺","布菇妖","腾风塑像"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫 - 3",
        
        rank:33, 
        bgm:4,
        parent_location: locations["地宫浅层"],
        first_reward: {
            xp: 600,
        },
        repeatable_reward: {
            xp: 200,
            locations: [{location: "地宫 - 4"},{location: "地宫 - 石壁"}],
        },
        unlock_text: "有强者说过……机缘永远是自己争取到的。想要静坐着，等着它砸到头上并不现实。"
    });
    locations["地宫 - 4"] = new Combat_zone({
        description: "荒兽组成的海洋，在石壁上可以发现找到修炼用的功法。", 
        enemy_count: 20, 
        enemies_list: ["地刺","探险者亡魂","布菇妖","腾风塑像","出芽黄茸茸","大地级卫戍"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫 - 4",
        
        rank:34, 
        bgm:4,
        parent_location: locations["地宫浅层"],
        first_reward: {
            xp: 720,
        },
        repeatable_reward: {
            xp: 240,
            locations: [{location: "地宫 - X"}],
        },
        
        unlock_text: "石壁上镌刻着一些字样。看起来好像是一种修炼的功法。"
    });
    
    locations["地宫 - X"] = new Challenge_zone({
        description: "地宫的15层，荒兽海的终点。继续往下的路被深邃之影堵住了。",
        enemy_count: 1, 
        enemies_list: ["深邃之影[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "地宫 - X", 
        bgm:4,
        leave_text: "暂时返回",
        parent_location: locations["地宫浅层"],
        repeatable_reward: {
            locations: [{location: "地宫深层"}],
        },
        unlock_text: "大地级二阶，而且很明显，不是刚突破的那一种。是这些荒兽的头目吗？"
    });
    
    locations["地宫 - 石壁"] = new Challenge_zone({
        description: "地宫13层刻录着修炼功法的石壁。不过，只有清理荒兽才有时间参悟它们。",
        enemy_count: 1, 
        enemies_list: ["行走树妖[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "地宫 - 石壁", 
        bgm:4,
        leave_text: "暂时返回",
        parent_location: locations["地宫浅层"],
        repeatable_reward: {
        },
    });

    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - 1"]});
    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - 2"]});
    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - 3"]});
    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - 4"]});
    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - 石壁"], custom_text: "清理石壁周围的二阶荒兽"});
    locations["地宫浅层"].connected_locations.push({location: locations["地宫 - X"], custom_text: "与荒兽头目交战"});
    
    
    
    locations["地宫深层"] = new Location({ 
        connected_locations: [{location: locations["地宫浅层"], custom_text: "回到浅层处"}], 
        description: "荒兽海之后的区域。纳娜米被困在此处。",
        
        is_unlocked: false,
        name: "地宫深层", 
        dialogues: ["纳娜米"],
        bgm: 5,
        unlock_text: "好阴森的气息。这里不像是一个强者留下的遗迹，因为强者在创造遗迹时，一般都会留下引导。"
    });//1-5
    locations["地宫核心 - 1"] = new Combat_zone({
        description: "杂乱不堪的廊道，刺鼻的腥味。环境比地宫浅层更恶劣一层。", 
        enemy_count: 20, 
        enemies_list: ["行走树妖","深邃之影","抽丝鬼","燕岗堕落狩士","二极蝠"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: true, 
        name: "地宫核心 - 1",
        
        rank:41, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 1200,
        },
        repeatable_reward: {
            xp: 400,
            locations: [{location: "地宫核心 - 2"},{location:"地宫核心 - 悬空平台"}],
        }, 
    });
    locations["地宫核心 - 2"] = new Combat_zone({
        description: "地宫的更深处，远处似乎有青紫二色的光幕浮现。", 
        enemy_count: 20, 
        enemies_list: ["二极蝠","武装绿毛茸茸","二阶荒兽","地下岩火","初级魔法师","颂歌符文"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫核心 - 2",
        
        rank:42, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 1500,
        },
        repeatable_reward: {
            xp: 500,
            locations: [{location: "地宫核心 - 3"}],
        },
    });
    locations["地宫核心 - 3"] = new Combat_zone({
        description: "靠近青紫二色光幕的区域，前方存在一些悬空平台。", 
        enemy_count: 20, 
        enemies_list: ["二阶荒兽","地下岩火","初级魔法师","地宫执法者","地宫看门人","凶戾骨将"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫核心 - 3",
        
        rank:43, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 1800,
        },
        repeatable_reward: {
            xp: 600,
            locations: [{location: "地宫核心 - 4"},{location:"地宫核心 - 光幕"}],
        },
    });
    locations["地宫核心 - 4"] = new Combat_zone({
        description: "悬空平台之后的深处区域。这里的荒兽已经普遍达到大地级三阶。", 
        enemy_count: 20, 
        enemies_list: ["地宫执法者","地宫看门人","凶戾骨将","巨型蜘蛛","出芽绿茸茸","地穴飞鸟"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "地宫核心 - 4",
        
        rank:44, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 2100,
        },
        repeatable_reward: {
            xp: 700,
            locations: [{location: "地宫核心 - 5"}],
        },
    });
    locations["地宫核心 - 5"] = new Combat_zone({
        description: "荒兽已经拥挤到成双成对的深处区域。暴戾气息的源头已经不远了...", 
        enemy_count: 20, 
        enemies_list: ["出芽绿茸茸","地穴飞鸟","小势力探险者","踏地荒兽","扭曲菇菇","喵咕哩"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "地宫核心 - 5",
        
        rank:45, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 2400,
        },
        repeatable_reward: {
            xp: 800,
            locations: [{location: "地宫核心 - 6"}],
        },
    });
    locations["地宫核心 - 6"] = new Combat_zone({
        description: "就是它！三阶荒兽海的彼岸，一切的罪魁祸首...", 
        enemy_count: 20, 
        enemies_list: ["踏地荒兽","扭曲菇菇","喵咕哩","温热飞蛾","苍白之触","燕岗城守卫"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "地宫核心 - 6",
        
        rank:46, 
        bgm:5,
        parent_location: locations["地宫深层"],
        first_reward: {
            xp: 3000,
        },
        repeatable_reward: {
            xp: 1000,
            locations: [{location: "地宫核心 - X"}],
        },
    });
    
    locations["地宫核心 - 悬空平台"] = new Challenge_zone({
        description: "熊熊岩火的背后藏着一颗极品黄宝石。它虽然极其凶猛，但生命力如风中残烛，一触即灭。",
        enemy_count: 2, 
        enemies_list: ["地下岩火[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "地宫核心 - 悬空平台", 
        bgm:5,
        leave_text: "退避三舍",
        parent_location: locations["地宫深层"],
        repeatable_reward: {        },
        unlock_text: "[纳可]一定要拿到它。诶嘿，肯定很值钱的，不知道能卖到多少钱呢……[纳娜米]明明一个红色刀币都卖不到吧！",
    });
    locations["地宫核心 - 光幕"] = new Challenge_zone({
        description: "绿紫二色光幕近在眼前。直觉告诉纳可，这样的地方后面一定藏着好东西。",
        enemy_count: 2, 
        enemies_list: ["喵咕哩[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "地宫核心 - 光幕", 
        bgm:5,
        leave_text: "回去练练再来挑战",
        parent_location: locations["地宫深层"],
        repeatable_reward: {locations: [{location: "光幕空间"}]},
        //unlock_text: "[纳可]一定要拿到它。诶嘿，肯定很值钱的，不知道能卖到多少钱呢……[纳娜米]明明一个红色刀币都卖不到吧！",
    });
    
    locations["光幕空间"] = new Location({ 
        connected_locations: [{location: locations["地宫深层"], custom_text: "回到地宫的荒兽海中"}], 
        description: "青紫光幕背后的安全区域。光幕本身有“炼化”能力，也可以用作工作台来使用。",
        //traders: ["矿井集市"],
        
        bgm: 5,
        is_unlocked: false,
        sleeping: {
            text: "就地休整",
            xp: 4
        },
        crafting: {
           is_unlocked: true, 
            use_text: "使用光幕加工物品[Tier+4]", 
            tiers: {
                   crafting: 4,
                forging: 4,
                smelting: 4,
                cooking: 4,
                alchemy: 4,
            }
            },
        name: "光幕空间", 
    });


    locations["地宫核心 - X"] = new Challenge_zone({
        description: "地宫的最深处。【地宫养殖者】就在这间地下35层石室的正中央。",
        enemy_count: 1, 
        enemies_list: ["地宫养殖者[BOSS]"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        is_challenge: true,
        name: "地宫核心 - X", 
        enemy_stat_halo: 0.2,
        bgm:5,
        leave_text: "迅速逃离",
        parent_location: locations["地宫深层"],
        repeatable_reward: {
            locations: [{location: "荒兽森林营地"}],
        },
        unlock_text: "[纳娜米] 还有可怕强者的气息。可可，待会我们可能需要面对无法战胜的对手。在我拿出底牌之前，一定不要轻举妄动。"
    });

    locations["地宫浅层"].connected_locations.push({location: locations["地宫深层"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 1"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 2"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 3"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 4"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 5"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 6"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 悬空平台"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - 光幕"]});
    locations["地宫深层"].connected_locations.push({location: locations["光幕空间"]});
    locations["地宫深层"].connected_locations.push({location: locations["地宫核心 - X"], custom_text: "向地宫养殖者发起挑战"});

    
    
    locations["荒兽森林营地"] = new Location({ 
        connected_locations: [{location: locations["地宫深层"], custom_text: "回到地宫"},{location: locations["系统空间"], custom_text: "快速旅行 - 第一幕"}], 
        description: "从地宫离开之后，纳可下一个历练地点的安全区。",
        
        is_unlocked: false,
        name: "荒兽森林营地", 
        dialogues: ["纳布"],
        traders: ["营地商铺"],
        bgm: 6,
        //unlock_text: "好阴森的气息。这里不像是一个强者留下的遗迹，因为强者在创造遗迹时，一般都会留下引导。"
    });//2-1安全区
    locations["地宫深层"].connected_locations.push({location: locations["荒兽森林营地"]});
    locations["系统空间"].connected_locations.push({location: locations["荒兽森林营地"],custom_text:"快速旅行 - 第二幕"});

    locations["荒兽森林"] = new Location({ 
        connected_locations: [{location: locations["荒兽森林营地"], custom_text: "回到营地"}], 
        description: "荒兽森林的内部。茂密的树木挡住了大部分阳光，黑暗中潜伏着许多荒兽。",
        
        name: "荒兽森林", 
        is_unlocked: false,
        bgm: 6,
        //unlock_text: "好阴森的气息。这里不像是一个强者留下的遗迹，因为强者在创造遗迹时，一般都会留下引导。"
    });//2-1
    locations["荒兽森林营地"].connected_locations.push({location: locations["荒兽森林"]});


    locations["荒兽森林 - 1"] = new Combat_zone({
        description: "荒兽横行的森林区域，也有许多前来历练的大地级修者。", 
        enemy_count: 20, 
        enemies_list: ["灵能菇菇","妖灵飞蛾","飞叶级魔法师","血洛箭手"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: true, 
        name: "荒兽森林 - 1",
        
        rank:101, 
        bgm:6,
        parent_location: locations["荒兽森林"],
        first_reward: {
            xp: 3600,
        },
        repeatable_reward: {
            xp: 1200,
            locations: [{location: "荒兽森林 - 2"}],
        },
    });
    locations["荒兽森林 - 2"] = new Combat_zone({
        description: "荒兽横行的森林区域，出现了一些从宝物尽失的地宫迁徙来的荒兽。", 
        enemy_count: 20, 
        enemies_list: ["血洛箭手","有角一族","噬血术傀儡","司雍世界行者","密林大鸟","地龙幼崽"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "荒兽森林 - 2",
        
        rank:102, 
        bgm:6,
        parent_location: locations["荒兽森林"],
        first_reward: {
            xp: 4200,
        },
        repeatable_reward: {
            xp: 1400,
            locations: [{location: "荒兽森林 - 3"}],
            activities: [{location:"荒兽森林营地", activity: "woodcutting100"}],
        },
    });
    locations["荒兽森林 - 3"] = new Combat_zone({
        description: "荒兽横行的森林区域，出现了一些拥有强大恢复能力的荒兽。", 
        enemy_count: 20, 
        enemies_list: ["地龙幼崽","人立茸茸","草木蜘蛛","持盾荒兽","芊叶蝠","深林妖偶"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "荒兽森林 - 3",
        
        rank:103, 
        bgm:6,
        parent_location: locations["荒兽森林"],
        first_reward: {
            xp: 4800,
        },
        repeatable_reward: {
            xp: 1600,
            locations: [{location: "荒兽森林 - 4"}],
        },
        unlock_text: "解锁了 荒兽森林 - 3.除此之外，营地的柳树砍伐也已解锁。",
    });
    locations["荒兽森林 - 4"] = new Combat_zone({
        description: "荒兽横行的森林区域，出现了一些抵达大地级五阶的荒兽和人类。", 
        enemy_count: 20, 
        enemies_list: ["深林妖偶","银杖茸茸","小门派执事","哥布林战士","刺猬精","毒枭蝎"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "荒兽森林 - 4",
        
        rank:104, 
        bgm:6,
        parent_location: locations["荒兽森林"],
        first_reward: {
            xp: 6000,
        },
        repeatable_reward: {
            xp: 2000,
            locations: [{location: "荒兽森林 - X"}],
        },
    });
    locations["荒兽森林 - X"] = new Challenge_zone({
        description: "与百家近卫的战斗。击败他们后即可逃遁。", 
        enemy_count: 2, 
        enemies_list: ["百家近卫[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "荒兽森林 - X",
        bgm:6,
        parent_location: locations["荒兽森林"],
        repeatable_reward: {
            locations: [{location: "荒兽森林 - XL"},{location: "清野江畔"}],
        },
        unlock_text: "[纳可]你说得对，但是你哥哥连大地级都没到，你是怎么修炼到大地级七阶的呀？",
    });
    locations["荒兽森林 - XL"] = new Challenge_zone({
        description: "与百方的战斗。可以稍后再回来击败他！。", 
        enemy_count: 1, 
        enemies_list: ["百方[荒兽森林 ver.][BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "荒兽森林 - XL",
        bgm:6,
        parent_location: locations["荒兽森林"],
        repeatable_reward: {
        },
        unlock_text: "[百方]跑了？这下不好办了。再想下手，可没有那么好的机会了啊。",
    });

    
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - 1"]});
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - 2"]});
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - 3"]});
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - 4"]});
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - X"], custom_text: "与百家近卫战斗"});
    locations["荒兽森林"].connected_locations.push({location: locations["荒兽森林 - XL"], custom_text: "与百方战斗"});

    locations["清野江畔"] = new Location({ 
        connected_locations: [{location: locations["荒兽森林营地"], custom_text: "走小路，回到营地"}], 
        description: "顺着这条江往回走就可以回到家族..快点和父亲大人汇报此事！",
        
        traders: ["行脚商人"],
        dialogues: ["清野瀑布","纳布(江畔)"],
        name: "清野江畔", 
        is_unlocked: false,
        bgm: 7,
        //unlock_text: "好阴森的气息。这里不像是一个强者留下的遗迹，因为强者在创造遗迹时，一般都会留下引导。"
    });//2-2
    locations["清野江畔 - 1"] = new Combat_zone({
        description: "沿着清野江，回家的路。百方仍然在此区域有所布置。", 
        enemy_count: 20, 
        enemies_list: ["小门派执事","毒枭蝎","百家近卫","怨灵船夫","旱魃龟","复苏骸骨"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: true, 
        name: "清野江畔 - 1",
        
        rank:111, 
        bgm:7,
        parent_location: locations["清野江畔"],
        first_reward: {
            xp: 9600,
        },
        repeatable_reward: {
            xp: 3200,
            locations: [{location: "清野江畔 - 2"},{location: "清野江畔 - 歧路"}],
        },
    });
    locations["清野江畔 - 2"] = new Combat_zone({
        description: "沿着清野江，回家的路。荒兽成群——为了避开百方，这种程度的危险区域是必要的。", 
        enemy_count: 20, 
        enemies_list: ["旱魃龟","复苏骸骨","旅行魔术师","水溶茸茸","飞龙幼崽","鲜红八爪鱼"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        name: "清野江畔 - 2",
        
        rank:112, 
        enemy_stat_halo: 0.05,
        bgm:7,
        parent_location: locations["清野江畔"],
        first_reward: {
            xp: 14400,
        },
        repeatable_reward: {
            xp: 4800,
            locations: [{location: "清野江畔 - 3"},{location: "清野江畔 - 瀑布"}],
        },
    });
    locations["清野江畔 - 3"] = new Combat_zone({
        description: "沿着清野江，回家的路。不仅荒兽成群，还有微妙的狂暴气息的区域。", 
        enemy_count: 20, 
        enemies_list: ["水溶茸茸","飞龙幼崽","鲜红八爪鱼","商船水手","深水恐怖","清野江盗匪"],
        enemy_group_size: [1.5,2.5],
        types: [],
        is_unlocked: false, 
        name: "清野江畔 - 3",
        
        rank:113, 
        bgm:7,
        enemy_stat_halo: 0.1,
        parent_location: locations["清野江畔"],
        first_reward: {
            xp: 19200,
        },
        repeatable_reward: {
            xp: 6400,
            locations: [{location: "清野江畔 - 4"}],
            traders: [{traders:"行脚商人"}],
        },
    });
    locations["清野江畔 - 4"] = new Combat_zone({
        description: "沿着清野江，回家的路。荒兽实力有了巨大的跃升，但家族已经不再遥远，无需恋战。", 
        enemy_count: 20, 
        enemies_list: ["马里奥菇菇","极冰火","清野江窃贼","礁石灵","火烧云","行脚商人"],
        enemy_group_size: [1.5,2.5],
        types: [],
        is_unlocked: false, 
        name: "清野江畔 - 4",
        
        rank:114, 
        bgm:7,
        parent_location: locations["清野江畔"],
        first_reward: {
            xp: 24000,
        },
        repeatable_reward: {
            xp: 8000,
            locations: [{location: "清野江畔 - X"}],
        },
    });
    
    locations["清野江畔 - 歧路"] = new Challenge_zone({
        description: "偶遇七阶武士，拼尽全力无法战胜...以后不要忘了这个飞啊(x", 
        enemy_count: 1, 
        enemies_list: ["威武武士[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "清野江畔 - 歧路",
        bgm:7,
        parent_location: locations["清野江畔"],
        repeatable_reward: {
        },
    });
    locations["清野江畔 - 瀑布"] = new Challenge_zone({
        description: "纳可小时候曾经来过的瀑布附近。其中似乎蕴含着某种领悟。", 
        enemy_count: 1, 
        enemies_list: ["礁石灵[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "清野江畔 - 瀑布",
        bgm:7,
        parent_location: locations["清野江畔"],
        repeatable_reward: {
            textlines: [{dialogue: "清野瀑布", lines: ["wf1"]}],
        },
    });
    locations["清野江畔 - X"] = new Challenge_zone({
        description: "父亲大人就在不远处。只要击败了这只杂役，就安全了！", 
        enemy_count: 1, 
        enemies_list: ["大门派杂役[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "清野江畔 - X",
        bgm:7,
        parent_location: locations["清野江畔"],
        repeatable_reward: {
            textlines: [{dialogue: "纳布(江畔)", lines: ["jp1"]}],
        },
    });
    locations["荒兽森林"].connected_locations.push({location: locations["清野江畔"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 1"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 2"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 3"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 4"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 歧路"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - 瀑布"]});
    locations["清野江畔"].connected_locations.push({location: locations["清野江畔 - X"], custom_text: "与挡路的大门派杂役战斗"});


    
    locations["纳家秘境"] = new Location({ 
        connected_locations: [{location: locations["清野江畔"], custom_text: "回到江畔区域历练"}], 
        description: "纳家打造的历练秘境。包含进阶工作台，休息区，和一处储存室。",
        
        traders: ["物品存储箱"],
        sleeping: {
            text: "调息，冥想[+10XP/s]",
            xp: 10
        },
        crafting: {
           is_unlocked: true, 
            use_text: "使用进阶工作台[Tier+6]", 
            tiers: {
                crafting: 6,
                forging: 6,
                smelting: 6,
                cooking: 6,
                alchemy: 6,
            }
            },
        name: "纳家秘境", 
        is_unlocked: false,
        bgm: 8,
        //unlock_text: "好阴森的气息。这里不像是一个强者留下的遗迹，因为强者在创造遗迹时，一般都会留下引导。"
    });//2-3
    
    locations["纳家秘境 - 战斗区"] = new Location({ 
        connected_locations: [{location: locations["纳家秘境"], custom_text: "回到休息区修整"}], 
        description: "纳家打造的历练秘境。共有五层，每层都有更多更强的荒兽与魔物，同时光环效果更强。",
        
        dialogues: ["秘境心火精灵"],
        name: "纳家秘境 - 战斗区", 
        types: [],
        is_unlocked: true,
        bgm: 8,
        
    });
    
    locations["纳家秘境 - 1"] = new Combat_zone({
        description: "纳家打造的历练秘境。这是最外围的区域。", 
        enemy_count: 20, 
        enemies_list: ["极冰火","清野江窃贼","火烧云","马里奥菇菇","大门派杂役"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: true, 
        is_challenge: false,
        name: "纳家秘境 - 1",
        enemy_stat_halo: 0.08,
        rank:121, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
            xp: 3e4,
        },
        repeatable_reward: {
            xp: 1e4,
            locations: [{location: "纳家秘境 - 2"}],
        },
    });
    locations["纳家秘境 - 2"] = new Combat_zone({
        description: "纳家打造的历练秘境。这是较外围的区域。", 
        enemy_count: 20, 
        enemies_list: ["火烧云","行脚商人","大门派杂役","高歌骸骨","燕岗高等散修"],
        enemy_group_size: [1.5,2.5],
        types: [],
        is_unlocked: false, 
        name: "纳家秘境 - 2",
        enemy_stat_halo: 0.16,
        rank:122, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
            xp: 6e4,
        },
        repeatable_reward: {
            xp: 2e4,
            locations: [{location: "纳家秘境 - 3"}],
        },
    });
    locations["纳家秘境 - 3"] = new Combat_zone({
        description: "纳家打造的历练秘境。这是介于内外之间的区域。", 
        enemy_count: 20, 
        enemies_list: ["大门派杂役","高歌骸骨","燕岗高等散修","微花灵阵","灵慧石人"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "纳家秘境 - 3",
        enemy_stat_halo: 0.24,
        rank:123, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
            xp: 9e4,
        },
        repeatable_reward: {
            xp: 3e4,
            locations: [{location: "纳家秘境 - 4"}],
        },
    });
    locations["纳家秘境 - 4"] = new Combat_zone({
        description: "纳家打造的历练秘境。这是较为靠近核心的区域。", 
        enemy_count: 20, 
        enemies_list: ["燕岗高等散修","微花灵阵","灵慧石人","纳家探宝者","秘境蝎龙"],
        enemy_group_size: [2.5,3.5],
        types: [],
        is_unlocked: false, 
        name: "纳家秘境 - 4",
        enemy_stat_halo: 0.32,
        rank:124, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
            xp: 12e4,
        },
        repeatable_reward: {
            xp: 4e4,
            locations: [{location: "纳家秘境 - 5"}],
        },
    });
    locations["纳家秘境 - 5"] = new Combat_zone({
        description: "纳家打造的历练秘境。这是核心区域。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","灵慧石人","纳家探宝者","秘境蝎龙","荒兽法兵","巨人先锋"],
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        name: "纳家秘境 - 5",
        enemy_stat_halo: 0.40,
        rank:125, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
            xp: 15e4,
        },
        repeatable_reward: {
            xp: 5e4,
            locations: [{location: "纳家秘境 - X"}],
            activities: [{location:"纳家秘境", activity:"microflower"}],
        },
    });
    
    locations["纳家秘境 - ∞"] = new Combat_zone({
        description: "纳家打造的历练秘境最核心的区域。灵阵强度可以自由调节。(楼层手册更新可能不及时,属性请以心火精灵为准)", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","灵慧石人","纳家探宝者","秘境蝎龙","荒兽法兵","巨人先锋"],
        enemy_group_size: [6,6],
        types: [],
        is_unlocked: false, 
        name: "纳家秘境 - ∞",
        enemy_stat_halo: 0.48,
        rank:126, 
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        first_reward: {
        },
        repeatable_reward: {
        },
    });
    
    locations["纳家秘境 - X"] = new Challenge_zone({
        description: "秘境最核心的精灵就在此处。击败它就可以控制整个秘境！", 
        enemy_count: 1, 
        enemies_list: ["秘境心火精灵[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "纳家秘境 - X",
        enemy_stat_halo: 0.40,
        bgm:8,
        parent_location: locations["纳家秘境 - 战斗区"],
        repeatable_reward: {
            textlines: [{dialogue: "秘境心火精灵", lines: ["xh1"]}],
            locations: [{location: "结界湖" }],
        },
    });
    locations["清野江畔"].connected_locations.push({location: locations["纳家秘境"]});
    locations["纳家秘境"].connected_locations.push({location: locations["纳家秘境 - 战斗区"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - 1"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - 2"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - 3"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - 4"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - 5"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - ∞"]});
    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["纳家秘境 - X"], custom_text:"挑战秘境的守护灵"});

    
    
    locations["结界湖"] = new Location({ 
        connected_locations: [{location: locations["纳家秘境"], custom_text: "回到家族秘境里"}], 
        description: "被老祖纳鹰指引而来，封印着“灵”的结界湖。",
        
        dialogues: ["纳鹰"],
        name: "结界湖", 
        is_unlocked: false,
        bgm: 9,
    });//2-4
    locations["结界湖 - 1"] = new Combat_zone({
        description: "秘境核心的湖泊。新生的“灵”与荒兽在此徘徊。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","威武武士","七阶卫戍","秘境帕芙之灵","秘境猬精","秘境心火精灵"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "结界湖 - 1",
        enemy_stat_halo: 0.08,
        rank:131, 
        bgm:9,
        parent_location: locations["结界湖"],
        first_reward: {
            xp: 30e4,
        },
        repeatable_reward: {
            xp: 10e4,
            locations: [{location: "结界湖 - 2"}],
            //钓鱼区域！
        },
    });
    locations["结界湖 - 2"] = new Combat_zone({
        description: "秘境核心的湖泊。新生的“灵”，人类和秘境守护者同时存在。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","秘境猬精","秘境心火精灵","纳家冰雪亲卫","有甲有角族","水晶傀儡"],
        enemy_group_size: [2.25,3.25],
        types: [],
        is_unlocked: false, 
        name: "结界湖 - 2",
        enemy_stat_halo: 0.08,
        rank:132, 
        bgm:9,
        parent_location: locations["结界湖"],
        first_reward: {
            xp: 45e4,
        },
        repeatable_reward: {
            xp: 15e4,
            locations: [{location: "结界湖 - 3"}],
        },
    });
    locations["结界湖 - 3"] = new Combat_zone({
        description: "秘境核心的湖泊。出现了颇具危险性，不慎落入就难以摆脱的地缚“灵”。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","水晶傀儡","原力刀客","秘境胖胖鸟","人立金茸茸","喵咕咕哩"],
        enemy_group_size: [2.5,3.5],
        types: [],
        is_unlocked: false, 
        name: "结界湖 - 3",
        enemy_stat_halo: 0.08,
        rank:133, 
        bgm:9,
        parent_location: locations["结界湖"],
        first_reward: {
            xp: 60e4,
        },
        repeatable_reward: {
            xp: 20e4,
            locations: [{location: "结界湖 - 4"}],
        },
    });
    locations["结界湖 - 4"] = new Combat_zone({
        description: "秘境核心的湖泊。出现了更多被“灵”占据的人类身体。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","喵咕咕哩","秘境滋生魔","蓝帽行者","流云级魔法师","威武异衣士"],
        enemy_group_size: [2.75,3.75],
        types: [],
        is_unlocked: false, 
        name: "结界湖 - 4",
        enemy_stat_halo: 0.08,
        rank:134, 
        bgm:9,
        parent_location: locations["结界湖"],
        first_reward: {
            xp: 75e4,
        },
        repeatable_reward: {
            xp: 25e4,
            locations: [{location: "结界湖 - 5"}],
        },
    });
    locations["结界湖 - 5"] = new Combat_zone({
        description: "秘境核心的湖泊。出现了更多被“灵”占据的人类身体。", 
        enemy_count: 20, 
        enemies_list: ["微花灵阵","喵咕咕哩","流云级魔法师","威武异衣士","雪魅蝠","大眼八爪鱼"],
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        name: "结界湖 - 5",
        enemy_stat_halo: 0.08,
        rank:135, 
        bgm:9,
        parent_location: locations["结界湖"],
        first_reward: {
            xp: 90e4,
        },
        repeatable_reward: {
            xp: 30e4,
            locations: [{location: "结界湖 - X"}],
        },
    });
    locations["结界湖 - X"] = new Challenge_zone({
        description: "呜呜...好强！希望你没把微花残片丢了。", 
        enemy_count: 1, 
        enemy_groups_list : [["流云级魔法师[BOSS]","流云级魔法师[BOSS]","威武异衣士[BOSS]","威武异衣士[BOSS]","蓝帽行者[BOSS]","蓝帽行者[BOSS]","蓝帽行者[BOSS]"]],
        enemy_group_size: [7,7],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "结界湖 - X",
        enemy_stat_halo: 0.32,
        bgm:9,
        parent_location: locations["结界湖"],
        repeatable_reward: {
            activities: [{location:"结界湖", activity:"Running"}]
            //locations: [{location: "结界湖" }],
        },
        unlock_text: "不知不觉……居然走到了核心区域。生活在这里的“灵”也是一等一的强大。",
    });
    
    //1-5 4-8 8-12 11-15 14-18.

    locations["纳家秘境 - 战斗区"].connected_locations.push({location: locations["结界湖"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - 1"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - 2"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - 3"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - 4"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - 5"]});
    locations["结界湖"].connected_locations.push({location: locations["结界湖 - X"], custom_text:"挑战结界湖最深处的“灵”"});



    locations["声律城废墟"] = new Location({ 
        connected_locations: [{location: locations["纳家秘境"], custom_text: "赶路回到家族秘境"}], 
        description: "被D9级飞船炸为废墟的声律领主城。在混乱中蕴藏着许多有用的财宝。",
        
        traders: ["废墟商人"],
        dialogues: ["纳娜米(废墟)","声律城难民"],
        name: "声律城废墟", 
        is_unlocked: false,
        bgm: 10,
    });//2-5

    locations["声律城废墟 - 1"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城。其中鱼龙混杂，适合浑水摸鱼。", 
        enemy_count: 20, 
        enemies_list: ["威武异衣士","大眼八爪鱼","原力刀客","废墟猎兵","废墟菇灵"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "声律城废墟 - 1",
        rank:141, 
        bgm:10,
        parent_location: locations["声律城废墟"],
        first_reward: {
            xp: 120e4,
        },
        repeatable_reward: {
            xp: 40e4,
            money: 200e3,
            locations: [{location: "声律城废墟 - 2"}],
        },
    });
    locations["声律城废墟 - 2"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城。其中鱼龙混杂，适合浑水摸鱼。", 
        enemy_count: 20, 
        enemies_list: ["废墟猎兵","废墟菇灵","燕岗城探险者","声律城难民","声律城骸骨"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "声律城废墟 - 2",
        rank:142, 
        bgm:10,
        parent_location: locations["声律城废墟"],
        first_reward: {
            xp: 150e4,
        },
        repeatable_reward: {
            xp: 50e4,
            money: 400e3,
            locations: [{location: "声律城废墟 - 3"}],
        },
    }); 
    locations["声律城废墟 - 3"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城。其中鱼龙混杂，适合浑水摸鱼。", 
        enemy_count: 20, 
        enemies_list: ["声律城难民","声律城骸骨","锈胎人","双棱晶体","废墟恐怖"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "声律城废墟 - 3",
        rank:143, 
        bgm:10,
        parent_location: locations["声律城废墟"],
        first_reward: {
            xp: 180e4,
        },
        repeatable_reward: {
            xp: 60e4,
            money: 600e3,
            locations: [{location: "声律城废墟 - 4"}],
        },
    });
    locations["声律城废墟 - 4"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城。其中鱼龙混杂，适合浑水摸鱼。", 
        enemy_count: 20, 
        enemies_list: ["双棱晶体","废墟恐怖","猫茸茸","兰陵城探险者","远古傀儡","血洛幽灵"],//兰陵城小队长，伏地精
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        name: "声律城废墟 - 4",
        rank:144, 
        bgm:10,
        parent_location: locations["声律城废墟"],
        first_reward: {
            xp: 180e4,
        },
        repeatable_reward: {
            xp: 60e4,
            money: 800e3,
            locations: [{location: "声律城废墟 - 5"}],
        },
    });
    locations["声律城废墟 - 5"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城。其中鱼龙混杂，适合浑水摸鱼。", 
        enemy_count: 20, 
        enemies_list: ["远古傀儡","血洛幽灵","废墟飞鸟","兰陵城小队长","伏地精"],
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        name: "声律城废墟 - 5",
        rank:145, 
        bgm:10,
        parent_location: locations["声律城废墟"],
        first_reward: {
            xp: 210e4,
        },
        repeatable_reward: {
            xp: 70e4,
            money: 1e6,
            locations: [{location: "声律城废墟 - X"}],
        },
    });
    locations["声律城废墟 - X"] = new Challenge_zone({
        description: "...露头就秒？！如果可以看到这段话，相信你已经找到破解的办法了。", 
        enemy_count: 1, 
        enemies_list : [["废墟追光者[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "声律城废墟 - X",
        bgm:10,
        parent_location: locations["声律城废墟"],
        repeatable_reward: {
            money: 1e9,
            locations: [{location: "声律城战场" }],
        },
        unlock_text: "竟然有一只大地级巅峰的影子荒兽拦路……<br>那就用它，来检验我这段时间的进步吧。",
    });
    locations["纳家秘境"].connected_locations.push({location: locations["声律城废墟"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - 1"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - 2"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - 3"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - 4"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - 5"]});
    locations["声律城废墟"].connected_locations.push({location: locations["声律城废墟 - X"], custom_text:"挑战拦路的[追光]影子荒兽"});
    
    locations["声律城战场"] = new Location({ 
        connected_locations: [{location: locations["声律城废墟"], custom_text: "返回声律城中"}], 
        description: "声律城郊外的混战战场。无需恋战，目标是B9飞船！",
        dialogues: ["心魔(战场)","御兰","皎月神像"],
        name: "声律城战场", 
        is_unlocked: false,
        bgm: 11,
    });//2-6
    locations["声律城废墟"].connected_locations.push({location: locations["声律城战场"]});

    
    locations["符文之屋"] = new Location({
        connected_locations: [{location: locations["声律城废墟"], custom_text: "回到废墟中战斗"}],
        description: "符文工作台套件居然还赠送箱子,床,聚能阵！真是物超所值...",
        name: "符文之屋",
        is_unlocked: false,
        bgm: 10,
        traders: ["物品存储箱"],
        sleeping: {
            text: "在符文之屋修炼[+40XP/s]",
            xp: 40
        },
            crafting: {
                is_unlocked: true, 
                use_text: "使用符文工作台[Tier+8]", 
                tiers: {
                    crafting: 8,
                    forging: 8,
                    smelting: 8,
                    cooking: 8,
                    alchemy: 8,
                }
            },
        
    })
    
    locations["声律城废墟"].connected_locations.push({location: locations["符文之屋"]});


    locations["声律城战场 - 1"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城外战场，杀戮与抢夺屡见不鲜。", 
        enemy_count: 20, 
        enemies_list: ["废墟飞鸟","兰陵城小队长","伏地精","废墟虫卒","战场亡魂"],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        name: "声律城战场 - 1",
        rank:151, 
        bgm:11,
        parent_location: locations["声律城战场"],
        first_reward: {
            xp: 240e4,
        },
        repeatable_reward: {
            xp: 80e4,
            locations: [{location: "声律城战场 - 2"}],
        },
    });
    
    locations["声律城战场 - 2"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城外战场，杀戮与抢夺屡见不鲜。", 
        enemy_count: 20, 
        enemies_list: ["废墟虫卒","战场亡魂","废墟追风者","古寒铁石精","暗茸茸战士"],
        enemy_group_size: [2.25,3.25],
        types: [],
        is_unlocked: false, 
        name: "声律城战场 - 2",
        rank:152, 
        bgm:11,
        parent_location: locations["声律城战场"],
        first_reward: {
            xp: 270e4,
        },
        repeatable_reward: {
            xp: 90e4,
            locations: [{location: "声律城战场 - 3"}],
            textlines: [{dialogue: "御兰", lines: ["yl1"]}],
        },
    });
    locations["声律城战场 - 3"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城外战场，杀戮与抢夺屡见不鲜。", 
        enemy_count: 20, 
        enemies_list: ["古寒铁石精","暗茸茸战士","魔族潜行者","魔族潜行者","圣荒城骑士","战场凶残暴徒"],
        enemy_group_size: [2.5,3.5],
        types: [],
        is_unlocked: false, 
        name: "声律城战场 - 3",
        rank:153, 
        bgm:11,
        parent_location: locations["声律城战场"],
        first_reward: {
            xp: 300e4,
        },
        repeatable_reward: {
            xp: 100e4,
            locations: [{location: "声律城战场 - 4"}],
            textlines: [{dialogue: "皎月神像", lines: ["jy1"]}],
        },
    });
    locations["声律城战场 - 4"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城外战场，杀戮与抢夺屡见不鲜。", 
        enemy_count: 20, 
        enemies_list: ["圣荒城骑士","战场凶残暴徒","探险者队长","废墟荒兽","哥布林盾兵"],
        enemy_group_size: [2.75,3.75],
        types: [],
        is_unlocked: false, 
        name: "声律城战场 - 4",
        rank:154, 
        bgm:11,
        parent_location: locations["声律城战场"],
        first_reward: {
            xp: 360e4,
        },
        repeatable_reward: {
            xp: 120e4,
            activities: [{location:"声律城战场", activity:"mining50kGem"}],
            locations: [{location: "声律城战场 - 5"}],
        },
    });
    locations["声律城战场 - 5"] = new Combat_zone({
        description: "被D9飞船摧毁的声律城外战场，杀戮与抢夺屡见不鲜。", 
        enemy_count: 20, 
        enemies_list: ["战场复苏骸骨","探险者队长","哥布林盾兵","鎏银幽灵","血洛老年修士"],
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        name: "声律城战场 - 5",
        rank:155, 
        enemy_stat_halo:0.2,
        bgm:11,
        parent_location: locations["声律城战场"],
        first_reward: {
            xp: 450e4,
        },
        repeatable_reward: {
            xp: 150e4,
            locations: [{location: "声律城战场 - X"}],
        },
    });

    
    locations["声律城战场 - X"] = new Challenge_zone({
        description: "前面就是此行的目标——[B9飞船].不过，还有个蓝色大型机器人挡路的说。", 
        enemy_count: 1, 
        enemies_list : [["初级卫兵A9[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "声律城战场 - X",
        bgm:11,
        parent_location: locations["声律城战场"],
        repeatable_reward: {
            locations: [{location: "天外飞船" }],
        },
        spec_hint: "[纱雪][散华]领悟的核心是根据生命之比削弱攻击。想要破解，无非提高生命上限，或者造成强制伤害。",
        unlock_text: "这个蓝色的家伙，具备的力量和速度……已经堪比当日的地宫养殖者。一定要做好充分的准备，再过去。",
    });

    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - 1"]});
    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - 2"]});
    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - 3"]});
    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - 4"]});
    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - 5"]});
    locations["声律城战场"].connected_locations.push({location: locations["声律城战场 - X"],custom_text:"挑战蓝色的庞然大物"});
    locations["天外飞船"] = new Location({ 
        connected_locations: [{location: locations["声律城战场"], custom_text: "暂且离开这艘飞船"}], 
        description: "声律城之行的最终目标。可能蕴含着在血洛大陆堪称罕见的宝物，却处处透露出对外来着的不友善与肃杀。",
        name: "天外飞船", 
        traders: ["飞船集市"],
        dialogues: ["纳娜米(飞船)","核心反应堆"],
        is_unlocked: false,
        bgm: 12,
    });//2-7
    locations["声律城战场"].connected_locations.push({location: locations["天外飞船"]});


    locations["天外飞船 - 1"] = new Combat_zone({
        description: "B9级飞船的内部。某种压制力场让外来者感到相当不适。", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 1, xp_gain: 1}],
        enemies_list: ["鎏银幽灵","探险者队长","初级卫兵A9","领域之械A9","荒兽电法兵"],
        enemy_group_size: [2,2],
        is_unlocked: true, 
        name: "天外飞船 - 1",
        rank:161, 
        bgm:12,
        parent_location: locations["天外飞船"],
        first_reward: {
            xp: 600e4,
        },
        repeatable_reward: {
            xp: 200e4,
            locations: [{location: "天外飞船 - 2"},{location: "天外飞船 - 右上房间"}],
        },
    });
    locations["天外飞船 - 2"] = new Combat_zone({
        description: "B9级飞船的内部。出现了一些似乎同出一源的重工机械。", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 1, xp_gain: 1}],
        enemies_list: ["荒兽电法兵","黑桃重工A9","夹击之械A9","神权十字A9","梅花重工A9"],
        enemy_group_size: [2.25,3.25],
        is_unlocked: false, 
        name: "天外飞船 - 2",
        rank:162, 
        bgm:12,
        parent_location: locations["天外飞船"],
        first_reward: {
            xp: 900e4,
        },
        repeatable_reward: {
            xp: 300e4,
            locations: [{location: "天外飞船 - 3"}],
        },
    });
    locations["天外飞船 - 3"] = new Combat_zone({
        description: "B9级飞船的内部。似乎有内鬼混在里面！", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 1, xp_gain: 1}],
        enemies_list: ["梅花重工A9","古老符文","生命熔炉A9","血洛游侠","白银之锋A9"],
        enemy_group_size: [2.5,3.5],
        enemy_stat_halo: -0.1,
        is_unlocked: false,
        name: "天外飞船 - 3",
        rank:163, 
        bgm:12,
        parent_location: locations["天外飞船"],
        first_reward: {
            xp: 1200e4,
        },
        repeatable_reward: {
            xp: 400e4,
            locations: [{location: "天外飞船 - 4"},{location: "天外飞船 - 歧路"}],
        },
    });
    locations["天外飞船 - 4"] = new Combat_zone({
        description: "B9级飞船的内部。那些最大只的敌人都在-5...", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 1, xp_gain: 1}],
        enemies_list: ["白银之锋A9","持盾战士A9","红桃重工B1","燕岗狂战傀儡","激光炮塔A9"],
        enemy_group_size: [2.75,3.75],
        is_unlocked: false,
        name: "天外飞船 - 4",
        rank:164, 
        bgm:12,
        parent_location: locations["天外飞船"],
        first_reward: {
            xp: 1500e4,
        },
        repeatable_reward: {
            xp: 500e4,
            locations: [{location: "天外飞船 - 5"}],
            textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm1"]}],
        },
    });
    locations["天外飞船 - 5"] = new Combat_zone({
        description: "B9级飞船的内部。小心416 416 416的黑铁战士！", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 1, xp_gain: 1}],
        enemies_list: ["方片重工A9","血洛游侠","舰船护卫A9","高级卫兵B1","黑铁战士B1"],
        enemy_group_size: [3,3],
        is_unlocked: false,
        name: "天外飞船 - 5",
        rank:165, 
        bgm:12,
        parent_location: locations["天外飞船"],
        first_reward: {
            xp: 1800e4,
        },
        repeatable_reward: {
            xp: 600e4,
            locations: [{location: "天外飞船 - X"}],
        },
    });
    
    locations["天外飞船 - 右上房间"] = new Challenge_zone({
        description: "等等，如果没有看错的话，右上角的那个家伙是……！", 
        enemy_count: 1, 
        enemies_list : [["百方[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "天外飞船 - 右上房间",
        bgm:12,
        parent_location: locations["天外飞船"],
        repeatable_reward: {
        },
        unlock_text: "哼，百方少爷？真是冤家路窄呢。被本小姐在这里遇到的话……是时候让你付出代价了！",
    });
    
    locations["天外飞船 - 歧路"] = new Challenge_zone({
        description: "这里有天空级的机器人堵路！但是，后面的宝石似乎好大一只...", 
        enemy_count: 1, 
        enemies_list : [["空间三角B1[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "天外飞船 - 歧路",
        bgm:12,
        parent_location: locations["天外飞船"],
        repeatable_reward: {
            traders: [{traders:"飞船集市"}],
        },
        unlock_text: "传说通过了这里，就是飞船冒险者的交换会...得想想办法，击败了那个蓝色的家伙！",
    });
    
    locations["天外飞船 - X"] = new Challenge_zone({
        description: "剧情太多，先不写在这里了……说起来，内存那么贵，这个储存姬B1肯定很值钱吧。", 
        enemy_count: 1, 
        enemies_list : [["储存姬B1[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "天外飞船 - X",
        bgm:12,
        parent_location: locations["天外飞船"],
        repeatable_reward: {
            locations: [{location: "飞船核心"}],
        },
        unlock_text: "咕！咕咕！",
    });
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 1"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 2"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 3"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 4"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 5"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 歧路"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - 右上房间"]});
    locations["天外飞船"].connected_locations.push({location: locations["天外飞船 - X"]});


    locations["飞船核心"] = new Location({ 
        connected_locations: [{location: locations["天外飞船"], custom_text: "暂且离开核心区域"}], 
        description: "天外飞船的核心部分。威压遍布，却蕴含着达到天空级的机遇。",
        name: "飞船核心", 
        is_unlocked: false,
        bgm: 13,
        unlock_text: "想必我们已经进入了核心地域，之后的路，恐怕遍地都是强大的科技造物。",
    });//2-8
    locations["天外飞船"].connected_locations.push({location: locations["飞船核心"]});

    locations["飞船核心 - 1"] = new Combat_zone({
        description: "B9级飞船的核心。压制力场更为强大，B1级机械随处可见", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 2, xp_gain: 2}],
        enemies_list: ["塔门战甲B1","万象天引B1","万象天引B1","镭射步兵B1","空间三角B1"],
        enemy_group_size: [2,2],
        is_unlocked: true, 
        name: "飞船核心 - 1",
        rank:171, 
        bgm:13,
        parent_location: locations["飞船核心"],
        first_reward: {
            xp: 1200e4,
        },
        repeatable_reward: {
            xp: 4800e4,
            locations: [{location: "飞船核心 - 2"},{location: "飞船核心 - 左上房间"}],
        },
    });
    locations["飞船核心 - 2"] = new Combat_zone({
        description: "B9级飞船的核心。压制力场更为强大。对抗压制力场的经验积累的越来越快了。", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 2, xp_gain: 4}],
        enemies_list: ["镭射步兵B1","空间三角B1","异化者B1","核爆能源","剧毒恐怖B1"],
        enemy_group_size: [2.5,3.5],
        is_unlocked: false, 
        name: "飞船核心 - 2",
        rank:172, 
        bgm:13,
        parent_location: locations["飞船核心"],
        first_reward: {
            xp: 2400e4,
        },
        repeatable_reward: {
            xp: 800e4,
            locations: [{location: "飞船核心 - 3"},{location: "飞船宿舍"}],
        },
    });
    locations["飞船核心 - 3"] = new Combat_zone({
        description: "B9级飞船的核心。机械与荒兽共存，可以闻到进化晶体的缕缕香气。", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 2, xp_gain: 8}],
        enemies_list: ["核爆能源","剧毒恐怖B1","黄金茸茸","银色血眼B1","游走三头蛇"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "飞船核心 - 3",
        rank:173, 
        bgm:13,
        parent_location: locations["飞船核心"],
        first_reward: {
            xp: 3600e4,
        },
        repeatable_reward: {
            xp: 1200e4,
            locations: [{location: "飞船核心 - 4"},{location: "飞船核心 - 下方房间"}],
        },
    });
    locations["飞船核心 - 4"] = new Combat_zone({
        description: "B9级飞船的核心。机械与荒兽共存，一股危险的气息就在不远处。", 
        enemy_count: 20, 
        types: [{type: "stress", stage: 2, xp_gain: 16}],
        enemies_list: ["银色血眼B1","游走三头蛇","质子粉碎机B1","城主府基层","深邃之暗B2"],
        enemy_group_size: [3.5,4.5],
        is_unlocked: false, 
        name: "飞船核心 - 4",
        rank:174, 
        bgm:13,
        parent_location: locations["飞船核心"],
        first_reward: {
            xp: 4800e4,
        },
        repeatable_reward: {
            xp: 1600e4,
            locations: [{location: "飞船核心 - 5"}],
        },
    });
    locations["飞船核心 - 5"] = new Combat_zone({
        description: "就是这里了！冲过去！无需恋战——这里全是和比B2还恐怖的B1级特化机械！", 
        enemy_count: 10, 
        types: [{type: "stress", stage: 2, xp_gain: 32}],
        enemies_list: ["城主府基层","深邃之暗B2","鲜血之锋B1","光子石像B1","合金弹头B1"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "飞船核心 - 5",
        rank:175, 
        bgm:13,
        parent_location: locations["飞船核心"],
        first_reward: {
            xp: 4800e4,
        },
        repeatable_reward: {
            xp: 1600e4,
            locations: [{location: "飞船核心 - X"}],
        },
    });
    locations["飞船核心 - 左上房间"] = new Challenge_zone({
        description: "似乎看守着某种修炼法的两只机械造物。", 
        enemy_count: 1, 
        enemies_list : [["质子粉碎机B1[BOSS]"]],
        enemy_group_size: [2,2],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "飞船核心 - 左上房间",
        bgm:13,
        parent_location: locations["飞船核心"],
        repeatable_reward: {
            money:11038,
        },
    });
    locations["飞船核心 - 下方房间"] = new Challenge_zone({
        description: "红门内进化气息浓郁的房间.似乎有人在这里做过实验。", 
        enemy_count: 1, 
        enemies_list : [["银色血眼B1[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "飞船核心 - 下方房间",
        bgm:13,
        parent_location: locations["飞船核心"],
        repeatable_reward: {
            money:11037,
        },
        unlock_text: "[纳娜米]可可有感觉到吗？附近的能量有一些躁动，似乎在环绕着某个中心旋转。",
    });
    locations["飞船宿舍"] = new Location({
        connected_locations: [{location: locations["飞船核心"], custom_text: "回到飞船核心"}],
        description: "之前没买符文工作台的有福了！天外科技，无论聚能阵法还是工作台都比符文之屋好一档。",
        name: "飞船宿舍",
        is_unlocked: false,
        bgm: 13,
        traders: ["物品存储箱"],
        sleeping: {
            text: "使用天外聚能阵[+120XP/s]",
            xp: 120
        },
            crafting: {
                is_unlocked: true, 
                use_text: "使用天外工作台[Tier+10]", 
                tiers: {
                    crafting: 10,
                    forging: 10,
                    smelting: 10,
                    cooking: 10,
                    alchemy: 10,
                }
            },
        
    })
    locations["飞船核心 - X"] = new Challenge_zone({
        description: "警报！警报！不明来历生命体已经抵达核心区域！启用主战中枢，执行紧急清扫程序——", 
        enemy_count: 1, 
        enemies_list : [["舰船中枢B6[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "飞船核心 - X",
        bgm:13,
        parent_location: locations["飞船核心"],
        repeatable_reward: {
            locations: [{location: "赫尔沼泽入口"}],
        },
    });

    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 1"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 2"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 3"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 4"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 5"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 下方房间"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - 左上房间"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船宿舍"]});
    locations["飞船核心"].connected_locations.push({location: locations["飞船核心 - X"]});

    locations["赫尔沼泽入口"] = new Location({ 
        connected_locations: [{location: locations["飞船核心"], custom_text: "返回飞船核心区域"},{location: locations["荒兽森林营地"], custom_text: "快速旅行 - 第二幕"}], 
        description: "天外飞船引发【兽潮】后，一片兽潮蔓延区的外围。",
        dialogues: ["纳布(沼泽)","结界湖转化器"],
        name: "赫尔沼泽入口", 
        is_unlocked: false,
        bgm: 14,
        unlock_text: "两年后，燕岗领，赫尔沼泽。",
    });//3-1pre
    locations["飞船核心"].connected_locations.push({location: locations["赫尔沼泽入口"]});

    locations["荒兽森林营地"].connected_locations.push({location: locations["赫尔沼泽入口"],custom_text:"快速旅行 - 第三幕"});
    locations["赫尔沼泽"] = new Location({ 
        connected_locations: [{location: locations["赫尔沼泽入口"], custom_text: "回到沼泽中的安全区域"}], 
        description: "天外飞船引发【兽潮】后，一片兽潮蔓延区的天空级荒兽聚集地。",
        name: "赫尔沼泽", 
        is_unlocked: false,
        bgm: 14,
    });//3-1
    locations["赫尔沼泽 - 1"] = new Combat_zone({
        description: "【兽潮】席卷的沼泽。云霄以上的兽王被扫荡完毕，但天空级初期荒兽仍然相当普遍。", 
        enemy_count: 20, 
        enemies_list: ["无面修者","大教掌灯人","单眼蝠幼体","淳羽家族近卫","赫尔沼泽野火"],
        enemy_group_size: [2.5,3.5],
        is_unlocked: true, 
        name: "赫尔沼泽 - 1",
        rank:201, 
        bgm:14,
        enemy_stat_halo:0.01,
        parent_location: locations["赫尔沼泽"],
        first_reward: {
            xp: 3e8,
        },
        repeatable_reward: {
            xp: 1e8,
            locations: [{location: "赫尔沼泽 - 2"}],
        },
    });
    locations["赫尔沼泽 - 2"] = new Combat_zone({
        description: "【兽潮】席卷的沼泽。云霄以上的兽王被扫荡完毕，但天空级初期荒兽仍然相当普遍。", 
        enemy_count: 20, 
        enemies_list: ["地龙成长期","圣荒杀手傀儡","小门派供奉","化灵蝶","沼泽石灵"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "赫尔沼泽 - 2",
        rank:202, 
        bgm:14,
        enemy_stat_halo:0.01,
        parent_location: locations["赫尔沼泽"],
        first_reward: {
            xp: 6e8,
        },
        repeatable_reward: {
            xp: 2e8,
            locations: [{location: "赫尔沼泽 - 3"}],
        },
    });
    locations["赫尔沼泽 - 3"] = new Combat_zone({
        description: "【兽潮】席卷的沼泽。云霄以上的兽王被扫荡完毕，但天空级初期荒兽仍然相当普遍。", 
        enemy_count: 20, 
        enemies_list: ["冈崎猫妖","沉陷死者","赫尔沼泽飞鼠","赫尔沼泽蝠","不瞑之目"],
        enemy_group_size: [3.5,4.5],
        is_unlocked: false, 
        name: "赫尔沼泽 - 3",
        rank:203, 
        bgm:14,
        enemy_stat_halo:0.01,
        parent_location: locations["赫尔沼泽"],
        first_reward: {
            xp: 9e8,
        },
        repeatable_reward: {
            xp: 3e8,
            locations: [{location: "赫尔沼泽 - 4"}],
        },
    });
    locations["赫尔沼泽 - 4"] = new Combat_zone({
        description: "【兽潮】席卷的沼泽。云霄以上的兽王被扫荡完毕，但天空级初期荒兽仍然相当普遍。", 
        enemy_count: 20, 
        enemies_list: ["兰陵天空骑士","大教外门弟子","燕岗精英佣兵","凌空级魔法师","飞龙成长期"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "赫尔沼泽 - 4",
        rank:204, 
        bgm:14,
        enemy_stat_halo:0.01,
        parent_location: locations["赫尔沼泽"],
        first_reward: {
            xp: 12e8,
        },
        repeatable_reward: {
            xp: 4e8,
            locations: [{location: "赫尔沼泽 - X"}],
        },
    });
    locations["赫尔沼泽 - X"] = new Challenge_zone({
        description: "燕岗精英佣兵们接受了百方的委托，把纳可引到了这里。然而，危险的背后也未尝不是一场机遇。", 
        enemy_count: 1, 
        enemies_list : [["魅影幻姬[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "赫尔沼泽 - X",
        bgm:14,
        parent_location: locations["赫尔沼泽"],
        repeatable_reward: {
            locations: [{location: "黑暗森林"}],
        },
        unlock_text : "[燕岗精英佣兵*2]怪物……不要过来！"
    });
    locations["赫尔沼泽入口"].connected_locations.push({location: locations["赫尔沼泽"]});
    locations["赫尔沼泽"].connected_locations.push({location: locations["赫尔沼泽 - 1"]});
    locations["赫尔沼泽"].connected_locations.push({location: locations["赫尔沼泽 - 2"]});
    locations["赫尔沼泽"].connected_locations.push({location: locations["赫尔沼泽 - 3"]});
    locations["赫尔沼泽"].connected_locations.push({location: locations["赫尔沼泽 - 4"]});
    locations["赫尔沼泽"].connected_locations.push({location: locations["赫尔沼泽 - X"]});
    locations["黑暗森林"] = new Location({ 
        connected_locations: [{location: locations["赫尔沼泽"], custom_text: "回到赫尔沼泽"}], 
        description: "黑暗的，阴云密布的森林。纳可在此迷失了方向，周围似乎没有人烟。",
        name: "黑暗森林", 
        dialogues: ["峰"],
        is_unlocked: false,
        bgm: 15,
        unlock_text : "一般在小说里，这种阴森的地方，总会发生不好的事情吧。呜……接下来一定要小心，慢慢找到回去的方向。"
    });//3-2

    locations["赫尔沼泽"].connected_locations.push({location: locations["黑暗森林"]});

    locations["黑暗森林 - 1"] = new Combat_zone({
        description: "黑暗的，阴云密布的森林。不过，大家的夜视技能应该早就满了？", 
        enemy_count: 20, 
        types: [{type: "dark", stage: 2, xp_gain: 1}],
        enemies_list: ["冈崎猫妖","沼泽石灵","有角族壮年","黑森镔铁战士","黑森异惑之花"],
        enemy_group_size: [2.5,3.5],
        is_unlocked: true, 
        name: "黑暗森林 - 1",
        rank:211, 
        bgm:15,
        parent_location: locations["黑暗森林"],
        first_reward: {
            xp: 15e8,
        },
        repeatable_reward: {
            xp: 5e8,
            locations: [{location: "黑暗森林 - 2"}],
        },
    });
    locations["黑暗森林 - 2"] = new Combat_zone({
        description: "黑暗的，阴云密布的森林。四周都是不祥的气息。", 
        enemy_count: 20, 
        types: [{type: "dark", stage: 2, xp_gain: 1}],
        enemies_list: ["黑森异惑之花","黑森骸骨","司雍世界骨干","黑森僵尸茸茸","黑森猿人战士"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "黑暗森林 - 2",
        rank:212, 
        bgm:15,
        parent_location: locations["黑暗森林"],
        first_reward: {
            xp: 18e8,
        },
        repeatable_reward: {
            xp: 6e8,
            locations: [{location: "黑暗森林 - 歧路"}],
        },
    });
    locations["黑暗森林 - 3"] = new Combat_zone({
        description: "黑暗的，阴云密布的森林。敌人的生命力上了一个台阶。", 
        enemy_count: 20, 
        types: [{type: "dark", stage: 2, xp_gain: 1}],
        enemies_list: ["黑森猿人战士","怨灵探险者","兰陵城深骑士","黑森蝎龙","黑森猎兵"],
        enemy_group_size: [3.5,4.5],
        is_unlocked: false, 
        name: "黑暗森林 - 3",
        rank:213, 
        bgm:15,
        parent_location: locations["黑暗森林"],
        first_reward: {
            xp: 21e8,
        },
        repeatable_reward: {
            xp: 7e8,
            locations: [{location: "黑暗森林 - 4"}],
        },
    });
    locations["黑暗森林 - 4"] = new Combat_zone({
        description: "黑暗的，阴云密布的森林。有了峰大哥的指引，出口近在眼前。", 
        enemy_count: 20, 
        types: [{type: "dark", stage: 2, xp_gain: 1}],
        enemies_list: ["黑森猎兵","石风家族队长","凶悍树妖","人立电法茸茸","嫉妒毒虫"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "黑暗森林 - 4",
        rank:214, 
        bgm:15,
        parent_location: locations["黑暗森林"],
        first_reward: {
            xp: 24e8,
        },
        repeatable_reward: {
            xp: 8e8,
            locations: [{location: "黑暗森林 - X"}],
        },
    });
    locations["黑暗森林 - 歧路"] = new Challenge_zone({
        description: "吃烤肉的青年附近有一只超大的蛮咕兽！快去救人哇！", 
        enemy_count: 1, 
        enemies_list : [["蛮咕兽[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "黑暗森林 - 歧路",
        bgm:15,
        parent_location: locations["黑暗森林"],
        repeatable_reward: {
            textlines: [{dialogue: "峰", lines: ["lf1"]}],
        },
        unlock_text : "咦，前面有人？"
    });

    locations["黑暗森林 - X"] = new Challenge_zone({
        description: "峰大哥的月轮感悟限时免费送！打爆这只凶兽就好了！", 
        enemy_count: 1, 
        enemies_list : [["天空级凶兽[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "黑暗森林 - X",
        bgm:15,
        parent_location: locations["黑暗森林"],
        repeatable_reward: {
            locations: [{location: "飞云阁"}],
            money:216,
        },
        unlock_text : "[雷冬]前面是一头变异的荒兽，恐怕达到了四阶巅峰层次。"
    });

    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - 1"]});
    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - 2"]});
    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - 3"]});
    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - 4"]});
    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - 歧路"]});
    locations["黑暗森林"].connected_locations.push({location: locations["黑暗森林 - X"]});


    locations["飞云阁"] = new Location({
        connected_locations: [{location: locations["黑暗森林"], custom_text: "回到黑暗森林"}],
        description: "商店-睡觉-箱子-合成的一站式解决方案。不愧是城里最好的客栈，感觉像家一样。",
        name: "飞云阁",
        is_unlocked: false,
        bgm: 1,//3-3的bgm是16 这个没打错 就是家里的bgm
        traders: ["物品存储箱","百宝楼"],
        dialogues: ["峰(飞云)"],
        sleeping: {
            text: "在飞云阁休息[+360XP/s]",
            xp: 360
        },
            crafting: {
                is_unlocked: true, 
                use_text: "前往炼化楼合成[Tier+12]", 
                tiers: {
                    crafting: 12,
                    forging: 12,
                    smelting: 12,
                    cooking: 12,
                    alchemy: 12,
                }
            },
        
    })//3-3 pre.
    locations["黑暗森林"].connected_locations.push({location: locations["飞云阁"]});


    locations["纯白冰原"] = new Location({ 
        connected_locations: [{location: locations["飞云阁"], custom_text: "回到飞云阁"}], 
        description: "相当寒冷的冰雪天地。温度长期停留在240K(-33°C)附近，空气中弥漫的冰元素更是能让大地级修者遭遇不测",
        name: "纯白冰原", 
        dialogues: ["纳娜米(冰原)","极寒相变引擎","冰霜门户"],
        is_unlocked: false,
        bgm: 16,
        unlock_text : "被厚厚的积雪所包裹的银白世界中，两个女孩站在一座雪山顶端，俯瞰着茫茫的白色大地。"
    });//3-3

    locations["飞云阁"].connected_locations.push({location: locations["纯白冰原"]});



    locations["纯白冰原 - 1"] = new Combat_zone({
        description: "冰雪构成的白色天地。冰元素使得一些冰元素领悟易于施展，小心了！", 
        enemy_count: 20, 
        enemies_list: ["冰原之痕","出芽茸茸战士","冰原骑士","冰原近卫"],
        enemy_group_size: [1,1],
        is_unlocked: true, 
        name: "纯白冰原 - 1",
        rank:221, 
        bgm:16,
        parent_location: locations["纯白冰原"],
        first_reward: {
            xp: 30e8,
        },
        repeatable_reward: {
            xp: 10e8,
            locations: [{location: "纯白冰原 - 2"}],
        },
    });
    locations["纯白冰原 - 2"] = new Combat_zone({
        description: "务必记得时刻保持自己的血线在健康范围。一旦掉出，冰封术的连击……", 
        enemy_count: 20, 
        enemies_list: ["天空级死士","冰原出芽茸茸","出芽红茸战士","司雍传道士"],
        enemy_group_size: [2,2],
        is_unlocked: false, 
        name: "纯白冰原 - 2",
        rank:222, 
        bgm:16,
        parent_location: locations["纯白冰原"],
        first_reward: {
            xp: 60e8,
        },
        repeatable_reward: {
            xp: 20e8,
            locations: [{location: "纯白冰原 - 3"}],
        },
    });
    locations["纯白冰原 - 3"] = new Combat_zone({
        description: "冰封术也是有等级之分的！可以防住上个区域的≠下个区域的也没事……", 
        enemy_count: 20, 
        enemies_list: ["冰原之空骸","掠冰之蝠","霜傀儡","冰原荒兽"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "纯白冰原 - 3",
        rank:223, 
        bgm:16,
        parent_location: locations["纯白冰原"],
        first_reward: {
            xp: 90e8,
        },
        repeatable_reward: {
            xp: 30e8,
            locations: [{location: "纯白冰原 - 4"},{location: "纯白冰原 - 冰霜门户"}],
        },
    });
    locations["纯白冰原 - 4"] = new Combat_zone({
        description: "按理来说这里有一只1.3亿防的散华。不过现在没有魔攻药，所以只能拿走了。", 
        enemy_count: 20, 
        enemies_list: ["射击卫戍","冰原老人","冰原骸骨骑士","冰山石灵"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "纯白冰原 - 4",
        rank:224, 
        bgm:16,
        parent_location: locations["纯白冰原"],
        first_reward: {
            xp: 120e8,
        },
        repeatable_reward: {
            xp: 40e8,
            locations: [{location: "纯白冰原 - XS"}],
        },
    });
    locations["纯白冰原 - 冰霜门户"] = new Challenge_zone({
        description: "前面有一座两侧覆盖着冰雪的石制大门。越过这只怨气魔物才能触碰到它。", 
        enemy_count: 1, 
        enemies_list : [["探险者的怨恨[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "纯白冰原 - 冰霜门户",
        bgm:16,
        parent_location: locations["纯白冰原"],
        repeatable_reward: {
            textlines: [{dialogue: "冰霜门户", lines: ["bs1"]}],
        },
        unlock_text : "系统提示：触碰冰霜门户，或许会有意外收获。",
    });
    locations["纯白冰原 - X"] = new Challenge_zone({
        description: "前面有一座两侧覆盖着冰雪的石制大门。越过这只怨气魔物才能触碰到它。", 
        enemy_count: 1, 
        enemy_groups_list : [["敌意女巫[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]"]],
        enemy_group_size: [7,7],
        types: [],
        enemy_stat_halo:0.24,
        is_unlocked: false, 
        is_challenge: true,
        name: "纯白冰原 - X",
        bgm:16,
        parent_location: locations["纯白冰原"],
        repeatable_reward: {
            locations: [{location: "极寒冰宫"}],
        },
        unlock_text : "[猎兵]没什么好说的，真要道歉，那就留在这里吧！杀！",
    });
    locations["纯白冰原 - XS"] = new Challenge_zone({
        description: "前面有一座两侧覆盖着冰雪的石制大门。越过这只怨气魔物才能触碰到它。", 
        enemy_count: 1, 
        enemy_groups_list : [["敌意女巫[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]","敌意猎兵[BOSS]"]],
        enemy_group_size: [7,7],
        types: [],
        enemy_stat_halo:0.24,
        is_unlocked: false, 
        is_challenge: true,
        name: "纯白冰原 - XS",
        bgm:16,
        parent_location: locations["纯白冰原"],
        repeatable_reward: {
            locations: [{location: "极寒冰宫"}],
        },
        unlock_text : "[猎兵]没什么好说的，真要道歉，那就留在这里吧！杀！",
    });

    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - 1"]});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - 2"]});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - 3"]});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - 4"]});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - 冰霜门户"]});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - X"], custom_text: "前往挑战冰宫守卫[旧]"});
    locations["纯白冰原"].connected_locations.push({location: locations["纯白冰原 - XS"], custom_text: "前往挑战冰宫守卫"});
    
    locations["极寒冰城"] = new Location({ 
        connected_locations: [{location: locations["极寒冰宫"], custom_text: "前往【极寒冰宫】"}], 
        description: "非常抱歉，这里的名字最后一个字已经改掉了的说……为了防止有猫掉进虚空，做了这个地点！",
        name: "极寒冰城", 
        is_unlocked: true,
        bgm: 17,
    });//3-4(D)
    
    locations["极寒冰宫"] = new Location({ 
        connected_locations: [{location: locations["纯白冰原"], custom_text: "回到纯白冰原"}], 
        description: "坐落于纯白冰原的中心地带，完全由冰块组成的城市。女巫似乎希望留下纳可和纳娜米，却没有意识到攻守已悄然逆转。",
        name: "极寒冰宫", 
        traders: ["冰宫商人"],
        dialogues: ["溪月"],
        is_unlocked: false,
        bgm: 17,
        unlock_text : "[女巫]外来的小东西，本以为你们会知难而退，想不到竟然闯入这冰城里来。",
    });//3-4
    locations["纯白冰原"].connected_locations.push({location: locations["极寒冰宫"]});
    locations["极寒冰宫 - 1"] = new Combat_zone({
        description: "充斥着敌意的冰块城市，女巫指引着狂暴的荒兽", 
        enemy_count: 20, 
        enemies_list: ["探险者的怨恨","出芽橙茸战士","敌意猎兵","大眼霜冻鱼","敌意女巫"],
        enemy_group_size: [3,3],
        enemy_stat_halo:0.12,
        is_unlocked: true, 
        name: "极寒冰宫 - 1",
        rank:231, 
        bgm:17,
        parent_location: locations["极寒冰宫"],
        first_reward: {
            xp: 150e8,
        },
        repeatable_reward: {
            xp: 50e8,
            locations: [{location: "极寒冰宫 - 2"}],
        },
    });locations["极寒冰宫 - 2"] = new Combat_zone({
        description: "充斥着敌意的冰块城市，更多的女巫对荒兽不断释放着光环", 
        enemy_count: 20, 
        enemies_list: ["敌意女巫","出芽黄茸战士","绝对低温能源","敌意骑士","出芽绿茸战士"],
        enemy_group_size: [3,3],
        enemy_stat_halo:0.12,
        is_unlocked: false, 
        name: "极寒冰宫 - 2",
        rank:232,
        bgm:17,
        parent_location: locations["极寒冰宫"],
        first_reward: {
            xp: 225e8,
        },
        repeatable_reward: {
            xp: 75e8,
            locations: [{location: "极寒冰宫 - 3"}],
        },
    });locations["极寒冰宫 - 3"] = new Combat_zone({
        description: "充斥着敌意的冰块城市，女巫离开了……毕竟它们也无法掌控冰血除草者的力量。", 
        enemy_count: 20, 
        enemies_list: ["冰血除草者","夹击卫戍","敌意傀儡","雪茸茸战士","大教内门弟子","敌意美杜莎"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "极寒冰宫 - 3",
        rank:233,
        bgm:17,
        parent_location: locations["极寒冰宫"],
        first_reward: {
            xp: 300e8,
        },
        repeatable_reward: {
            xp: 100e8,
            locations: [{location: "极寒冰宫 - 4"}],
        },
    });locations["极寒冰宫 - 4"] = new Combat_zone({
        description: "充斥着敌意的冰块城市，这里是一片较核心的区域……奇怪的粉发少女似乎在附近！要不要跟上呢？", 
        enemy_count: 20, 
        enemies_list: ["冰兽龙龙","敌意巫师","出芽青茸战士","自爆步兵","敌意老人"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "极寒冰宫 - 4",
        rank:234,
        bgm:17,
        parent_location: locations["极寒冰宫"],
        first_reward: {
            xp: 450e8,
        },
        repeatable_reward: {
            xp: 150e8,
            locations: [{location: "极寒冰宫 - X"}],
        },
    });
    locations["极寒冰宫 - X"] = new Challenge_zone({
        description: "在光环的庇护之下，我等将誓死冲锋！谔谔啊啊啊啊啊啊！", 
        enemy_count: 1, 
        enemies_list : [["敌意老人[BOSS]"]],
        enemy_group_size: [4,4],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        enemy_stat_halo:0.50,
        name: "极寒冰宫 - X",
        bgm:17,
        parent_location: locations["极寒冰宫"],
        repeatable_reward: {
            textlines: [{dialogue: "溪月", lines: ["xy1"]}],
        },
        unlock_text : "[敌意老人]狂妄自大的外来者，杀我族人，罪该当诛！"
    });
    locations["极寒冰宫"].connected_locations.push({location: locations["极寒冰宫 - 1"]});
    locations["极寒冰宫"].connected_locations.push({location: locations["极寒冰宫 - 2"]});
    locations["极寒冰宫"].connected_locations.push({location: locations["极寒冰宫 - 3"]});
    locations["极寒冰宫"].connected_locations.push({location: locations["极寒冰宫 - 4"]});
    locations["极寒冰宫"].connected_locations.push({location: locations["极寒冰宫 - X"]});
    locations["时封水牢"] = new Location({ 
        connected_locations: [{location: locations["极寒冰宫"], custom_text: "回到极寒冰宫"}], 
        description: "充盈着水元素的奇怪领域。被奇怪的粉色头发女孩子打晕之后就进来了！",
        name: "时封水牢", 
        dialogues: ["竺虎","莫尔"],
        is_unlocked: false,
        bgm: 18,
        unlock_text : "[老人]你们……完了……主人会……替我们……报仇……",
    });//3-5
    
    locations["极寒冰宫"].connected_locations.push({location: locations["时封水牢"]});

    locations["时封水牢 - I"] = new Challenge_zone({
        description: "这一区的小boss着实很多。将会从I~IV区分！", 
        enemy_count: 1, 
        enemies_list : [["竺虎[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "时封水牢 - I",
        bgm:18,
        parent_location: locations["时封水牢"],
        repeatable_reward: {
            textlines: [{dialogue: "竺虎", lines: ["zh5"]}],
        },
    });
    locations["时封水牢 - II"] = new Challenge_zone({
        description: "莫尔的脾气很好，人也很好……不会有杀害按钮了啦。", 
        enemy_count: 1, 
        enemies_list : [["莫尔[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "时封水牢 - II",
        bgm:18,
        parent_location: locations["时封水牢"],
        repeatable_reward: {
            textlines: [{dialogue: "莫尔", lines: ["mr6"]}],
        },
    });

    
    locations["时封水牢 - 1"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。也孕育着许多用于积攒经验的【灵】。", 
        enemy_count: 20, 
        enemies_list: ["大门派先锋","水牢雪怪","水牢花妖","成熟期蛟龙","出芽蓝茸战士"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "时封水牢 - 1",
        rank:241, 
        bgm:18,
        parent_location: locations["时封水牢"],
        first_reward: {
            xp: 900e8,
        },
        repeatable_reward: {
            xp: 300e8,
            locations: [{location: "时封水牢 - 2"}],
        },
    });
    locations["时封水牢 - 2"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。也孕育着许多用于积攒经验的【灵】。", 
        enemy_count: 20, 
        enemies_list: ["出芽蓝茸战士","燕岗迷途强者","水牢嗜血哥布林","识灵水藻","徘徊的紫乌"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "时封水牢 - 2",
        rank:242, 
        bgm:18,
        parent_location: locations["时封水牢"],
        first_reward: {
            xp: 1200e8,
        },
        repeatable_reward: {
            xp: 400e8,
            locations: [{location: "时封水牢 - 3"}],
        },
    });
    locations["时封水牢 - 3"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。也孕育着许多用于积攒经验的【灵】。", 
        enemy_count: 20, 
        enemies_list: ["徘徊的紫乌","夜巡傀儡","水猫茸茸","徘徊的骸骨","水牢骨角茸茸"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "时封水牢 - 3",
        enemy_stat_halo: 0.06,
        rank:243, 
        bgm:18,
        parent_location: locations["时封水牢"],
        first_reward: {
            xp: 1500e8,
        },
        repeatable_reward: {
            xp: 500e8,
            textlines: [{dialogue: "莫尔", lines: ["mr1"]}],
            locations: [{location: "水牢深处"},{location: "水牢洞府"}],
        },
    });
    locations["时封水牢"].connected_locations.push({location: locations["时封水牢 - I"]});
    locations["时封水牢"].connected_locations.push({location: locations["时封水牢 - II"]});
    locations["时封水牢"].connected_locations.push({location: locations["时封水牢 - 1"]});
    locations["时封水牢"].connected_locations.push({location: locations["时封水牢 - 2"]});
    locations["时封水牢"].connected_locations.push({location: locations["时封水牢 - 3"]});

    
    locations["水牢洞府"] = new Location({
        connected_locations: [{location: locations["时封水牢"], custom_text: "回到水牢中战斗"}],
        description: "强榜强者在听闻纳可姐妹的战绩后，“主动”腾出的一间洞府。",
        name: "水牢洞府",
        is_unlocked: false,
        bgm: 18,
        traders: ["物品存储箱"],
        sleeping: {
            text: "在水牢洞府修炼[+1440XP/s]",
            xp: 1440
        },
            crafting: {
                is_unlocked: true, 
                use_text: "使用熔炼阵法[Tier+14]", 
                tiers: {
                    crafting: 14,
                    forging: 14,
                    smelting: 14,
                    cooking: 14,
                    alchemy: 14,
                }
            },
        
    })
    
    locations["时封水牢"].connected_locations.push({location: locations["水牢洞府"]});

    
    
    locations["水牢深处"] = new Location({ 
        connected_locations: [{location: locations["时封水牢"], custom_text: "回到时封水牢"}], 
        description: "充盈着水元素的奇怪领域。从此出发去挑战强榜强者！",
        name: "水牢深处", 
        dialogues: ["秋兴","蓝柒"],
        is_unlocked: false,
        bgm: 18,
    });//3-5II
    locations["时封水牢"].connected_locations.push({location: locations["水牢深处"]});

    locations["时封水牢 - 4"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。从此出发可以前往强榜强者的住处。", 
        enemy_count: 20, 
        enemies_list: ["水牢石灵","仙旅城强战士","城主府骨干","火箭卫戍","小门派长老"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "时封水牢 - 4",
        rank:244, 
        bgm:18,
        parent_location: locations["水牢深处"],
        first_reward: {
            xp: 1800e8,
        },
        repeatable_reward: {
            xp: 600e8,
            textlines: [{dialogue: "秋兴", lines: ["qx1"]}],
        },
    });
    locations["时封水牢 - 5"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。从此出发可以前往强榜强者的住处。", 
        enemy_count: 20, 
        enemies_list: ["小门派长老","水牢幽暗人形","出芽紫茸战士","星月幻术师","绿皮怪物"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "时封水牢 - 5",
        rank:245, 
        enemy_stat_halo: 0.10,
        bgm:18,
        parent_location: locations["水牢深处"],
        first_reward: {
            xp: 2400e8,
        },
        repeatable_reward: {
            xp: 800e8,
            textlines: [{dialogue: "蓝柒", lines: ["lq1"]}],
            locations: [{location: "时封水牢 - 6"}],
        },
    });
    locations["时封水牢 - 6"] = new Combat_zone({
        description: "囚禁着大量天空级强者的水牢。距离出水的岸边已经越来越近了。", 
        enemy_count: 20, 
        enemies_list: ["星月幻术师","魔化枭蝎","古龙幼崽","血杀殿余孽","城主府骨干"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "时封水牢 - 6",
        rank:246, 
        enemy_stat_halo: 0.10,
        bgm:18,
        parent_location: locations["水牢深处"],
        first_reward: {
            xp: 3000e8,
        },
        repeatable_reward: {
            xp: 1000e8,
            locations: [{location: "时封水牢 - X"}],
        },
    });
    
    locations["时封水牢 - III"] = new Challenge_zone({
        description: "击败她以解锁时封水牢 - 5！", 
        enemy_count: 1, 
        enemies_list : [["秋兴[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "时封水牢 - III",
        bgm:18,
        parent_location: locations["水牢深处"],
        repeatable_reward: {
            locations: [{location: "时封水牢 - 5"}],
            textlines: [{dialogue: "秋兴", lines: ["qx5"]}],
        },
    });
    locations["时封水牢 - IV"] = new Challenge_zone({
        description: "击败她以……拿到三颗传奇红宝石？", 
        enemy_count: 1, 
        enemies_list : [["蓝柒[放水 ver.][BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "时封水牢 - IV",
        bgm:18,
        parent_location: locations["水牢深处"],
        repeatable_reward: {
            textlines: [{dialogue: "蓝柒", lines: ["lq5"]}],
        },
    });
    locations["时封水牢 - X"] = new Challenge_zone({
        description: "击败她以离开水牢！", 
        enemy_count: 1, 
        enemies_list : [["蓝柒[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "时封水牢 - X",
        bgm:18,
        parent_location: locations["水牢深处"],
        repeatable_reward: {
            textlines: [{dialogue: "蓝柒", lines: ["lq7"]}],
        },
    });


    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - 4"]});    
    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - 5"]});    
    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - 6"]});
    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - III"]});  
    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - IV"]});  
    locations["水牢深处"].connected_locations.push({location: locations["时封水牢 - X"]});  


    
    locations["水牢走廊"] = new Location({ 
        connected_locations: [{location: locations["时封水牢"], custom_text: "回到时封水牢"}], 
        description: "已经离开了时封水牢的范围……等会！那个粉色头发的女孩子！",
        name: "水牢走廊", 
        dialogues: ["溪月 II"],
        is_unlocked: false,
        bgm: 19,
    });//3-5III
    locations["水牢深处"].connected_locations.push({location: locations["水牢走廊"]});  

    locations["传承幻境"] = new Location({ 
        connected_locations: [{location: locations["时封水牢"], custom_text: "回到时封水牢"}], 
        description: "散发着五彩光华的空间，周围有许多实力相近(?)的荒兽。苏醒了，猎杀时刻！",
        dialogues: ["传承水晶"],
        traders: ["窥秘商人"],
        name: "传承幻境", 
        is_unlocked: false,
        bgm: 19,
    });//3-6
    locations["水牢走廊"].connected_locations.push({location: locations["传承幻境"]});  


    locations["传承幻境 - 1"] = new Combat_zone({
        description: "散发着五彩光华的空间。无论左阿到底想要什么，至少这里真的有很多突破机缘。", 
        enemy_count: 20, 
        enemies_list: ["奇异菇菇","幻境掌灯人","蓝皮怪物","幻境通识者","幻境翠绿行者"],
        enemy_group_size: [2.5,3.5],
        is_unlocked: true, 
        name: "传承幻境 - 1",
        rank:251, 
        bgm:19,
        parent_location: locations["传承幻境"],
        first_reward: {
            xp: 3600e8,
        },
        repeatable_reward: {
            xp: 1200e8,
            locations: [{location: "传承幻境 - 2"}],
        },
    });
    locations["传承幻境 - 2"] = new Combat_zone({
        description: "散发着五彩光华的空间。无论左阿到底想要什么，至少这里真的有很多突破机缘。", 
        enemy_count: 20, 
        enemies_list: ["幻境翠绿行者","幻境飞蛾","风尘的窃贼","深邃级魔法师","荒野守尸人"],
        enemy_group_size: [3,3],
        is_unlocked: false, 
        name: "传承幻境 - 2",
        rank:252, 
        bgm:19,
        parent_location: locations["传承幻境"],
        first_reward: {
            xp: 4200e8,
        },
        repeatable_reward: {
            xp: 1400e8,
            locations: [{location: "传承幻境 - 3"},{location: "传承幻境 - 水晶空间"}],
        },
    });
    locations["传承幻境 - 3"] = new Combat_zone({
        description: "散发着五彩光华的空间。无论左阿到底想要什么，至少这里真的有很多突破机缘。", 
        enemy_count: 20, 
        enemies_list: ["火烈茸茸","幻境火蝶","出芽粉茸战士","凶恶的金乌","幻境血魔"],
        enemy_group_size: [3.5,4.5],
        is_unlocked: false, 
        name: "传承幻境 - 3",
        rank:253, 
        bgm:19,
        parent_location: locations["传承幻境"],
        first_reward: {
            xp: 4800e8,
        },
        repeatable_reward: {
            xp: 1600e8,
            locations: [{location: "传承幻境 - 4"}],
            traders: [{traders:"窥秘商人"}],
        },
    });
    locations["传承幻境 - 4"] = new Combat_zone({
        description: "散发着五彩光华的空间。无论左阿到底想要什么，至少这里真的有很多突破机缘。", 
        enemy_count: 20, 
        enemies_list: ["幻境血魔","窥秘商人","燕岗领独行侠","幻境石灵","磐石蜘蛛"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "传承幻境 - 4",
        rank:254, 
        bgm:19,
        parent_location: locations["传承幻境"],
        first_reward: {
            xp: 5400e8,
        },
        repeatable_reward: {
            xp: 1800e8,
            locations: [{location: "传承幻境 - ?"},{location: "传承幻境 - X"}],
        },
    });

    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - 1"]});
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - 2"]});
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - 3"]});
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - 4"]});    

    locations["传承幻境 - 水晶空间"] = new Challenge_zone({
        description: "击败成精的怪物手册来获取五色水晶——当然还有映星紫华。", 
        enemy_count: 1, 
        enemies_list : [["怪物手册[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "传承幻境 - 水晶空间",
        bgm:19,
        parent_location: locations["传承幻境"],
        repeatable_reward: {
            textlines: [{dialogue: "传承水晶", lines: ["sj1"]}],
        },
    });
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - 水晶空间"]});   
    
    
    locations["传承幻境 - ?"] = new Challenge_zone({
        description: "测试一下伤害是否正常！(才不是因为纱雪的存档还在3-5没办法测，才放这个地图在这里的。)", 
        enemy_count: 1, 
        enemies_list : [["心魔木偶[SP]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "传承幻境 - ?",
        bgm:19,
        parent_location: locations["传承幻境"],
        repeatable_reward: {
        },
    });
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - ?"]});   
    locations["传承幻境 - X"] = new Challenge_zone({
        description: "如果打不过的话，回去吃两本牵制书！说不定还有其他的邪道呢？", 
        enemy_count: 1, 
        enemies_list : [["心魔[BOSS]"]],
        enemy_group_size: [4,4],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "传承幻境 - X",
        bgm:19,
        parent_location: locations["传承幻境"],
        repeatable_reward: {
            locations: [{location: "幻境核心·地宫"}],
        },
    });
    locations["传承幻境"].connected_locations.push({location: locations["传承幻境 - X"]});   


    locations["幻境核心·地宫"] = new Location({ 
        connected_locations: [{location: locations["传承幻境"], custom_text: "回到传承幻境"}], 
        description: "幻境之行，应该就到此为止……等等，骗人的吧，这，这里是——地宫？有姐姐的声音！",
        name: "幻境核心·地宫", 
        dialogues: ["纳娜米?"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(1区)
    locations["传承幻境"].connected_locations.push({location: locations["幻境核心·地宫"]});   

    locations["幻境核心 - 1"] = new Combat_zone({
        description: "隐约听到姐姐的声音？！姐姐不会——就在那里——", 
        enemy_count: 30, 
        enemies_list: ["心魔","燕岗辉煌佣兵","地宫虫将","地宫不眠者","地下焚天火","燕岗城卫队长"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "幻境核心 - 1",
        rank:261, 
        bgm:20,
        parent_location: locations["幻境核心·地宫"],
        first_reward: {
            xp: 6000e8,
        },
        repeatable_reward: {
            xp: 2000e8,
            textlines: [{dialogue: "纳娜米?", lines: ["hx1"]}],
        },
    });
    locations["幻境核心 - I"] = new Challenge_zone({
        description: "大胆茸茸！我一眼就看出你不是姐姐！姐姐虽然会灵体，但哪有你这么强哇。", 
        enemy_count: 1, 
        enemies_list : [["喵咕啦[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - I",
        bgm:20,
        parent_location: locations["幻境核心·地宫"],
        repeatable_reward: {
            locations: [{location: "幻境核心·结界湖"}],
        },
    });
    locations["幻境核心·地宫"].connected_locations.push({location: locations["幻境核心 - 1"]});   
    locations["幻境核心·地宫"].connected_locations.push({location: locations["幻境核心 - I"]});  



    locations["幻境核心·结界湖"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·地宫"], custom_text: "回到一重幻境"}], 
        description: "所以这一次是——家族秘境，结界湖吗，不知道这里有没有冰柱鱼。这里也算是……对我影响很深的地方呢。",
        name: "幻境核心·结界湖", 
        dialogues: ["纳鹰?"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(2区)

    locations["幻境核心·地宫"].connected_locations.push({location: locations["幻境核心·结界湖"]});  

    locations["幻境核心 - 2"] = new Combat_zone({
        description: "就是在这里，纳鹰前辈传授了我很多修炼心得，令我一步步成长到现在。", 
        enemy_count: 30, 
        enemies_list: ["心魔","残雪灵阵","秘境荧光帕芙","秘境闪耀精灵","喵咕啦","晓雪魅蝠","威武星骑士"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "幻境核心 - 2",
        enemy_stat_halo:0.1,
        rank:262, 
        bgm:20,
        parent_location: locations["幻境核心·结界湖"],
        first_reward: {
            xp: 7500e8,
        },
        repeatable_reward: {
            xp: 2500e8,
            textlines: [{dialogue: "纳鹰?", lines: ["hx5"]}],
        },
    });
    locations["幻境核心·结界湖"].connected_locations.push({location: locations["幻境核心 - 2"]});  



    locations["幻境核心·战场"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·结界湖"], custom_text: "回到二重幻境"}], 
        description: "幻境，已经被打破了两重。那一场生灵涂炭的劫难……身临其境，不自觉就会变得暴戾起来。",
        name: "幻境核心·战场", 
        dialogues: ["烈日神像"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(3区)

    locations["幻境核心·结界湖"].connected_locations.push({location: locations["幻境核心·战场"]});  

    locations["幻境核心 - 3"] = new Combat_zone({
        description: "要坚信，这一切的劫难……都是假象……假象！", 
        enemy_count: 30, 
        enemies_list: ["心魔","威武星骑士","兰陵城头目","圣荒城头目","战场不朽骸骨","血腥追风者"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "幻境核心 - 3",
        enemy_stat_halo:0.18,
        rank:263, 
        bgm:20,
        parent_location: locations["幻境核心·战场"],
        first_reward: {
            xp: 9000e8,
        },
        repeatable_reward: {
            xp: 3000e8,
            locations: [{location: "幻境核心 - II"}],
        },
    });
    locations["幻境核心 - II"] = new Challenge_zone({
        description: "说起来，彭罗斯三角什么的在攻防中会有怎样的妙用呢？感觉是一个不错的巧思主题。", 
        enemy_count: 1, 
        enemies_list : [["不可能三角B9[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - II",
        bgm:20,
        parent_location: locations["幻境核心·战场"],
        repeatable_reward: {
            locations: [{location: "幻境核心·飞船"}],
        },
    });
    locations["幻境核心·战场"].connected_locations.push({location: locations["幻境核心 - 3"]});  
    locations["幻境核心·战场"].connected_locations.push({location: locations["幻境核心 - II"]});  

    locations["幻境核心·飞船"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·战场"], custom_text: "回到三重幻境"}], 
        description: "那么，第四重幻境……天外来客的飞船核心？说起来，附近的区域，似乎有一种莫名的怨念在聚集。",
        name: "幻境核心·飞船", 
        dialogues: ["末世天骄","十连扭蛋机"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(4区)

    locations["幻境核心·战场"].connected_locations.push({location: locations["幻境核心·飞船"]});  


    locations["幻境核心 - 4"] = new Combat_zone({
        description: "这种怨念……这是之前三重幻境，都没有感应到过的。这一次，又是什么呢？", 
        enemy_count: 30, 
        enemies_list: ["心魔","黄桃重工B9","不可能三角B9","极寒之锋B9","金色血眼B9","恐怖机人B9"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "幻境核心 - 4",
        rank:264, 
        bgm:20,
        parent_location: locations["幻境核心·飞船"],
        first_reward: {
            xp: 12000e8,
        },
        repeatable_reward: {
            xp: 4000e8,
            locations: [{location: "幻境核心 - III"}],
        },
    });
    locations["幻境核心 - 歧路"] = new Challenge_zone({
        description: "看来讲话是讲不通了！Plan B~物·理·超·度！", 
        enemy_count: 1, 
        enemies_list : [["末世天骄[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - 歧路",
        bgm:20,
        parent_location: locations["幻境核心·飞船"],
        repeatable_reward: {
            textlines: [{dialogue: "十连扭蛋机", lines: ["nd1"]}],
        },
    });
    locations["幻境核心 - III"] = new Challenge_zone({
        description: "真的非常狠！蛮咕兽，狠咕兽，特咕兽——征集下一个名字！暴咕兽怎么样？", 
        enemy_count: 1, 
        enemies_list : [["狠咕兽[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - III",
        bgm:20,
        parent_location: locations["幻境核心·飞船"],
        repeatable_reward: {
            locations: [{location: "幻境核心·森林"}],
        },
    });
    locations["幻境核心·飞船"].connected_locations.push({location: locations["幻境核心 - 4"]});  
    locations["幻境核心·飞船"].connected_locations.push({location: locations["幻境核心 - III"]});  
    locations["幻境核心·飞船"].connected_locations.push({location: locations["幻境核心 - 歧路"]});  


    locations["幻境核心·森林"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·飞船"], custom_text: "回到四重幻境"}], 
        description: "好浓的雾气……不过辨认眼前的事物还是没问题的。这是，遇到峰大哥的那片森林吧。",
        name: "幻境核心·森林", 
        dialogues: ["心魔之主","草场"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(5区)

    locations["幻境核心·飞船"].connected_locations.push({location: locations["幻境核心·森林"]});  



    locations["幻境核心 - 5"] = new Combat_zone({
        description: "说起来，如果不是百家联合许多势力设计，我也就不会遇到峰大哥，就不会有后来的这些事情。", 
        enemy_count: 30, 
        enemies_list: ["心魔","冈崎喵妖","血洛大陆骨干","扭曲毒虫","狠咕兽","超量凶悍树妖"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "幻境核心 - 5",
        rank:265, 
        bgm:20,
        parent_location: locations["幻境核心·森林"],
        first_reward: {
            xp: 15000e8,
        },
        repeatable_reward: {
            xp: 5000e8,
            textlines: [{dialogue: "心魔之主", lines: ["xm1"]}],
        },
    });
    locations["幻境核心 - IV"] = new Challenge_zone({
        description: "这家伙的信心取决于被牵制毒害的有多深！说到底不就差了两倍吗……魔不行别怪到牵制头上哇。", 
        enemy_count: 1, 
        enemies_list : [["心魔之主[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - IV",
        bgm:20,
        parent_location: locations["幻境核心·森林"],
        repeatable_reward: {
            locations: [{location: "幻境核心·现世"}],
        },
    });
    locations["幻境核心·森林"].connected_locations.push({location: locations["幻境核心 - 5"]});  
    locations["幻境核心·森林"].connected_locations.push({location: locations["幻境核心 - IV"]});  


    locations["幻境核心·现世"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·森林"], custom_text: "回到五重幻境"}], 
        description: "挣脱开心魔的侵袭后，彩色光芒浮现。五层幻境全部破碎，此地即是幻境的真正核心。另外，左阿忙着抹除印记，这里的阵法可以偷用一下！",
        dialogues: ["溪月(核心)"],
        name: "幻境核心·现世", 
        
        traders: ["物品存储箱"],
        sleeping: {
            text: "“借用”幻境阵法修炼[+5760XP/s]",
            xp: 5760
        },
            crafting: {
                is_unlocked: true, 
                use_text: "“借用”熔炼阵法[Tier+16]", 
                tiers: {
                    crafting: 16,
                    forging: 16,
                    smelting: 16,
                    cooking: 16,
                    alchemy: 16,
                }
            },
        is_unlocked: false,
        bgm: 20,
    });//3-7(6区)

    locations["幻境核心·森林"].connected_locations.push({location: locations["幻境核心·现世"]});  
    
    locations["幻境核心 - 6"] = new Combat_zone({
        description: "请登上最后的决战之地，击败左阿！", 
        enemy_count: 30, 
        enemies_list: ["暗杀飞蛾","巨人强豪","古龙小兽","血洛流浪剑客","大门派精英"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "幻境核心 - 6",
        rank:266, 
        bgm:20,
        parent_location: locations["幻境核心·现世"],
        first_reward: {
            xp: 18000e8,
        },
        repeatable_reward: {
            xp: 6000e8,
            textlines: [{dialogue: "溪月(核心)", lines: ["hx35"]}],
        },
    });
    locations["幻境核心·现世"].connected_locations.push({location: locations["幻境核心 - 6"]});  




    locations["幻境核心·决战"] = new Location({ 
        connected_locations: [],//没有退路可言！
        description: "这里就是第三幕的终极尽头！对了，你回不去了。复活也是就地复活哦。",
        name: "幻境核心·决战", 
        dialogues: ["左阿(决战)","决战木牌"],
        is_unlocked: false,
        bgm: 20,
    });//3-7(最终)
    locations["幻境核心·现世"].connected_locations.push({location: locations["幻境核心·决战"],custom_text:"进入决战[⚠️胜利前无法返回]"});  


    locations["幻境核心 - B1"] = new Challenge_zone({
        description: "心之灵·禁锢 自选敌人区域！", 
        enemy_count: 1, 
        enemies_list : [["心之灵·禁锢[BOSS]"]],
        enemy_group_size: [1,1],
        enemy_stat_halo: 0.25,
        types: [],
        is_unlocked: true, 
        is_challenge: true,
        name: "幻境核心 - B1",
        bgm:20,
        parent_location: locations["幻境核心·决战"],
        repeatable_reward: {},
    });
    locations["幻境核心 - B2"] = new Challenge_zone({
        description: "心之灵·滋生 自选敌人区域！", 
        enemy_count: 1, 
        enemies_list : [["心之灵·滋生[BOSS]"]],
        enemy_group_size: [1,1],
        enemy_stat_halo: 0.25,
        types: [],
        is_unlocked: true, 
        is_challenge: true,
        name: "幻境核心 - B2",
        bgm:20,
        parent_location: locations["幻境核心·决战"],
        repeatable_reward: {},
    });
    locations["幻境核心 - B3"] = new Challenge_zone({
        description: "心之灵·暴走 自选敌人区域！", 
        enemy_count: 1, 
        enemies_list : [["心之灵·暴走[BOSS]"]],
        enemy_group_size: [1,1],
        enemy_stat_halo: 0.25,
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - B3",
        bgm:20,
        parent_location: locations["幻境核心·决战"],
        repeatable_reward: {},
    });
    locations["幻境核心 - X"] = new Challenge_zone({
        description: "左阿的最终战斗！", 
        enemy_count: 1, 
        enemies_list : [["左阿(垂死)[BOSS]"]],
        enemy_stat_halo: 0.1,
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "幻境核心 - X",
        bgm:20,
        parent_location: locations["幻境核心·决战"],
        repeatable_reward: {
            locations: [{location: "幻境核心·出口"}],
        },
    });
    
    locations["幻境核心·决战"].connected_locations.push({location: locations["幻境核心 - B1"],custom_text:"挑战心之灵·禁锢"});
    locations["幻境核心·决战"].connected_locations.push({location: locations["幻境核心 - B2"],custom_text:"挑战心之灵·滋生"});
    locations["幻境核心·决战"].connected_locations.push({location: locations["幻境核心 - B3"],custom_text:"挑战心之灵·暴走"});
    locations["幻境核心·决战"].connected_locations.push({location: locations["幻境核心 - X"],custom_text:"挑战左阿！！！"});

    

    locations["幻境核心·出口"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·现世"], custom_text: "回到六重幻境"}], 
        description: "左阿的战斗……结束了！",
        name: "幻境核心·出口", 
        dialogues: ["冰溪月"],//出口剧情！
        is_unlocked: false,
        bgm: 20,
    });//3-7(5区)
    locations["幻境核心·现世"].connected_locations.push({location: locations["幻境核心·出口"]});
    locations["幻境核心·决战"].connected_locations.push({location: locations["幻境核心·出口"],custom_text:"离开决战之地"});

    locations["纳家宝库"] = new Location({ 
        connected_locations: [{location: locations["幻境核心·出口"], custom_text: "回到幻境核心"},{location: locations["赫尔沼泽入口"], custom_text: "快速旅行 - 第三幕"}], 
        description: "终于回到家族了！是时候夺走这家主大位……",
        name: "纳家宝库", 
        dialogues: ["纳布(宝库)"],//老登剧情！
        is_unlocked: false,
        bgm: 21,
    });//4-1(初始区)
    locations["纳家宝库 - X"] = new Challenge_zone({
        description: "老爹突破了。想要拿走奇宝可没有原作那么简单了！", 
        enemy_count: 1, 
        enemies_list : [["纳布[BOSS]"]],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "纳家宝库 - X",
        bgm:21,
        parent_location: locations["纳家宝库"],
        repeatable_reward: {
            textlines: [{dialogue: "纳布(宝库)", lines: ["bk6"]}],
        },
    });
    locations["幻境核心·出口"].connected_locations.push({location: locations["纳家宝库"]});
    locations["纳家宝库"].connected_locations.push({location: locations["纳家宝库 - X"]});
    locations["赫尔沼泽入口"].connected_locations.push({location: locations["纳家宝库"],custom_text:"快速旅行 - 第四幕"});
    locations["狩猎大赛·城门战"] = new Location({ 
        connected_locations: [{location: locations["纳家宝库"], custom_text: "回到纳家宝库"}], 
        description: "激动人心的燕岗领狩猎大赛。这里是第一阶段！",
        name: "狩猎大赛·城门战", 
        traders: ["声望商人"],
        dialogues: [],
        is_unlocked: false,
        bgm: 21,
    });//4-1
    locations["纳家宝库"].connected_locations.push({location: locations["狩猎大赛·城门战"]});

    locations["城门战 - 1"] = new Combat_zone({
        description: "紧张刺激的燕岗领狩猎大赛~全是云霄级战力哦~", 
        enemy_count: 20, 
        enemies_list: ["魔草绿球","刺穿的菇灵","奸猾绝凶兽","暴风野蝠","城门战傀儡"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        name: "城门战 - 1",
        rank:301, 
        bgm:21,
        parent_location: locations["狩猎大赛·城门战"],
        first_reward: {
            xp: 3e12,
        },
        repeatable_reward: {
            xp: 1e12,
            locations: [{location: "城门战 - 2"}],
            activities: [{location:"狩猎大赛·城门战", activity:"Running"}],
        },
    });
    locations["城门战 - 2"] = new Combat_zone({
        description: "听说这附近许多强者都选择抱团取暖。如果缺乏足够的影响力，或许买到补给都成问题？", 
        enemy_count: 20, 
        enemies_list: ["毒牙噬蝠","深邃法师小队","燕岗狂剑小队","古树蜘蛛","燕城看门人"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "城门战 - 2",
        rank:302, 
        bgm:21,
        parent_location: locations["狩猎大赛·城门战"],
        first_reward: {
            xp: 4.5e12,
        },
        repeatable_reward: {
            xp: 1.5e12,
            locations: [{location: "城门战 - 3"}],
            traders: [{traders:"声望商人"}],
        },
    });
    locations["城门战 - 3"] = new Combat_zone({
        description: "单靠一人奋勇杀敌是无法扩大整个势力的影响力的。真正重要的是大量中流砥柱……", 
        enemy_count: 20, 
        enemies_list: ["炽烈茸茸","城门战淘汰者","哥布林头目","燕岗知识分子","古古怪树"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        name: "城门战 - 3",
        rank:303, 
        bgm:21,
        parent_location: locations["狩猎大赛·城门战"],
        first_reward: {
            xp: 6e12,
        },
        repeatable_reward: {
            xp: 2e12,
            locations: [{location: "城门战 - X"}],
        },
        unlock_text : "[纳可]诶，那边那个人看起来没了气息。是已经死亡被淘汰了吗……等会！怎么它变绿了也变强了！一定要避开它。",
    });
    locations["城门战 - 歧路"] = new Challenge_zone({
        description: "我从地狱回来了！你知道我这几十年怎么过的吗！！！", 
        enemy_count: 1, 
        enemies_list: ["百方[复仇 ver.][BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "城门战 - 歧路",
        bgm:21,
        parent_location: locations["狩猎大赛·城门战"],
        repeatable_reward: {
        },
    });

    locations["城门战 - X"] = new Challenge_zone({
        description: "结界湖BOSS战强势回归！依旧是法师-战士-坦克的阵容~", 
        enemy_count: 1, 
        enemy_groups_list : [["薛奇[BOSS]","燕岗骑砍小队[BOSS]","燕岗骑砍小队[BOSS]","燕岗威武小队[BOSS]","燕岗威武小队[BOSS]","燕岗卫戍小队[BOSS]","燕岗卫戍小队[BOSS]"]],
        enemy_group_size: [7,7],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "城门战 - X",
        bgm:21,
        parent_location: locations["狩猎大赛·城门战"],
        repeatable_reward: {
            locations: [{location: "狩猎大赛·密林战"}],
        },
    });

    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["城门战 - 1"]}); 
    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["城门战 - 2"]}); 
    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["城门战 - 3"]});  
    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["城门战 - 歧路"]});  
    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["城门战 - X"]});  


    locations["狩猎大赛·密林战"] = new Location({ 
        connected_locations: [{location: locations["狩猎大赛·城门战"], custom_text: "回到城门前"}], 
        description: "似乎是上纪元被废弃的古战场区域。人造物痕迹仍然存在，植被却已极度繁盛。",
        name: "狩猎大赛·密林战", 
        traders: [],
        dialogues: [],
        is_unlocked: false,
        bgm: 22,
        unlock_text : "[纳可]怪事，战前似乎没有下发狩猎大赛的路线图。不过，既然是比狩猎，那跟着强者和荒兽多的路线走就对了！",
    });//4-2
    locations["狩猎大赛·城门战"].connected_locations.push({location: locations["狩猎大赛·密林战"]});

    locations["狩猎大赛·补给点"] = new Location({ 
        connected_locations: [{location: locations["狩猎大赛·密林战"], custom_text: "回到战斗区"}], 
        description: "一个野生的补给区域。似乎上古炼器炉的气息驱散了这里的毒虫，使这里变成了密林中难得的清净之地。这里甚至有些许水体，可以练习高难度游泳动作！",
        name: "狩猎大赛·补给点", 
        traders: ["物品存储箱"],
        dialogues: [],
        sleeping: {
            text: "使用补给点修炼资源[+23040XP/s]",
            xp: 23040,
        },
        crafting: {
            is_unlocked: true, 
            use_text: "使用前人留下的上古炼器炉[Tier+18]", 
            tiers: {
                crafting: 18,
                forging: 18,
                smelting: 18,
                cooking: 18,
                alchemy: 18,
            }
        },
        is_unlocked: false,
        bgm: 22,
    });//4-2休息区
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["狩猎大赛·补给点"]});


    locations["密林战 - 1"] = new Combat_zone({
        description: "由于古战场上存在大量强者尸体，蚊子们逐步产生了适应进化，破防能力大大加强了！", 
        enemy_count: 20, 
        enemies_list: ["水晶骷髅","壮硕走地兽","燕岗威武小队","燕岗骑砍小队","燕岗卫戍小队"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        types: [{type: "toxic", stage: 1, xp_gain: 1}],
        name: "密林战 - 1",
        rank:311, 
        bgm:22,
        parent_location: locations["狩猎大赛·密林战"],
        first_reward: {
            xp: 9e12,
        },
        repeatable_reward: {
            xp: 3e12,
            money:20e12,
            locations: [{location: "密林战 - 2"}],
            activities: [{location:"狩猎大赛·密林战", activity:"Swimming"}],
        },
        unlock_text : "[???]嗡嗡嗡嗡嗡……[纳可]看来这条路线上蚊子众多。在拥有强力恢复效果前，还是尽可能速战速决吧。",
    });
    locations["密林战 - 2"] = new Combat_zone({
        description: "古古怪树真是天下第一雄关啊。告诉你们一个好消息：4-3没有这货。", 
        enemy_count: 20, 
        enemies_list: ["古古怪树","腐毒仙子","绿原圣触","燕岗暮年强者","燕岗精英铁卫"],
        enemy_group_size: [4,4],
        is_unlocked: false,
        types: [{type: "toxic", stage: 1, xp_gain: 2}],
        name: "密林战 - 2",
        rank:312, 
        bgm:22,
        parent_location: locations["狩猎大赛·密林战"],
        first_reward: {
            xp: 12e12,
        },
        repeatable_reward: {
            xp: 4e12,
            money:44e12,
            locations: [{location: "密林战 - 3"},{location: "狩猎大赛·补给点"}],
        },
        unlock_text : "[纳可]随着逐步深入密林，敌人愈发强大，指示天地能量浓度的蚊虫量却几乎恒定。前方必有大机缘的入口！",
    });
    locations["密林战 - 3"] = new Combat_zone({
        description: "对策卡并不只有纳可的道具：诺，那个【硬化】就是C1镭射枪·残的对策卡。", 
        enemy_count: 20, 
        enemies_list: ["古古怪树","燕岗金甲战士","奥术大师","燕岗射手小队","燕岗钢铁战士"],
        enemy_group_size: [4,4],
        is_unlocked: false,
        types: [{type: "toxic", stage: 1, xp_gain: 3}],
        name: "密林战 - 3",
        rank:313, 
        bgm:22,
        parent_location: locations["狩猎大赛·密林战"],
        first_reward: {
            xp: 15e12,
        },
        repeatable_reward: {
            xp: 5e12,
            money:72e12,
            locations: [{location: "密林战 - 4"}],
        },
    });
    locations["密林战 - 4"] = new Combat_zone({
        description: "这里没有古古怪树了。但代价是……极致的数值和机制！", 
        enemy_count: 20, 
        enemies_list: ["燕岗金甲战士","绿原守灵人","绿原蜂后","燕岗名流商人","燕岗江洋大盗"],
        enemy_group_size: [4,4],
        is_unlocked: false,
        types: [{type: "toxic", stage: 1, xp_gain: 4}],
        name: "密林战 - 4",
        rank:314, 
        bgm:22,
        parent_location: locations["狩猎大赛·密林战"],
        first_reward: {
            xp: 18e12,
        },
        repeatable_reward: {
            xp: 6e12,
            money:100e12,
            locations: [{location: "密林战 - X"}],
        },
        unlock_text : "[纳可]强者们似乎都聚集在一处固若金汤的主门前。绕过它只需要迅速击败3个警戒哨！好机会！",
    });
    
    locations["密林战 - X"] = new Challenge_zone({
        description: "快点把它们全部干掉！虽然看起来血不多，但这些全是时封……", 
        enemy_count: 1, 
        enemy_groups_list : [["燕岗城警戒哨[BOSS]","燕岗城警戒哨[BOSS]","燕岗城警戒哨[BOSS]"]],
        enemy_group_size: [3,3],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "密林战 - X",
        bgm:22,
        parent_location: locations["狩猎大赛·密林战"],
        repeatable_reward: {
            locations: [{location: "狩猎大赛·古墓战"}],
        },
    });
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["密林战 - 1"]}); 
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["密林战 - 2"]}); 
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["密林战 - 3"]}); 
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["密林战 - 4"]}); 
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["密林战 - X"]}); 




    locations["狩猎大赛·古墓战"] = new Location({ 
        connected_locations: [{location: locations["狩猎大赛·密林战"], custom_text: "回到密林中"}], 
        description: "就知道哨所前面指定有好东西~虽然古墓中弥漫着阴冷的气息，但可以隐约感应到，突破云霄，就在此地！[V4.20前版本终点]",
        name: "狩猎大赛·古墓战", 
        traders: ["声望商人·二代"],
        dialogues: ["枫杏红","石风雄"],
        is_unlocked: false,
        bgm: 23,
    });//4-3
    locations["狩猎大赛·密林战"].connected_locations.push({location: locations["狩猎大赛·古墓战"]});

    locations["古墓战 - 1"] = new Combat_zone({
        description: "附近似乎有人正在寻找纳家后人的下落！[提示:影响力达到50且通过此区域]", 
        enemy_count: 20, 
        enemies_list: ["燕岗战法小队","毛茸茸绅士","驯兽地龙","驯兽养殖者","燕岗巨斧斗士"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        types: [],
        name: "古墓战 - 1",
        rank:321, 
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        first_reward: {
            xp: 300e12,
        },
        repeatable_reward: {
            xp: 100e12,
            money:11039,
            locations: [{location: "古墓战 - 2"}],
        },
    });
    locations["古墓战 - 2"] = new Combat_zone({
        description: "警戒哨怎么监守自盗，跑进古墓里来了啊！这就是狩猎大赛带来的破格吗……", 
        enemy_count: 20, 
        enemies_list: ["燕岗大剑战士","燕岗城警戒哨","独行双剑侠","诡计披甲人","自守的斗士"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "古墓战 - 2",
        rank:322, 
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        first_reward: {
            xp: 450e12,
        },
        repeatable_reward: {
            xp: 150e12,
            money:11039,
            locations: [{location: "古墓战 - 3"}],
            traders: [{traders:"声望商人·二代"}],
        },
    });
    locations["古墓战 - 3"] = new Combat_zone({
        description: "凡是名为【声望商人】的，进货量都和影响力有关。务必切记！", 
        enemy_count: 20, 
        enemies_list: ["燕岗杖剑大队","茸茸魔导师","燕岗城巡逻哨","燕岗魔力大队","燕岗全职大队"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "古墓战 - 3",
        rank:323, 
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        first_reward: {
            xp: 600e12,
        },
        repeatable_reward: {
            xp: 200e12,
            money:11039,
            locations: [{location: "古墓战 - 4"}],
        },
    });
    locations["古墓战 - 4"] = new Combat_zone({
        description: "前方就是古墓的底层，【终点线】了！传说那里有一份神秘大奖。希望没有被人捷足先登……", 
        enemy_count: 20, 
        enemies_list: ["燕岗双剑小队","燕岗壁垒大队","奸诈的恶棍","隐秘行刺者","青年天才","公正的袍师"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "古墓战 - 4",
        rank:324, 
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        first_reward: {
            xp: 750e12,
        },
        repeatable_reward: {
            xp: 250e12,
            money:11039,
            locations: [{location: "古墓战 - X"}],
        },
    });
    locations["古墓战 - I"] = new Challenge_zone({
        description: "和枫杏红切磋以获取中等进化结晶的制作法！", 
        enemy_count: 1, 
        enemies_list: ["枫杏红[BOSS]"],
        enemy_group_size: [1,1],
        enemy_stat_halo: -0.40,
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "古墓战 - I",
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        repeatable_reward: {
            textlines: [{dialogue: "枫杏红", lines: ["fxh1"]}],
        },
    });
    locations["古墓战 - II"] = new Challenge_zone({
        description: "就是现在！抓住那只正在突破的狗王~", 
        enemy_count: 1, 
        enemies_list: ["变异尸狗王[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "古墓战 - II",
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        repeatable_reward: {
        },
    });
    locations["古墓战 - X"] = new Challenge_zone({
        description: "击败枫杏红，获取城主接见！", 
        enemy_count: 1, 
        enemies_list: ["枫杏红[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "古墓战 - X",
        bgm:23,
        parent_location: locations["狩猎大赛·古墓战"],
        repeatable_reward: {
            textlines: [{dialogue: "石风雄", lines: ["sfx1"]}],
        },
    });
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - 1"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - 2"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - 3"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - 4"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - I"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - II"]}); 
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["古墓战 - X"]}); 


    locations["毬毬山谷"] = new Location({ 
        connected_locations: [{location: locations["狩猎大赛·古墓战"], custom_text: "回到古墓中"}], 
        description: "【燕岗领】与【清波领】的交界地带，活跃着云霄级中期的探险强者！",
        name: "毬毬山谷", 
        traders: [],
        dialogues: ["玄铁方尖碑"],
        is_unlocked: false,
        bgm: 24,
    });//4-4
    locations["狩猎大赛·古墓战"].connected_locations.push({location: locations["毬毬山谷"]});

    locations["山谷秘境"] = new Location({ 
        connected_locations: [{location: locations["毬毬山谷"], custom_text: "回到战斗区"}], 
        description: "原本被一批青茸茸将军和红仆小恶魔占据的秘境。在听闻纳可的事迹之后，它们都灰溜溜地逃跑了……",
        name: "山谷秘境", 
        traders: ["物品存储箱"],
        dialogues: ["地层钻探"],
        sleeping: {
            text: "使用山谷秘境修炼资源[+92160XP/s]",
            xp: 92160,
        },
        crafting: {
            is_unlocked: true, 
            use_text: "使用山谷中的C4级合成台[Tier+20]", 
            tiers: {
                crafting: 20,
                forging: 20,
                smelting: 20,
                cooking: 20,
                alchemy: 20,
            }
        },
        is_unlocked: false,
        bgm: 24,
    });//4-4休息区
    locations["毬毬山谷"].connected_locations.push({location: locations["山谷秘境"]});
    locations["毬毬山谷 - 1"] = new Combat_zone({
        description: "死线回归了真是一场恐怖事件啊……那如果这一区死线回归只是最小的问题呢？", 
        enemy_count: 20, 
        enemies_list: ["青茸茸将军","红仆小恶魔","红角茸茸","飞飞茸茸","公正的袍师"],
        enemy_group_size: [4,4],
        is_unlocked: true, 
        types: [],
        name: "毬毬山谷 - 1",
        rank:331, 
        bgm:24,
        parent_location: locations["毬毬山谷"],
        first_reward: {
            xp: 900e12,
        },
        repeatable_reward: {
            xp: 300e12,
            locations: [{location: "毬毬山谷 - 2"},{location: "山谷秘境"}],
        },
    });
    locations["毬毬山谷 - 2"] = new Combat_zone({
        description: "该区【冰凌剑】斩杀线位于3600亿敏捷处。不要有侥幸心理——死线增伤会粉碎一切幻想。", 
        enemy_count: 20, 
        enemies_list: ["青鬼八爪鱼","青衣卫巫小队","红邪鬼随从商","天青驯兽","红仆小恶魔"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "毬毬山谷 - 2",
        rank:332, 
        bgm:24,
        parent_location: locations["毬毬山谷"],
        first_reward: {
            xp: 1200e12,
        },
        repeatable_reward: {
            xp: 400e12,
            locations: [{location: "毬毬山谷 - 3"},{location: "毬毬山谷 - 歧路"}],
        },
        unlock_text : "[纳可]击败了之前的20波敌人，也空出了一个可用秘境……前方的敌人更加强大。先在此处稍作休整吧。",
    });
    locations["毬毬山谷 - 3"] = new Combat_zone({
        description: "该区【冻伤】斩杀线位于8100亿攻防和处。没有那些败移和死线了，是时候喘口气了……", 
        enemy_count: 20, 
        enemies_list: ["飞飞茸茸","绯红剑侍","深红毒蛇刺剑","青面大侠","冰霜骸骨"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "毬毬山谷 - 3",
        rank:333, 
        bgm:24,
        parent_location: locations["毬毬山谷"],
        first_reward: {
            xp: 1500e12,
        },
        repeatable_reward: {
            xp: 500e12,
            locations: [{location: "毬毬山谷 - 4"}],
            textlines: [{dialogue: "地层钻探", lines: ["dczt"]}],
        },
        unlock_text : "[纳可]一块玄铁方尖碑？！这里一定蕴含着超规格的感悟升级契机！",
    });
    locations["毬毬山谷 - 4"] = new Combat_zone({
        description: "该区【冰封术】斩杀线位于54兆剩余生命处，【追光】斩杀线位于7200亿防御处，还有【死线】增伤，【散华】【生命限制】收割残余生命。", 
        enemy_count: 20, 
        enemies_list: ["青面大侠","青衣魔法使","难缠的红蝙蝠","蛮血枭蝎","蓝泽追光者"],
        enemy_group_size: [4,4],
        is_unlocked: false, 
        types: [],
        name: "毬毬山谷 - 4",
        rank:334, 
        bgm:24,
        parent_location: locations["毬毬山谷"],
        first_reward: {
            xp: 1800e12,
        },
        repeatable_reward: {
            xp: 600e12,
            locations: [{location: "毬毬山谷 - X"}],
        },
        unlock_text : "[纳可]山谷秘境的地下似乎埋着不得了的东西……翻个底朝天肯定是做不到的。但用念力感受一下呢？",
    });
    locations["毬毬山谷 - 歧路"] = new Challenge_zone({
        description: "一座玄铁母制成的方尖碑！参拜它或许可以让【映星花】领悟产生质变。至于这些家伙……唯一有效的应对方法就是闪避更多的【吹火掌】。", 
        enemy_count: 1, 
        enemy_groups_list : [["红邪鬼[BOSS]","飞飞茸茸[BOSS]","飞飞茸茸[BOSS]","飞飞茸茸[BOSS]","飞飞茸茸[BOSS]"]],
        enemy_group_size: [5,5],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "毬毬山谷 - 歧路",
        bgm:24,
        parent_location: locations["毬毬山谷"],
        repeatable_reward: {
            textlines: [{dialogue: "玄铁方尖碑", lines: ["yxtc"]}],
        },
    });

    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - 1"]}); 
    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - 2"]}); 
    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - 3"]}); 
    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - 4"]}); 
    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - 歧路"]}); 
    locations["毬毬山谷 - X"] = new Challenge_zone({
        description: "完全是被拉过来凑数的家伙。这区的资源都用来供养地底的宝藏了……", 
        enemy_count: 1, 
        enemies_list: ["心火红茸茸[BOSS]"],
        enemy_group_size: [1,1],
        types: [],
        is_unlocked: false, 
        is_challenge: true,
        name: "毬毬山谷 - X",
        bgm:24,
        parent_location: locations["毬毬山谷"],
        repeatable_reward: {
            locations: [{location: "鲜血峰"}],
        },
    });
    locations["毬毬山谷"].connected_locations.push({location: locations["毬毬山谷 - X"]}); 

    locations["鲜血峰"] = new Location({ 
        connected_locations: [{location: locations["毬毬山谷"], custom_text: "回到毬毬山谷"}], 
        description: "圣荒领与兰陵领的交界地带，争斗不断，血流漂杵。这座主峰是【大青王】的领地。[V3.50前版本终点]",
        name: "鲜血峰", 
        traders: [],
        dialogues: [],
        is_unlocked: false,
        bgm: 25,
    });//4-5
    locations["毬毬山谷"].connected_locations.push({location: locations["鲜血峰"]});

    locations["鲜血峰 - 1"] = new Combat_zone({
        description: "【大青王尤斯纳】的领地。鲜血系的修炼法屡见不鲜……让人感到阴森呢。", 
        enemy_count: 20, 
        enemies_list: ["亮青水晶","难缠的红蝙蝠","翩然蝶仙","红宝石近卫","心火红茸茸"],
        enemy_group_size: [4,4],
        enemy_stat_halo:0.05,
        is_unlocked: true, 
        types: [],
        name: "鲜血峰 - 1",
        rank:341, 
        bgm:25,
        parent_location: locations["鲜血峰"],
        first_reward: {
            xp: 2400e12,
        },
        repeatable_reward: {
            xp: 800e12,
            locations: [{location: "鲜血峰 - 2"}],
        },
    });
    locations["鲜血峰 - 2"] = new Combat_zone({
        description: "经过一番调查，附近并没有人类养殖场。血都是养殖高等血统的荒兽，那个长的快，而且血质量高。", 
        enemy_count: 20, 
        enemies_list: ["亮青水晶","报春红食人花","报春红食人花","红角邪恶触触","蓝泽追光者"],
        enemy_group_size: [4,4],
        enemy_stat_halo:0.10,
        is_unlocked: false, 
        types: [],
        name: "鲜血峰 - 2",
        rank:342, 
        bgm:25,
        parent_location: locations["鲜血峰"],
        first_reward: {
            xp: 3000e12,
        },
        repeatable_reward: {
            xp: 1000e12,
            locations: [{location: "鲜血峰 - 3"}],
        },
    });
    locations["鲜血峰 - 3"] = new Combat_zone({
        description: "所谓“吸收精血过于驳杂导致被残留意识入侵”至少在云霄境还不存在。无论人类还是动物类荒兽，大脑没了就死透了。", 
        enemy_count: 20, 
        enemies_list: ["亮青水晶","炽热幽闻藤","红甲射箭小队","灰暗双剑小队","红野人战士"],
        enemy_group_size: [4,4],
        enemy_stat_halo:0.15,
        is_unlocked: false, 
        types: [],
        name: "鲜血峰 - 3",
        rank:343, 
        bgm:25,
        parent_location: locations["鲜血峰"],
        first_reward: {
            xp: 3600e12,
        },
        repeatable_reward: {
            xp: 1200e12,
            locations: [{location: "鲜血峰 - 4"}],
        },
    });
    locations["鲜血峰 - 4"] = new Combat_zone({
        description: "对了，毕竟实在是有很多荒兽养殖场……所以这片区域有不少强大而逃出来的荒兽也不奇怪。野人和巨人某种意义上也算荒兽——它们连血洛通用语都不会。", 
        enemy_count: 20, 
        enemies_list: ["鲜红水晶","品红野人战士","树莓龙勇士","树莓龙勇士","红巨人番队"],
        enemy_group_size: [4,4],
        enemy_stat_halo:0.20,
        is_unlocked: false, 
        types: [],
        name: "鲜血峰 - 4",
        rank:344, 
        bgm:25,
        parent_location: locations["鲜血峰"],
        first_reward: {
            xp: 4200e12,
        },
        repeatable_reward: {
            xp: 1400e12,
            locations: [{location: "鲜血峰 - 5"}],
        },
    });
    locations["鲜血峰 - 5"] = new Combat_zone({
        description: "刻意保留，用于防止鲜血峰上发生争斗的山腰混乱之地正中央。大量彼此决一死战的强者汇聚于此，但都干掉就可以得到两边的财产了……", 
        enemy_count: 20, 
        enemies_list: ["鲜红水晶","撼瀚野熊","鲑红腐殖质","大红蜕钳蝎","红白闪"],
        enemy_group_size: [4,4],
        enemy_stat_halo:0.20,
        is_unlocked: false, 
        types: [],
        name: "鲜血峰 - 5",
        rank:345, 
        bgm:25,
        parent_location: locations["鲜血峰"],
        first_reward: {
            xp: 4800e12,
        },
        repeatable_reward: {
            xp: 1600e12,
            //locations: [{location: "鲜血峰 - X"}],
        },
    });
    locations["鲜血峰"].connected_locations.push({location: locations["鲜血峰 - 1"]}); 
    locations["鲜血峰"].connected_locations.push({location: locations["鲜血峰 - 2"]}); 
    locations["鲜血峰"].connected_locations.push({location: locations["鲜血峰 - 3"]}); 
    locations["鲜血峰"].connected_locations.push({location: locations["鲜血峰 - 4"]}); 
    locations["鲜血峰"].connected_locations.push({location: locations["鲜血峰 - 5"]}); 
/* 
*/


	locations["空间锚点"].connected_locations.push({location: locations["未知平原"]});	
	locations["空间锚点"].connected_locations.push({location: locations["乡村小镇"]});		
	locations["空间锚点"].connected_locations.push({location: locations["主城"]});	
	locations["空间锚点"].connected_locations.push({location: locations["城外墓园"]});	
	locations["空间锚点"].connected_locations.push({location: locations["战斗学院"]});	
	locations["空间锚点"].connected_locations.push({location: locations["系统空间2"]});	
	locations["空间锚点"].connected_locations.push({location: locations["邪恶沼泽"]});	
	locations["空间锚点"].connected_locations.push({location: locations["矿山"]});
// ★ v0.11 北上新地点也进锚点（未解锁时列表里不会显示）
locations["空间锚点"].connected_locations.push({location: locations["地精火车站"]});
locations["空间锚点"].connected_locations.push({location: locations["魔犀栖息地"]});	

	// —— 特定地点 → 空间锚点 ——
	[
		"未知平原", "乡村小镇", "战斗学院", "主城",
		"城外墓园", "系统空间2","邪恶沼泽","矿山","魔犀栖息地","地精火车站",
	].forEach(name => {
		if(locations[name]) {
			locations[name].connected_locations.push({
				location: locations["空间锚点"],
				custom_text: "使用【空间锚点】传送",
			});
		}
	});

    locations["Nearby cave"] = new Location({ 
        connected_locations: [{location: locations["Village"], custom_text: "Go outside and to the village"}], 
        getDescription: function() {
            if(locations["Pitch black tunnel"].enemy_groups_killed >= locations["Pitch black tunnel"].enemy_count) { 
                return "A big cave near the village, once used as a storeroom. Groups of fluorescent mushrooms cover the walls, providing a dim light. Your efforts have secured a decent space and many of the tunnels. It seems like you almost reached the deepest part.";
            }
            else if(locations["Hidden tunnel"].enemy_groups_killed >= locations["Hidden tunnel"].enemy_count) { 
                return "A big cave near the village, once used as a storeroom. Groups of fluorescent mushrooms cover the walls, providing a dim light. Your efforts have secured a major space and some tunnels, but there are still more places left to clear out.";
            }
            else if(locations["Cave depths"].enemy_groups_killed >= locations["Cave depths"].enemy_count) { 
                return "A big cave near the village, once used as a storeroom. Groups of fluorescent mushrooms cover the walls, providing a dim light. Your efforts have secured a decent space and even a few tunnels, yet somehow you can still hear the sounds of the wolf rats.";
            }
            else if(locations["Cave room"].enemy_groups_killed >= locations["Cave room"].enemy_count) {
                return "A big cave near the village, once used as a storeroom. Groups of fluorescent mushrooms cover the walls, providing a dim light. Your efforts have secured some space, but you can hear more wolf rats in some deeper tunnels.";
            } else {
                return "A big cave near the village, once used as a storeroom. Groups of fluorescent mushrooms cover the walls, providing a dim light. You can hear sounds of wolf rats from the nearby room.";
            }
        },
        getBackgroundNoises: function() {
            let noises = ["*You hear rocks rumbling somewhere*", "Squeak!", ];
            return noises;
        },
        name: "Nearby cave",
        is_unlocked: false,
    });
    locations["Village"].connected_locations.push({location: locations["Nearby cave"]});
    //remember to always add it like that, otherwise travel will be possible only in one direction and location might not even be reachable

    locations["Cave room"] = new Combat_zone({
        description: "It's full of rats. At least the glowing mushrooms provide some light.", 
        enemy_count: 25, 
        types: [{type: "narrow", stage: 1,  xp_gain: 3}, {type: "bright", stage:1}],
        enemies_list: ["Wolf rat"],
        enemy_group_size: [2,3],
        enemy_stat_variation: 0.2,
        is_unlocked: true, 
        name: "Cave room", 
        leave_text: "Go back to entrance",
        parent_location: locations["Nearby cave"],
        first_reward: {
            xp: 20,
        },
        repeatable_reward: {
            locations: [{location: "Cave depths"}],
            xp: 10,
            activities: [{location:"Nearby cave", activity:"weightlifting"}, {location:"Nearby cave", activity:"mining"}, {location:"Village", activity:"balancing"}],
        }
    });
    locations["Nearby cave"].connected_locations.push({location: locations["Cave room"]});

    locations["Cave depths"] = new Combat_zone({
        description: "It's dark. And full of rats.", 
        enemy_count: 50, 
        types: [{type: "narrow", stage: 1,  xp_gain: 3}, {type: "dark", stage: 2, xp_gain: 3}],
        enemies_list: ["Wolf rat"],
        enemy_group_size: [5,8],
        enemy_stat_variation: 0.2,
        is_unlocked: false, 
        name: "Cave depths", 
        leave_text: "Climb out",
        parent_location: locations["Nearby cave"],
        first_reward: {
            xp: 30,
        },
        repeatable_reward: {
            textlines: [{dialogue: "village elder", lines: ["cleared cave"]}],
            locations: [{location: "Suspicious wall", required_clears: 4}],
            xp: 15,
        }
    });
    
    locations["Hidden tunnel"] = new Combat_zone({
        description: "There is, in fact, even more rats here.", 
        enemy_count: 50, 
        types: [{type: "narrow", stage: 1,  xp_gain: 3}, {type: "dark", stage: 3, xp_gain: 1}],
        enemies_list: ["Elite wolf rat"],
        enemy_group_size: [2,2],
        enemy_stat_variation: 0.2,
        is_unlocked: false, 
        name: "Hidden tunnel", 
        leave_text: "Retreat for now",
        parent_location: locations["Nearby cave"],
        first_reward: {
            xp: 100,
        },
        repeatable_reward: {
            locations: [{location: "Pitch black tunnel"}],
            xp: 50,
            activities: [{location:"Nearby cave", activity:"mining2"}],
        },
        unlock_text: "As the wall falls apart, you find yourself in front of a new tunnel, leading even deeper. And of course, it's full of wolf rats."
    });
    locations["Pitch black tunnel"] = new Combat_zone({
        description: "There is no light here. Only rats.", 
        enemy_count: 50, 
        types: [{type: "narrow", stage: 1,  xp_gain: 6}, {type: "dark", stage: 3, xp_gain: 3}],
        enemies_list: ["Elite wolf rat"],
        enemy_group_size: [6,8],
        enemy_stat_variation: 0.2,
        is_unlocked: false, 
        name: "Pitch black tunnel", 
        leave_text: "Retreat for now",
        parent_location: locations["Nearby cave"],
        first_reward: {
            xp: 200,
        },
        repeatable_reward: {
            xp: 100,
            locations: [{location: "Mysterious gate", required_clears: 4}],
        },
        unlock_text: "As you keep going deeper, you barely notice a pitch black hole. Not even a tiniest speck of light reaches it."
    });

    locations["Mysterious gate"] = new Combat_zone({
        description: "It's dark. And full of rats.", 
        enemy_count: 50, 
        types: [{type: "dark", stage: 3, xp_gain: 5}],
        enemies_list: ["Elite wolf rat guardian"],
        enemy_group_size: [6,8],
        enemy_stat_variation: 0.2,
        is_unlocked: false,
        name: "Mysterious gate", 
        leave_text: "Get away",
        parent_location: locations["Nearby cave"],
        first_reward: {
            xp: 500,
        },
        repeatable_reward: {
            xp: 250,
        },
        unlock_text: "After a long and ardous fight, you reach a chamber that ends with a massive stone gate. You can see it's guarded by some kind of wolf rats, but much bigger than the ones you fought until now."
    });


    locations["Nearby cave"].connected_locations.push(
        {location: locations["Cave depths"]}, 
        {location: locations["Hidden tunnel"], custom_text: "Enter the hidden tunnel"}, 
        {location: locations["Pitch black tunnel"], custom_text: "Go into the pitch black tunnel"},
        {location: locations["Mysterious gate"], custom_text: "Go to the mysterious gate"}),

    locations["Forest road"] = new Location({ 
        connected_locations: [{location: locations["Village"]}],
        description: "Old trodden road leading through a dark forest, the only path connecting village to the town. You can hear some animals from the surrounding woods.",
        name: "Forest road",
        getBackgroundNoises: function() {
            let noises = ["*You hear some rustling*", "Roar!", "*You almost tripped on some roots*", "*You hear some animal running away*"];

            return noises;
        },
        is_unlocked: false,
    });
    locations["Village"].connected_locations.push({location: locations["Forest road"], custom_text: "Leave the village"});

    locations["Forest"] = new Combat_zone({
        description: "Forest surrounding the village, a dangerous place", 
        enemies_list: ["Starving wolf", "Young wolf"],
        enemy_count: 30, 
        enemy_stat_variation: 0.2,
        name: "Forest", 
        parent_location: locations["Forest road"],
        first_reward: {
            xp: 40,
        },
        repeatable_reward: {
            xp: 20,
            locations: [{location:"Deep forest"}],
            activities: [{location:"Forest road", activity: "herbalism"}],
        },
    });
    locations["Forest road"].connected_locations.push({location: locations["Forest"], custom_text: "Leave the safe path"});

    locations["Deep forest"] = new Combat_zone({
        description: "Deeper part of the forest, a dangerous place", 
        enemies_list: ["Wolf", "Starving wolf", "Young wolf"],
        enemy_count: 50, 
        enemy_group_size: [2,3],
        enemy_stat_variation: 0.2,
        is_unlocked: false,
        name: "Deep forest", 
        parent_location: locations["Forest road"],
        first_reward: {
            xp: 70,
        },
        repeatable_reward: {
            xp: 35,
            flags: ["is_deep_forest_beaten"],
            activities: [{location:"Forest road", activity: "woodcutting"}],
        }
    });
    locations["Forest road"].connected_locations.push({location: locations["Deep forest"], custom_text: "Venture deeper into the woods"});

    locations["Forest clearing"] = new Combat_zone({
        description: "A surprisingly big clearing hidden in the northern part of the forest, covered with very tall grass and filled with a mass of wild boars",
        enemies_list: ["Boar"],
        enemy_count: 50, 
        enemy_group_size: [4,7],
        is_unlocked: false,
        enemy_stat_variation: 0.2,
        name: "Forest clearing", 
        types: [{type: "open", stage: 2, xp_gain: 3}],
        parent_location: locations["Forest road"],
        first_reward: {
            xp: 200,
        },
        repeatable_reward: {
            xp: 100,
            textlines: [{dialogue: "farm supervisor", lines: ["defeated boars"]}],
        }
    });
    locations["Forest road"].connected_locations.push({location: locations["Forest clearing"], custom_text: "Go towards the clearing in the north"});

    locations["Town outskirts"] = new Location({ 
        connected_locations: [{location: locations["Forest road"], custom_text: "Return to the forest"}],
        description: "The town is surrounded by a tall stone wall. The only gate seems to be closed, with a lone guard outside. You can see farms to the north and slums to the south.",
        name: "Town outskirts",
        is_unlocked: true,
        dialogues: ["gate guard"],
    });
    locations["Forest road"].connected_locations.push({location: locations["Town outskirts"], custom_text: "Go towards the town"});

    locations["Slums"] = new Location({ 
        connected_locations: [{location: locations["Town outskirts"]}],
        description: "A wild settlement next to city walls, filled with decaying buildings and criminals",
        name: "Slums",
        is_unlocked: true,
        dialogues: ["suspicious man"],
        traders: ["suspicious trader"],
        getBackgroundNoises: function() {
            let noises = ["Cough cough", "*You hear a scream*", "*You hear someone sobbing*"];

            if(current_game_time.hour > 4 && current_game_time.hour <= 20) {
                noises.push("Please, do you have a coin to spare?");
            } else {
                noises.push("*Sounds of someone getting repeatedly stabbed*", "Scammed some fools for money today, time to get drunk");
            }
            return noises;
        },
    });
    locations["Town farms"] = new Location({ 
        connected_locations: [{location: locations["Town outskirts"]}],
        description: "Semi-private farms under jurisdiction of the city council. Full of life and sounds of heavy work.",
        name: "Town farms",
        is_unlocked: true,
        dialogues: ["farm supervisor"],
        getBackgroundNoises: function() {
            let noises = [];
            if(current_game_time.hour > 4 && current_game_time.hour <= 20) {
                noises.push("Mooooo!", "Look, a bird!", "Bark bark!", "*You notice a goat staring at you menacingly*", "Neigh!", "Oink oink");
            } else {
                noises.push("*You can hear some rustling*", "*You can hear snoring workers*");
            }

            if(current_game_time.hour > 3 && current_game_time.hour < 10) {
                noises.push("♫♫ Heigh ho, heigh ho, it's off to work I go~ ♫♫", "Cock-a-doodle-doo!");
            } else if(current_game_time.hour > 18 && current_game_time.hour < 22) {
                noises.push("♫♫ Heigh ho, heigh ho, it's home from work I go~ ♫♫");
            } 

            return noises;
        },
    });

    locations["Town outskirts"].connected_locations.push({location: locations["Town farms"]}, {location: locations["Slums"]});
})();

//challenge zones
(function(){
    locations["Sparring with the village guard (heavy)"] = new Challenge_zone({
        description: "He's showing you a technique that makes his attacks slow but deadly",
        enemy_count: 1, 
        enemies_list: ["Village guard (heavy)"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        name: "Sparring with the village guard (heavy)", 
        leave_text: "Give up",
        parent_location: locations["Village"],
        first_reward: {
            xp: 30,
        },
        repeatable_reward: {
            textlines: [{dialogue: "village guard", lines: ["heavy"]}],
        },
        unlock_text: "You can now spar with the guard (heavy stance) in the Village"
    });
    locations["Sparring with the village guard (quick)"] = new Challenge_zone({
        description: "He's showing you a technique that makes his attacks slow but deadly",
        enemy_count: 1, 
        enemies_list: ["Village guard (quick)"],
        enemy_group_size: [1,1],
        is_unlocked: false, 
        name: "Sparring with the village guard (quick)", 
        leave_text: "Give up",
        parent_location: locations["Village"],
        first_reward: {
            xp: 30,
        },
        repeatable_reward: {
            textlines: [{dialogue: "village guard", lines: ["quick"]}],
        },
        unlock_text: "You can now spar with the guard (quick stance) in the Village"
    });
    locations["Village"].connected_locations.push(
        {location: locations["Sparring with the village guard (heavy)"], custom_text: "Spar with the guard [heavy]"},
        {location: locations["Sparring with the village guard (quick)"], custom_text: "Spar with the guard [quick]"}
    );

    locations["Suspicious wall"] = new Challenge_zone({
        description: "It can be broken with enough force, you can feel it", 
        enemy_count: 1, 
        types: [],
        enemies_list: ["Suspicious wall"],
        enemy_group_size: [1,1],
        enemy_stat_variation: 0,
        is_unlocked: false, 
        name: "Suspicious wall", 
        leave_text: "Leave it for now",
        parent_location: locations["Nearby cave"],
        repeatable_reward: {
            locations: [{location: "Hidden tunnel"}],
            textlines: [{dialogue: "village elder", lines: ["new tunnel"]}],
            xp: 20,
        },
        unlock_text: "At some point, one of wolf rats tries to escape through a previously unnoticed hole in a nearby wall. There might be another tunnel behind it!"
    });
    locations["Nearby cave"].connected_locations.push({location: locations["Suspicious wall"], custom_text: "Try to break the suspicious wall"});

    locations["Fight off the assailant"] = new Challenge_zone({
        description: "He attacked you out of nowhere", 
        enemy_count: 1, 
        types: [],
        enemies_list: ["Suspicious man"],
        enemy_group_size: [1,1],
        enemy_stat_variation: 0,
        is_unlocked: false, 
        name: "Fight off the assailant", 
        leave_text: "Run away for now",
        parent_location: locations["Slums"],
        repeatable_reward: {
            textlines: [{dialogue: "suspicious man", lines: ["defeated"]}],
            xp: 40,
        },
        unlock_text: "Defend yourself!"
    });
    locations["Slums"].connected_locations.push({location: locations["Fight off the assailant"], custom_text: "Fight off the suspicious man"});
})();

//add activities
(function(){
    locations["Village"].activities = {
        "fieldwork": new LocationActivity({
            activity_name: "fieldwork",
            starting_text: "Work on the fields",
            get_payment: () => {
                return 10 + Math.round(15 * skills["Farming"].current_level/skills["Farming"].max_level);
            },
            is_unlocked: false,
            working_period: 60*2,
            availability_time: {start: 6, end: 20},
            skill_xp_per_tick: 1, 
        }),
        "weightlifting": new LocationActivity({
            activity_name: "weightlifting",
            infinite: true,
            starting_text: "Try to carry some bags of grain",
            skill_xp_per_tick: 1,
            is_unlocked: false,
        }),
        "balancing": new LocationActivity({
            activity_name: "balancing",
            infinite: true,
            starting_text: "Try to keep your balance on rocks in the river",
            unlock_text: "All this fighting while surrounded by stone and rocks gives you a new idea",
            skill_xp_per_tick: 1,
            is_unlocked: false,
        }),
        "meditating": new LocationActivity({
            activity_name: "meditating",
            infinite: true,
            starting_text: "Sit down and meditate",
            skill_xp_per_tick: 1,
            is_unlocked: true,
        }),
        "patrolling": new LocationActivity({
            activity_name: "patrolling",
            starting_text: "Go on a patrol around the village.",
            get_payment: () => {return 30},
            is_unlocked: false,
            infinite: true,
            working_period: 60*2,
            skill_xp_per_tick: 1
        }),
        "woodcutting": new LocationActivity({
            activity_name: "woodcutting",
            infinite: true,
            starting_text: "Gather some wood on the outskirts",
            skill_xp_per_tick: 1,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "Piece of rough wood", ammount: [[1,1], [1,3]], chance: [0.3, 1]}], 
                time_period: [20, 10],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
            require_tool: false,
        }),
    };
    locations["Nearby cave"].activities = {
        "weightlifting": new LocationActivity({
            activity_name: "weightlifting",
            infinite: true,
            starting_text: "Try lifting some of the rocks",
            skill_xp_per_tick: 3,
            is_unlocked: false,
            unlock_text: "After the fight, you realize there's quite a lot of rocks of different sizes that could be used for exercises",
        }),
        "mining": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "Mine the strange looking iron vein",
            skill_xp_per_tick: 1,
            is_unlocked: false,
            gained_resources: {
                resources: [{name: "Low quality iron ore", ammount: [[1,1], [1,3]], chance: [0.3, 0.7]}], 
                time_period: [60, 30],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
            unlock_text: "As you clear the area of wolf rats, you notice a vein of an iron ore",
        }),
        "mining2": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "Mine some of the deeper iron vein",
            skill_xp_per_tick: 5,
            is_unlocked: false,
            gained_resources: {
                resources: [{name: "Iron ore", ammount: [[1,1], [1,3]], chance: [0.1, 0.6]}], 
                time_period: [90, 40],
                skill_required: [7, 17],
                scales_with_skill: true,
            },
            unlock_text: "Going deeper, you find a vein of an iron ore that seems to be of much higher quality",
        }),
    };
    locations["Forest road"].activities = {
        "woodcutting": new LocationActivity({
            activity_name: "woodcutting",
            infinite: true,
            starting_text: "Gather some wood from nearby trees",
            skill_xp_per_tick: 5,
            is_unlocked: false,
            gained_resources: {
                resources: [{name: "Piece of wood", ammount: [[1,1], [1,3]], chance: [0.1, 1]}],
                time_period: [90, 40],
                skill_required: [10, 20],
                scales_with_skill: true,
            },
        }),
        "herbalism": new LocationActivity({
            activity_name: "herbalism",
            infinite: true,
            starting_text: "Gather useful herbs throughout the forest",
            skill_xp_per_tick: 2,
            is_unlocked: false,
            gained_resources: {
                resources: [
                    {name: "Oneberry", ammount: [[1,1], [1,1]], chance: [0.1, 0.5]},
                    {name: "Golmoon leaf", ammount: [[1,1], [1,1]], chance: [0.1, 0.7]},
                    {name: "Belmart leaf", ammount: [[1,1], [1,1]], chance: [0.1, 0.7]}
                ], 
                time_period: [120, 45],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
            require_tool: false,
        }),
    };
    locations["Town farms"].activities = {
        "fieldwork": new LocationActivity({
            activity_name: "fieldwork",
            starting_text: "Work on the fields",
            get_payment: () => {
                return 20 + Math.round(20 * skills["Farming"].current_level/skills["Farming"].max_level);
            },
            is_unlocked: false,
            working_period: 60*2,
            availability_time: {start: 6, end: 20},
            skill_xp_per_tick: 2,
        }),
        "animal care": new LocationActivity({
            activity_name: "animal care",
            infinite: true,
            starting_text: "Take care of local sheep in exchange for some wool",
            skill_xp_per_tick: 3,
            is_unlocked: false,
            gained_resources: {
                resources: [
                    {name: "Wool", ammount: [[1,1], [1,3]], chance: [0.1, 1]},
                ], 
                time_period: [120, 60],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
            require_tool: false,
        }),
    };

    locations["幻境核心·地宫"].activities = {
        "mining100MGem": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "偷偷用镐子挖出……血杀剑？",
            skill_xp_per_tick: 1000,
            is_unlocked: true,
            exp_scaling: true,
            scaling_id: "100M",
            exp_o:1.8,//每完成一次需要的时间指数提升
            gained_resources: {
                resources: [{name: "血杀剑", ammount: [[1,1], [1,1]], chance: [1.0, 1.0]}], 
                time_period: [40, 2],
                skill_required: [50, 70],
                scales_with_skill: true,
            },
        }),
    }

	
    locations["郊区河流"].activities = {
        
        "Running": new LocationActivity({
            activity_name: "Running",
            infinite: true,
            starting_text: "在郊区尽情地跑步",
            skill_xp_per_tick: 1,
            is_unlocked: true,
        }),
        "Swimming": new LocationActivity({
            activity_name: "Swimming",
            infinite: true,
            starting_text: "在河中练习游泳",
            skill_xp_per_tick: 1,
            is_unlocked: true,
        }),
    }
    locations["清野江畔"].activities = {
        
        "Swimming": new LocationActivity({
            activity_name: "Swimming",
            infinite: true,
            starting_text: "在清野瀑布中抗衡急流[EXPx32]",
            skill_xp_per_tick: 32,
            is_unlocked: true,
        }),
    }

    locations["盾部"].activities = {
        "Swimming": new LocationActivity({
            activity_name: "Swimming",
            infinite: true,
            starting_text: "去后山瀑布中逆流而上",
            skill_xp_per_tick: 10,
            is_unlocked: true,
        }),
        "Running": new LocationActivity({
            activity_name: "Running",
            infinite: true,
            starting_text: "在训练场中跑圈",
            skill_xp_per_tick: 10,
            is_unlocked: true,
        }),		
    }
	// 在 locations.js 的符箓工坊中添加活动
	locations["符篆工坊"].activities = {
		"练习画符": new LocationActivity({
			activity_name: "Talismans", // 使用合成类型或自定义
			infinite: true,
			starting_text: "练习画符",
			skill_xp_per_tick: 2, // 这里会同时给数组里的两个技能加经验
			is_unlocked: true,
			// 核心：同时训练两个技能
			base_skills_names: ["Calligraphy", "Talismans"], 
			// ... 其他配置
		})
	}    
	// 在 locations.js 的符箓工坊中添加活动
	locations["阵法演练场"].activities = {
		"练习阵法": new LocationActivity({
			activity_name: "Formation", // 使用合成类型或自定义
			infinite: true,
			starting_text: "练习阵法",
			skill_xp_per_tick: 2, // 这里会同时给数组里的两个技能加经验
			is_unlocked: true,
			// 核心：同时训练两个技能
			base_skills_names: ["Formation"], 
			// ... 其他配置
		})
	}	
	locations["图书馆"].activities = {
		"阅读书籍": new LocationActivity({
			activity_name: "Literacy", // 使用合成类型或自定义
			infinite: true,
			starting_text: "阅读书籍",
			skill_xp_per_tick: 2, // 这里会同时给数组里的两个技能加经验
			is_unlocked: true,
			// 核心：同时训练两个技能
			base_skills_names: ["Literacy"], 
			// ... 其他配置
		})
	}
    locations["矿山"].activities = {
        "mining_iron": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "开采铁矿",
            skill_xp_per_tick: 5,
            is_unlocked: true,
            gained_resources: {
                resources: [
                    {name: "铁矿石", ammount: [[1, 1], [2, 4]], chance: [0.4, 0.9]},
                    {name: "煤炭", ammount: [[1, 1], [2, 5]], chance: [0.3, 0.8]}
                ],
                time_period: [30, 10],
                skill_required: [0, 20],
                scales_with_skill: true,
            },
        }),
    };
	
    locations["燕岗矿井"].activities = {
        
        "miningP_Copper": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "挖掘部分紫铜矿石",
            skill_xp_per_tick: 1,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "紫铜矿", ammount: [[1,1], [1,1]], chance: [0.4, 1.0]}], 
                time_period: [20, 8],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
        }),

        "miningCoal": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "挖掘煤矿石",
            skill_xp_per_tick: 2,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "煤炭", ammount: [[1,1], [1,1]], chance: [0.4, 1.0]}], 
                time_period: [24, 10],
                skill_required: [3, 13],
                scales_with_skill: true,
            },
        }),
    };
    locations["地宫入口"].activities = {
        "mining40Gem": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "偷偷用镐子挖出宝石",
            skill_xp_per_tick: 10,
            is_unlocked: true,
            exp_scaling: true,
            scaling_id: "40G",
            exp_o:1.5,//每完成一次需要的时间指数提升
            gained_resources: {
                resources: [{name: "高级蓝宝石", ammount: [[1,1], [1,1]], chance: [1.0, 1.0]}], 
                time_period: [10, 2],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
        }),
    }
    locations["荒兽森林营地"].activities = {
        "woodcutting100": new LocationActivity({
            activity_name: "woodcutting",
            infinite: true,
            starting_text: "在荒兽森林中砍伐柳木",
            skill_xp_per_tick: 20,
            is_unlocked: false,
            gained_resources: {
                resources: [{name: "百年柳木", ammount: [[1,1], [1,3]], chance: [1, 1]}],
                time_period: [30, 6],
                skill_required: [8, 30],
                scales_with_skill: true,
            },
        }),
    }
    
    locations["纳家秘境"].activities = {
        "Running": new LocationActivity({
            activity_name: "Running",
            infinite: true,
            starting_text: "在秘境中绕圈跑[EXPx32]",
            skill_xp_per_tick: 32,
            is_unlocked: true,
        }),
        "microflower": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "用镐子破坏光环",
            skill_xp_per_tick: 50,
            is_unlocked: false,
            exp_scaling: true,
            scaling_id: "microflower",
            exp_o:2,//每完成一次需要的时间指数提升
            gained_resources: {
                resources: [{name: "微花残片", ammount: [[1,1], [1,1]], chance: [1.0, 1.0]}], 
                time_period: [30, 10],
                skill_required: [0, 10],
                scales_with_skill: true,
            },
        }),
    }

    locations["结界湖"].activities = {
        "fishing": new LocationActivity({
            activity_name: "fishing",
            infinite: true,
            starting_text: "在结界湖中垂钓",
            skill_xp_per_tick: 1,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "湖鲤鱼", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]},{name: "青花鱼", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]},{name: "冰柱鱼", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]}],
                time_period: [15, 3],
                skill_required: [0, 20],
                scales_with_skill: true,
            },
        }),
        "Running": new LocationActivity({
            activity_name: "Running",
            infinite: true,
            starting_text: "赶往声律城[EXPx64]",
            skill_xp_per_tick: 64,
            spec: "goto2-5",
            is_unlocked: false,
        }),
    }
    
    locations["声律城战场"].activities = {
        "mining50kGem": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "偷偷用镐子挖出更大颗的宝石",
            skill_xp_per_tick: 100,
            is_unlocked: true,
            exp_scaling: true,
            scaling_id: "50K",
            exp_o:1.33,//每完成一次需要的时间指数提升
            gained_resources: {
                resources: [{name: "殿堂红宝石", ammount: [[1,1], [1,1]], chance: [1.0, 1.0]},{name: "殿堂绿宝石", ammount: [[1,1], [1,1]], chance: [0.01, 0.25]}], 
                time_period: [12, 2],
                skill_required: [10, 20],
                scales_with_skill: true,
            },
        }),
    }
    locations["极寒冰宫"].activities = {
        "miningIce": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "挖开冰块，拯救被困住的商人",
            skill_xp_per_tick: 200,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "冰块", ammount: [[1,1], [9,10]], chance: [0.96, 1.0]},{name: "万载冰髓锭", ammount: [[1,1], [1,1]], chance: [0.03, 0.3]},{name: "冰宫商人", ammount: [[1,1], [1,1]], chance: [0.01, 0.1]},], 
                time_period: [24, 1],
                skill_required: [40, 60],
                scales_with_skill: true,
            },
        }),
    }
    
    locations["时封水牢"].activities = {
        
        "AquaElement": new LocationActivity({
            activity_name: "AquaElement",
            infinite: true,
            starting_text: "感应时封水牢中充盈的水元素",
            skill_xp_per_tick: 1,
            is_unlocked: true,
        }),
    }
    
    locations["幻境核心·地宫"].activities = {
        "mining100MGem": new LocationActivity({
            activity_name: "mining",
            infinite: true,
            starting_text: "偷偷用镐子挖出……血杀剑？",
            skill_xp_per_tick: 1000,
            is_unlocked: true,
            exp_scaling: true,
            scaling_id: "100M",
            exp_o:1.8,//每完成一次需要的时间指数提升
            gained_resources: {
                resources: [{name: "血杀剑", ammount: [[1,1], [1,1]], chance: [1.0, 1.0]}], 
                time_period: [40, 2],
                skill_required: [50, 70],
                scales_with_skill: true,
            },
        }),
    }
    locations["幻境核心·结界湖"].activities = {
        "fishing2": new LocationActivity({
            activity_name: "fishing",
            infinite: true,
            starting_text: "在幻境·结界湖中垂钓(2D)",
            skill_xp_per_tick: 4,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "冰柱鱼", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]},{name: "血莲鱼", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]},{name: "冰柱鱼王", ammount: [[1,1], [1,1]], chance: [0.00000001, 0.00000001]}],
                time_period: [15, 3],
                skill_required: [15, 35],
                scales_with_skill: true,
            },
        }),
    }
    locations["狩猎大赛·城门战"].activities = {
        
        "Running": new LocationActivity({
            activity_name: "Running",
            infinite: true,
            starting_text: "在敌群中练习神行术[EXPx192]",
            skill_xp_per_tick: 192,
            is_unlocked: false,
        }),
    }
    locations["狩猎大赛·密林战"].activities = {
        
        "Swimming": new LocationActivity({
            activity_name: "Swimming",
            infinite: true,
            starting_text: "在密林的溪流中躲开追兵[EXPx192]",
            skill_xp_per_tick: 192,
            is_unlocked: false,
        }),
        "woodcuttingC1": new LocationActivity({
            activity_name: "woodcutting",
            infinite: true,
            starting_text: "砍伐密林的云霄一阶树妖",
            skill_xp_per_tick: 50,
            is_unlocked: true,
            gained_resources: {
                resources: [{name: "草木之芯", ammount: [[1,1], [2,5]], chance: [0.2, 1]},{name: "C1·能量核心", ammount: [[1,2], [7,16]], chance: [0.3, 1]},{name: "中等进化结晶碎片", ammount: [[1,1], [1,1]], chance: [0.01, 0.1]},],
                time_period: [20, 2],
                skill_required: [30, 60],
                scales_with_skill: true,
            },
        }),
    }

})();


    // ==========================================================
    // 把挑战区域挂到【演武楼】下，这样 UI 里才会出现
    // ==========================================================
    (function(){
        const arena_location = locations["演武楼"];
        if(!arena_location) return;

        const challenge_names = [
            "与周远航切磋 - I",
            "新生校内赛 - 32强",
            "新生校内赛 - 16强",
            "新生校内赛 - 8强",
            "新生校内赛 - 4强",
            "新生校内赛 - 决赛",
        ];

        for(const name of challenge_names) {
            const zone = locations[name];
            if(!zone) continue;
            if(arena_location.connected_locations.some(e => e.location === zone)) continue;
            arena_location.connected_locations.push({location: zone});
        }
    })();

// v0.3 黑水矿脉：必须创建真实的 Location/Combat_zone 对象。
// 不能仅在 main.js 中对不存在的 locations["黑水溪谷"] 执行解锁。
;(function(){
    locations["黑水溪谷"] = new Location({
        name:"黑水溪谷",
        description:"黑色溪水沿着山谷蜿蜒流下。水边有腐化水蜥出没，溪底沉积着可用于制符的黑水沉渣。",
        bgm:3, is_unlocked:false,
        connected_locations:[{location:locations["魔犀栖息地"],custom_text:"返回魔犀栖息地"}],
        dialogues:["黑水矿脉"]
    });
    locations["黑水溪谷 - 污染兽群"] = new Combat_zone({
        name:"黑水溪谷 - 污染兽群",
        description:"沿着黑水溪岸清理腐化水蜥，搜集黑水沉渣、黑铁原矿和魔化宝石。",
        enemy_count:6,enemies_list:["腐化水蜥"],enemy_group_size:[1,2],
        is_unlocked:false,rank:4900,bgm:3,
        parent_location:locations["黑水溪谷"],
        first_reward:{xp:150000},
        repeatable_reward:{flags:["blackwater_bank_cleared"],textlines:[{dialogue:"黑水矿脉",lines:["溪水"]}]}
    });
    locations["黑水溪谷"].connected_locations.push({
        location:locations["黑水溪谷 - 污染兽群"],custom_text:"清理溪岸"
    });
    locations["北境废弃矿场"] = new Location({
        name:"北境废弃矿场",
        description:"黑水上游的旧矿井，采矿傀儡在黑暗中游荡。矿道深处有一处异常的魔气源头。",
        bgm:3,is_unlocked:false,
        connected_locations:[{location:locations["黑水溪谷"],custom_text:"返回黑水溪谷"}],
        dialogues:["黑水矿脉"]
    });
    locations["黑水溪谷"].connected_locations.push({
        location:locations["北境废弃矿场"],custom_text:"沿溪谷进入废弃矿井"
    });
    locations["北境废弃矿场 - 旧矿井"] = new Combat_zone({
        name:"北境废弃矿场 - 旧矿井",
        description:"清理失控采矿傀儡，获取黑铁原矿。",
        enemy_count:6,enemies_list:["失控采矿傀儡"],enemy_group_size:[1,2],
        is_unlocked:false,rank:5100,bgm:3,
        parent_location:locations["北境废弃矿场"],
        first_reward:{xp:200000},
        repeatable_reward:{flags:["blackwater_mine_cleared"],textlines:[{dialogue:"黑水矿脉",lines:["核心"]}]}
    });
    locations["北境废弃矿场"].connected_locations.push({
        location:locations["北境废弃矿场 - 旧矿井"],custom_text:"清理旧矿道"
    });
    locations["矿脉核心"] = new Location({
        name:"矿脉核心",
        description:"矿井最深处的古代矿脉核心。蚀脉矿卫仍在守护已被魔气污染的法阵。",
        bgm:3,is_unlocked:false,
        connected_locations:[{location:locations["北境废弃矿场"],custom_text:"返回废弃矿井"}],
        dialogues:["黑水矿脉"]
    });
    locations["北境废弃矿场"].connected_locations.push({
        location:locations["矿脉核心"],custom_text:"深入矿脉核心"
    });
    locations["矿脉核心 - 蚀脉矿卫"] = new Challenge_zone({
        name:"矿脉核心 - 蚀脉矿卫",
        description:"蚀脉矿卫挡住了法阵，核心将在半血及四分之一血量时逐步异变。",
        enemy_count:1,enemies_list:["蚀脉矿卫"],enemy_group_size:[1,1],
        is_unlocked:false,is_challenge:true,rank:5400,bgm:3,
        parent_location:locations["矿脉核心"],
        first_reward:{xp:750000},
        repeatable_reward:{flags:["blackwater_guard_defeated"],textlines:[{dialogue:"黑水矿脉",lines:["法阵"]}]}
    });
    locations["矿脉核心"].connected_locations.push({
        location:locations["矿脉核心 - 蚀脉矿卫"],custom_text:"挑战蚀脉矿卫"
    });
    // 这里也建立静态连线：旧存档读入后只需补 is_unlocked。
    locations["魔犀栖息地"].connected_locations.push({
        location:locations["黑水溪谷"],custom_text:"沿黑水向北（黑水溪谷）"
    });
})();

// 旅途手记：北境新地点也可以查看下一步（对旧存档同样生效）。
[
    "地精火车站", "地精火车 - 车厢", "魔犀栖息地",
    "黑水溪谷", "北境废弃矿场", "矿脉核心"
].forEach(name => {
    const loc = locations[name];
    if(loc && Array.isArray(loc.dialogues) && !loc.dialogues.includes("旅途手记")){
        loc.dialogues.push("旅途手记");
    }
});


// 北境·血纹疑踪。入口一律 locked；只由矿洞法阵与上一段的剧情/清怪开放。
;(function(){
    locations["北境中转站"] = new Location({
        name:"北境中转站",description:"北境铁路的货运中转站。站台堆满了封存晶石的木箱，月台登记簿上的血色印记十分可疑。",
        bgm:3,is_unlocked:false,dialogues:["北境货运线索","旅途手记"],
        connected_locations:[
            {location:locations["地精火车站"],custom_text:"返回地精火车站"},
            {location:locations["魔犀栖息地"],custom_text:"返回魔犀栖息地"}
        ]
    });
    locations["地精火车站"].connected_locations.push({
        location:locations["北境中转站"],custom_text:"前往北境货运中转站"});
    locations["魔犀栖息地"].connected_locations.push({
        location:locations["北境中转站"],custom_text:"沿铁路调查血纹货运"});

    locations["血纹转运仓库"] = new Location({
        name:"血纹转运仓库",description:"废弃仓库的墙缝里透出腥红光泽，货箱上的封条刻着与矿卫法阵相同的纹路。",
        bgm:3,is_unlocked:false,dialogues:["血纹仓库调查","旅途手记"],
        connected_locations:[{location:locations["北境中转站"],custom_text:"回北境中转站"}]
    });
    locations["北境中转站"].connected_locations.push({
        location:locations["血纹转运仓库"],custom_text:"追踪货票前往废弃仓库"});
    locations["血纹转运仓库 - 邪教巡守"] = new Combat_zone({
        name:"血纹转运仓库 - 邪教巡守",description:"先清理仓库外围的巡守，避免调查账册时被发现。",
        enemy_count:5,enemies_list:["邪教巡守"],enemy_group_size:[1,2],rank:5550,bgm:3,
        is_unlocked:false,parent_location:locations["血纹转运仓库"],
        first_reward:{xp:220000},repeatable_reward:{flags:["bloodline_patrol_cleared"],
            textlines:[{dialogue:"血纹仓库调查",lines:["账册"]}]}
    });
    locations["血纹转运仓库"].connected_locations.push({
        location:locations["血纹转运仓库 - 邪教巡守"],custom_text:"清除外围巡守"});
    locations["血纹转运仓库 - 血纹傀儡"] = new Challenge_zone({
        name:"血纹转运仓库 - 血纹傀儡",description:"密封舱旁的最后一具看守傀儡，只有击败它才能打开暗门。",
        enemy_count:1,enemies_list:["血纹傀儡"],enemy_group_size:[1,1],rank:5650,bgm:3,
        is_unlocked:false,parent_location:locations["血纹转运仓库"],
        first_reward:{xp:350000},repeatable_reward:{flags:["bloodline_ward_cleared"],
            textlines:[{dialogue:"血纹仓库调查",lines:["暗门"]}]}
    });
    locations["血纹转运仓库"].connected_locations.push({
        location:locations["血纹转运仓库 - 血纹傀儡"],custom_text:"击败密封舱守卫"});

    locations["血纹实验所"] = new Location({
        name:"血纹实验所",description:"矿井深处的人造实验所。容器中的魔气尚未散去，桌上的研究残页揭示了更大的阴谋。",
        bgm:3,is_unlocked:false,dialogues:["血纹实验记录","旅途手记"],
        connected_locations:[{location:locations["血纹转运仓库"],custom_text:"乘货梯返回仓库"}]
    });
    locations["血纹转运仓库"].connected_locations.push({
        location:locations["血纹实验所"],custom_text:"进入仓库下方实验所"});
    locations["血纹实验所 - 外层封锁"] = new Combat_zone({
        name:"血纹实验所 - 外层封锁",description:"解除外层警戒，清理血纹傀儡与尚未恢复神智的污染实验体。",
        enemy_count:6,enemies_list:["血纹傀儡","污染实验体"],enemy_group_size:[1,2],rank:5750,bgm:3,
        is_unlocked:false,parent_location:locations["血纹实验所"],
        first_reward:{xp:450000},repeatable_reward:{flags:["bloodline_lab_cleared"],
            textlines:[{dialogue:"血纹实验记录",lines:["残页"]}]}
    });
    locations["血纹实验所"].connected_locations.push({
        location:locations["血纹实验所 - 外层封锁"],custom_text:"清理实验所外围"});
    locations["血纹实验所 - 维萨尔"] = new Challenge_zone({
        name:"血纹实验所 - 维萨尔",description:"北境污染实验负责人。血纹护体、重伤侵蚀与濒死反扑会依生命阈值依次生效。",
        enemy_count:1,enemies_list:["血纹术师·维萨尔"],enemy_group_size:[1,1],rank:5900,bgm:3,
        is_unlocked:false,parent_location:locations["血纹实验所"],
        first_reward:{xp:1450000},repeatable_reward:{flags:["bloodline_boss_defeated"],
            textlines:[{dialogue:"血纹实验记录",lines:["结案"]}]}
    });
    locations["血纹实验所"].connected_locations.push({
        location:locations["血纹实验所 - 维萨尔"],custom_text:"挑战血纹术师·维萨尔"});
})();

//add actions


// v0.13.0 归途暗影：封存证据后从主城调查归途驿道，未会审前不可进入。
;(function(){
    locations["归途旧驿道"] = new Location({
        name:"归途旧驿道",is_unlocked:false,bgm:3,
        description:"主城外一条久无人走的北上驿道。车辙折向林影，路边的旧驿牌上还留着被刮掉的徽记。",
        dialogues:["归途旧驿道调查","旅途手记"],
        connected_locations:[
            {location:locations["主城"],custom_text:"返回主城"},
            {location:locations["城外墓园"],custom_text:"前往城外墓园"},
            {location:locations["空间锚点"],custom_text:"查看空间锚点地图"}
        ]
    });
    locations["主城"].connected_locations.push({location:locations["归途旧驿道"],custom_text:"前往归途旧驿道调查"});
    locations["城外墓园"].connected_locations.push({location:locations["归途旧驿道"],custom_text:"从墓园旁的小路前往旧驿道"});
    locations["归途旧驿道 - 影行密使"] = new Challenge_zone({
        name:"归途旧驿道 - 影行密使",is_unlocked:false,is_challenge:true,
        description:"受命截断证据交接的暗影密使。击败之后才有机会调查他携带的无落款密函。",
        enemy_count:1,enemies_list:["影行密使"],enemy_group_size:[1,1],rank:6120,bgm:3,
        parent_location:locations["归途旧驿道"],first_reward:{xp:1600000},
        repeatable_reward:{flags:["return_shadow_messenger_defeated"],textlines:[{dialogue:"归途旧驿道调查",lines:["密函取回"]}]}
    });
    locations["归途旧驿道"].connected_locations.push({location:locations["归途旧驿道 - 影行密使"],custom_text:"截住影行密使"});
    // 玩家可从常用 NPC 地点找到本篇剧情，但所有线索都有独立 flag 阶段锁。
    for(const [name,dialogue] of [
        ["战斗学院","归途暗影·学院"],["丹盟","归途暗影·丹盟"],["主城","归途暗影·精灵商会"]
    ]){
        const loc=locations[name];
        if(loc && !loc.dialogues.includes(dialogue)) loc.dialogues.push(dialogue);
    }
})();

// v0.14.0 古代观星台 / 失落回廊：每一个常规战斗波次明确由 1～3 只怪构成。
// 用 enemy_groups_list 避免旧 enemy_group_size [1,3] 取不到最大值的上限排他问题。
;(function(){
    locations["古代观星台"] = new Location({
        name:"古代观星台",is_unlocked:false,bgm:3,
        description:"北境群山间倾斜的古代观测台。半倒的星盘与碎裂刻度仍面向日蚀发生的方向。",
        dialogues:["观星台调查","旅途手记"],
        connected_locations:[
            {location:locations["归途旧驿道"],custom_text:"返回归途旧驿道"},
            {location:locations["空间锚点"],custom_text:"打开空间锚点地图"}
        ]
    });
    locations["归途旧驿道"].connected_locations.push({location:locations["古代观星台"],custom_text:"沿观测编号前往古代观星台"});

    const createArea = ({name,hub,description,enemy_count,groups,rank,xp,replay,flag,label}) => {
        const zone = new Combat_zone({name,description,is_unlocked:false,rank,bgm:3,
            enemy_count,enemy_groups_list:groups,enemy_group_size:[1,3],
            parent_location:locations[hub],first_reward:{xp},
            repeatable_reward:{flags:[flag],xp:replay}
        });
        locations[name] = zone;
        locations[hub].connected_locations.push({location:zone,custom_text:label});
    };
    createArea({name:"古代观星台 - 断阶哨道",hub:"古代观星台",
        description:"台外风蚀的石阶。巡卫以节拍反制高速出手，掉落星砂碎屑与观星星痕；原料可熔炼观星精材。",
        enemy_count:4,rank:6250,xp:280000,replay:55000,flag:"observatory_front_cleared",label:"清理断阶哨道（1～2敌）",
        groups:[["观星残兵"],["观星残兵","观星残兵"]]
    });
    createArea({name:"古代观星台 - 破碎观测室",hub:"古代观星台",
        description:"坍塌的观测室。刻尺机偶掉落观测铜片和更完整的观星星痕，可和残兵组成三人小队。",
        enemy_count:5,rank:6370,xp:460000,replay:85000,flag:"observatory_chamber_cleared",label:"搜查破碎观测室（1～3敌）",
        groups:[["破损测星偶"],["破损测星偶","观星残兵"],["破损测星偶","观星残兵","观星残兵"]]
    });
    createArea({name:"古代观星台 - 星盘内环",hub:"古代观星台",
        description:"镜面窥者首次出现，以镜返克制暴击；可刷星盘齿片和高概率观星星痕。双怪、三怪混编居多。",
        enemy_count:6,rank:6480,xp:680000,replay:125000,flag:"observatory_inner_cleared",label:"突破星盘内环（2～3敌）",
        groups:[["镜面窥者","破损测星偶"],["镜面窥者","镜面窥者","观星残兵"],["镜面窥者","破损测星偶","破损测星偶"]]
    });

    locations["失落回廊"] = new Location({
        name:"失落回廊",is_unlocked:false,bgm:3,
        description:"观星台投影指向的地下镜廊。石壁上铭刻着过往访客的生命状态，远处没有任何自然光。",
        dialogues:["失落回廊调查","旅途手记"],
        connected_locations:[
            {location:locations["古代观星台"],custom_text:"返回古代观星台"},
            {location:locations["空间锚点"],custom_text:"打开空间锚点地图"}
        ]
    });
    locations["古代观星台"].connected_locations.push({location:locations["失落回廊"],custom_text:"沿地底星盘投影进入失落回廊"});
    createArea({name:"失落回廊 - 入口残阵",hub:"失落回廊",
        description:"地下残阵与巡逻机偶的第一道门。可刷残阵符板及回廊镜痕，残兵和镜影会加入战斗。",
        enemy_count:5,rank:6550,xp:760000,replay:145000,flag:"observatory_corridor_front_cleared",label:"清理入口残阵（1～2敌）",
        groups:[["回廊巡阵偶"],["观星残兵","回廊巡阵偶"],["回廊巡阵偶","镜面窥者"]]
    });
    createArea({name:"失落回廊 - 折光镜廊",hub:"失落回廊",
        description:"折光术傀带重伤效果，与巡阵机偶组成阵列。可刷折光棱晶及较高概率的回廊镜痕。",
        enemy_count:6,rank:6670,xp:960000,replay:195000,flag:"observatory_corridor_mirror_cleared",label:"穿越折光镜廊（1～3敌）",
        groups:[["折光术傀"],["折光术傀","镜面窥者"],["折光术傀","回廊巡阵偶","镜面窥者"]]
    });
    createArea({name:"失落回廊 - 门前庭",hub:"失落回廊",
        description:"执钥者带短时禁疗，术傀施加重伤；可刷门庭铭片和高概率回廊镜痕。集中火力破阵更重要。",
        enemy_count:7,rank:6810,xp:1250000,replay:260000,flag:"observatory_corridor_court_cleared",label:"清理门前庭（2～3敌）",
        groups:[["门庭执钥者","回廊巡阵偶"],["门庭执钥者","折光术傀"],["门庭执钥者","折光术傀","回廊巡阵偶"]]
    });
    locations["无光之门 - 守门者"] = new Challenge_zone({
        name:"无光之门 - 守门者",is_unlocked:false,
        description:"星阙施展【适应·星核耗散】：每5行动防御下降10%并召唤余响护卫（至多4次）。击败后取得权限残印。",
        enemy_count:1,enemy_groups_list:[["无光门守护者·星阙","回廊巡阵偶"]],
        parent_location:locations["失落回廊"],first_reward:{xp:2150000},
        repeatable_reward:{flags:["observatory_guardian_defeated"],
            textlines:[{dialogue:"失落回廊调查",lines:["权限残印"]}]}
    });
    // Challenge_zone 的构造函数没有透传 rank，单独设置以供楼层手册使用。
    locations["无光之门 - 守门者"].rank = 6950;
    locations["失落回廊"].connected_locations.push({location:locations["无光之门 - 守门者"],custom_text:"挑战星阙（适应·核能耗散）"});
    if(!locations["战斗学院"].dialogues.includes("观星篇·学院"))
        locations["战斗学院"].dialogues.push("观星篇·学院");
})();


// v0.15.0 无光回声：六张多怪重复战斗图，每图有独立掉落和制作部件。
;(function(){
    const makeHub=(name,description,parent,talk)=>{
        const loc=new Location({name,description,is_unlocked:false,bgm:3,
            dialogues:[talk,"旅途手记"],connected_locations:[
                {location:locations[parent],custom_text:`返回【${parent}】`},
                {location:locations["空间锚点"],custom_text:"打开空间锚点地图"}
            ]});
        locations[name]=loc;
        locations[parent].connected_locations.push({location:loc,custom_text:`前往【${name}】`});
    };
    const makeArea=(name,hub,description,count,groups,rank,first,replay,flag)=>{
        const zone=new Combat_zone({name,description,rank,is_unlocked:false,bgm:3,
            enemy_count:count,enemy_groups_list:groups,enemy_group_size:[1,3],
            parent_location:locations[hub],first_reward:{xp:first},repeatable_reward:{xp:replay,flags:[flag]}});
        locations[name]=zone;
        locations[hub].connected_locations.push({location:zone,custom_text:`清理【${name.split(" - ")[1]}】（1～3敌）`});
    };
    makeHub("沉星接驳道","星阙背后封闭已久的接驳道，古代档案曾沿此轨道转移。","失落回廊","沉星接驳道调查");
    makeArea("沉星接驳道 - 残轨哨区","沉星接驳道",
        "回声巡卫以节拍反制高攻速玩家。掉落【残轨铁屑】，可熔炼头部回声内甲坯材。",4,
        [["回声巡卫"],["回声巡卫","回声巡卫"]],7050,860000,175000,"echo_front_cleared");
    makeArea("沉星接驳道 - 旧式转运站","沉星接驳道",
        "信标铜轨的破损机偶会与巡卫联合防线。掉落【逆光导线】，可制作胸部回声内甲。",5,
        [["逆光校准偶"],["逆光校准偶","回声巡卫"],["逆光校准偶","回声巡卫","回声巡卫"]],7190,1100000,215000,"echo_station_cleared");
    makeHub("封存档案廊","失名访客的档卡被成排封入岩壁，灰色墨纹仍然移动。","沉星接驳道","封存档案廊调查");
    makeArea("封存档案廊 - 失名书架","封存档案廊",
        "失名抄录体使用镜返反制暴击，可取得【失名纸片】并锻造回声头盔。",5,
        [["失名抄录体"],["失名抄录体","回声巡卫"],["失名抄录体","逆光校准偶","回声巡卫"]],7340,1290000,265000,"echo_shelf_cleared");
    makeArea("封存档案廊 - 校验中枢","封存档案廊",
        "封存机偶携带硬甲与重伤，混编队伍需优先处理恢复压制。掉落【封存墨晶】，用于制作回声胸甲。",6,
        [["封存执笔机"],["封存执笔机","失名抄录体"],["封存执笔机","逆光校准偶","失名抄录体"]],7490,1500000,310000,"echo_central_cleared");
    makeHub("内侧核验庭","位于无光档案区的最深处，负责将异常访问记录重新归档。","封存档案廊","内侧核验庭调查");
    makeArea("内侧核验庭 - 镜检前厅","内侧核验庭",
        "镜检守卫带重伤，核验铜牌可熔炼腿部回声外甲坯。",6,
        [["镜检守卫"],["镜检守卫","失名抄录体"],["镜检守卫","封存执笔机","失名抄录体"]],7650,1740000,350000,"echo_mirror_cleared");
    makeArea("内侧核验庭 - 执行阵列","内侧核验庭",
        "归档执钥官带临时禁疗，第三张重复战斗区会出现三人混编。掉落归档铭片，可锻造回声战靴。",7,
        [["归档执钥官"],["归档执钥官","镜检守卫"],["归档执钥官","镜检守卫","封存执笔机"]],7820,1900000,420000,"echo_array_cleared");
    const boss=new Challenge_zone({name:"无光回声 - 权限归档者",is_unlocked:false,
        description:"归档者零号会生成可攻击记录核心；第一阶段护体，第二阶段依据玩家输出风格进行纠错，第三阶段弃守猛攻并施加重伤。",
        enemy_count:1,enemy_groups_list:[["权限归档者·零号","归档记录核"]],
        parent_location:locations["内侧核验庭"],first_reward:{xp:2700000},
        repeatable_reward:{flags:["echo_boss_defeated"],
            textlines:[{dialogue:"内侧核验庭调查",lines:["访客残页"]}]}});
    boss.rank=7970;locations[boss.name]=boss;
    locations["内侧核验庭"].connected_locations.push({location:boss,custom_text:"挑战【权限归档者·零号】"});
    for(const [where,talk] of [["战斗学院","无光回声·学院"],
        ["丹盟","无光回声·丹盟"],["主城","无光回声·精灵商会"]]){
        if(!locations[where].dialogues.includes(talk))locations[where].dialogues.push(talk);
    }
})();


// 北境篇《失名回执》：两张循序图 + 一张汇总材料的混编战斗图/区域。
;(function(){
    const hub=(name,description,parent,talk)=>{
        const loc=new Location({name,description,is_unlocked:false,bgm:3,
            dialogues:[talk,"旅途手记"],connected_locations:[
                {location:locations[parent],custom_text:`返回【${parent}】`},
                {location:locations["空间锚点"],custom_text:"查看空间锚点大地图"}]});
        locations[name]=loc;
        locations[parent].connected_locations.push({location:loc,custom_text:`沿线索前往【${name}】`});
    };
    const area=(name,parent,description,count,groups,rank,first,replay,flag,mixed=false)=>{
        const zone=new Combat_zone({name,description,is_unlocked:false,bgm:3,rank,
            enemy_count:count,enemy_groups_list:groups,enemy_group_size:[1,mixed?5:3],
            parent_location:locations[parent],first_reward:{xp:first},
            repeatable_reward:{xp:replay,flags:[flag]}});
        locations[name]=zone;
        locations[parent].connected_locations.push({location:zone,custom_text:`${mixed?"材料混战":"清理"}【${name.split(" - ")[1]}】`});
    };
    hub("失名驿路","一条自古代档案廊延伸的旧驿路，残破的路标与卷宗散落在废弃轨道旁。","内侧核验庭","失名驿路调查");
    area("失名驿路 - 荒废驿站","失名驿路","封简守卫会发动先攻，掉落【驿路旧纸】。",4,
        [["驿站封简兵"],["驿站封简兵","驿站封简兵"]],8040,1150000,230000,"lost_road_front_cleared");
    area("失名驿路 - 断封运输道","失名驿路","押签偶拥有硬甲与衰弱特技，掉落【锁扣铜片】。",5,
        [["断封押签偶"],["断封押签偶","驿站封简兵"],["断封押签偶","驿站封简兵","驿站封简兵"]],8130,1390000,270000,"lost_road_second_cleared");
    area("失名驿路 - 驿路混合巡检","失名驿路","区域材料混合图：两类驿路守卫同场，每波2～4只；可同时获得驿路旧纸与锁扣铜片。",8,
        [["驿站封简兵","断封押签偶"],["断封押签偶","驿站封简兵","驿站封简兵"],
         ["断封押签偶","断封押签偶","驿站封简兵","驿站封简兵"]],8180,1650000,380000,"lost_road_mix_cleared",true);
    hub("封名书库","失名卷宗的封存所。层层书架之间，自动刻印机关仍在运转。","失名驿路","封名书库调查");
    area("封名书库 - 落灰书架","封名书库","失名书页偶以回风发动两段攻击；可获得【失名墨页】。",5,
        [["失名书页偶"],["失名书页偶","驿站封简兵"],["失名书页偶","失名书页偶"]],8260,1580000,330000,"lost_book_front_cleared");
    area("封名书库 - 封卷印厅","封名书库","封卷刻印卫可施加重伤；掉落【封卷印芯】。",6,
        [["封卷刻印卫"],["封卷刻印卫","失名书页偶"],["封卷刻印卫","失名书页偶","失名书页偶"]],8350,1790000,390000,"lost_book_second_cleared");
    area("封名书库 - 书库混合守卫","封名书库","本区混合刷取失名墨页与封卷印芯，每波2～4只怪，适合群攻姿态。",9,
        [["失名书页偶","封卷刻印卫"],["失名书页偶","失名书页偶","封卷刻印卫"],
         ["失名书页偶","封卷刻印卫","封卷刻印卫","失名书页偶"]],8390,2100000,470000,"lost_book_mix_cleared",true);
    hub("清除设施","失名档案最终被送往的自动化销档工厂，仍有外部命令在更新删除列表。","封名书库","清除设施调查");
    area("清除设施 - 回收通道","清除设施","回收转录机以魔攻攻击，掉落【回收印砂】。",6,
        [["回收转录机"],["回收转录机","失名书页偶"],["回收转录机","回收转录机","封卷刻印卫"]],8460,2050000,450000,"lost_facility_front_cleared");
    area("清除设施 - 核心禁区","清除设施","清除执令偶使用镜返与周期冲锋，掉落【执令残片】。",7,
        [["清除执令偶"],["清除执令偶","回收转录机"],["清除执令偶","回收转录机","封卷刻印卫"]],8570,2300000,510000,"lost_facility_second_cleared");
    area("清除设施 - 全域归档混战","清除设施","本区两种材料可同时刷取；3～5怪同波，后段适合装备成型后的群攻挑战。",10,
        [["回收转录机","清除执令偶","回收转录机"],
         ["回收转录机","清除执令偶","清除执令偶","回收转录机"],
         ["清除执令偶","清除执令偶","回收转录机","回收转录机","封卷刻印卫"]],8640,2950000,650000,"lost_facility_mix_cleared",true);
    const boss=new Challenge_zone({name:"失名回执 - 封名执行官",is_unlocked:false,
        description:"99号特技【失名裁定】：超负荷处理卷宗时自损生命并叠加易伤，越往后输出越高但更容易击败。",
        enemy_count:1,enemy_groups_list:[["封名执行官·墨衡"]],parent_location:locations["清除设施"],
        first_reward:{xp:3650000},repeatable_reward:{flags:["lost_boss_defeated"],
            textlines:[{dialogue:"清除设施调查",lines:["原令拓本"]}]}});
    boss.rank=8790;locations[boss.name]=boss;
    locations["清除设施"].connected_locations.push({location:boss,custom_text:"挑战【封名执行官·墨衡】"});
    for(const [where,talk] of [["战斗学院","失名回执·学院"],
        ["丹盟","失名回执·丹盟"],["主城","失名回执·精灵商会"]]){
        if(locations[where]&&!locations[where].dialogues.includes(talk)) locations[where].dialogues.push(talk);
    }
})();

// v0.14.4 地图整理：弃用原型遗留章节及其战斗子图。
// 不能仅在空间锚点隐藏，否则旧存档仍能通过连接入口或传送保留这些地点。
const RETIRED_LOCATION_ROOTS = new Set([
    "飞云阁", "纯白冰原", "极寒冰城", "极寒冰宫", "时封水牢",
    "水牢洞府", "水牢深处", "水牢走廊", "传承幻境",
    "纳家宝库", "狩猎大赛·城门战", "狩猎大赛·密林战",
    "狩猎大赛·补给点", "狩猎大赛·古墓战", "毬毬山谷",
    "山谷秘境", "Town outskirts", "Slums", "Town farms"
]);
const RETIRED_LOCATION_PREFIXES = [
    "纯白冰原 -", "极寒冰宫 -", "时封水牢 -", "传承幻境 -",
    "幻境核心", "纳家宝库 -", "狩猎大赛·", "城门战 -",
    "密林战 -", "古墓战 -", "毬毬山谷 -"
];
const RETIRED_LOCATION_CHILDREN = new Set([
    "Fight off the assailant", "Sparring with the village guard (heavy)",
    "Sparring with the village guard (quick)", "Suspicious wall"
]);
function is_retired_location_name(name) {
    return typeof name === "string" && (
        RETIRED_LOCATION_ROOTS.has(name) || RETIRED_LOCATION_CHILDREN.has(name) ||
        RETIRED_LOCATION_PREFIXES.some(prefix => name.startsWith(prefix))
    );
}
;(function removeLegacyLocationRegistry() {
    const removed = [];
    for (const name of Object.keys(locations)) {
        if (!is_retired_location_name(name)) continue;
        delete locations[name];
        removed.push(name);
    }
    // 原型地点被注销后，连到它们的旧入口也必须移除。
    for (const place of Object.values(locations)) {
        if (!Array.isArray(place.connected_locations)) continue;
        place.connected_locations = place.connected_locations.filter(link => {
            const destination = link?.location;
            return !!destination && locations[destination.name] === destination;
        });
    }
    if (removed.length) console.info(`[地图整理] 已注销 ${removed.length} 个旧地点/战斗子图。`);
})();

export {locations, location_types, get_location_type_penalty, is_retired_location_name};
