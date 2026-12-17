"use strict";
import { character } from "./character.js";
const dialogues = {};


// ★ 魔力抵消器升级链 —— 加新等级只需在这里加一条
const ma_off_chain = {
    "魔力抵消器": {
        next: "魔力抵消器·壹",
        cost: { "岩心": 1, "晶石碎片": 10, "铁矿石": 20 },
        description: "岩心 ×1 + 晶石碎片 ×10 + 铁矿石 ×20",
    },
    "魔力抵消器·壹": {
        next: "魔力抵消器·贰",
        cost: { "沼泽之心": 1, "沼泽蔓藤": 20, "毒腺草": 10, "荒古莲": 1 },
        description: "沼泽之心 ×1 + 沼泽蔓藤 ×20 + 毒腺草 ×10 + 荒古莲 ×1",
    },
    "魔力抵消器·贰": {
        next: "魔力抵消器·叁",
        cost: {"失名墨页":6,"封卷印芯":4},
        description:"失名墨页×6＋封卷印芯×4",
    },
    "魔力抵消器·叁": {
        next: "魔力抵消器·肆",
        cost: {"回收印砂":8,"执令残片":5,"封卷印芯":3},
        description:"回收印砂×8＋执令残片×5＋封卷印芯×3",
    },
	/* 后续扩展：
	"魔力抵消器·贰": {
		next: "魔力抵消器·叁",
		cost: { "C1·能量核心": 100, "力场发生器": 10 },
		description: "C1·能量核心 ×100 + 力场发生器 ×10",
	},
	"魔力抵消器·叁": { next: null, cost: {} },	
	*/
};

class Dialogue {
    constructor({ name, 
                  starting_text = ` ${name} `, 
                  ending_text = `返回`, 
                  is_unlocked = true, 
                  is_finished = false, 
                  textlines = {}, 
                  location_name,
    }) 
    {
        this.name = name; //displayed name, e.g. "Village elder"
        this.starting_text = starting_text;
        this.ending_text = ending_text; //text shown on option to finish talking
        this.is_unlocked = is_unlocked;
        this.is_finished = is_finished; //separate bool to remove dialogue option if it's finished
        this.textlines = textlines; //all the lines in dialogue

        this.location_name = location_name; //this is purely informative and wrong value shouldn't cause any actual issues
    }
}

class Textline {
    constructor({name,
                 text,
                 getText,
                 is_unlocked = true,
                 is_finished = false,
                 unlocks = {textlines: [],
                            locations: [],
                            dialogues: [],
                            traders: [],
                            stances: [],
                            flags: [],
                            items: [],
                            spec: [],
                            },
                locks_lines = {},
                otherUnlocks,
                required_flags,
            }) 
    {
        this.name = name; // displayed option to click, don't make it too long
        this.text = text; // what's shown after clicking
        this.getText = getText || function(){return this.text;};
        this.otherUnlocks = otherUnlocks || function(){return;};
        this.is_unlocked = is_unlocked;
        this.is_finished = is_finished;
        this.unlocks = unlocks || {};
        //this.spec = spec;
        
        this.unlocks.textlines = unlocks.textlines || [];
        this.unlocks.locations = unlocks.locations || [];
        this.unlocks.dialogues = unlocks.dialogues || [];
        this.unlocks.traders = unlocks.traders || [];
        this.unlocks.stances = unlocks.stances || [];
        this.unlocks.flags = unlocks.flags || [];
        this.unlocks.items = unlocks.items || []; //not so much unlocks as simply items that player will receive
        
        this.required_flags = required_flags;

        this.locks_lines = locks_lines;
        //related text lines that get locked; might be itself, might be some previous line 
        //e.g. line finishing quest would also lock line like "remind me what I was supposed to do"
        //should be alright if it's limited only to lines in same Dialogue
        //just make sure there won't be Dialogues with ALL lines unavailable
    }
}

(function(){
    dialogues["village elder"] = new Dialogue({
        name: "village elder",
        textlines: {
            "hello": new Textline({
                name: "Hello?",
                text: "Hello. Glad to see you got better",
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["what happened", "where am i", "dont remember", "about"]}],
                },
                locks_lines: ["hello"],
            }),
            "what happened": new Textline({
                name: "My head hurts.. What happened?",
                text: `Some of our people found you unconscious in the forest, wounded and with nothing but pants and an old sword, so they brought you to our village. `
                + `It would seem you were on your way to a nearby town when someone attacked you and hit you really hard in the head.`,
                is_unlocked: false,
                locks_lines: ["what happened", "where am i", "dont remember"],
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["ask to leave 1"]}],
                },
            }),
            "where am i": new Textline({
                name: "Where am I?",
                text: `Some of our people found you unconscious in the forest, wounded and with nothing but pants and an old sword, so they brought you to our village. `
                + `It would seem you were on your way to a nearby town when someone attacked you and hit you really hard in the head.`,
                is_unlocked: false,
                locks_lines: ["what happened", "where am i", "dont remember"],
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["ask to leave 1"]}],
                },
            }),
            "dont remember": new Textline({
                name: "I don't remember how I got here, what happened?",
                text: `Some of our people found you unconscious in the forest, wounded and with nothing but pants and an old sword, so they brought you to our village. `
                + `It would seem you were on your way to a nearby town when someone attacked you and hit you really hard in the head.`,
                is_unlocked: false,
                locks_lines: ["what happened", "where am i", "dont remember"],
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["ask to leave 1"]}],
                },
            }),
            "about": new Textline({
                name: "Who are you?",
                text: "I'm the unofficial leader of this village. If you have any questions, come to me",
                is_unlocked: false,
                locks_lines: ["about"]
            }),
            "ask to leave 1": new Textline({
                name: "Great... Thank you for help, but I think I should go there then. Maybe it will help me remember more.",
                text: "Nearby lands are dangerous and you are still too weak to leave. Do you plan on getting ambushed again?",
                is_unlocked: false,
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["need to"]}],
                },
                locks_lines: ["ask to leave 1"],
            }),
            "need to": new Textline({
                name: "But I want to leave",
                text: `You first need to recover, to get some rest and maybe also training, as you seem rather frail... Well, you know what? Killing a few wolf rats could be a good exercise. `
                        +`You could help us clear some field of them, how about that?`,
                is_unlocked: false,
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["rats", "ask to leave 2", "equipment"]}],
                    locations: ["Infested field"],
                    activities: [{location:"Village", activity:"weightlifting"}],
                },
                locks_lines: ["need to"],
            }),
            "equipment": new Textline({
                name: "Is there any way I could get a weapon and proper clothes?",
                text: `We don't have anything to spare, but you can talk with our trader. He should be somewhere nearby. `
                        +`If you need money, try selling him some rat remains. Fangs, tails or pelts, he will buy them all. I have no idea what he does with this stuff...`,
                is_unlocked: false,
                locks_lines: ["equipment"],
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["money"]}],
                    traders: ["village trader"]
                }
            }),
            "money": new Textline({
                name: "Are there other ways to make money?",
                text: "You could help us with some fieldwork. I'm afraid it won't pay too well.",
                is_unlocked: false,
                locks_lines: ["money"],
                unlocks: {
                    activities: [{location: "Village", activity: "fieldwork"}],
                }
            }),
            "ask to leave 2": new Textline({
                name: "Can I leave the village?",
                text: "We talked about this, you are still too weak",
                is_unlocked: false,
            }),
            "rats": new Textline({
                name: "Are wolf rats a big issue?",
                text: `Oh yes, quite a big one. Not literally, no, though they are much larger than normal rats... `
                        +`They are a nasty vermin that's really hard to get rid of. And with their numbers they can be seriously life-threatening. `
                        +`Only in a group though, single wolf rat is not much of a threat`,
                is_unlocked: false,
            }),
            "cleared field": new Textline({ //will be unlocked on clearing infested field combat_zone
                name: "I cleared the field, just as you asked me to",
                text: `You did? That's good. How about a stronger target? Nearby cave is just full of this vermin. `
                        +`Before that, maybe get some sleep? Some folks prepared that shack over there for you. It's clean, it's dry, and it will give you some privacy. `
                        +`Oh, and before I forget, our old craftsman wanted to talk to you.`,
                is_unlocked: false,
                unlocks: {
                    locations: ["Nearby cave", "Infested field", "Shack"],
                    textlines: [{dialogue: "village elder", lines: ["ask to leave 3"]}],
                    dialogues: ["old craftsman"],
                },
                locks_lines: ["ask to leave 2", "cleared field"],
            }),
            "ask to leave 3": new Textline({
                name: "Can I leave the village?",
                text: "You still need to get stronger.",
                unlocks: {
                    locations: ["Nearby cave", "Infested field"],
                    dialogues: ["old craftsman"],
                },
                is_unlocked: false,
            }),
            "cleared cave": new Textline({
                name: "I cleared the cave. Most of it, at least",
                text: `Then I can't call you "too weak" anymore, can I? You are free to leave whenever you want, but still, be careful. You might also want to ask the guard for some tips about the outside. He used to be an adventurer.`,
                is_unlocked: false,
                unlocks: {
                    textlines: [{dialogue: "village elder", lines: ["ask to leave 4"]}],
                    locations: ["Forest road", "Infested field", "Nearby cave"],
                    dialogues: ["village guard"],
                },
                locks_lines: ["ask to leave 3", "rats", "cleared cave"],
            }),
            "ask to leave 4": new Textline({
                name: "Can I leave the village?",
                text: "You are strong enough, you can leave and come whenever you want.",
                is_unlocked: false,
                unlocks: {
                    locations: ["Forest road", "Infested field", "Nearby cave"],
                    dialogues: ["village guard", "old craftsman"],
                },
            }),
            "new tunnel": new Textline({
                name: "I found an even deeper tunnel in the cave",
                text: "The what?... I have a bad feeling about this, you better avoid it until you get better equipment. Don't forget to bring a good shield too.",
                is_unlocked: false,
                locks_lines: ["new tunnel"],
            }),
        }
    });

    dialogues["old craftsman"] = new Dialogue({
        name: "old craftsman",
        is_unlocked: false,
        textlines: {
            "hello": new Textline({
                name: "Hello, I heard you wanted to talk to me?",
                text: "Ahh, good to see you traveler. I just thought of a little something that could be of help for someone like you. See, young people this days "+
                "don't care about the good old art of crafting and prefer to buy everything from the store, but I have a feeling that you just might be different. "+
                "Would you like a quick lesson?",
                unlocks: {
                    textlines: [{dialogue: "old craftsman", lines: ["learn", "leave"]}],
                },
                locks_lines: ["hello"],
            }),
            "learn": new Textline({
                name: "Sure, I'm in no hurry.",
                text: "Ahh, that's great. Well then... \n*[Old man spends some time explaining all the important basics of crafting and providing you with tips]*\n"+
                "Ahh, and before I forget, here, take these. They will be helpful for gathering necessary materials.",
                unlocks: {
                    textlines: [{dialogue: "old craftsman", lines: ["remind1", "remind2", "remind3"]}],
                    items: ["Old pickaxe" ,"Old axe", "Old sickle"],
                    flags: ["is_gathering_unlocked", "is_crafting_unlocked"],
                },
                locks_lines: ["learn","leave"],
                is_unlocked: false,
            }),
            "leave": new Textline({
                name: "I'm not interested.",
                text: "Ahh, I see. Maybe some other time then, when you change your mind, hmm?",
                is_unlocked: false,
            }),
            
            "remind1": new Textline({
                name: "Could you remind me how to create equipment for myself?",
                text: "Ahh, of course. Unless you are talking about something simple like basic clothing, then you will first need to create components that can then be assembled together. "+
                "For weapons, you generally need a part that you use to hit an enemy and a part that you hold in your hand. For armor, you will need some actual armor and then something softer to wear underneath, "+
                "which would mostly mean some clothes.",
                is_unlocked: false,
            }),
            "remind2": new Textline({
                name: "Could you remind me how to improve my creations?",
                text: "Ahh, that's simple, you just need more experience. This alone will be a great boon to your efforts. For equipment, you might also want to start with better components. "+
                "After all, even with the most perfect assembling you can't turn a bent blade into a legendary sword.",
                is_unlocked: false,
            }),
            "remind3": new Textline({
                name: "Could you remind me how to get crafting materials?",
                text: "Ahh, there's multiple ways of that. You can gain them from fallen foes, you can gather them around, or you can even buy them if you have some spare coin.",
                is_unlocked: false,
            }),
        }
    });

    dialogues["village guard"] = new Dialogue({
        name: "village guard",
        is_unlocked: false,
        textlines: {
            "hello": new Textline({
                name: "Hello?",
                text: "Hello. I see you are finally leaving, huh?",
                unlocks: {
                    textlines: [{dialogue: "village guard", lines: ["tips", "job"]}],
                },
                locks_lines: ["hello"],
            }),
            "job": new Textline({
                name: "Do you maybe have any jobs for me?",
                is_unlocked: false,
                text: "You are somewhat combat capable now, so how about you help me and the boys on patrolling? Not much happens, but it pays better than working on fields",
                unlocks: {
                    activities: [{location:"Village", activity:"patrolling"}],
                },
                locks_lines: ["job"],
            }),
            "tips": new Textline({
                name: "Can you give me any tips for the journey?",
                is_unlocked: false,
                text: `First and foremost, don't rush. It's fine to spend some more time here, to better prepare yourself. `
                +`There's a lot of dangerous animals out there, much stronger than those damn rats, and in worst case you might even run into some bandits. `
                +`If you see something that is too dangerous to fight, try to run away.`,
                unlocks: {
                    textlines: [{dialogue: "village guard", lines: ["teach"]}],
                },
            }),
            "teach": new Textline({
                name: "Could you maybe teach me something that would be of use?",
                is_unlocked: false,
                text: `Lemme take a look... Yes, it looks like you know some basics. Do you know any proper techniques? No? I thought so. I could teach you the most standard three. `
                +`They might be more tiring than fighting the "normal" way, but if used in a proper situation, they will be a lot more effective. Two can be easily presented through `
                + `some sparring, so let's start with it. The third I'll just have to explain. How about that?`,
                unlocks: {
                    locations: ["Sparring with the village guard (quick)", "Sparring with the village guard (heavy)"],
                },
                locks_lines: ["teach"],
            }),
            "quick": new Textline({
                name: "So about the quick stance...",
                is_unlocked: false,
                text: `It's usually called "quick steps". As you have seen, it's about being quick on your feet. `
                +`While power of your attacks will suffer, it's very fast, making it perfect against more fragile enemies`,
                otherUnlocks: () => {
                    if(dialogues["village guard"].textlines["heavy"].is_finished) {
                        dialogues["village guard"].textlines["wide"].is_unlocked = true;
                    }
                },
                locks_lines: ["quick"],
                unlocks: {
                    stances: ["quick"]
                }
            }),
            "heavy": new Textline({
                name: "So about the heavy stance...",
                is_unlocked: false,
                text: `It's usually called "crushing force". As you have seen, it's about putting all your strength in attacks. ` 
                +`It will make your attacks noticeably slower, but it's a perfect solution if you face an enemy that's too tough for normal attacks`,
                otherUnlocks: () => {
                    if(dialogues["village guard"].textlines["quick"].is_finished) {
                        dialogues["village guard"].textlines["wide"].is_unlocked = true;
                    }
                },
                locks_lines: ["heavy"],
                unlocks: {
                    stances: ["heavy"]
                }
            }),
            "wide": new Textline({
                name: "What's the third technique?",
                is_unlocked: false,
                text: `It's usually called "broad arc". Instead of focusing on a single target, you make a wide swing to hit as many as possible. ` 
                +`It might work great against groups of weaker enemies, but it will also significantly reduce the power of your attacks and will be even more tiring than the other two stances.`,
                locks_lines: ["wide"],
                unlocks: {
                    stances: ["wide"]
                }
            }),
        }
    });

    dialogues["gate guard"] = new Dialogue({
        name: "gate guard",
        textlines: {
            "enter": new Textline({
                name: "Hello, can I get in?",
                text: "The town is currently closed to everyone who isn't a citizen or a guild member. No exceptions.",
            }), 
        }
    });
    dialogues["suspicious man"] = new Dialogue({
        name: "suspicious man",
        textlines: {
            "hello": new Textline({ 
                name: "Hello? Why are you looking at me like that?",
                text: "Y-you! You should be dead! *the man pulls out a dagger*",
                unlocks: {
                    locations: ["Fight off the assailant"],
                },
                locks_lines: ["hello"],
            }), 
            "defeated": new Textline({ 
                name: "What was that about?",
                is_unlocked: false,
                text: "I... We... It was my group that robbed you. I thought you came back from your grave for revenge... Please, I don't know anything. "
                +"If you want answers, ask my boss. He's somewhere in the town.",
                locks_lines: ["defeated"],
                unlocks: {
                    textlines: [{dialogue: "suspicious man", lines: ["behave"]}],
                },
            }), 
            "behave": new Textline({ 
                name: "Are you behaving yourself?",
                is_unlocked: false,
                text: "Y-yes! Please don't beat me again!",
                locks_lines: ["defeated"],
            }), 
        }
    });
    dialogues["farm supervisor"] = new Dialogue({
        name: "farm supervisor",
        textlines: {
            "hello": new Textline({ 
                name: "Hello",
                text: "Hello stranger",
                unlocks: {
                    textlines: [{dialogue: "farm supervisor", lines: ["things", "work", "animals", "fight", "fight0"]}],
                },
                locks_lines: ["hello"],
            }),
            "work": new Textline({
                name: "Do you have any work with decent pay?",
                is_unlocked: false,
                text: "We sure could use more hands. Feel free to help my boys on the fields whenever you have time!",
                unlocks: {
                    activities: [{location: "Town farms", activity: "fieldwork"}],
                },
                locks_lines: ["work"],
            }),
            "animals": new Textline({
                name: "Do you sell anything?",
                is_unlocked: false,
                text: "Sorry, I'm not allowed to. I could however let you take some stuff in exchange for physical work, and it just so happens our sheep need shearing.",
                required_flags: {yes: ["is_gathering_unlocked"]},
                unlocks: {
                    activities: [{location: "Town farms", activity: "animal care"}],
                },
                locks_lines: ["animals"],
            }),
            "fight0": new Textline({
                name: "Do you have any task that requires some good old violence?",
                is_unlocked: false,
                text: "I kinda do, but you don't seem strong enough for that. I'm sorry.",
                required_flags: {no: ["is_deep_forest_beaten"]},
            }),
            "fight": new Textline({
                name: "Do you have any task that requires some good old violence?",
                is_unlocked: false,
                text: "Actually yes. There's that annoying group of boars that keep destroying our fields. "
                + "They don't do enough damage to cause any serious problems, but I would certainly be calmer if someone took care of them. "
                + "Go to the forest and search for a clearing in north, that's where they usually roam when they aren't busy eating our crops."
                + "I can of course pay you for that, but keep in mind it won't be that much, I'm running on a strict budget here.",
                required_flags: {yes: ["is_deep_forest_beaten"]},
                unlocks: {
                    locations: ["Forest clearing"],
                },
                locks_lines: ["fight"],
            }),
            "things": new Textline({
                is_unlocked: false,
                name: "How are things around here?",
                text: "Nothing to complain about. Trouble is rare, pay is good, and the soil is as fertile as my wife!",
                unlocks: {
                    textlines: [{dialogue: "farm supervisor", lines: ["animals", "fight", "fight0"]}],
                }
            }), 
            "defeated boars": new Textline({
                is_unlocked: false,
                name: "I took care of those boars",
                text: "Really? That's great! Here, this is for you.",
                locks_lines: ["defeated boars"],
                unlocks: {
                    money: 1000,
                }
            }), 
        }

    });

    //NekoRPG dialogues below
    dialogues["睁开眼睛"] = new Dialogue({
        name: "睁开眼睛",
        textlines: {
            "睁开眼睛": new Textline({
                name: "睁开眼睛",
                text: "你睁开眼睛，环顾四周，发现你躺在一个平原上。<br>"+
				"远处能看到类似果冻状的物体轮廓。<br>"+
				"你起身看了下周围，不认识的环境<br>"+
				"【检测到宿主苏醒，开始初始化功能】",
                unlocks: {
                    textlines: [{dialogue: "睁开眼睛", lines: ["什么情况？"]}],
                },
                locks_lines: ["睁开眼睛"],
            }),
            "什么情况？": new Textline({
                is_unlocked: false,
                name: "什么情况？",
                text: "【功能加载完毕，系统为您服务】<br>"+
				"系统？难不成我穿越了？<br>"+
				"这就是穿越者的福利金手指么？！<br>"+
				"网文诚不欺我！<br>"+
				"尝试在心里呼唤系统<br>",
                unlocks: {
                    textlines: [{dialogue: "睁开眼睛", lines: ["系统，你有什么功能？"]}],
                },
                locks_lines: ["什么情况？"],
            }),
            "系统，你有什么功能？": new Textline({
                is_unlocked: false,
                name: "系统，你有什么功能？",
                text: "【宿主可以通过杀敌解锁词条】<br>"+
				"【词条提供各种便利能力】<br>"+
                "【初始解锁功能：系统空间，系统商城，新手大礼包】<br>",
				unlocks: {
                    textlines: [{dialogue: "睁开眼睛", lines: ["打开新手大礼包"]}],
					locations: ["系统空间"],
                },
                locks_lines: ["系统，你有什么功能？"],
            }),
			"打开新手大礼包": new Textline({
                is_unlocked: false,
                name: "打开新手大礼包",			
                text: "【抽取词条中】<br>"+
				"【已抽取词条：不死不灭】<br>"+
				"【不死不灭：死亡后返回安全点重新生成躯体】<br>"+
				"【已抽取词条：自适应】<br>"+
				"【自适应：你完整观摩或者进行一次任意动作可获得对应技能加成】<br>"+
				"【技能等级到达一定程度可获得永久加成】<br>"+
				"<br>嘶，不死不灭，让我想想那句台词怎么说来着<br>"+
				"不死之身！不老不死！还有！四蛋都怕我！<br>",
                unlocks: {
                    flags: ["is_gathering_unlocked", "is_crafting_unlocked"],	
					locations: ["训练场"],	
					spec: "bag",		
                },
                locks_lines: ["打开新手大礼包"],
            }),
        }
    });
	
	dialogues["查看系统词条"] = new Dialogue({
        name: "查看系统词条",
        textlines: {
            "自适应": new Textline({
                is_unlocked: true,
                name: "自适应",
                text: "你完整观摩或者进行一次任意动作可获得对应技能加成",
            }), 
            "不死不灭": new Textline({
                is_unlocked: true,
                name: "不死不灭",
                text: "死亡后返回安全点重新生成躯体",
            }), 
			"实时翻译": new Textline({
                is_unlocked: false,
                name: "实时翻译",
                text: "你能理解任意生物的语言并用相应的语言进行交谈",
            }), 
			"混沌灵根": new Textline({
                is_unlocked: false,
                name: "混沌灵根",
                text: "你可以修习任意类型技能",
            }),
			"灵田": new Textline({
                is_unlocked: false,
                name: "灵田",
                text: "你解锁了灵田，可以在此种植灵草，升级灵田可以缩短种植时间",
            }),		
			"空间锚点": new Textline({
                is_unlocked: false,
                name: "空间锚点",
                text: "你去过的地方会产生锚点，可以在任意锚点之间传送",
            }),			
			"技能进化": new Textline({
                is_unlocked: false,
                name: "技能进化",
                text: "用金钱或杀敌数兑换进化点，在【技能进化】面板里给进化树加点。洗点免费，但花掉的金钱/杀敌不返还。",
				unlocks: { dialogues: ["技能进化"] },
            }),			
			"契约灵宠": new Textline({
                is_unlocked: false,
                name: "契约灵宠",
                text: "你把命分了一半给它，它把力气借给你。<br>",
                unlocks: {spec:"pet_status"},
            }),			
        }
    });

	dialogues["灵田种植"] = new Dialogue({
        name: "灵田种植",
        textlines: {
            "操作方式": new Textline({
                is_unlocked: true,
                name: "操作方式",
                text: "实际操作：获得种子(不同城镇商店购买）<br>"+
				"选择持有数量大于0的种子，一键播种<br>"+
				"等待种子成熟后一键收获<br>"+
				"炼丹之后出售或者自己吃都行<br>"+
				"<br>设置里有一键播种，只需要保证有足够的种子即可<br>",
            }),
			"开始种田": new Textline({ 
				is_unlocked: true,
				name: "开始种田",
				text: "...",
				unlocks: {
					spec:"farm",
				},
			}),		
        }
    });

	dialogues["炼丹师林"] = new Dialogue({
        name: "炼丹师林",
		is_unlocked: false,
		textlines: {
            "救命之恩": new Textline({
                name: "这怪物体内居然有人？",
                text: "感谢你把我从这个大家伙里救出来<br>"+
				"我是一名丹盟的炼丹师，你可以叫我林大师<br>"+
				"之前来这附近采药的时候被这个大家伙给直接吃进身体里了<br>"+
				"还好之前吃过丹药，一时半会不会被消化掉<br>"+
				"你对炼丹术有兴趣么？<br>"+
				"这不远处就是小镇，有兴趣的话到小镇找我就行<br>",
                locks_lines: ["救命之恩"],
            }),	
        }
    });	

	dialogues["找村民打听"] = new Dialogue({
        name: "找村民打听",
		textlines: {
            "找村民打听": new Textline({
                name: "找村民打听",
                text: "你向村民打听了下小镇的情况<br>"+
				"知道了学堂和驿站的位置<br>"+
				"学堂可以查看一些书本知识<br>"+
				"不过更全面的大概得通过驿站前往主城才能获得<br>",
                unlocks: {
					textlines: [{dialogue: "前往驿站", lines: ["去主城费用1X"]}],
					dialogues: ["前往驿站"],
					locations: ["学堂"],
                },
                locks_lines: ["找村民打听"],
            }),	
        }
    });	

	dialogues["和农夫交流"] = new Dialogue({
        name: "和农夫交流",
		textlines: {
            "和农夫交流": new Textline({
                name: "和农夫交流",
                text: "唉？想学种田？现在的年轻人居然会对这个有兴趣<br>"+
				"种田的话不外乎开垦，播种，浇水，除害，收获这几步<br>"+
				"有一些植物需求环境和季节，比如灵草基本需要灵力环境浓厚的地方才能生长<br>"+
				"不过这个我接触不到，如果你需要的话可以去问一下旁边的那位看起来像是炼丹师的人<br>"+
				"<br>……农夫给你演示了种田的方式<br>"+
				"<br>【完整观摩一次种田过程，耕种经验+10】<br>",
				unlocks: {
					spec: "Farming",
                    textlines: [{dialogue: "和炼丹师林交流", lines: ["灵草种植"]}],
                },
                locks_lines: ["和农夫交流"],
            }),	
        }
    });	

	dialogues["和炼丹师林交流"] = new Dialogue({
        name: "和炼丹师林交流",
		textlines: {
            "和炼丹师林交流": new Textline({
                name: "学习炼丹术",
                text: "你来了，之前看起来你没有学过炼丹术吧<br>"+
				"炼丹术通过丹炉把灵草进行提纯、融合，形成丹药<br>"+
				"丹药大多数都是圆形，可以保证药力均匀分布<br>"+
				"我先给你演示下炼丹的流程<br>"+
				"你看着面前的炼丹师从戒指里取出了一些草和其他物体<br>"+
				"加热丹炉，把材料扔入丹炉后加热，形成不同的液体<br>"+
				"之后双手掐诀，丹炉里的液体开始缓缓融合，最终成为一枚圆润的丹药<br>"+
				"<br>……呼，看清楚了么？这就是炼丹，你有兴趣的话我这里还有一些材料和书籍，你可以先学一下<br>"+
				"丹炉的话我这里有个初学者可用的丹炉，就送你了<br>"+
				"<br>【完整观摩一次炼丹过程，炼丹经验+10】<br>",
                unlocks: {
					spec: "Alchemy",	
					items: [
						{ item_name: "初学者丹炉", count: 1 },
						{ item_name: "丹道入门", count: 1 },
						{ item_name: "灵草百科", count: 1 },
						{ item_name: "灵血草", count: 10 },
						{ item_name: "木根须", count: 10 },
					],
                },
                locks_lines: ["和炼丹师林交流"],
            }),	
			"灵草种植": new Textline({
                is_unlocked: false,
                name: "灵草种植",			
                text: "灵草种植？灵气的确是最需要的<br>"+
				"普通的土地承载不了灵草的生长<br>"+
				"一般宗门或者学院会在灵脉上单独划一块区域作为灵田<br>"+
				"部分灵草对环境也有需求，比如火属性的灵草基本和火山岩浆附近才能生长<br>"+
				"灵草生长年份越长，炼成丹药的效果也会越好<br>"+
				"炼药师常用的治疗类药材年份大约是5-10年份<br>"+
				"等你炼丹入门之后最好能找到愿意给你提供药材的供应商<br>"+
				"或者也可以来丹盟，通过炼药师的考核之后有内部折扣价<br>"+
				"<br>自己种？也行，种子的话商会基本就有，也便宜<br>"+
				"我这里还有一些种子，也给你吧<br>",
                unlocks: {
					items: [
						{ item_name: "木根须种子", count: 20 },
						{ item_name: "灵血草种子", count: 20 },
					],		
                },
                locks_lines: ["灵草种植"],
            }),
        }
    });	

	dialogues["翻书"] = new Dialogue({
        name: "翻书",
        textlines: {
            "大陆通解": new Textline({
                is_unlocked: true,
                name: "大陆通解",
                text: "本世界名为仙武大陆，功法以灵气为核心<br>"+
				"吐纳灵气，增强自身<br>"+
				"曾有大能在大陆各处铺设阵盘建造了覆盖全大陆的结界<br>"+
				"然而时间久远，一些天外来客突破结界进入了大陆<br>"+
				"经过一段时间的努力，有些天外来客被阻隔于世界之外，有些则融入了世界<br>"+
				"当今形成了人，魔，精灵，兽人等不同种族各自统领一片区域的时代<br>",
            }), 
            "境界划分": new Textline({
                is_unlocked: true,
                name: "境界划分",
                text: "各族虽叫法不同，但大同小异<br>"+
				"以人族为例，凡人境，纳气境，炼气境，御气境，罡气境<br>"+
				"凡人境主炼体，增加自身灵气容纳上限<br>"+
				"纳气境开始吸收灵气，将灵气存于自身<br>"+
				"炼气境以灵气改善自身体质，洗髓伐筋<br>"+
				"御气境以天地灵气进行战斗，举手投足之江移山填海<br>"+
				"罡气境掌控灵气环绕自身，万法不侵<br>",
            }), 
			"邪修": new Textline({
                is_unlocked: true,
                name: "邪修",
                text: "目前已知的最大邪修组织为崇神教<br>"+
				"据说该组织的人摒弃灵气修炼，转而通过献祭祭品信仰邪神"+
				"邪神会赐予奖励，虽然会变得人不人鬼不鬼，但实力突飞猛进",
            }), 		
        }
    });

	dialogues["前往驿站"] = new Dialogue({
        name: "前往驿站",
		textlines: {
            "去主城费用1X": new Textline({
                is_unlocked: true,
                name: "去主城费用1X",
                text: "去主城需要费用1X",
				unlocks: {
					spec: "maincity",
                },
            }),
			locks_lines: ["去主城费用1X"],   // ← 新增这一行 			
        }
    });	

	dialogues["主城驿站"] = new Dialogue({
        name: "主城驿站",
		textlines: {
            "去乡村小镇费用1X": new Textline({
                is_unlocked: true,
                name: "去乡村小镇费用1X",
                text: "去乡村小镇需要费用1X",
				unlocks: {
					spec: "town",
                },
            }), 
			locks_lines: ["去乡村小镇"],   // ← 新增这一行			
        }
    });

	dialogues["主城飞舟点"] = new Dialogue({
        name: "主城飞舟点",
		textlines: {
            "去学院（特别免费）": new Textline({
                is_unlocked: false,
                name: "去学院（特别免费）",
                text: "去学院（特别免费）",
				unlocks: {
					spec: "college",
                },
            }), 
			locks_lines: ["去学院（特别免费）"],   // ← 新增这一行			
        }
    });	

	dialogues["学院飞舟点"] = new Dialogue({
        name: "学院飞舟点",
		textlines: {
            "去主城（特别免费）": new Textline({
                is_unlocked: true,
                name: "去主城（特别免费）",
                text: "去主城（特别免费）",
				unlocks: {
					spec: "collegetomain",
                },
            }), 
			locks_lines: ["去主城（特别免费）"],   // ← 新增这一行

            "去邪恶沼泽（特别免费）": new Textline({
                is_unlocked: false,
                name: "去邪恶沼泽（特别免费）",
                text: "去邪恶沼泽（特别免费）",
				unlocks: {
					spec: "maintozhaoze",
                },
            }), 
			locks_lines: ["去邪恶沼泽（特别免费）"],   // ← 新增这一行	

            "去矿山（特别免费）": new Textline({
                is_unlocked: false,
                name: "去矿山（特别免费）",
                text: "去矿山（特别免费）",
				unlocks: {
					spec: "maintokuangshan",
                },
            }), 
			locks_lines: ["去矿山（特别免费）"],   // ← 新增这一行				
        }
    });

	dialogues["沼泽飞舟点"] = new Dialogue({
        name: "沼泽飞舟点",
		textlines: {
            "去战斗学院（特别免费）": new Textline({
                is_unlocked: true,
                name: "去战斗学院（特别免费）",
                text: "去战斗学院（特别免费）",
				unlocks: {
					spec: "college",
                },
            }), 
			locks_lines: ["去战斗学院（特别免费）"],   // ← 新增这一行				
        }
    });

	dialogues["矿山飞舟点"] = new Dialogue({
        name: "矿山飞舟点",
		textlines: {
            "去战斗学院（特别免费）": new Textline({
                is_unlocked: true,
                name: "去战斗学院（特别免费）",
                text: "去战斗学院（特别免费）",
				unlocks: {
					spec: "college",
                },
            }), 
			locks_lines: ["去战斗学院（特别免费）"],   // ← 新增这一行				
        }
    });

	dialogues["公告栏"] = new Dialogue({
        name: "公告栏",
        textlines: {
            "招生公告": new Textline({
                is_unlocked: true,
                name: "招生公告",
                text: "近期战斗学院开始招生，凡人境三层以上均可前往中心广场进行测试<br>"+
				"在战斗中重获新生<br>",
				unlocks: {
					textlines: [{dialogue: "招生人员", lines: ["报名"]}],
					dialogues: ["招生人员"],
					locations: ["中心广场"],
                },
            }), 
            "精灵商会": new Textline({
                is_unlocked: true,
                name: "精灵商会",
                text: "精灵商会新入住主城，提供特色精灵族特产<br>"+
				"欢迎各位光临<br>",
            }), 
			"有点吓人的骨头": new Textline({
                is_unlocked: true,
                name: "有点吓人的骨头",
                text: "城外墓园那边好像有白骨在游荡<br>"+
				"是不是有什么不好的事情要发生了？<br>",
				unlocks: {
					locations: ["城外墓园"],
                },
            }),
/* 			"一串奇怪的字符": new Textline({
                is_unlocked: true,
                name: "一串奇怪的字符",
                text: "Q群：1030657403，暗号：20c<br>"+
				"可能是什么组织的暗号？",
            }), 	 */	
        }
    });

	dialogues["招生人员"] = new Dialogue({
        name: "招生人员",
		textlines: {
/* 			"报名": new Textline({
                name: "报名",
                text: "战斗学院还没写完<br>"+
				"<br>等更新之后再对话这个<br>",
            }), */
            "报名": new Textline({
                name: "报名",
                text: "在这张表上填写一下基础信息然后领取号牌排队，到你的时候上去测试就是<br>"+
				"<br>你填完了表格，领取了号牌，119号<br>",
				unlocks: {
                    textlines: [{dialogue: "招生人员", lines: ["排队等待"]}],
                },
                locks_lines: ["报名"],
            }),	
			"排队等待": new Textline({
				is_unlocked: false,
                name: "排队等待",
                text: "……11号凡人境三层，下品灵根……<br>"+
				"……23号凡人境三层，杂灵根……<br>"+
				"……35号凡人境三层，无灵根……<br>"+
				"……43号凡人境五层，天品灵根……周围一阵骚动<br>"+
				"<br>你看着前面的人排队靠近测灵石，将手放上去之后石头上显示境界和灵根<br>"+
				"心里默默问系统：我的灵根是啥？<br>",
				unlocks: {
					spec: "linggen",
                    textlines: [{dialogue: "招生人员", lines: ["触摸测灵石"]}],
                },
                locks_lines: ["排队等待"],
            }),
			"触摸测灵石": new Textline({
				is_unlocked: false,
                name: "触摸测灵石",
                text: "119号上来测试<br>"+
				"<br>你走上前，将手放在测灵石上，入手一片冰凉<br>"+
				"测灵石等待了一会，开始发光<br>",
				unlocks: {
					spec: "test",
                    textlines: [{dialogue: "招生人员", lines: ["混沌灵根"]}],
                },
                locks_lines: ["触摸测灵石"],
            }),
			"混沌灵根": new Textline({
				is_unlocked: false,
                name: "混沌灵根",
                text: "混沌灵根？！（旁边登记的人员呆滞了几分钟）<br>"+
				"（之后回过神来）亿万人之中才会出现一个！<br>"+
				"正式介绍一下，我是战斗学院赵主任<br>"+
				"如果你愿意加入战斗学院，修炼方面的设备器材全部免费用<br>"+
				"贡献点10万，可兑换各种丹药和功法<br>"+
				"甚至可以为你提供学院研发的武器<br>"+
				"你觉得如何？<br>",
				unlocks: {
                    textlines: [{dialogue: "招生人员", lines: ["提出要求"]}],
                },
                locks_lines: ["混沌灵根"],
            }),
			"提出要求": new Textline({
				is_unlocked: false,
                name: "能去各个地方战斗么？",
                text: "当然能，战斗学院本来就是在血与火中成长的<br>"+
				"深渊魔族，天外异族，邪教，只要你想要的都能给你找到<br>"+
				"所以你同意了么？<br>",
				unlocks: {
                    textlines: [{dialogue: "招生人员", lines: ["点头"]}],
                },
                locks_lines: ["提出要求"],
            }),
			"点头": new Textline({
				is_unlocked: false,
                name: "点头",
                text: "那好，我现在就回学院安排<br>"+
				"（交代其他人）把剩下的人测完<br>"+
				"（转回来）你现在就和我去学院么？<br>"+
				"<br>你点头<br>"+
				"（放出飞舟）那上来把，我现在就带你过去<br>",
				unlocks: {
                    textlines: [{dialogue: "招生人员", lines: ["去学院"]}],
                },
                locks_lines: ["点头"],
            }),
			"去学院": new Textline({
				is_unlocked: false,
                name: "去学院",
                text: "……",
				unlocks: {
					textlines: [{dialogue: "主城飞舟点", lines: ["去学院（特别免费）"]}],
					dialogues: ["主城飞舟点"],
					spec: "college",
                },
                locks_lines: ["去学院"],
            }),
        }
    });

	dialogues["与接待员对话"] = new Dialogue({
        name: "与接待员对话",
		textlines: {
			"介绍丹盟": new Textline({
                name: "介绍丹盟",
                text: "这里是炼丹师们的聚集地，可以在此参与炼丹师等级考核<br>"+
				"<br>最初是由一名以丹入道的大能发起的人族炼丹场所<br>"+
				"<br>在经过一些事件之后，开始和其他种族交流合作<br>"+
				"<br>到现在各大种族都在这里成为一份子，成为了名副其实的丹盟<br>"+
				"<br>每隔几年这里也会召开炼丹大会，各族比拼炼丹技术，获胜者能获得丹盟提供的奖励<br>"+
				"<br>强烈推荐到时候你来现场参与或者观看比赛<br>",
				locks_lines: ["介绍丹盟"],
            }),
			"找林大师": new Textline({
				name: "找林大师",
				text: "林大师？稍等我去通报下<br>"+
					"<br>请上二楼会客室，林大师在等你<br>",

				unlocks: {
					dialogues: ["与林大师对话"],
					textlines: [
						{
							dialogue: "与林大师对话",
							lines: ["炼丹考核"]
						}
					],
				},

				locks_lines: ["找林大师"],
			}),
        }
    });

	dialogues["与林大师对话"] = new Dialogue({
		name: "与林大师对话",
		is_unlocked: false,

		textlines: {
			"炼丹考核": new Textline({
				name: "炼丹考核",
				is_unlocked: false,
				text: "小友你来了，再次感谢当时出生救我一命<br>"+
					"这是一瓶三品的聚气丹，里面有10颗，可以快速吸收天地灵气<br>"+
					"丹药分一至九品，对应炼丹师一至九级，越往上越难升级<br>"+
					"常见的止血丹就是一品丹药，至于九品目前只有极少数炼丹师可以炼制了<br>"+
					"<br>炼丹考核？小友已经读完那本丹道入门了么<br>"+
					"一级炼丹师的难度不高，丹盟会提供一份丹方和3份对应药材<br>"+
					"只要能炼制成功就行，需要参加的话填下这个表格就行，考核费我替你出<br>",
				unlocks: {
					items: [
						{ item_name: "聚气丹", count: 10 },
					],
					textlines: [
						{
							dialogue: "与林大师对话",
							lines: ["开始考核"]
						}
					],
				},
				locks_lines: ["炼丹考核"],
			}),

			"开始考核": new Textline({
				name: "开始考核",
				is_unlocked: false,
				text: "你填完了报表递给林大师<br>"+
					"进去之后会看到一张丹方<br>"+
					"阅读丹方然后炼制相应丹药即可通过考核<br>"+
					"考核通过后你会拿到一枚代表你等级的徽章，别丢了<br>"+
					"后续如果还需要考核的话让接待员通知我就行，考核费都给你减免了<br>",
				unlocks: {
					locations: ["一级炼丹考核"],
				},
				locks_lines: ["开始考核"],
			}),			
			"二级考核": new Textline({
				name: "报名二级炼丹师考核（需一级徽章）",
				is_unlocked: true,
				text: "",
				unlocks: {
					spec: "exam2_start",
				},
			}),
			"二级通过": new Textline({
				name: "（二级考核通过）",
				is_unlocked: false,
				text: "林大师把那枚二级徽章翻来覆去看了看，然后推到你面前。<br>"+
					"「成了。从今天起你就是二级炼丹师了——丹盟二层对你开着，那儿卖的灵草种子，外面可买不到。」<br>"+
					"「还有件事：过些日子丹盟要办炼丹大会，各族都会来人。请柬我会让人送到你住宅的信箱里，你记得去看。」<br>"+
					"「大会之前，二层的东西你随便挑，需要什么尽管买。」",
				unlocks: {
					locations: ["丹盟·二层"],
					traders: ["丹盟二层商铺"],
					flags: ["alchemy_meet_announced"],
				},
				locks_lines: ["二级通过"],
			}),
		}
	});

	dialogues["拿起丹方"] = new Dialogue({
        name: "拿起丹方",
		textlines: {
			"拿起丹方": new Textline({
                name: "拿起丹方",
				is_unlocked: true,
                text: "……",
				unlocks: {
                    items: [
						{ item_name: "强体丹配方", count: 1 },
						{ item_name: "大力参", count: 3 },
						{ item_name: "虎骨藤", count: 3 },
						{ item_name: "铁线草", count: 3 },
					],
                },
				locks_lines: ["拿起丹方"],
            }),
        }
    });

	dialogues["结束一级考核"] = new Dialogue({
        name: "结束一级考核",
		textlines: {
			"结束一级考核": new Textline({
                name: "结束一级考核",
				is_unlocked: true,
                text: "阅读丹方，炼制一枚强体丹即可通过",
				unlocks: {
					spec: "end1",	
                },
            }),
        }
    });

	dialogues["结束二级考核"] = new Dialogue({
        name: "结束二级考核",
		textlines: {
			"结束二级考核": new Textline({
                name: "提交丹药，结束考核",
				is_unlocked: true,
                text: "把炼好的凝元丹交给监考的人过目即可",
				unlocks: {
					spec: "end2",
                },
            }),
        }
    });

	dialogues["拿起二级丹方"] = new Dialogue({
        name: "拿起二级丹方",
		textlines: {
            "重新考核": new Textline({
                name: "重新考核（失败后补领药材）",
                is_unlocked: true,
                text: "",
                unlocks: {spec:"exam2_retry"},
                // 不锁定按钮：按徽章、等级、现有材料进行判断。
            }),
			"拿起二级丹方": new Textline({
                name: "阅读丹方并取用材料",
				is_unlocked: true,
                text: "丹方上写着凝元丹的配伍，旁边三个木盒里各装着三份药材。",
				unlocks: {
                    items: [
						{ item_name: "凝元丹配方", count: 1 },
						{ item_name: "凝元草", count: 6 },
						{ item_name: "雪参", count: 3 },
						{ item_name: "大力参", count: 3 },
					],
                },
				locks_lines: ["拿起二级丹方"],
            }),
        }
    });

    // 二级徽章到手以后不再显示补考选项。
    dialogues["拿起二级丹方"].textlines["重新考核"].getDynamicVisibility = () =>
        (character.inventory['{"id":"二级炼丹师徽章"}']?.count || 0) < 1 &&
        !!dialogues["拿起二级丹方"].textlines["拿起二级丹方"].is_finished;

	dialogues["信箱"] = new Dialogue({
        name: "信箱",
		textlines: {
			"查看信箱": new Textline({
                name: "看看信箱",
				is_unlocked: true,
                text: "",
				unlocks: {
					spec: "alchemy_letter",
                },
            }),
        }
    });

	dialogues["与赵主任对话"] = new Dialogue({
        name: "与赵主任对话",
		textlines: {
			"欢迎": new Textline({
                name: "欢迎",
				is_unlocked: true,
                text: "到了，这就是战斗学院了<br>"+
				"我已经和导师们都打过招呼了，需要锻炼或者学习直接去对应部门就行<br>"+
				"无需任何费用，如果想去主城的话去飞舟点乘坐飞舟就好了，费用算我头上<br>"+
				"这瓶聚气丹你先拿着，应该能助你快速突破<br>"+
				"贡献点我现在就去申请，过几天就会送到你手上<br>"+
				"武器你可以考虑下擅长用啥，不急<br>"+
				"你可以先拿着这张地图去学院转转<br>"+
				"见到导师的时候告诉他们你是我赵主任特招的新生，说不定会得到一些见面礼<br>",
				unlocks: {
					 items: [
						{ item_name: "战斗学院地图", count: 1 },
						{ item_name: "聚气丹", count: 10 },
					],
                },
				locks_lines: ["欢迎"],
            }),
        }
    });

	dialogues["与校长对话"] = new Dialogue({
        name: "与校长对话",
		textlines: {
			"初见校长": new Textline({
                name: "初见校长",
				is_unlocked: false,
                text: "欢迎加入战斗学院，我是校长韩墨白<br>"+
				"这是学院的徽章，有这个你就能去图书馆兑换功法了<br>"+
				"任务阁那边已经打过招呼了，会尽量给你筛选符合你当前境界的任务<br>"+
				"我知道赵主任已经了你一些奖励了吧，那我也不能空手而来<br>"+
				"聚气丹对你而言应该是现阶段最有用的丹药了，拿着吧<br>"+
				"过几天新生大会的时候你最好出席下,这几天你可以在你的住处吃点聚气丹修炼下<br>"+
				"炼器部那边已经见过了吧，周小子是个武痴，有空你可以和他切磋下，打赢有好处的<br>",
				unlocks: {
					 items: [
						{ item_name: "战斗学院徽章", count: 1 },
						{ item_name: "聚气丹", count: 20 },
						{ item_name: "贡献点", count: 100000 },
					],
					textlines: [
						{
							dialogue: "度过时间，等待开学典礼开始",
							lines: ["时间流逝中"]
						},
						{
							dialogue: "任务阁学姐",
							lines: ["接取任务"]
						},
					],
                },
				locks_lines: ["初见校长"],
            }),
        }
    });

	dialogues["用贡献点兑换物品"] = new Dialogue({
        name: "用贡献点兑换物品",
		textlines: {
            // ★ 修正：将具体的武器选项放在同一级
            "影步要诀": new Textline({ 
                is_unlocked: true,
                name: "影步要诀（匕首技），需要10000贡献点",
                text: "",
                unlocks: {
                    spec: "gf-dagger",
                },
            }),
            "集中心法": new Textline({ 
                is_unlocked: true,
                name: "集中心法（弓技），需要10000贡献点",
                text: "",
                unlocks: {
                    spec: "gf-bow",
                },
            }),
			"炼体秘典": new Textline({ 
                is_unlocked: true,
                name: "炼体秘典（皮肤经验加成），需要10000贡献点",
                text: "",
                unlocks: {
                    spec: "gf-skin",
                },
            }),
			"剑心要诀": new Textline({ 
                is_unlocked: true,
                name: "剑心要诀（剑技），需要10000贡献点",
                text: "",
                unlocks: {
                    spec: "gf-sword",
                },
            }),
			"聚气丹": new Textline({ 
                is_unlocked: true,
                name: "聚气丹，需要3000贡献点/颗",
                text: "",
                unlocks: {
                    spec: "gf-dan",
                },
            }),
			"词缀洗练石": new Textline({ 
                is_unlocked: true,
                name: "词缀洗练石（随机重铸武器词条），需要8000贡献点",
                text: "",
                unlocks: {
                    spec: "gf-traitstone",
                },
            }),
			"晶化粉末": new Textline({ 
				is_unlocked: true,
				name: "晶化粉末x50，需要20000贡献点",
				text: "",
				unlocks: {
					spec: "gf-fenmo", // 必须和 main.js 里的对应
				},
			}),			
		}
    });

	dialogues["与周远航对话"] = new Dialogue({
        name: "与周远航对话",
		textlines: {
			"见面礼": new Textline({
                name: "见面礼",
				is_unlocked: true,
                text: "你就是赵主任今年特招的学生么？<br>"+
				"我叫周远航，上一届的特招学生，算是你的学长<br>"+
				"初次见面，这个小玩意就送你了，如果有材料的话说不定还能升级<br>"+
				"你如果对炼器感兴趣的话可以来找我学习<br>"+
				"这是赵主管要我给你的兑换券，可以在我这兑换一次学院武器<br>"+
				"都是附带特技的武器，比外面那些凡铁好用多了，你看看你喜欢用啥<br>"+
				"<br>有空的话可以找我来切磋，我会压制自己实力的<br>",
				unlocks: {
					 textlines: [{dialogue: "与周远航对话", lines: ["兑换武器","发起切磋"]},{dialogue: "与校长对话", lines: ["初见校长"]}],
					 items: [
						{ item_name: "学院武器兑换券", count: 1 },
						{ item_name: "魔力抵消器", count: 1 },
					],
                },
				locks_lines: ["见面礼"],
            }),
			// 在 dialogues.js 的 "与周远航对话" 的 textlines 中添加：
			"战斗场地": new Textline({
				name: "学长，我们平时切磋和新生赛在哪里进行？",
				is_unlocked: true,
				text: "学院的【演武楼】就是专门用来比试的地方。<br>我已经帮你开通了通行权限，你可以直接去那里挑战我，或者参加新生校内赛。",
				unlocks: { locations: ["演武楼"] },
				locks_lines: ["战斗场地"]
			}),			
			"发起切磋": new Textline({
				name: "发起切磋",
				is_unlocked: false,
				text: "好。我们学院的切磋都在【演武楼】进行，你先去那边等我一下，我随后就到。",
				unlocks: {
					locations: ["演武楼"],  // ★ 顺便解锁演武楼
					textlines: [{dialogue: "与周远航对话", lines: ["I", "II", "III"]}]
				},
			}),
			"I": new Textline({
				name: "与纳气境五层的学长切磋",
				is_unlocked: false,
				text: "",
				unlocks: { locations: ["与周远航切磋 - I"] },
				locks_lines: ["I"]
			}),
			"win_I": new Textline({
				name: "（切磋胜利）", is_unlocked: false,
				text: "【周远航】不错！这些【晶体粉末】给你，加入材料可以炼制更好的武器和护甲，偶尔还能出现特性。<br>"
					+ "顺便一提，这些粉末来自深渊位面，数量不多，<br>"
					+ "副校长和一些高年级学长偶尔会去那边清剿。等你实力变强之后可以去找校长问问详情<br>"
					+ "主城那边有一家斗技场，会根据参赛者的实力调整对手，可以去试试<br>",
				unlocks: {
					items: [
						{ item_name: "晶化粉末", count: 100 },
					],
					flags: ["is_forging_battle_1_done"],
				},
				locks_lines: ["win_I"]
			}),
            "II": new Textline({ 
                is_unlocked: false,
                name: "与炼气境五层的学长切磋",
                text: "未实装敌人属性",
/*                 unlocks: {
                    spec: "yu5",
                }, */
            }),
            "III": new Textline({ 
                is_unlocked: false,
                name: "与炼气境巅峰的学长切磋",
                text: "未实装敌人属性",
/*                 unlocks: {
                    spec: "yu10",
                }, */
            }),			
			// ★ 修正：将 "兑换武器" 作为一个 Textline
            "兑换武器": new Textline({
                name: "兑换武器",
                is_unlocked: false,
                text: "请选择你要兑换的武器：",
                // 解锁下面三个选项
                unlocks: {
                    textlines: [{dialogue: "与周远航对话", lines: ["sword", "dagger", "bow"]}]
                }
            }),
            // ★ 修正：将具体的武器选项放在同一级
            "sword": new Textline({ 
                is_unlocked: false,
                name: "兑换血腥剑（剑，附带吸血+破甲，持久战斗）",
                text: "",
                unlocks: {
                    spec: "dh-sword",
                },
            }),
            "dagger": new Textline({ 
                is_unlocked: false,
                name: "兑换影袭匕首（匕首，附带二连击+流血，持续伤害）",
                text: "",
                unlocks: {
                    spec: "dh-dagger",
                },
            }),
            "bow": new Textline({ 
                is_unlocked: false,
                name: "兑换惊魂弓（弓，附带狩猎+异界之门，越打越强）",
                text: "",
                unlocks: {
                    spec: "dh-bow",
                },
            }),
		}
    });

	dialogues["度过时间，等待开学典礼开始"] = new Dialogue({
        name: "度过时间，等待开学典礼开始",
		textlines: {
			"时间流逝中": new Textline({
                name: "时间流逝中",
				is_unlocked: false,
                text: "已经到开学典礼开始的时间了，去看看吧<br>",
				unlocks: {
					 textlines: [{dialogue: "开学典礼", lines: ["校长发言"]}]
                },
				locks_lines: ["时间流逝中"],
            }),
		}
    });

	dialogues["做好准备，参加新生校内赛"] = new Dialogue({
        name: "做好准备，参加新生校内赛",
		textlines: {
			"前往参加": new Textline({
                name: "前往参加",
				is_unlocked: false,
                text: "演武楼前已经聚满了人，报名的长队从门口一直排到台阶下。<br>"+
                      "你在名册上写下名字，被分到了第三十二号签。<br>"+
                      "第一轮，就在今天。<br>",
				unlocks: {
					locations: ["演武楼", "新生校内赛 - 32强"],
                },
				locks_lines: ["前往参加"],
            }),
		}
    });

/* 	dialogues["新生校内赛开始"] = new Dialogue({
        name: "新生校内赛开始",
		textlines: {
			"开幕": new Textline({
                name: "开幕",
				is_unlocked: false,
                text: "校长上台致辞，巴拉巴拉<br>",
				"好，新生校内赛，正式开始，先排队上来抽取号码，同号码的<br>",
				unlocks: {
					 textlines: [{dialogue: "新生校内赛开始", lines: ["开幕"]}]
                },
				locks_lines: ["前往参加"],
            }),
		}
    }); */

	dialogues["开学典礼"] = new Dialogue({
        name: "开学典礼",
		textlines: {
			"校长发言": new Textline({
                name: "校长发言",
				is_unlocked: false,
                text: "欢迎大家加入战斗学院，我是校长韩墨白<br>"+
				"战斗学院历史悠久，曾经不少人族的大能从这里走出参与对抗天外异族的战争<br>"+
				"现在的和平来之不易，你们都是人族的未来，希望你们将来也能成长起来成为保护人族的一员<br>"+
				"你们可以在各部门中选择喜欢的部门来加强自己，任务阁也会提供相应的任务和奖励<br>"+
				"你们的学院徽章里有贡献点，可以去找导师或者图书馆兑换物品，加快你们的成长<br>"+
				"半年后学院会举行新生校内赛，排名前几的能获得奖励，希望各位都能获得好名次<br>"+
				"记住，何以长存，唯血与火！<br>",
				unlocks: {
					 textlines: [{dialogue: "开学典礼", lines: ["校长发言"]}]
                },
				locks_lines: ["校长发言"],
            }),
		}
    });

	dialogues["与影部导师对话"] = new Dialogue({
        name: "与影部导师对话",
		textlines: {
			"介绍影部": new Textline({
                name: "介绍影部",
                text: "我听赵主任说了，你追求战斗是吧？<br>"+
				"这里是影部，主要负责获取情报，刺杀邪教徒<br>"+
				"不知道你对匕首有没有兴趣<br>"+
				"有的话在图书馆有一门名叫【影步要诀】的功法<br>"+
				"建议你去学一下<br>",
				locks_lines: ["介绍影部"],
            }),
		}
    });

	dialogues["与任务阁学姐对话"] = new Dialogue({
        name: "与任务阁学姐对话",
		textlines: {
			"介绍任务阁": new Textline({
                name: "介绍任务阁",
                text: "这里是任务部，发放任务，提交任务，领取奖励的地方<br>"+
				"任务种类包括帮其他部门获得材料，战斗派遣，以及一些奇怪的任务<br>"+
				"获得的奖励以贡献点为主，贡献点可以去图书馆兑换功法<br>"+
				"或者去找各部门制作相应物品<br>",
				locks_lines: ["介绍任务阁"],
            }),
		}
    });

	dialogues["与阵法导师对话"] = new Dialogue({
        name: "与阵法导师对话",
		textlines: {
			"介绍阵法楼": new Textline({
                name: "介绍阵法楼",
                text: "这里是阵法楼，将灵气引导固定在阵法内即可实现特殊的效果<br>"+
				"模拟威压，幻觉，防御，进攻等都能通过阵法实现<br>"+
				"布阵需要阵旗、阵纹、节点等多个内容组成，环环相扣缺一不可<br>"+
				"高级阵法更是大阵套小阵来实现一些更复杂的功能<br>"+
				"你可以先看一下这个书了解一下<br>",
				unlocks: {	
                    items: [
						{ item_name: "阵法初解", count: 1 },
					],
					spec: "zhenfa",						
                },
				locks_lines: ["介绍阵法楼"],
            }),
		}
    });

	dialogues["与符篆导师对话"] = new Dialogue({
        name: "与符篆导师对话",
		textlines: {
			"介绍符篆楼": new Textline({
                name: "介绍符篆楼",
                text: "这里是符篆楼，调用天地灵气遵循古代符文的方式实现效果<br>"+
				"上古时期人们主要使用神符来实现各种功能<br>"+
				"操作只需要一个或者几个符号就能完成<br>"+
				"虽然不知道中间发生了啥，这套体系没落了<br>"+
				"后人根据各地发现的物品重新解析学习符号形成了现在的符篆<br>"+
				"不过符篆难画，稍有偏差就会失败，所以要先学会精确书写符号<br>",
				locks_lines: ["介绍符篆楼"],
            }),
		}
    });

	dialogues["与炼丹楼导师对话"] = new Dialogue({
        name: "与炼丹楼导师对话",
		textlines: {
			"介绍炼丹楼": new Textline({
                name: "介绍炼丹楼",
                text: "这里是炼丹楼，学院丹药的主要产出点<br>"+
				"有时候会在任务阁挂所需药材的委托任务<br>",
				unlocks: {	
                    items: [
						{ item_name: "炼丹手法与技巧说明", count: 1 },
					],					
					spec: "huizhang",		
                },
				locks_lines: ["介绍炼丹楼"],
            }),
		}
    });

	// 在 dialogues.js 的适当位置添加

	dialogues["任务阁学姐"] = new Dialogue({
		name: "任务阁学姐",
		textlines: {
			"接取任务": new Textline({
				name: "学姐，有什么任务可以接吗？",
				is_unlocked: false,
				text: "当然有！最近学院周边出现了不少麻烦，正需要人手去处理。<br>"+
					  "一个是【邪恶沼泽】的魔物清剿任务，另一个是【矿山】的资源采集任务。<br>"+
					  "你想接哪个？",
				unlocks: {
					textlines: [{dialogue: "任务阁学姐", lines: ["邪恶沼泽任务", "矿山任务"]}],
				},
				locks_lines: ["接取任务"],
			}),
			"邪恶沼泽任务": new Textline({
				name: "我接取【邪恶沼泽】任务",
				text: "好的，这是任务委托书。<br>"+
					  "邪恶沼泽里到处都是毒沼和吸血藤，你千万要小心。<br>"+
					  "完成任务后回来找我复命。",
				is_unlocked: false,
				locks_lines: ["邪恶沼泽任务"],
				unlocks: {
					locations: ["邪恶沼泽"],
					textlines: [{dialogue: "任务阁学姐", lines: ["提交邪恶沼泽任务"]},{dialogue: "学院飞舟点", lines: ["去邪恶沼泽（特别免费）"]}],
					// 可以添加任务标记
				},
			}),
			"矿山任务": new Textline({
				name: "我接取【矿山】任务",
				text: "矿山那边最近石精泛滥，矿工们都不敢去了。<br>"+
					  "你去清理一下石精，顺便采集一些铁矿和煤矿回来吧。",
				is_unlocked: false,
				locks_lines: ["矿山任务"],
				unlocks: {
					locations: ["矿山"],
					textlines: [{dialogue: "任务阁学姐", lines: ["提交矿山任务"]},{dialogue: "学院飞舟点", lines: ["去矿山（特别免费）"]}],
				},
			}),
			"提交邪恶沼泽任务": new Textline({
				name: "提交邪恶沼泽任务（击杀魔鬼藤母体[BOSS]），奖励3000贡献点",
				text: "",
				is_unlocked: false,
				unlocks: { spec: "submit_zhaoze" },
			}),
			"提交矿山任务": new Textline({
				name: "提交矿山任务（击杀石精霸主[BOSS] + 50铁锭），奖励2000贡献点",
				text: "",
				is_unlocked: false,
				unlocks: { spec: "submit_kuangshan" },
			}),	
			// 在 dialogues.js 里
			"提交邪恶沼泽任务完成": new Textline({
				name: "复命",
				text: "感谢你的付出！后续学院有新的任务会第一时间通知你。",
				is_unlocked: false,
				unlocks: {
					 textlines: [{dialogue: "做好准备，参加新生校内赛", lines: ["前往参加"]}]
                },
				locks_lines: ["提交邪恶沼泽任务完成"],
			}),	
			"提交矿山任务完成": new Textline({
				name: "复命",
				text: "感谢你的付出！后续学院有新的任务会第一时间通知你。",
				is_unlocked: false,
				unlocks: {
					 textlines: [{dialogue: "做好准备，参加新生校内赛", lines: ["前往参加"]}]
                },
				locks_lines: ["提交矿山任务完成"],
			}),			
			// ★ v0.10 可重复委托（不会消失，随时可以再交）
			"常驻委托-药材": new Textline({
				name: "【常驻委托】沼泽药材：沼泽蔓藤×10 + 毒腺草×10 → 800贡献点",
				is_unlocked: true,
				text: "",
				unlocks: { spec: "repeat_turnin:800:沼泽蔓藤=10;毒腺草=10" },
			}),
			"常驻委托-矿石": new Textline({
				name: "【常驻委托】矿脉精铁：铁锭×20 → 600贡献点",
				is_unlocked: true,
				text: "",
				unlocks: { spec: "repeat_turnin:600:铁锭=20" },
			}),
			"常驻委托-荒古莲": new Textline({
				name: "【常驻委托】荒古莲：荒古莲×3 → 1200贡献点",
				is_unlocked: true,
				text: "",
				unlocks: { spec: "repeat_turnin:1200:荒古莲=3" },
			}),
		},
	});

	dialogues["斗技场管理"] = new Dialogue({
		name: "斗技场管理",
		textlines: {
			"single": new Textline({
				name: "报名单场挑战",
				is_unlocked: true,
				text: "",
				unlocks: { spec: "arena_enter_single" },
			}),
			"wave10": new Textline({
				name: "报名十连挑战",
				is_unlocked: true,
				text: "",
				unlocks: { spec: "arena_enter_wave10" },
			}),
			"info": new Textline({
				name: "了解规则",
				is_unlocked: true,
				text:
					"单场入场费 = 你当前资产的 5%（最低 10 万）。<br>" +
					"十连入场费 = 单场的 5 倍，但奖励是 8 倍。<br>" +
					"<br><b>注意</b>：入场费一经缴纳，概不退还。<br>" +
					"中途失败或离开，视作放弃挑战，不退款。<br>" +
					"<br><span style='color:orange'>斗技场对手会针对你的生命恢复进行强化，纯粹拖时间打法无效。</span>",
			}),
		},
	});
/* dialogues["与周远航对话"] = dialogues["与周远航对话"] || {};

(function(){
    const zh = dialogues["与周远航对话"];
    if(!zh || !zh.textlines) return;

    // 第一次升级：魔力抵消器 → 魔力抵消器·壹（由矿山 Boss 解锁）
    if(!zh.textlines["升级魔力抵消器"]) {
        zh.textlines["升级魔力抵消器"] = new Textline({
            name: "升级魔力抵消器（岩心×1 + 晶石碎片×10 + 铁矿石×20）",
            is_unlocked: false,
            text: "升到【壹型】需要：岩心 ×1 + 晶石碎片 ×10 + 铁矿石 ×20。<br>",
            unlocks: { spec: "upgrade_ma_off" },
        });
    }

    // 第二次升级：魔力抵消器·壹 → 魔力抵消器·贰（由沼泽之心解锁）
    if(!zh.textlines["升级魔力抵消器·贰"]) {
        zh.textlines["升级魔力抵消器·贰"] = new Textline({
            name: "升级魔力抵消器·贰（沼泽之心×1 + 沼泽蔓藤×20 + 毒腺草×10 + 荒古莲×1）",
            is_unlocked: false,
            text: "升到【贰型】需要：沼泽之心 ×1 + 沼泽蔓藤 ×20 + 毒腺草 ×10 + 荒古莲 ×1。<br>",
            unlocks: { spec: "upgrade_ma_off_swamp" },
        });
    }
})(); */

    // 阵法商人对话
	dialogues["阵法商人"] = new Dialogue({
		name: "阵法商人",
		textlines: {
			"介绍": new Textline({
				name: "这位道友，有何贵干？",
				is_unlocked: true,
				text: "我这儿出售阵旗和阵法核心，价格公道。<br>" +
						"在这练习可以不用，但是出去布阵这些可是必备物品<br>" +
					  "要购买的话直接跟我交易就行（点左上角【与阵法商人交易】）。",
				locks_lines: ["介绍"],
			}),
		}
	});

    // 影部对话
    dialogues["与影部导师对话"].textlines["邪教线索"] = new Textline({
        name: "有什么任务可以接吗？",
        is_unlocked: false,
        text: "最近沼泽一带出现了邪教活动的踪迹。如果你在沼泽遇到被追杀的人，务必施以援手。",
        unlocks: { locations: ["邪恶沼泽"] },
    });
	
    dialogues["秘法石碑 - 1"] = new Dialogue({
        name: "秘法石碑 - 1",
        textlines: {
            "Speed": new Textline({
                is_unlocked: false,
                name: "参悟融血·疾",
                text: "融血·疾 已加入可选秘法！",
                locks_lines: ["Speed"],
                unlocks: {
                    stances: ["MB_Speed"],
                },
            }), 
            "Power": new Textline({
                is_unlocked: false,
                name: "参悟融血·锐",
                text: "融血·锐 已加入可选秘法！",

                locks_lines: ["Power"],
                unlocks: {
                    stances: ["MB_Power"],
                },
            }), 
        }
    });
    
    dialogues["路人甲"] = new Dialogue({
        name: "路人甲",
        textlines: {
            "shop": new Textline({ 
                is_unlocked: false,
                name: "你好？这附近有商店吗？",
                text: "小丫头，刚从家族里出来的吧？<br>" +
                "燕岗城中心寸土寸金，商店一般都开在16环外。<br>" +
                "距离这里最近的一处是连锁店“燕岗杂货铺”<br>"+"往东再走一里半即可到达",

                unlocks: {
                    traders: ["燕岗杂货铺"],
                },
                locks_lines: ["shop"],
            }), 
        }
    });
    
    dialogues["百兰"] = new Dialogue({
        name: "百兰",
        textlines: {
            "before": new Textline({ 
                is_unlocked: true,
                name: "请问你是？",
                text: "哪来的小丫头，你这点修为一个人出门历练，<br>真的没问题吗？外面的荒兽可是会吃人的。",

                unlocks: {
                    textlines: [{dialogue: "百兰", lines: ["before2"]}],
                },
                locks_lines: ["before"],
            }),
            "before2": new Textline({ 
                is_unlocked: false,
                name: "这位大叔，看不起人可是不对的哦。",
                text: "嘿，谁是大叔啊，信不信我——",

                unlocks: {
                    locations: ["燕岗近郊 - 0"],
                },
                locks_lines: ["before2"],
            }), 
            "defeat": new Textline({ 
                is_unlocked: false,
                name: "等等，大叔你手上拿的是什么？",
                text: "这，这是地图，<br>绘制的是最近新发现的一处藏宝地。",

                unlocks: {
                    textlines: [{dialogue: "百兰", lines: ["defeat2"]}],
                },
                locks_lines: ["defeat"],
            }), 
            "defeat2": new Textline({ 
                is_unlocked: false,
                name: "有更详细的信息吗？",
                text: "有的有的，听说里面有不少好东西，<br>危险度还挺高的，鲜少有人能够活着出来。",

                unlocks: {
                    textlines: [{dialogue: "百兰", lines: ["defeat3"]}],
                },
                locks_lines: ["defeat2"],
            }), 
            "defeat3": new Textline({ 
                is_unlocked: false,
                name: "交出这个，你可以走啦。",
                text: "……也罢。<br>（唉，这次居然栽在一个小丫头手上，<br>运气是真的差，回头要如何和家族交待……）",

                unlocks: {
                    items: [{item_name:"地图-藏宝地"}],
                    //items: ["地图-藏宝地"],
                    locations: ["燕岗近郊 - 1"],
                },
                locks_lines: ["defeat3"],
            }),
            "V0.21 Recover": new Textline({ 
                is_unlocked: false,
                name: "V0.21更新存档请点击此提示获取下一区域访问权限",
                text: "已开启3 - 1区域！",

                unlocks: {
                    locations: ["燕岗近郊 - 1"],
                },
                locks_lines: ["V0.21 Recover"],
            }),
        }
    });
    
    dialogues["地宫老人"] = new Dialogue({
        name: "地宫老人",
        textlines: {
            "dig": new Textline({ 
                is_unlocked: true,
                name: "唔..老人家，想要说什么啊？",
                text: "有些时候，直接打怪收效甚微。<br>" +
                "但是当你用你的镐子取巧，<br>" +
                "便可能产生意想不到的奇效。”<br>"+"不过，也不要贪多...<br>边际收益递减在这里展现的淋漓尽致。",
                
                locks_lines: ["dig"],
            }),
        }
    });

    
    dialogues["纳娜米"] = new Dialogue({
        name: "纳娜米",
        textlines: {
            "1": new Textline({ 
                is_unlocked: true,
                name: "姐姐！",
                text: "可可？！<br>你为什么在这里，这里很危险，<br>听姐姐的话，别胡闹，快回家族去。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米", lines: ["2"]}],
                },
                locks_lines: ["1"],
            }),
            "2": new Textline({ 
                is_unlocked: false,
                name: "不。如果是听话的孩子，这种时候不可能丢下姐姐不管的。",
                text: "……怪姐姐没有说清楚。<br>其实这次探险，是纳布家主默许的。<br>或者说，是他有意安排我来的。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米", lines: ["3"]}],
                },
                locks_lines: ["2"],
            }),
            "3": new Textline({ 
                is_unlocked: false,
                name: "诶，诶？",
                text: "…实不相瞒，在之前的一次荒兽狩猎行动中，<br>家族遭到不明来由的偷袭，损失惨重。<br>"+
                "偷袭者实力非常强大，<br>他利用自己诡异的身法和速度，<br>几乎是以摧枯拉朽般的姿态杀掉了那些族人。<br>"+
                "家主大怒，派出族中最为优秀的精英前去搜寻，<br>并最终——发现了这座藏有宝藏的地宫，<br>将消息散布出去！<br>"+
                "现在，方圆千里的大地级修行者，<br>已经陆续接到消息赶来。<br>可地宫的主人却没有什么动静。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米", lines: ["4"]}],
                },
                locks_lines: ["3"],
            }),
            "4": new Textline({ 
                is_unlocked: false,
                name: "原来是这样吗？有点吓人的感觉。那姐姐，你为什么会……",
                text: "嗯……这一次的对手非常狡猾。<br>如果家族中贸然派出天空级强者，<br>只会引起对方的警觉。<br>"+
                "所以，才会悄悄把我这个不起眼的小辈派来<br>，伪装成冒失的寻常冒险者。<br>并且，现在我的手上，有足以击杀对方的底牌。<br>"+
                "但是下面的荒兽实在太多了。<br>我这边最多只能应付几头，<br>那张底牌又无法暴露，所以才被困在这里。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米", lines: ["5"]}],
                },
                locks_lines: ["4"],
            }),
            "5": new Textline({ 
                is_unlocked: false,
                name: "交给我吧，姐姐。我们就一起，把它们通通干掉！",
                text: "不行不行，太危险了。<br>……等等，可可，你是怎么来到这里的？<br>难道上面的那头荒兽精英，被你解决了？<br>",

                unlocks: {
                    textlines: [{dialogue: "纳娜米", lines: ["6"]}],
                },
                locks_lines: ["5"],
            }),
            "6": new Textline({ 
                is_unlocked: false,
                name: "都说过了，不要小看我啊。而且，如果连这点小问题都帮不了姐姐，那还要我做什么呢。",
                text: "……<br>原来如此，小丫头不知不觉已经长大了吗……<br>好，我知道了。",

                unlocks: {
                    items: [{item_name: "纳娜米"}],
                },
                locks_lines: ["6"],
            }),
        }
    });
    
    dialogues["纳布"] = new Dialogue({
        name: "纳布",
        textlines: {
            "1": new Textline({ 
                is_unlocked: true,
                name: "父亲大人，姐姐。",
                text: "[纳布]都来了啊。可可，娜娜，这次辛苦你们了。<br>[纳娜米]可可，这次我们可是立了大功的呀！<br>城主府居然给了那么多的奖赏。",

                unlocks: {
                    textlines: [{dialogue: "纳布", lines: ["2"]}],
                },
                locks_lines: ["1"],
            }),
            "2": new Textline({ 
                is_unlocked: false,
                name: "是呀……比想象中的奖励还要丰厚很多。",
                text: "[纳布]可可，你是有什么心事吗？<br>[纳娜米]家主前辈，可可她想说的话，自己会说的。<br>不要再问了……<br>[纳布]也罢。毕竟小丫头，今年也十一岁了啊。<br>感觉怎么样？快要突破大地级了吧？",

                unlocks: {
                    textlines: [{dialogue: "纳布", lines: ["3"]}],
                },
                locks_lines: ["2"],
            }),
            "3": new Textline({ 
                is_unlocked: false,
                name: "是的……自地宫一行之后，感触很深，已经隐约触摸到了那道门槛。",
                text: "达到大地级有两种办法呢，<br>第一种是慢慢积累领悟，最终水到渠成。<br>第二种——在历练中快速突破。",

                unlocks: {
                    textlines: [{dialogue: "纳布", lines: ["4"]}],
                },
                locks_lines: ["3"],
            }),
            "4": new Textline({ 
                is_unlocked: false,
                name: "……我不想再等待了。父亲大人，姐姐，我想前往荒兽森林，找寻突破的契机。",
                text: "[纳娜米]可可……<br>[纳布]荒兽森林十分凶险，<br>但你有这份冒险的心，那为父必定支持。<br>"+
                "你在练兵场中捡破烂造的剑和盔甲，<br>从此以后就是你的了。<br>"+
                "还有一张隐藏着传送术式的护身符咒。<br>如果你遇到危险，就使用它。<br>"+
                "[纳娜米]家主前辈，荒兽森林太危险了，<br>把我之前使用的那把镭射枪交给可可吧？<br>"+
                "不行。这虽然能让可可轻松应对困境，<br>但也会少了突破所应有的压力。<br>",

                unlocks: {
                    textlines: [{dialogue: "纳布", lines: ["5"]}],
                },
                locks_lines: ["4"],
            }),
            "5": new Textline({ 
                is_unlocked: false,
                name: "父亲大人，镭射枪是什么？",
                text: "也是时候告诉你这些了。<br>这些东西，牵涉到一个传说。<br>" +
                `<span style="color:lightblue">【天外族群】</span>的传说。<br>待可可你突破到大地级，我会告诉你更多的。`,

                unlocks: {
                    textlines: [{dialogue: "纳布", lines: ["6"]}],
                },
                locks_lines: ["5"],
            }),
            "6": new Textline({ 
                is_unlocked: false,
                name: "这样吗……我明白了。那么，等着我的好消息吧。",
                text: "哼，不让姐姐省心。<br>要加油啊，小丫头。<br>……就像之前一样，一定要安然无恙回来。",

                unlocks: {
                    //items: [{item_name: "纳娜米"}],
                    locations: ["荒兽森林"],
                },
                locks_lines: ["6"],
            }),
        }
    });
    
    dialogues["清野瀑布"] = new Dialogue({
        name: "清野瀑布",
        starting_text: "注视着清野瀑布",
        textlines: {
            "wf1": new Textline({
                is_unlocked: false,
                name: "...",
                text: "父亲大人曾说，外面的世界危险而且残酷。<br>……可我不相信，我想去更远的地方看一看。",
                locks_lines: ["wf1"],
                unlocks: {
                    textlines: [{dialogue: "清野瀑布", lines: ["wf2"]}],
                },
            }), 
            "wf2": new Textline({
                is_unlocked: false,
                name: "...",
                text: "如今也算是历经了一次生死呢，<br>也知道了父亲大人的话是什么意思。",
                locks_lines: ["wf2"],
                unlocks: {
                    spec:"DeathCount-1",
                    textlines: [{dialogue: "清野瀑布", lines: ["wf3"]}],
                },
            }), 
            "wf3": new Textline({
                is_unlocked: false,
                name: "...",
                text: "也许，等真正成为强者的那一天，<br>这个愿望能够实现吧。",
                locks_lines: ["wf3"],
                unlocks: {
                    textlines: [{dialogue: "清野瀑布", lines: ["wf4"]}],
                },
            }), 
            "wf4": new Textline({
                is_unlocked: false,
                name: "瀑布外面是山，山外面是什么？",
                text: "[奇怪的声音]你在害怕什么？<br>你要成为强者！去探索外面的世界！<br>生死的历练，杀不死你，只会让你失败了回到床上！",
                locks_lines: ["wf4"],
                unlocks: {
                    textlines: [{dialogue: "清野瀑布", lines: ["wf5"]}],
                },
            }), 
            "wf5": new Textline({
                is_unlocked: false,
                name: "*不自觉地挥剑*",
                text: "身体渐渐变得越发灵活，敏捷。<br>这些日子以来，所积累下来的沉淀，<br>终于在这一刻被全部激发。！",
                locks_lines: ["wf5"],
                unlocks: {
                    textlines: [{dialogue: "清野瀑布", lines: ["wf6"]}],
                },
            }), 
            "wf6": new Textline({
                is_unlocked: false,
                name: "……发生了什么，我刚才都做了什么。",
                text: "水无心·洪水，水无心·流水，水无心·雨水 已加入可选秘法！",

                locks_lines: ["wf6"],
                unlocks: {
                    stances: ["WH_Power","WH_Speed","WH_Multi"],
                },
            }), 
        }
    });
    dialogues["纳布(江畔)"] = new Dialogue({
        name: "纳布(江畔)",
        starting_text: "与父亲纳布对话",
        textlines: {
            "jp1": new Textline({ 
                is_unlocked: false,
                name: "...",
                text: "可可！你没事吧，这身伤是怎么回事？",
                unlocks: {
                    textlines: [{dialogue: "纳布(江畔)", lines: ["jp2"]}],
                },
                
                locks_lines: ["jp1"],
            }),
            "jp2": new Textline({ 
                is_unlocked: false,
                name: "说来话长……和百家的人在外面打了一架。还好有那张符咒在呢。",
                text: "纳可将之前的事情告诉了纳布，<br>也包括自己受伤后，<br>观想清野瀑布的意外收获。<br><br>[纳布]岂有此理，百家那群混蛋！他们真是该死！<br>不过是眼红我纳家此次所得，便做出此等勾当。<br>那个百兰连大地级都不是，<br>在百家根本没什么地位，说帮他出气只不过是个可耻的借口罢了！",
                unlocks: {
                    textlines: [{dialogue: "纳布(江畔)", lines: ["jp3"]}],
                },
                
                locks_lines: ["jp2"],
            }),
            "jp3": new Textline({ 
                is_unlocked: false,
                name: "这件事……我也有一部分责任。我不该去招惹强大的百家，给家族添麻烦。",
                text: "可可，这不是你的错。<br>最近一段时间不要单独出去了，我会派人保护你。[纳可]我没关系的。父亲大人，您说过的，只有危险的地方才有机遇。",
                unlocks: {
                    textlines: [{dialogue: "纳布(江畔)", lines: ["jp4"]}],
                },
                
                locks_lines: ["jp3"],
            }),
            "jp4": new Textline({ 
                is_unlocked: false,
                name: "我能有现在的实力，也正是拜这次生死危机所赐。",
                text: "",
                unlocks: {
                    spec:"Realm-A3",
                    textlines: [{dialogue: "纳布(江畔)", lines: ["jp5"]}],
                },
                
                locks_lines: ["jp4"],
            }),
            "jp5": new Textline({ 
                is_unlocked: false,
                name: "(省略天外族群的设定)真是令人神往的世界—",
                text: "……也是时候，送你进入家族秘境磨炼了。要知道，进入纳家秘境的标准，就是实力达到大地级中期。",
                unlocks: {
                    textlines: [{dialogue: "纳布(江畔)", lines: ["jp6"]}],
                },
                
                locks_lines: ["jp5"],
            }),
            "jp6": new Textline({ 
                is_unlocked: false,
                name: "诶，家族秘境吗？",
                text: "",
                unlocks: {
                    spec:"Realm-A4",
                    locations: ["纳家秘境"],
                },
                
                locks_lines: ["jp6"],
            }),
        }
    });
    dialogues["秘境心火精灵"] = new Dialogue({
        name: "秘境心火精灵",
        textlines: {
            "xh1": new Textline({ 
                is_unlocked: false,
                name: "哼~知道我的厉害了吗？",
                text: "饶命，饶命——<br>小的只是秘境诞生的“灵”，<br>根本没有家底或者资源哇...",
                unlocks: {
                    textlines: [{dialogue: "秘境心火精灵", lines: ["xh2"]}],
                },
                
                locks_lines: ["xh1"],
            }),
            "xh2": new Textline({ 
                is_unlocked: false,
                name: "诶，在这样的核心区域，你应该也有秘境的一些权限吧",
                text: "啊对的对的！<br>我可以帮您调节秘境的灵阵功率！<br>这样您就可以得到更多的战斗领悟了！",
                unlocks: {
                    textlines: [{dialogue: "秘境心火精灵", lines: ["check"]},{dialogue: "秘境心火精灵", lines: ["powerup"]},{dialogue: "秘境心火精灵", lines: ["powerdown"]},{dialogue: "秘境心火精灵", lines: ["powermax"]}],
                    locations: ["纳家秘境 - ∞"],
                },
                
                locks_lines: ["xh2"],
            }),
            "check": new Textline({ 
                is_unlocked: false,
                name: "现在灵阵功率开了多少哇？",
                text: "",
                unlocks: {
                    textlines:[{dialogue: "秘境心火精灵", lines: ["powermax"]}],
                    spec: "A6-check"
                },
            }),
            "powerup": new Textline({ 
                is_unlocked: false,
                name: "提高一层灵阵功率\\o/",
                text: "",
                unlocks: {
                    spec: "A6-up"
                },
            }),
            "powerdown": new Textline({ 
                is_unlocked: false,
                name: "降低一层灵阵功率T_T",
                text: "",
                unlocks: {
                    spec: "A6-down"
                },
            }),
            "powermax": new Textline({ 
                is_unlocked: false,
                name: "将灵阵功率提高到当前上限(ノ▼Д▼)ノ",
                text: "",
                unlocks: {
                    spec: "A6-max"
                },
            }),
        }
    });
    dialogues["纳鹰"] = new Dialogue({
        name: "纳鹰",
        starting_text: "和结界湖的神秘强者对话",
        textlines: {
            "nb1": new Textline({ 
                is_unlocked: true,
                name: "……这位前辈，您是？",
                text: "呵呵，你还不认识我吗？<br>确实，距我陨落，也已经过去数千年之久了吧。<br>想当初，我追随燕岗城主创下战功，<br>在燕岗城中建立起纳家，<br>也没有想到家族能走到如今这一步。",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb2"]}],
                },
                
                locks_lines: ["nb1"],
            }),
            "nb2": new Textline({ 
                is_unlocked: false,
                name: "……您是纳家的先祖！这……怎么可能，长老和父亲都说您……",
                text: "不必惊讶，我确实是纳家的先祖，名为纳鹰。<br>如今纳家的后人，也无人知晓我这道意念，<br>隐藏在秘境之中。<br> 若是为人知晓，只怕这秘境，<br>就要被那群探险者掀个天翻地覆吧。<br>",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb3"]}],
                },
                
                locks_lines: ["nb2"],
            }),
            "nb3": new Textline({ 
                is_unlocked: false,
                name: "这是怎么回事，当年您遭遇了什么变故，才变成这个样子？",
                text: "呵呵，小丫头，别急。<br>这也不过是一段无聊的往事罢了。<br>当年，我为了筹集一笔交易的材料，<br>铤而走险，深入危险的血魔海，<br>猎取强大的荒兽。<br>在血魔海，我不慎中了圈套，<br>沦为一位<span style='color:pink'>领域级</span>强者的灵魂奴仆。<br>那强者……恐怕与燕岗城主实力相差无几。<br>",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb4"]}],
                },
                
                locks_lines: ["nb3"],
            }),
            "nb4": new Textline({ 
                is_unlocked: false,
                name: "...",
                text: "这些强者缔结灵魂奴仆，<br>无非就是想要获得一个强大的“炮灰”罢了。<br>当时的我，根本就无法逃脱。<br>那些灵魂奴仆，终生服从于主人，没有自由，<br>死亡随时会降临到头顶。<br>大多数都在没日没夜经受各种危险之后，悲惨死去！<br>为了摆脱这种宿命，我选择自毁灵魂！<br>并且将意识转移到这一缕念头上。<br>这道念头，原本是寄存在家族秘境之中，<br>以备与家族传讯，此时却是派上了用场。",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb5"]}],
                },
                
                locks_lines: ["nb4"],
            }),
            "nb5": new Textline({ 
                is_unlocked: false,
                name: "啊...",
                text: "",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb6"]}],
                    spec: "A7-begin",
                },
                
                locks_lines: ["nb5"],
            }),
            "nb6": new Textline({ 
                is_unlocked: false,
                name: "我……可以吗？<br>有什么我能帮到前辈的，请尽管说吧。",
                text: "你的火元素领悟已有小成，<br>但提升空间仍然很大。<br>那领域境界的强者，<br>能够张开蕴含法则感悟的【领域】对敌，<br>我也曾见识他施展过几次。<br>数千年过去，我对这领域也有了自己的几分见解。<br>现在，我便将自己对这等秘法的领悟，<br>传授于你。你仔细听好。<br>",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb7"]}],
                },
                
                locks_lines: ["nb6"],
            }),
            "nb7": new Textline({ 
                is_unlocked: false,
                name: "是，晚辈遵命。",
                text: "纳鹰伸出手指，点在了纳可眉心处，<br>顿时，庞杂的信息涌入了她的脑海中，<br>令她一时间沉浸在种种玄妙的领悟意境之内。<br>过了片刻后，纳可睁开眼睛，<br>眼底闪烁着兴奋的光芒。<br>她能感受到这些领悟对她的帮助有多大。<br>  [纳可]前辈，谢谢您。<br>我对之后的路，已经有了清晰的认知。<br>[纳鹰]谢就不必了。<br>我想，我的传承到这里也差不多快结束了。<br>接下来，你要做的是好好努力提升自己，<br>等我再次苏醒之后，希望看见你更上一层楼。<br>",
                unlocks: {
                    textlines: [{dialogue: "纳鹰", lines: ["nb8"]}],
                    spec: "A7-exp",
                },
                
                locks_lines: ["nb7"],
            }),
            "nb8": new Textline({ 
                is_unlocked: false,
                name: "前辈您……要沉睡了？",
                text: "  呵呵，一缕念头自是无法长期维持。<br>下一次，就不知道什么时候才能醒了。<br>如果你希望检验自己——<br>去这片结界湖的深处。<br>那里有一些结界里自然滋生的“灵”，<br>诞生了意识，想要反抗和挣脱结界。<br>为了秘境的稳固，这个任务便交予你。<br>去吧，我就不打扰了。",
                unlocks: {
                    locations: ["结界湖 - 1"],
                },
                
                locks_lines: ["nb8"],
            }),
        }
    });
    
    dialogues["纳娜米(废墟)"] = new Dialogue({
        name: "纳娜米(废墟)",
        textlines: {
            "fx1": new Textline({ 
                is_unlocked: true,
                name: "姐姐，这片庞大的废墟……就是曾经的声律城所在地吗？",
                text: "是的。据传那位天外来客，<br>操纵着一艘庞大的飞行物，<br>被称之为“D9级飞船”的宫殿类奇宝。<br>那奇宝将整座城池炸成了废墟，<br>令我血洛大陆一方死伤惨重。<br>最终——靠着几百位城主级别强者的合力围攻，<br>甚至还有一位通天彻地的存在出手，<br>才终于将那奇宝击落！",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx2"]}],
                },
                
                locks_lines: ["fx1"],
            }),
            "fx2": new Textline({ 
                is_unlocked: false,
                name: "……几百位城主级！临近十几座领的强者，已经齐聚在此了吗？",
                text: "至少来了一多半呢。<br>可当强者们攻入“D9飞船”之内，<br>才发现那天外来客根本就不在里面。<br>我们低估了天外来客，<br>他早就已经悄悄放出上百艘小型的，<br>被称为“B9飞船”的飞行物，欲要逃跑。",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx3"]}],
                },
                
                locks_lines: ["fx2"],
            }),
            "fx3": new Textline({ 
                is_unlocked: false,
                name: "D9，B9。感觉上，像是某种划分一样，是什么呢……",
                text: "谁知道呢。<br>的确，这种小型飞行物，材质仅仅是珍宝级，<br>可体型小，速度快，一时间无人能够发现它的踪迹。<br>还是那位大人物亲自出手，<br>在他的灵魂探测范围内，<br>一切都无所遁形。<br>最终，强者们在接近第十八层云层之下，<br>拦截了他搭乘的那艘珍宝飞船，<br>并将所有的飞船尽数击毁。",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx4"]}],
                },
                
                locks_lines: ["fx3"],
            }),
            "fx4": new Textline({ 
                is_unlocked: false,
                name: "呼……跌宕起伏呢。我们的目的，就是去寻找那些掉落的“飞船”，搜寻所需的宝物吧？",
                text: "正是。那座主战的飞船奇宝，<br>之中的宝藏，此刻正在被云霄级之上的强者抢夺。<br>而我们的目标，却是那些小型的飞船。<br>不过——还有一个目标，<br>可可，就在你的眼前。<br>声律城的废墟。",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx5"]}],
                },
                
                locks_lines: ["fx4"],
            }),
            "fx5": new Textline({ 
                is_unlocked: false,
                name: "声律城的……废墟？",
                text: "嗯，没错。曾经繁荣昌盛的声律城，<br>化作废墟之后，众多原住民死去，<br>遗落下不少东西。家主大人已经下令，<br>纳家全体分开搜寻，<br>找到有用的财物、宝物之后——",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx6"]}],
                },
                
                locks_lines: ["fx5"],
            }),
            "fx6": new Textline({ 
                is_unlocked: false,
                name: "等一下，姐姐，这种做法……不好吧。这座城池的人，难道不会无法安息吗？",
                text: "可可，姐姐只知道，<br>只要能够让纳家更快发展起来，<br>这些事情都是值得的。<br>如今，临近城池所有大小势力，都在做同样的事情。<br>我们想要争取到更多，并非容易，<br>更没有时间为那些难民感到悲痛。",
                unlocks: {
                    textlines: [{dialogue: "纳娜米(废墟)", lines: ["fx7"]}],
                },
                
                locks_lines: ["fx6"],
            }),
            "fx7": new Textline({ 
                is_unlocked: false,
                name: "……我，我听姐姐的。",
                text: "（如果燕岗城发生了同样的事情，大家……也会这样对待我们吗？）",
                unlocks: {
                    textlines: [{dialogue: "声律城难民", lines: ["fx8"]}],
                    
                    locations: ["声律城废墟 - 1"],
                },
                
                locks_lines: ["fx7"],
            }),
        }
    });
    dialogues["声律城难民"] = new Dialogue({
        name: "声律城难民",
        textlines: {
            "fx8": new Textline({ 
                is_unlocked: false,
                name: "……你渴了吗？我去帮你找水。",
                text: "谢谢你，小姑娘，但是没有必要。<br>多亏了这次遭难，我欠城主府的债务就不需要还了。<br>过一会，我还会去城里，<br>这城里天空乃至云霄级的身家，<br>可有不少留在了里面。<br>哪怕只是一位强者的部分家当，<br>也足以令我后半生无忧，哈哈哈——",
                unlocks: {
                    textlines: [{dialogue: "声律城难民", lines: ["fx9"]}],
                },
                
                locks_lines: ["fx8"],
            }),
            "fx9": new Textline({ 
                is_unlocked: false,
                name: "……那，那打扰了。",
                text: "(说起来...回燕岗城之后要不要找城主府,<br>借个<span class='coin coin_moneyT'>10B,8B</span>的呢?)<br>如果燕岗城发生了同样的事情，<br>至少有了重新开始的资源。",
                unlocks: {
                },
                
                locks_lines: ["fx9"],
            }),
        }
    });
    
    dialogues["心魔(战场)"] = new Dialogue({
        name: "心魔(战场)",
        starting_text: "停下来，稳定心神",
        textlines: {
            "zc1": new Textline({ 
                is_unlocked: true,
                name: "刚出城就有刺鼻的血腥味传来……好难受。",
                text: "只这一个天外来客，<br>便造成这么多的强者陨落。<br>我必须保持清醒，不能制造无谓的杀戮。<br>不然……只会在这条路上越走越远。<br>",
                unlocks: {
                    textlines: [{dialogue: "心魔(战场)", lines: ["zc2"]}],
                    locations: ["声律城战场 - 1"],
                },
                
                locks_lines: ["zc1"],
            }),
            "zc2": new Textline({ 
                is_unlocked: false,
                name: "……(检查过往的经历)",
                text: "",
                unlocks: {
                    spec: "A8-killcount",
                },
            }),
        }
    });
    
    dialogues["御兰"] = new Dialogue({
        name: "御兰",
        starting_text: "观赏御兰与昊荒的强者之战",
        textlines: {
            "yl1": new Textline({ 
                is_unlocked: false,
                name: "...",
                text: "[昊荒]御兰！又是你，<br>这艘飞船是我圣荒城的人先发现的，<br>难不成你兰陵城，还要继续死皮赖脸相争？",
                unlocks: {
                    textlines: [{dialogue: "御兰", lines: ["yl2"]}],
                },
                
                locks_lines: ["yl1"],
            }), 
            "yl2": new Textline({ 
                is_unlocked: false,
                name: "（飞船！有飞船的消息？）",
                text: "[御兰]我的昊将军，您说什么呢？<br>这次，可是您圣荒城的人马故意挑衅，<br>兰陵城不过是正当防卫罢了。<br>[昊荒]既然你如此不识时务，那我也没有必要跟你多废话！<br>就凭你这点人，也想破我等的荒门大阵，<br>简直是痴心妄想！",
                unlocks: {
                    textlines: [{dialogue: "御兰", lines: ["yl3"]}],
                },
                
                locks_lines: ["yl2"],
            }),
            "yl3": new Textline({ 
                is_unlocked: false,
                name: "诶，已经交上手了吗？战斗好精彩呀。",
                text: "(激烈的巨剑特效)<br>(激烈的雷击特效)<br><br>[纳可]呼……隔着这么远的距离，<br>都能清晰感觉到那些骇人的能量余波。",
                unlocks: {
                    textlines: [{dialogue: "御兰", lines: ["yl4"]}],
                },
                
                locks_lines: ["yl3"],
            }),
            "yl4": new Textline({ 
                is_unlocked: false,
                name: "...",
                text: "但比起害怕，<br>能够亲眼得见这些强大精妙的秘法被施展出来，<br>真是令人兴奋。<br>感觉——脑海深处的那些领悟，<br>已经有一部分化为了自己的东西。",
                unlocks: {
                    flags: ["is_realm_enabled"],
                },
                
                locks_lines: ["yl4"],
            }),
        }
    });
    
    dialogues["皎月神像"] = new Dialogue({
        name: "皎月神像",
        starting_text: "参拜战场中的皎月之神像",
        textlines: {
            "jy1": new Textline({ 
                is_unlocked: false,
                name: "(恭敬地拜三拜)",
                text: "[皎月投影]<br>(这是一条自动回复)<br>都什么时代了，别整那老一套了，<br>整点刀币给咱上供就成。<br>作为回报，你可以得到皎月的祝福...<br><br>对了，生命力越雄厚的祝福消耗越大，<br>所以得加钱。<br><span class='realm_sky'>天空级四阶</span>以上的修者也算了，<br>这个小神像承载不了太强的力量投影。",
                unlocks: {
                    textlines: [{dialogue: "皎月神像", lines: ["jy2"]},{dialogue: "皎月神像", lines: ["jy3"]}],
                },
                
                locks_lines: ["jy1"],
            }), 
            "jy2": new Textline({ 
                is_unlocked: false,
                name: "(查询目前赐福与消耗信息)",
                text: "",
                unlocks: {
                    spec: "JY-check",
                },
            }), 
            "jy3": new Textline({ 
                is_unlocked: false,
                name: "(上供刀币获取赐福)",
                text: "",
                unlocks: {
                    spec: "JY-sacrifice",
                },
            }), 
        }
    });


    
    dialogues["纳娜米(飞船)"] = new Dialogue({
        name: "纳娜米(飞船)",
        textlines: {
            "nnm1": new Textline({ 
                is_unlocked: false,
                name: "姐姐！你怎么在这里？",
                text: "[纳可]……姐姐？戳一戳。<br>纳可歪了歪头，<br>自己的姐姐好像并没有什么反应，<br>她此刻正在专心致志地看着手里的一本书。<br>[纳可]书脊上写着……《基因原能运用 - 灵体之术》？<br>姐姐她，好像沉浸在这本书里，<br>似乎有所顿悟，还是不要打扰她了……。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm2"]}],
                },
                locks_lines: ["nnm1"],
            }),
            "nnm2": new Textline({ 
                is_unlocked: false,
                name: "纳可默默地守在一边，转眼间便是三个时辰过去。",
                text: "[纳娜米]原来如此，怪不得呢。<br>这本书讲得真是详细，短短时间就有这么大收获，<br>简直太棒了！<br>她把手中的书扔到一旁，<br>然后站起身来，伸了个懒腰，<br>望向旁边，纳可正用怨念的眼神盯着她。<br>[纳娜米/纳可]哇啊啊啊啊！！",

                unlocks: {
                    textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm3"]}],
                },
                locks_lines: ["nnm2"],
            }),
            "nnm3": new Textline({ 
                is_unlocked: false,
                name: "干什么啊姐姐！为什么突然发出那种声音！",
                text: "[纳娜米]可，可可，你，你什么时候在这里的？<br>我还以为是那些铁皮怪物来了……<br>[纳可]嗯，三个时辰吧，<br>不管怎么喊姐姐都没有回应。<br>[纳娜米]呜呜，都是姐姐不好，让你担心了。刚才那本修行书，似乎有一种吸引力，不自觉就沉浸进去了。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm4"]}],
                },
                locks_lines: ["nnm3"],
            }),
            "nnm3": new Textline({ 
                is_unlocked: false,
                name: "但是姐姐，2亿的灵体值只要敌人有200万敏捷就免疫了，这里敌人的敏捷都超过200万...",
                text: "[纳娜米]诶，可可，你刚才说了什么。<br>[纳可]以我对这个游戏的了解，<br>只要不学牵制，都不会有坏处啦。<br>[纳娜米]……现在的设定是这样子的吗？！<br>两人交换着这次舰船之行的收获，<br>以及路上的所见所闻。<br>[纳娜米]我找到的情报，很多都是来自于这书架上的书籍。<br>里面似乎记载了天外族群的不少讯息，<br>可惜比较核心的内容却只字未提。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm4"]}],
                },
                locks_lines: ["nnm3"],
            }),
            "nnm4": new Textline({ 
                is_unlocked: false,
                name: "姐姐，你说这些傀儡被天外族群叫做“科技造物”？而且路上的那些，很多都属于“A9”和“B1”级？",
                text: "[纳娜米]是的，如果树上的记载属实，<br>A、B、C三个等次，相当于大地、天空、云霄级，<br>而之后的数字则与小境界依次对应。<br>[纳可]那“A9”级，是大地级九阶吗？<br>但我在路上见到的，比如那个蓝皮怪物……<br>恐怕都相当于初入天空级的战力了吧。<br>[纳娜米]只能认为……天外族群的划分，更为严格。<br>比血洛世界要高出半级以上<br>可可，你现在好强。<br>如果没有镭射枪的话，如今的我，<br>是拿那些科技造物毫无办法的。",

                unlocks: {
                    textlines: [{dialogue: "纳娜米(飞船)", lines: ["nnm5"]}],
                },
                locks_lines: ["nnm4"],
            }),
            "nnm5": new Textline({ 
                is_unlocked: false,
                name: "还好吧，哼哼。那姐姐，我们现在要做什么？",
                text: "[纳娜米]都已经来到这里了，自然是继续前进。<br>天外来客的飞船啊……<br>不知道多少年才能见一回呢。<br>即使抛开可能的各种珍贵宝物不谈，我还想试试新学会的领悟呢。<br>[纳可]那个真的没有用处...<br>姐姐，要不要趁着新月接受一份皎月祝福，<br>然后喝了这瓶回风药水啊？<br>保证可以把你的伤害提高一倍还多！<br>以你的血量，只要十六个大钱就可以接受祝福！<br><br>[纳娜米]诶...算了吧，<br>我们都已经在飞船里面了，<br>总不能一路跑出去找神像..",

                unlocks: {
                    items: [{item_name: "纳娜米(飞船)",quality:130}],
                },
                locks_lines: ["nnm5"],
            }),
        }
    });
    
    dialogues["核心反应堆"] = new Dialogue({
        name: "核心反应堆",
        starting_text: "使用 [核心反应堆]",
        textlines: {
            "reactor": new Textline({ 
                is_unlocked: true,
                name: "使用 [核心反应堆]",
                text: "...",
                unlocks: {
                    spec:"A7-reactor",
                },
            }),
        }
    });

    dialogues["纳布(沼泽)"] = new Dialogue({
        name: "纳布(沼泽)",
        textlines: {
            "zz1": new Textline({ 
                is_unlocked: true,
                name: "...",
                text: "没人能够想到，<br>天外来客飞船坠落后的辐射，<br>竟能让如此之多的荒兽产生变异。<br>这或许是外来者最后的报复……<br>这些荒兽变得比之前更强大、更凶残。<br>大量天空级乃至云霄级的荒兽诞生，兽潮产生。",
                unlocks: {
                    textlines: [{dialogue: "纳布(沼泽)", lines: ["zz2"]}],
                },
                locks_lines: ["zz1"],
            }),
            "zz2": new Textline({ 
                is_unlocked: false,
                name: "父亲大人以前经历过兽潮吗？是什么样子的？",
                text: "[纳布]顾名思义……<br>无数发疯的荒兽冲击人类的城镇，<br>众多弱小的平民家破人亡，流离失所。<br>[纳可]……好可怜……<br>[纳布]可可，此次城主府开出了丰厚的奖励，<br>乃是几大领在天外来客的身上所得。<br>只要猎杀荒兽并带回证明，就能领取奖励。",
                unlocks: {
                    textlines: [{dialogue: "纳布(沼泽)", lines: ["zz3"]}],
                },
                locks_lines: ["zz2"],
            }),
            "zz3": new Textline({ 
                is_unlocked: false,
                name: "父亲大人，姐姐她现在，已经跟着家族的第一批队伍出发了吗？",
                text: "",
                unlocks: {
                    spec:"3-1-nanami",
                    textlines: [{dialogue: "纳布(沼泽)", lines: ["zz4"]}],
                },
                locks_lines: ["zz3"],
            }),
            "zz4": new Textline({ 
                is_unlocked: false,
                name: "……明白",
                text: "好了，时间也差不多了，<br>纳家的下一批队伍已经开拨，<br>那就收拾心情出发吧。<br>有燕岗城大部队的超级强者开路，<br>就不用担心碰到游荡的领域，云霄级兽王了。",
                unlocks: {
                    
                    locations: ["赫尔沼泽"],
                },
                locks_lines: ["zz4"],
            }),
        }
    });

    dialogues["结界湖转化器"] = new Dialogue({
        name: "结界湖转化器",
        starting_text: "使用<img src='image/item/B3_ear.png'>荒兽凭证兑换物品(包括转化器)",
        textlines: {
            "jjh": new Textline({ 
                is_unlocked: true,
                name: "转化<img src='image/item/barrierlake_heart.png'>结界湖之心(需要结界湖之心位于装备栏)",
                text: "",
                unlocks: {
                    spec:"jjhzx",
                },
            }),
            "pz-my": new Textline({ 
                is_unlocked: true,
                name: "兑换<img src='image/item/mythril_ingot.png'>秘银锭(30:1)",
                text: "",
                unlocks: {
                    spec:"pz-my",
                },
            }),
            "pz-bs": new Textline({ 
                is_unlocked: true,
                name: "兑换<img src='image/item/gem51_200k.png'>史诗黄宝石(80:1)",
                text: "",
                unlocks: {
                    spec:"pz-bs",
                },
            }),
            "pz-Bq": new Textline({ 
                is_unlocked: true,
                name: "兑换<img src='image/item/1B.png'>紫色刀币(250:1)",
                text: "",
                unlocks: {
                    spec:"pz-Bq",
                },
            }),


            //20:1 宝石
            //40:1 秘银
            //250:1 紫刀币
        }
    });

    dialogues["峰"] = new Dialogue({
        name: "峰",
        starting_text: "和铁甲青年对话",
        textlines: {
            "lf1": new Textline({ 
                is_unlocked: false,
                name: "你，你……",
                text: "[???]谢谢。<br>[纳可]你是谁，为什么会出现在这种地方？<br>也太可疑了吧！<br>[???]呃……我看上去很可疑吗？",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf2"]}],
                },
                locks_lines: ["lf1"],
            }),
            "lf2": new Textline({ 
                is_unlocked: false,
                name: "还有，你知道刚才有多危险吗，那个大家伙可是天空级四阶！",
                text: "[???]是吗，天空级四阶……<br>(根据情报，也就是对应恒星级四阶。)<br>以你的实力，对付刚才那头荒兽，<br>也是有不小风险的吧？<br>即使这样，也不惜出手帮助别人？",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf3"]}],
                },
                locks_lines: ["lf2"],
            }),
            "lf3": new Textline({ 
                is_unlocked: false,
                name: "举手之劳而已，才不要你管呀，是在小瞧我吗？",
                text: "",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf4"]}],
                    spec: "lf-1",
                    flags: ["is_moonwheel_unlocked"],
                },
                locks_lines: ["lf3"],
            }),
            "lf4": new Textline({ 
                is_unlocked: false,
                name: "……等等！不许走！",
                text: "[???]还有什么事吗？<br>[纳可]你……<br>既然你这么厉害，那就带我走出森林吧。<br>我找不到回去的路了。<br>[???]呵呵，好。小丫头，你叫什么名字。<br>[纳可]……<br><br>纳可，我的名字。你呢？<br>[峰]我叫，<span style='color:aqua'>【峰】</span>",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf5"]}],
                },
                locks_lines: ["lf4"],
            }),
            "lf5": new Textline({ 
                is_unlocked: false,
                name: "………………路上，两人逐渐畅谈起来。",
                text: "[纳可]（怎么说呢……<br>这个家伙，虽然刚才看见的时候，<br>感觉表现得很奇怪。）<br>（但一路走下来，<br>意外地感觉很好相处的样子。）<br>峰……你的年龄应该比我大，<br>那我就称呼你一声峰大哥好了。<br>不介意的话，叫我可可吧。<br>[峰]好啊。可可，你刚才说，<br>这里是燕岗领的势力范围中心？<br>而我们要去的，<br>是燕岗领的【领地主城】燕岗城？",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf6"]}],
                },
                locks_lines: ["lf5"],
            }),
            "lf6": new Textline({ 
                is_unlocked: false,
                name: "是的，只不过兽潮来袭，",
                text: "[纳可]燕岗领的强者都在抵御兽潮，<br>所以城里暂时没什么人呢。<br>[峰]那么……出了森林之后，<br>就麻烦你带路了。<br><br>【峰】加入了队伍！",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf7"]}],
                    items: [{item_name: "峰"}],
                },
                locks_lines: ["lf6"],
            }),
            "lf7": new Textline({ 
                is_unlocked: false,
                name: "有情况！",
                text: "(百方带着一帮百家人出现！)<br>[百方]哈哈，我当是谁，<br>原来是纳可小姐。<br>(反转:我方雷冬出现)<br>(激烈的对峙)<br>(反转:敌方百炎塔出现)<br>(另一轮激烈的对峙)<br>(反转：敌方被峰大哥吓跑)",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf8"]}],
                },
                locks_lines: ["lf7"],
            }),
            "lf8": new Textline({ 
                is_unlocked: false,
                name: "异变再生！",
                text: "(百家人被13斧抢劫了！)<br>(百家人因为缺少牵制药水打不过13斧！)<br>(百炎塔逃到纳可面前喊救命！)<br>(13斧的人以为好东西在纳可身上准备抢劫！)<br><br>该说不说，还真有个<span class='coin coin_moneySp'>1.21Δ</span>的好东西...<br>(<span class='coin coin_moneySp'>1.21Δ</span>暴起把13斧全杀了！)<br>(雷叔突然激动地要求纳可和峰交好！)",
                unlocks: {
                    textlines: [{dialogue: "峰", lines: ["lf9"]}],
                },
                locks_lines: ["lf8"],
            }),
            "lf9": new Textline({ 
                is_unlocked: false,
                name: "这都什么乱七八糟的...",
                text: "[峰]呵呵，没什么。暂且安全了，<br>先赶路吧。有什么话到了主城再说。<br>[纳可]呜，这个家伙到底怎么回事，<br>这么强为什么不早点说啊！<br>之前花那么大力气救他，<br>其实那只蛮咕兽身上加亿层光环都打不动他！",
                unlocks: {
                    locations: ["黑暗森林 - 3"],
                },
                locks_lines: ["lf9"],
            }),
            "lf10": new Textline({ 
                is_unlocked: false,
                name: "呼啊——终于除了那片黑漆漆的森林。",
                text: "[雷冬]峰大人，这城里我非常熟，<br>如果您有什么想去的地方……<br>[峰]不必了……我们就在此分开吧。<br>[纳可]分开……吗？<br>(纳可严重掠过一抹失落)<br>[峰]对了，这燕岗城最好的住宿地是哪里？<br>[纳可]飞云阁<br>[峰]嗯，如果你想找我，就去飞云阁吧。<br><br>【峰】离开了队伍！",
                unlocks: {
                    locations: ["飞云阁"],
                    spec:"lf-leave",
                },
                locks_lines: ["lf10"],
            }),
        }
    });
    
    dialogues["峰(飞云)"] = new Dialogue({
        name: "峰(飞云)",
        starting_text: "和峰大哥对话",
        textlines: {
            "lf11": new Textline({ 
                is_unlocked: true,
                name: "峰大哥你……有什么想问的吗？",
                text: "小家伙，你现在使用的秘法，<br>是从哪里得来的？",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf12"]}],
                },
                locks_lines: ["lf11"],
            }),
            "lf12": new Textline({ 
                is_unlocked: false,
                name: "……两年以前，在“天外来客”的飞船上找到的。",
                text: "[峰]这套秘法仅仅包含基础内容，<br>尚有不很多不完善之处。<br>我且给你一套更深层次的秘法来研习。<br><br>峰手指轻弹，两条光线飞射出去，钻进了纳可眉心。<br>纳可只感觉到脑袋一阵胀痛，<br>随后突然涌现出了许多知识。<br><br>映星花·繁星，映星花·巨星，映星花·花海<br> 已加入可选秘法！",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf13"]}],
                    stances: ["SF_Power","SF_Lucky","SF_Multi"],
                },
                locks_lines: ["lf12"],
            }),
            "lf13": new Textline({ 
                is_unlocked: false,
                name: "……这次抵御兽潮，",
                text: "[纳可]城主府给予前几名的奖励，<br>恐怕都比不上峰大哥给的这些呢。<br>[峰]兽潮吗？<br>说起来，这其中也有蹊跷。<br>看似是由于飞船坠落所导致，<br>但据我了解，那【D9飞船】里<br>有一台超大的反应堆，<br>而这片大陆缺少安全运行它的知识。",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf14"]}],
                },
                locks_lines: ["lf13"],
            }),
            "lf14": new Textline({ 
                is_unlocked: false,
                name: "...?",
                text: "这种原能反应堆每次爆炸，<br>都会泄露许多【原能辐射】。<br>根据现场的痕迹来看，<br>为了炼制一批【极品进化结晶】，<br>这台反应堆足足爆炸了58次。",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf15"]}],
                },
                locks_lines: ["lf14"],
            }),
            "lf15": new Textline({ 
                is_unlocked: false,
                name: "诶——可是死了这么多人啊，为什么……",
                text: "只要万千弱者的牺牲，<br>能换来一位强者的突破，<br>对族群的价值便远大于那万千弱者。<br>而且，变异后的荒兽材料价值更高，<br>也是合适的历练对象。<br>无法接受吗？没关系。<br>说到底，我并未炸过核心反应堆。<br>这终归只是我的推断罢了。",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf16"]}],
                },
                locks_lines: ["lf15"],
            }),
            "lf16": new Textline({ 
                is_unlocked: false,
                name: "突然……对于抵御兽潮没有什么兴趣了。",
                text: "这些都是【强者】所必须认识到的东西。<br>比起抵御兽潮，<br>或许有一个地方更适合你。<br>在燕岗城以东约万里的地带，<br>有一处隐秘之地，<br>似乎时间的流速在那里被加快了。",
                unlocks: {
                    textlines: [{dialogue: "峰(飞云)", lines: ["lf17"]}],
                },
                locks_lines: ["lf16"],
            }),
            "lf17": new Textline({ 
                is_unlocked: false,
                name: "可是峰大哥，为什么你自己不去呢……",
                text: "没有必要，那些东西是一位域主……<br>领域级强者留下的，<br>打包带走也没有<span class='coin coin_moneySp'>0.01Δ</span>，<br>对我而言没有意义。<br>记住，一定要小心，<br>我且在你的身上留下一道精神印记，<br>遇到危险时，用它来与我沟通。<br><br>",
                unlocks: {
                    locations: ["纯白冰原"],
                },
                locks_lines: ["lf17"],
            }),
        }
    });

    dialogues["纳娜米(冰原)"] = new Dialogue({
        name: "纳娜米(冰原)",
        textlines: {
            "by1": new Textline({ 
                is_unlocked: true,
                name: "好冷啊……姐姐。为什么燕岗领地图上没有这片雪原的标注？",
                text: "这里，应该就是那神秘强者峰所说的地方了。<br>环境确实很恶劣，低温加上冰元素，<br>估计大地级在这里都有冻死的风险。",
                //冰元素设定：微型而懒惰的拉普拉斯妖怪，可以在气温并不十分离谱的情况下制造负热量，吸收人的能量

                unlocks: {
                    textlines: [{dialogue: "纳娜米(冰原)", lines: ["by2"]}],
                },
                locks_lines: ["by1"],
            }),
            "by2": new Textline({ 
                is_unlocked: false,
                name: "受不了呀，太冷了，还是张开火焰领域取暖吧。",
                text: "[纳娜米]不要把领域用来做这个...<br>不对，可可，你的火焰领域关过吗？<br>[纳可]诶...<br>总之姐姐你靠过来一点！<br><br>纳娜米加入了队伍！能力的效力增加了5%！",
                //火焰领域设定：高温会让冰元素活化，释放出负热量，但高温领域的量级高于一小片区域的冰元素，起到驱散效果

                unlocks: {
                    items: [{item_name: "纳娜米(冰原)",quality:160}],
                },
                locks_lines: ["by2"],
            }),
        }
    });


    dialogues["极寒相变引擎"] = new Dialogue({
        name: "极寒相变引擎",
        starting_text: "使用 [极寒相变引擎]",
        textlines: {
            "engine": new Textline({ 
                is_unlocked: false,
                name: "使用 [极寒相变引擎]",
                text: "...",
                unlocks: {
                    spec:"freezing-engine",
                },
            }),
        }
    });

    dialogues["冰霜门户"] = new Dialogue({
        name: "冰霜门户",
        textlines: {
            "bs1": new Textline({ 
                is_unlocked:false,
                name: "咦，这是什么。(触摸)",
                text: "纳可的手触碰上了这冰雪门户。<br>霎时间，刺骨的寒冷触感，<br>从手掌传来，让少女不禁打了个哆嗦。<br>在纳可的眼前，出现了一条长长的甬道，<br>一直通向前方。<br>甬道两侧都是高耸透明的冰壁。",

                unlocks: {
                    textlines: [{dialogue: "冰霜门户", lines: ["bs2"]}],
                },
                locks_lines: ["bs1"],
            }),
            "bs2": new Textline({ 
                is_unlocked:false,
                name: "(继续向前)",
                text: "她本能地迈步向甬道的尽头走去，<br>很快看到了一扇冰门，<br>这扇冰门看上去朴实无华，散发着淡蓝色的光芒。<br>冰寒的力量犹如实质，弥漫在空气中，<br>逐渐汇聚成一种陌生而又熟悉的景象，<br>那是——水蓝色的庞大六芒星阵！",

                unlocks: {
                    textlines: [{dialogue: "冰霜门户", lines: ["bs3"]}],
                },
                locks_lines: ["bs2"],
            }),
            "bs3": new Textline({ 
                is_unlocked:false,
                name: "领域……冰元素的领域！",
                text: "纳可不受控制地抬起手，火焰的能量席卷，<br>在她的身周蔓延，<br>转瞬与硕大的冰蓝六芒星碰撞！<br>剧烈的爆炸声响彻四周，<br>整个甬道都剧烈地晃动起来。<br>冲击波席卷四周，<br>冰墙出现一道道裂痕，旋即迅速愈合。<br>那水蓝色的六芒星，同样出现一道道缺口，<br>炽热的火焰能量，便趁虚而入，<br>融合进了六芒星的缝隙当中，最终消失不见。",

                unlocks: {
                    textlines: [{dialogue: "冰霜门户", lines: ["bs4"]}],
                },
                locks_lines: ["bs3"],
            }),
            "bs4": new Textline({ 
                is_unlocked:false,
                name: "水，滋润万物……火，照耀一切……",
                text: "",

                unlocks: {
                    spec:"realm-II",
                    textlines: [{dialogue: "冰霜门户", lines: ["bs5"]}],
                },
                locks_lines: ["bs4"],
            }),
            "bs5": new Textline({ 
                is_unlocked:false,
                name: "……",
                text: "[纳娜米]可可，你快醒醒啊……<br>别吓姐姐。<br>纳可睁开迷离的双眼，<br>身边姐姐焦急的声音传来。<br>[纳娜米]可可！<br>你刚才突然晕倒了，我还以为你……<br>你还记得发生了什么？",

                unlocks: {
                    textlines: [{dialogue: "冰霜门户", lines: ["bs6"]}],
                },
                locks_lines: ["bs5"],
            }),
            "bs6": new Textline({ 
                is_unlocked:false,
                name: "(构造微型法阵)你怎么知道我的领域突破了？",
                text: "[纳娜米]诶诶？什么时候……<br>原来如此，刚才的冰霜门户吗。<br>不愧是你可可，总能给姐姐带来惊吓。<br>说起来，刚刚在里面还发现了这个……<br><br>获取了 [万载冰髓锭] !",

                unlocks: {
                    items: [{item_name: "万载冰髓锭"}],
                },
                locks_lines: ["bs6"],
            }),
        }
    });


    dialogues["溪月"] = new Dialogue({
        name: "溪月",
        starting_text: "和突然出现的神秘少女交流",
        textlines: {
            "xy1": new Textline({ 
                is_unlocked: false,
                name: "有点奇怪，姐姐。",
                text: "[纳可]之前的战斗中，那些家伙在死亡后，<br>他们的“族人”非但没有害怕，<br>反倒更疯狂地扑上来。<br>简直不像是正常人嘛……<br>打个比方的话，更像是我们曾经遇到的,<br>那些没有感情的【科技造物】。<br><br>[纳娜米]诶，不可能吧？<br>你的意思是说，<br>这些家伙都不是真正的人类？<br>[纳可]真正的人类里，怎么会像这样，<br>成千上万地冲锋上来呢？",
                unlocks: {
                    textlines: [{dialogue: "溪月", lines: ["xy2"]}],
                },
                
                locks_lines: ["xy1"],
            }),
            "xy2": new Textline({ 
                is_unlocked: false,
                name: "……",
                text: "[???]恭喜恭喜。外来者，<br>你们破译了这里的秘密！<br>作为奖励，送你们去一个好玩的地方，<br>【水牢】。<br>[纳娜米]你是……之前看到的那个女孩子！<br>果然，是你刻意把我们引导到这里的。<br>[纳可](双眼放光)感觉是，不得了的地方！",
                unlocks: {
                    textlines: [{dialogue: "溪月", lines: ["xy3"]}],
                    locations: ["时封水牢"],
                },
                
                locks_lines: ["xy2"],
            }),
            "xy3": new Textline({ 
                is_unlocked: false,
                name: "姐姐，姐姐，醒醒……",
                text: "[纳娜米]唔，可可……？！<br>太好了，你还在就好……<br>[纳可]我没事，……那个女孩，并没有杀我们，<br>而是把我们扔在了这里……<br>[溪月]欢迎两位可爱的小姑娘。<br>咯咯，我还在哦。比起【那个女孩】,<br>你们称呼我为【溪月】更好些。",
                unlocks: {
                    textlines: [{dialogue: "溪月", lines: ["xy4"]}],
                },
                locks_lines: ["xy3"],
            }),
            "xy4": new Textline({ 
                is_unlocked: false,
                name: "是你在引导我们吗？为什么要这么做。",
                text: "[溪月]这都是主人的安排。<br>不过怎么也没想到，<br>这次的外来者，竟然这么可爱，咯咯。<br>两位，这水牢之中，<br>关押着数百名天空级强者，<br>实力从天空级一二阶，到五六阶不等。<br>想要出去，办法很简单——<br>杀死这座水牢中所有的强者！<br>出口，会向最后的胜利者开启。",
                unlocks: {
                    textlines: [{dialogue: "溪月", lines: ["xy5"]}],
                },
                locks_lines: ["xy4"],
            }),
            "xy5": new Textline({ 
                is_unlocked: false,
                name: "(愣住)",
                text: "[纳可]才数百名?<br>突破到天空级六阶都需要1120兆经验耶。<br>这么点哪里够啦！<br><br>[溪月]咯咯，这里还有主人布下的结界。<br>丰沛的水元素孕育下，<br>这里会产生，最高天空级七阶的水【灵】。<br>简而言之，<br>战斗经验绝对管够！<br>虽然这里你们想跑随便跑，<br>但是天空级七阶的敌人可不是哪里都有的哦！<br>好啦，我的任务已经完成啦，<br>祝你们好运，拜拜咯。",
                unlocks: {
                    textlines: [{dialogue: "溪月", lines: ["xy6"]}],
                },
                locks_lines: ["xy5"],
            }),
            "xy6": new Textline({ 
                is_unlocked: false,
                name: "喂，喂！",
                text: "[纳娜米]看样子人真的走了。<br>[纳可]现在该怎么办，姐姐……<br>这里一只【灵】都没有呢。<br>[纳娜米]不一定。<br>也许，可以主动去找水牢中的强者，<br>尝试沟通一番。<br>[纳可]诶，要去找他们吗？<br>[纳娜米]他们或许也因为【灵】的袭击而感到困扰吧。<br>去帮忙解决【灵】，似乎是双赢的事呢。",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh1"]}],
                },
                locks_lines: ["xy6"],
            }),
        }
    });

    

    dialogues["竺虎"] = new Dialogue({
        name: "竺虎",
        
        textlines: {
            "zh1": new Textline({ 
                is_unlocked: false,
                name: "…",
                text: "[竺虎]哦呦，生面孔？<br>呵呵，这水牢有段时间没有新人了。<br><br>[纳娜米]你好，<br>你也是被关押进来的强者？<br><br>[竺虎]是啊，早先几百年就被关押在这里了。<br>哦，那边那个小姑娘，<br>你手里拿的那把武器，不错嘛。",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh2"]}],
                },
                
                locks_lines: ["zh1"],
            }),
            "zh2": new Textline({ 
                is_unlocked: false,
                name: "在叫我吗……？",
                text: "[竺虎]没错，啧啧，<br>看起来是品质很高的念力兵器。<br>那么，我就不客气的收下了。",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh3"]}],
                },
                
                locks_lines: ["zh2"],
            }),
            "zh3": new Textline({ 
                is_unlocked: false,
                name: "这，这可不能随便给你！",
                text: "[竺虎]哈哈哈，真是太幼稚了。<br>新人，你们还不懂这里的规则吧。<br>在这里强者为尊，杀人更是家常便饭。<br>两个天空级初……哈？！<br>现在求饶还来得及吗？",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh4"]}],
                },
                
                locks_lines: ["zh3"],
            }),
            "zh4": new Textline({ 
                is_unlocked: false,
                name: "想打架就直说嘛……",
                text: "[纳娜米]既然如此，<br>不再废话——你就死在这里好了。<br>(可可，拿下这家伙就交给你了！)",
                unlocks: {
                    locations: ["时封水牢 - I"],
                },
                
                locks_lines: ["zh4"],
            }),
            "zh5": new Textline({ 
                is_unlocked: false,
                name: "现在呢，到底是谁要死在这里呀。",
                text: "[竺虎]天真！就算你们再能打，<br>在境界所限………………<br><br>(死一般的寂静)",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh6-1"]},{dialogue: "竺虎", lines: ["zh6-2"]}],
                },
                
                locks_lines: ["zh5"],
            }),
            "zh6-1": new Textline({ 
                is_unlocked: false,
                name: "饶恕",
                text: "[纳可]看在本小姐今天心情不错的份上，<br>你可以走了~<br><br>[竺虎]那就告辞了，两位大人——",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh7"]}],
                },
                
                locks_lines: ["zh6-1","zh6-2"],
            }),
            "zh6-2": new Textline({ 
                is_unlocked: false,
                name: "<span style='color:red'><b>杀害</b></span>",
                text: "[竺虎]饶命啊——<br><br>(月轮切割声)<br><br>[纳可]好了，差不多就这样埋了吧。<br>[纳娜米]长大了啊……<br><br>获取了 沼泽·荒兽肉块 * 5!<br>获取了 晶化 剑(品质 239%)!<br>获取了 <span class='coin coin_moneyT'>259B</span> <span class='coin coin_moneyB'>346D</span> <span class='coin coin_moneyM'>107Z</span> <span class='coin coin_moneyK'>197X</span> <span class='coin coin_copper'>56C</span>!",
                unlocks: {
                    spec:"kill-zh",
                    textlines: [{dialogue: "竺虎", lines: ["zh7"]}],
                },
                
                locks_lines: ["zh6-1","zh6-2"],
            }),
            "zh7": new Textline({ 
                is_unlocked: false,
                name: "真是的，明明自己技不如人，还要放狠话。",
                text: "[纳娜米](此处省去水牢的强度判断)<br>还记得你之前，<br>在那天外来客的飞船中说过的话吗？<br>[纳可]是指什么话呢。<br>[纳娜米]你说，只要在飞船内成为天空级九阶，<br>麻烦便会迎刃而解！<br><br>仿佛醍醐灌顶一般，纳可似乎意识到了什么，顿时眼前一亮。",
                unlocks: {
                    textlines: [{dialogue: "竺虎", lines: ["zh8"]}],
                },
                
                locks_lines: ["zh7"],
            }),
            "zh8": new Textline({ 
                is_unlocked: false,
                name: "可是姐姐，压级要扣80%经验耶。",
                text: "[纳娜米]只有当实力超出了所有人，<br>才会受到这样的惩罚。<br>而已经超越了所有人，<br>危机不就不复存在了吗？<br><br>[纳可]有道理诶。",
                unlocks: {
                    locations: ["时封水牢 - 1"],
                },
                
                locks_lines: ["zh8"],
            }),
        }
    });
    
    dialogues["莫尔"] = new Dialogue({
        name: "莫尔",
        textlines: {
            "mr1": new Textline({ 
                is_unlocked: false,
                name: "你找上我们，有什么事吗？",
                text: "放心吧，我无意对付你们。<br>我只是想讨教一下，能压制竺虎的【领域】，<br>到底有多神奇。",
                unlocks: {
                    textlines: [{dialogue: "莫尔", lines: ["mr2"]}],
                },
                locks_lines: ["mr1"],
            }),
            "mr2": new Textline({ 
                is_unlocked: false,
                name: "没兴趣啊，而且很奇怪啊。",
                text: "[纳可]明明身处牢笼之中，朝不保夕的处境下，<br>还在想着与人切磋较量吗……<br><br>[莫尔]这里的凶险，我当然知道的比你们多。<br>可比起变强，这有算得了什么呢。<br>我可以告诉你们，<br>这水牢中的几个最强者，<br>脾气可都很古怪。<br>像强榜发布者【蓝柒】，落叶刀【秋兴】等，<br>每一个实力都数十倍于我。",
                unlocks: {
                    textlines: [{dialogue: "莫尔", lines: ["mr3"]}],
                },
                locks_lines: ["mr2"],
            }),
            "mr3": new Textline({ 
                is_unlocked: false,
                name: "…",
                text: "[纳娜米]所以，你觉得我们会答应吗？<br>在这里战斗，对我们也没有任何好处吧，<br>还可能会吸引来其他强者。<br><br>[莫尔]嗯，这也确实，<br>在下料定两位不会轻易答应，不过——<br>这不是轻率的冒犯，而是一次交易。",
                unlocks: {
                    textlines: [{dialogue: "莫尔", lines: ["mr4"]}],
                },
                locks_lines: ["mr3"],
            }),
            "mr4": new Textline({ 
                is_unlocked: false,
                name: "诶诶？什么交易，你在说什么啊。",
                text: "[莫尔]可爱的小家伙，你手里的武器，很强。<br>我曾长时间研究过念力兵器，<br>你这月轮的构架，起码是巅峰灵宝级。<br>即使云霄级强者，也会趋之若鹜。<br>可是你暂时无法发挥它的威力。<br>而我，或许可以帮到你。<br>[纳可]你的意思是！<br><br>[莫尔]如果我赢了，我什么都不会做。<br>只求能够学习你的领悟，<br>或是听听你对领域一道的见解。",
                unlocks: {
                    textlines: [{dialogue: "莫尔", lines: ["mr5"]}],
                },
                locks_lines: ["mr4"],
            }),
            "mr5": new Textline({ 
                is_unlocked: false,
                name: "(他真的值得信任吗……)",
                text: "[莫尔]我知道你在担心什么，<br>以强榜强者的声誉起誓，<br>我绝不会随意做什么手脚。<br>况且，做出见不得人的勾当，<br>一旦消息从这传出去，<br>恐怕便是身败名裂，招致灾祸吧。<br><br>[纳可]好……我答应你。既然如此，请吧。",
                unlocks: {
                    locations: ["时封水牢 - II"],
                },
                locks_lines: ["mr5"],
            }),
            "mr6": new Textline({ 
                is_unlocked: false,
                name: "(……)",
                text: "依照约定，莫尔将自己关于念力兵器的领悟，<br>毫无保留地教给了纳可。<br>到了此时，她才发现，<br>在这水牢之中，也并非只有你死我活，<br>如莫尔这般一心为修炼的强者也有不少。<br>交谈之中，她感受得到莫尔对于变强的渴望，<br>这份渴望的价值甚至是超越了生存。<br>很快，由216颗白水晶构造成的月轮，<br></br>在少女的手上，绽放出更华丽的光彩……<br>【银霜月轮】获取2.99垓经验！",
                unlocks: {
                    spec:"moonwheel-lv40",
                },
                locks_lines: ["mr6"],
            }),
        }
    });

    dialogues["秋兴"] = new Dialogue({
        name: "秋兴",
        textlines: {
            "qx1": new Textline({ 
                is_unlocked: false,
                name: "(落叶刀……！排名第三的落叶刀！)",
                text: "[秋兴]啊哈，我知道你们想说什么。<br>其实我早就发现你们的藏身之处了。<br>只不过，我在等你们成长，<br>直到足以与我对抗。",
                unlocks: {
                    textlines: [{dialogue: "秋兴", lines: ["qx2"]}],
                },
                locks_lines: ["qx1"],
            }),
            "qx2": new Textline({ 
                is_unlocked: false,
                name: "想要更强的对手，为什么盯着我们不放啊。",
                text: "[秋兴]哈哈哈，<br>小姑娘，你看到一个好玩的玩具，<br>会忍心放着不玩吗？",
                unlocks: {
                    textlines: [{dialogue: "秋兴", lines: ["qx3-1"]},{dialogue: "秋兴", lines: ["qx3-2"]}],
                },
                locks_lines: ["qx2"],
            }),
            "qx3-1": new Textline({ 
                is_unlocked: false,
                name: "……所谓好玩的玩具，是指我们？",
                text: "[秋兴]聪明！没错，我只是单纯觉得好玩，<br>所以想和你们玩而已。<br>自然，如果你们能让我满意，<br>我会放你们离开。<br>哎呀，真是漂亮的小东西呢……<br>让我看看。<br><br>秋兴伸出手来，<br>作势想要触碰纳可的脸颊。",
                unlocks: {
                    textlines: [{dialogue: "秋兴", lines: ["qx4"]}],
                },
                locks_lines: ["qx3-1","qx3-2"],
            }),
            "qx3-2": new Textline({ 
                is_unlocked: false,
                name: "(拿出极寒相变引擎)这个我可是放着没管！",
                text: "[秋兴]哈？(推，拉，推，拉)<br>这根本不是什么玩具啊！<br>比起这个，还是你们更好玩一点。<br>哎呀，真是漂亮的小东西呢……<br>让我看看。<br><br>秋兴伸出手来，<br>作势想要触碰纳可的脸颊。",
                unlocks: {
                    textlines: [{dialogue: "秋兴", lines: ["qx4"]}],
                },
                locks_lines: ["qx3-1","qx3-2"],
            }),
            "qx4": new Textline({ 
                is_unlocked: false,
                name: "啪——",
                text: "[纳娜米]呸，无耻败类，别碰可可，<br>否则你最好祈祷你不会出事。<br><br>[秋兴]哦呀，小姐脾气倒挺大。<br>只不过，你的实力能不能配得上你的脾气呢?",
                unlocks: {
                    locations: ["时封水牢 - III"],
                },
                locks_lines: ["qx4"],
            }),
            "qx5": new Textline({ 
                is_unlocked: false,
                name: "你这家伙……为什么要留手？",
                text: "[秋兴]怎么？这么可爱的小妹妹，<br>难道一定要打生打死不成？哈哈哈……<br>(省略了部分关于水牢势力分布的剧情)<br>(蓝柒没有碾压的实力，<br>但因为反抗者内部矛盾，<br>反抗蓝柒从未成功)<br><br>从秋兴的身上学到了领域之道！<br>【水元素亲和】获取了3997万经验！",
                unlocks: {
                    spec:"realm-III",
                    locations: ["时封水牢 - 5"],
                    textlines: [{dialogue: "秋兴", lines: ["qx6-1"]},{dialogue: "秋兴", lines: ["qx6-2"]},{dialogue: "秋兴", lines: ["qx6-3"]}],
                },
                locks_lines: ["qx5"],
            }),
            
            "qx6-1": new Textline({ 
                is_unlocked: false,
                name: "<span style='color:red'><b>杀害</b></span>",
                text: "[秋兴]不要……求你了……我什么都会做的！<br><br>(月轮切割声)<br><br>[纳可]呜，为什么我要这么做……<br>[纳娜米]……可可，你让我感到陌生。<br><br><br>获取了 <span class='coin coin_moneyT'>923B</span> <span class='coin coin_moneyB'>124D</span> <span class='coin coin_moneyM'>981Z</span> <span class='coin coin_moneyK'>247X</span> <span class='coin coin_copper'>561C</span>!<br><span style='color:aqua'>冰家</span>对纳可的好感大幅降低了！",
                unlocks: {
                    spec:"qx-kill",
                },
                locks_lines: ["qx6-1","qx6-2","qx6-3"],
            }),
            "qx6-2": new Textline({ 
                is_unlocked: false,
                name: "<span style='color:red'><b>侵犯</b></span>",
                text: "(纳可蹲下,挑起秋兴的下巴)<br>现在谁才是可爱的小妹妹哇？<br>领域三重·焰海霜天·焰海，开！<br>伴随着1280K的高温，<br>以及伴生的强劲环流，<br>秋兴的衣物瞬间被撕开几条巨型裂口。<br>3颗从哥布林身上提取的【冰封术】水晶，<br>被轮番催动，冰冻秋兴。在对方无力反抗的条件下，<br>3颗水晶恰好连续控制。<br>……<br>……<br>如此一整血洛日后，<br>纳可方才击杀哥布林，<br>将秋兴带回了洞府。<br><br>秋兴对纳可产生了特殊的情感！",
                unlocks: {
                    spec:"qx-sox",
                },
                locks_lines: ["qx6-1","qx6-2","qx6-3"],
            }),
            "qx6-3": new Textline({ 
                is_unlocked: false,
                name: "<b>离开</b>",
                text: "[纳可]你可以走了哦~<br>以后有空再来交流领域之道哇？<br><br>[秋兴]",
                unlocks: {
                },
                locks_lines: ["qx6-1","qx6-2","qx6-3"],
            }),
        }
    });


    dialogues["蓝柒"] = new Dialogue({
        name: "蓝柒",
        textlines: {
            "lq1": new Textline({ 
                is_unlocked: false,
                name: "(强者的气息……她果然来了吗？)",
                text: "[蓝柒]……<br><br>[纳娜米]你一直在看着吧，<br>我们和秋兴的那一场战斗。<br>不然，也不会把可可的实力，<br>评定为强榜第三——<br>不如说，水牢里的很多次战斗，<br>你都在背后看着？<br><br>[蓝柒]……",
                unlocks: {
                    textlines: [{dialogue: "蓝柒", lines: ["lq2"]}],
                },
                locks_lines: ["lq1"],
            }),"lq2": new Textline({ 
                is_unlocked: false,
                name: "姐姐，先停一下……",
                text: "[纳娜米]可可，这种时候打断姐姐很烦诶……<br><br>[蓝柒]……<br>不要再继续成长了。<br>会有可怕的事情发生的。",
                unlocks: {
                    textlines: [{dialogue: "蓝柒", lines: ["lq3"]}],
                },
                locks_lines: ["lq2"],
            }),"lq3": new Textline({ 
                is_unlocked: false,
                name: "什么意思……？",
                text: "[蓝柒]有特殊的原因。<br>总之，不要再继续了，这是警告——",
                unlocks: {
                    locations: ["时封水牢 - IV"],
                },
                locks_lines: ["lq3"],
            }),"lq4": new Textline({ 
                is_unlocked: false,
                name: "……",
                text: "[蓝柒]到此为止吧，这是最后的劝告。<br>这里的破局方法，和你们想的不一样。<br>再见。<br><br>[纳娜米]这样就走了吗？<br>似乎是我们预想之外的情况。",
                unlocks: {
                    textlines: [{dialogue: "蓝柒", lines: ["lq5"]}],
                },
                locks_lines: ["lq4"],
            }),"lq5": new Textline({ 
                is_unlocked: false,
                name: "搞不懂呢，之前的秋兴也不像在说话的样子。",
                text: "[纳可]这个女孩，真的是蓝柒吗？<br>实力确实很强，但和说话的不一样呀。<br>甚至……没有在她的身上感受到什么恶意。<br><br>[纳娜米]疑点越来越多了。<br>她的意思是，这座水牢中，<br>还存在着不同的，能够逃出去的方法吗？<br>[纳可]回去吧，姐姐。<br>稍晚一点再做打算。",
                unlocks: {
                    
                    items: [{item_name: "传说红宝石"}],
                },
                locks_lines: ["lq5"],
            }),"lq6": new Textline({ 
                is_unlocked: false,
                name: "……",
                text: "[蓝柒]你们很强……<br>但是，想要破局，<br>还不够……",
                unlocks: {
                    textlines: [{dialogue: "蓝柒", lines: ["lq7"]}],
                },
                locks_lines: ["lq6"],
            }),"lq7": new Textline({ 
                is_unlocked: false,
                name: "可以问一下吗？",
                text: "[纳娜米]你看到我们来到这里，<br>为什么会表现得这么失态。<br><br>[蓝柒]这个问题，不是很想回答……<br>可能……很快，你们就会明白的吧。<br>可我已经帮不了你们什么了。<br>",
                unlocks: {
                    locations: ["水牢走廊"],
                    textlines: [{dialogue: "蓝柒", lines: ["lq8-1"]},{dialogue: "蓝柒", lines: ["lq8-2"]},{dialogue: "蓝柒", lines: ["lq8-3"]}],
                },
                locks_lines: ["lq7"],
            }),
            "lq8-1": new Textline({ 
                is_unlocked: false,
                name: "<span style='color:red'><b>杀害</b></span>",
                text: "[蓝柒]如果……这就是你们心中的水牢……<br><br>(月轮切割声)<br><br>[纳可]重要的人……靠谱的前辈……<br>我是从什么时候开始变成这样的呢？<br>[纳娜米]……可可，别杀我，我害怕……<br><br><br>获取了 <span class='coin coin_moneyQa'>5U</span> <span class='coin coin_moneyT'>810B</span> <span class='coin coin_moneyB'>358D</span> <span class='coin coin_moneyM'>643Z</span> <span class='coin coin_moneyK'>364X</span> <span class='coin coin_copper'>656C</span>!<br><span style='color:aqua'>冰家</span>对纳可的好感大幅降低了！",
                unlocks: {
                    spec:"lq-kill",
                },
                locks_lines: ["lq8-1","lq8-2","lq8-3"],
            }),
            "lq8-2": new Textline({ 
                is_unlocked: false,
                name: "<span style='color:red'><b>侵犯</b></span>",
                text: "蓝柒在纳可心中早已是谜团重重的强者。<br>借此机会，她决定把蓝柒带回洞府，<br>严加“审问”，以便探出个究竟。<br>[纳可]地宫狂暴药剂~废墟狂暴药剂~<br>永远别想恢复体力，反抗我了哦~<br>[蓝柒]你很强……但是……还不够……<br>[纳可]差不多得了，领域四重才够嘛？<br>(纳可取出一桶异界药剂，一饮而尽！)<br><br>在每回合不断加码的倍率下，<br>蓝柒终究还是没能抵挡住纳可的“攻击”。<br><br>蓝柒对纳可产生了特殊的情感！",
                unlocks: {
                    spec:"lq-sox",
                },
                locks_lines: ["lq8-1","lq8-2","lq8-3"],
            }),
            "lq8-3": new Textline({ 
                is_unlocked: false,
                name: "<b>离开</b>",
                text: "想要前进的话，就过去吧，<br>愿伟大的不朽神灵保佑你们。",
                unlocks: {
                },
                locks_lines: ["lq8-1","lq8-2","lq8-3"],
            }),
        }
    });


    dialogues["溪月 II"] = new Dialogue({
        name: "溪月 II",
        starting_text: "和走廊中的粉发少女交流",
        textlines: {
            "xy7": new Textline({ 
                is_unlocked: true,
                name: "…",
                text: "恭喜恭喜，你们过关了！",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy8"]}],
                },
                
                locks_lines: ["xy7"],
            }),
            "xy8": new Textline({ 
                is_unlocked: false,
                name: "过关……你是，之前冰原上的那个女孩子。",
                text: "[纳娜米]这样也算我们过关了吗。<br>我们可并没有杀光水牢的强者。<br><br>[溪月]过关的办法——并非只有自相残杀，<br>如果你到达领域三重，这条通道自然会为你敞开。<br>是不是觉得很混乱呀？<br>没关系，你们很快会明白的。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy9"]}],
                },
                
                locks_lines: ["xy8"],
            }),
            "xy9": new Textline({ 
                is_unlocked: false,
                name: "能告诉我们这里究竟是什么地方吗。。",
                text: "[溪月]唔姆，这个嘛，当然没问题。<br>这里是主人构建的结界，<br>据说有百万年历史呢，可厉害啦。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy10"]}],
                },
                
                locks_lines: ["xy9"],
            }),
            "xy10": new Textline({ 
                is_unlocked: false,
                name: "等等，主人？",
                text: "[溪月]你也知道，被关在这里的这些强者，<br>虽然都被困住出不去的……<br>可只要他们不破坏这里的规矩，<br>就能安全地活上许多年，<br>令实力提升到惊人的程度。<br><br>当然，水牢中缺乏修炼资源。<br>原本可能已经突破天空级九阶的强者，<br>在这里只能打磨到天空级六阶[IV]，<br>具有抗衡初入天空级八阶的实力。<br><br>[PS/设定补充]<br>无特殊说明下，2+对应1个小境界。<br>为避免境界过于冗长，<br>3+以上会以罗马数字的形式展示。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy11"]}],
                },
                
                locks_lines: ["xy10"],
            }),
            "xy11": new Textline({ 
                is_unlocked: false,
                name: "可是……在这期间，你知道有多少人死去了吗？",
                text: "[溪月]啊呀，真是单纯的孩子。<br>虽然不忍心，可还是给你讲讲吧。<br>为培养强者，这些都是必然的牺牲。<br>在几百名天空级的厮杀中，<br>一旦诞生了一名云霄级——<br>这云霄级强者的价值，<br>可就要超过，嗯……我算算……<br>根据阶位不同，<br>10万~31亿天空级一阶的总和！<br><br>说到底这里百万年来就死了三万天空级！<br>你看看右上角的击杀统计，<br>有什么资格在这里评价主人啊！",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy12"]}],
                },
                
                locks_lines: ["xy11"],
            }),
            "xy12": new Textline({ 
                is_unlocked: false,
                name: "那，已经获得胜利的我们要做什么？",
                text: "[溪月]你们已经有了接受传承的资格！<br>接下来嘛，就让我带你们去见主人。<br>进入传承幻境，能得到多少领悟经验和修炼心得，<br>就看你们自己啦。<br><br>[纳可]我……无法接受。<br>[纳娜米]……可可，我们跟上去吧。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy13"]}],
                },
                
                locks_lines: ["xy12"],
            }),
            "xy13": new Textline({ 
                is_unlocked: false,
                name: "不，我说的不是这个……",
                text: "[纳可]10万~31亿天空级一阶的总和！<br>如果可以培养出一些云霄级强者，<br>肯定可以有源源不断的<span class='coin coin_moneyT'>宝钱</span>和<span class='coin coin_moneyQa'>宇宙币</span>涌来吧……<br>等接收完传承，是时候整合家族了！<br>现在的我，感觉已经具备了挑战父亲大人的能力呢。<br>(天空级巅峰 [-4]的老东西！<br>你的时代结束了！)",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy14"]}],
                },
                
                locks_lines: ["xy13"],
            }),
            "xy14": new Textline({ 
                is_unlocked: false,
                name: "(抖了抖)收拾收拾心情……",
                text: "[???]小姑娘，能来到这里，<br>勇气可嘉，胆识可嘉。<br>[左阿]首先，自我介绍一下。<br>原燕岗领混元门，少门主左阿。<br>[纳娜米]左阿？！您是……<br>燕岗领史书上记载的那位前辈？<br>[左阿]哈哈，不错。这么多年过去了，<br>还有小辈记得我的名字，<br>看来我还没被世人忘个干净。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy15"]}],
                },
                
                locks_lines: ["xy14"],
            }),
            "xy15": new Textline({ 
                is_unlocked: false,
                name: "(姐姐……我没看过史书诶。他是谁？）",
                text: "[纳娜米]距今约十万年历史的前辈高人……<br>因为和门主的冲突毁灭了昔日如日中天的【混元门】。<br>[左阿]呵呵，在这里传音可瞒不住我的感知。<br>当年，我出身于外门弟子之家，<br>天资平平，不受人重视。<br>后来，觉醒了天生元神体，<br>才突飞猛进，称为宗门高层。<br><br>[纳可]诶？天生元神体怎么会后天觉醒的哇。<br>[左阿]咳咳……总之门主要夺舍我！<br>我以云霄级巅峰之身，<br>与他同归于尽。<br>但是在我死亡的瞬间，我迈入了领域级层次。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy16"]}],
                },
                
                locks_lines: ["xy15"],
            }),
            "xy16": new Textline({ 
                is_unlocked: false,
                name: "呼……",
                text: "[左阿]最终就成了现在这样，<br>以一个扭曲的姿态活在这结界里。<br>既然你们冒着巨大风险来到这里，<br>又通过了我设下的重重关卡，<br>自然是不能让你们白来一趟。<br>[左阿]现在，开放你们的身心，<br>进入传承幻境，接受我的传承吧。<br>我只负责送你们进入幻境，<br>能有多少领悟，就看你们的造化了。<br>切记，传承只赠有缘人……<br>我占了溪月的对话框那么久，<br>也该歇歇了。",
                unlocks: {
                    textlines: [{dialogue: "溪月 II", lines: ["xy17"]}],
                },
                
                locks_lines: ["xy16"],
            }),
            "xy17": new Textline({ 
                is_unlocked: false,
                name: "（眼前一亮）",
                text: "随着左阿话音落下，<br>纳可和纳娜米眼前浮现白光，<br>似乎要将身体里的灵魂拉扯出来。<br>白光持续了片刻，而后，在这片空间中央，<br>形成了一个巨大的漩涡，<br><br>隐约之间，旋涡中映出了彩色的光华。<br>随着漩涡中的光线越来越亮，<br>纳可终于能够看清周围的一切，<br>她缓缓地睁开了眼睛。<br><br>进入传承幻境，纳娜米……算了，这个不收了啦。<br>反正估计你也有冰原之心了的说……",
                unlocks: {
                    locations: ["传承幻境"],
                },
                
                locks_lines: ["xy17"],
            }),

            
        }
    });

    dialogues["传承水晶"] = new Dialogue({
        name: "传承水晶",
        starting_text: "触摸散发着光亮的水晶",
        textlines: {
            "sj1": new Textline({ 
                is_unlocked: false,
                name: "(摸)",
                text: "[纳可]果然，这些水晶中，<br>蕴含着左阿前辈的感悟！<br>好强大的力量……<br>可却夹杂着强烈的暴戾气息。<br>左阿前辈，过去到底经历了什么呢？<br>一定要静心凝神……<br>算了，我也不好说人家啦。",
                unlocks: {
                    textlines: [{dialogue: "传承水晶", lines: ["sj2"]}],
                },
                
                locks_lines: ["sj1"],
            }),
            "sj2": new Textline({ 
                is_unlocked: false,
                name: "(闭眼)",
                text: "[纳可]……只是稍一接触，<br>秘法之中，许多尚未融汇贯通的部分，<br>一下就豁然开朗。<br>这是峰大哥赐予我的秘法，<br>它真正的潜力果然不同凡响。<br>(内心OS:毕竟上限可是50级！)<br>有些期待，不知道蜕变成功后会有多强呢？<br><br>领悟了新的秘法<span style='color:aqua'> 【映星紫华】</span>！<br>请在装备栏中进行装备。",
                unlocks: {
                    items: [{item_name: "映星紫华",quality:200}],
                },
                
                locks_lines: ["sj2"],
            }),

        }
    });

    dialogues["纳娜米?"] = new Dialogue({
        name: "纳娜米?",
        starting_text: "和地宫的姐姐……真的是姐姐吗？",
        textlines: {
            "hx1": new Textline({ 
                is_unlocked: false,
                name: "诶，姐姐，……你说什么？",
                text: "[纳娜米]可可！你终于醒了！<br>你之前和地宫的怪物厮杀，<br>消耗了太多体力，晕过去了。<br>不过放心吧，这一片区域的怪物，<br>刚才已经被姐姐清理干净了，<br>姐姐会保护你的。",
                unlocks: {
                    textlines: [{dialogue: "纳娜米?", lines: ["hx2"]}],
                },
                
                locks_lines: ["hx1"],
            }),
            "hx2": new Textline({ 
                is_unlocked: false,
                name: "姐姐，方才我晕倒的时候",
                text: "[纳可]你在……清理这片区域的怪物对吧。<br><br>[纳娜米?]是啊，你就不要担心了。<br>有姐姐在，这些都是小问题……",
                unlocks: {
                    textlines: [{dialogue: "纳娜米?", lines: ["hx3"]}],
                },
                
                locks_lines: ["hx2"],
            }),
            "hx3": new Textline({ 
                is_unlocked: false,
                name: "你……你不是姐姐！",
                text: "[纳可]在进幻境之前，<br>姐姐还只有天空级六阶！<br>怎么可能打得过八九阶的敌人哇。<br><br>[纳娜米?]………………<br><br>[纳可]你在听吗？我终于明白了，<br>我现在看到的一切都是幻觉，<br>而不是什么时间倒流。<br>你到底是谁？",
                unlocks: {
                    textlines: [{dialogue: "纳娜米?", lines: ["hx4"]}],
                },
                
                locks_lines: ["hx3"],
            }),
            "hx4": new Textline({ 
                is_unlocked: false,
                name: "你到底是谁？",
                text: "[纳可]你是我内心的心魔！对不对！<br><br><del>[纳娜米?]</del>[喵咕啦]<br>恭喜，答错啦！我是，<br>和你姐姐衣服颜色一样的茸茸！<br>我可不像心魔那个笨蛋一样会去用牵制！",
                unlocks: {
                    locations: ["幻境核心 - I"],
                },
                
                locks_lines: ["hx4"],
            }),

        }
    });
    
    dialogues["纳鹰?"] = new Dialogue({
        name: "纳鹰?",
        starting_text: "和结界湖里的老祖……肯定是假的！",
        textlines: {
            "hx5": new Textline({ 
                is_unlocked: false,
                name: "纳鹰前辈……不，你不是前辈!",
                text: "[纳鹰?]哦呵呵，看来出了一点意外。<br>小丫头，先不要着急。<br>你一次性接受了很多知识，<br>必然会导致你的神识出现短暂的活跃期，<br>甚至勾勒出许多不存在的幻象。<br>",
                unlocks: {
                    textlines: [{dialogue: "纳鹰?", lines: ["hx6"]}],
                },
                
                locks_lines: ["hx5"],
            }),
            "hx6": new Textline({ 
                is_unlocked: false,
                name: "幻象？你，你在说什么啊……",
                text: "[纳鹰?]听着，小丫头，<br>抛却你脑海中那些杂乱的念头。<br>我将自己关于领域的领悟传授给你，<br>这或许会影响到你之后的路。<br>在未来，你甚至可能拥有领域——",
                unlocks: {
                    textlines: [{dialogue: "纳鹰?", lines: ["hx7"]}],
                },
                
                locks_lines: ["hx6"],
            }),
            "hx7": new Textline({ 
                is_unlocked: false,
                name: "我……我的领域？",
                text: "[纳可]听着，老登！我的确拥有领域，<br>，而且是——领域三重巅峰！<br>[纳鹰?]……(消散)<br>[纳可]呼……这一只的本体就是心魔，<br>倒免去一番苦战。<br>感觉对它的理解又深了一层。<br>这样下去的话，<br>不知道能否更进一步呢……",
                unlocks: {
                    locations: ["幻境核心·战场"],
                },
                
                locks_lines: ["hx7"],
            }),
        }
    });
    


    dialogues["烈日神像"] = new Dialogue({
        name: "烈日神像",
        starting_text: "参拜幻境·战场中的烈日之神像",
        textlines: {
            "lr1": new Textline({ 
                is_unlocked: true,
                name: "(不算恭敬地稍微拜一拜)",
                text: "[烈日投影]<br>咳咳……听我弟弟皎月讲过你的事了。<br>总之，这座神像的材质更好！<br>虽然需要的不只是刀币，还多了些宇宙币……<br>作为回报，你可以得到烈日的祝福！<br>它们比原来的buff更强大！<br><br>对了，生命力和加钱的规矩还是老样子。<br><br><span class='realm_cloudy'>云霄级四阶</span>以上的修者也算了，<br>这个中档神像承载不了太强的力量投影。<br>此外，提醒一下——每22.5h祝福内容就会切换。<br>鉴于<span class='realm_cloudy'>云霄级</span>4.8h/s的时间流速，<br>不建议当场查看祝福，而是查表。",
                unlocks: {
                    textlines: [{dialogue: "烈日神像", lines: ["lr2"]},{dialogue: "烈日神像", lines: ["lr3"]}],
                },
                
                locks_lines: ["lr1"],
            }), 
            "lr2": new Textline({ 
                is_unlocked: false,
                name: "(查询目前赐福与消耗信息)",
                text: "",
                unlocks: {
                    spec: "LR-check",
                },
            }), 
            "lr3": new Textline({ 
                is_unlocked: false,
                name: "(上供刀币获取赐福)",
                text: "",
                unlocks: {
                    spec: "LR-sacrifice",
                },
            }), 
        }
    });

    dialogues["末世天骄"] = new Dialogue({
        name: "末世天骄",
        starting_text: "和怨念集合体对话",
        textlines: {
            "hx8": new Textline({ 
                is_unlocked: true,
                name: "(来到面前)",
                text: "[？？？]我不甘心！不甘心！<br>本天才英明一世，历尽坎坷闯过天才战，<br>却栽在了一场区区试炼任务中！<br><br>[纳可]好强烈的怨念，而且是之前没有见过的人。<br>难道是……这艘飞船的主人吗？<br>也就是，那位陨落在这里的，<br>天外来客。",
                unlocks: {
                    textlines: [{dialogue: "末世天骄", lines: ["hx9"]}],
                },
                
                locks_lines: ["hx8"],
            }), 
            "hx9": new Textline({ 
                is_unlocked: false,
                name: "原来如此……",
                text: "[纳可]就在我被封锁在飞船内的那段时间，<br>他的怨念便已经附着在我内心深处，<br>许久以来，我竟然未曾察觉……<br>[？？？]杀，杀了你们！<br>敢挡本天才的强者路，<br>不过是一群愚昧的土著罢了——<br>[纳可]看来……你真的是很不甘心呢。<br>被你称之为土著的，<br>那些死在你手上的血洛大陆居民，<br>他们何尝又不想活着？<br>你肆意屠杀低阶血洛居民，<br>分明于你毫无益处，<br>只是发泄愤恨的手段！<br><br>你觉得，真正的天才面临陨落……",
                unlocks: {
                    textlines: [{dialogue: "末世天骄", lines: ["hx10"]}],
                },
                locks_lines: ["hx9"],
            }), 
            "hx10": new Textline({ 
                is_unlocked: false,
                name: "会像你一样歇斯底里吗？",
                text: "[？？？]你……我……<br>谔谔啊啊啊啊——<br><br>天外来客，突然间不再说话，<br>似是彻底冷静下来。<br>他的眼神变得平静无波。<br>突然之间，周遭散逸的怨念沸腾起来，<br>天外来客桀笑出声。<br><br>[？？？]呵呵呵……<br>你在反应堆熔毁时，<br>可曾怀疑过为何辐射如此短暂？<br>那都是因为——本天才！<br>本天才已经恢复到半步云霄级！",
                unlocks: {
                    locations: ["幻境核心 - 歧路"],
                },
                locks_lines: ["hx10"],
            }), 
        }
    });

    dialogues["十连扭蛋机"] = new Dialogue({
        name: "十连扭蛋机",
        starting_text: "使用 [十连扭蛋机]",
        textlines: {
            "nd1": new Textline({ 
                is_unlocked: false,
                name: "扭蛋机介绍",
                text: "使用 <img src='image/item/inherit_pink.png'>传承水晶·粉 抽奖！<br>10块一抽，90块十连！",
                unlocks: {
                    textlines: [{dialogue: "十连扭蛋机", lines: ["nd2"]},{dialogue: "十连扭蛋机", lines: ["nd3"]}],
                },
                
                locks_lines: ["nd1"],
            }), 
            "nd2": new Textline({ 
                is_unlocked: false,
                name: "单抽(10 x <img src='image/item/inherit_pink.png'>传承水晶·粉)",
                text: "",
                unlocks: {
                    spec:"gacha-1",
                },
            }), 
            "nd3": new Textline({ 
                is_unlocked: false,
                name: "十连(90 x <img src='image/item/inherit_pink.png'>传承水晶·粉)",
                text: "",
                unlocks: {
                    spec:"gacha-10",
                    textlines: [{dialogue: "十连扭蛋机", lines: ["nd4"]}],
                },
            }), 
            "nd4": new Textline({ 
                is_unlocked: false,
                name: "五十连(450 x <img src='image/item/inherit_pink.png'>传承水晶·粉)",
                text: "",
                unlocks: {
                    spec:"gacha-50",
                },
            }), 
            
            "by": new Textline({ 
                is_unlocked: true,
                name: "转化<img src='image/item/iceland_heart.png'>冰原之心(需要冰原之心位于装备栏)",
                text: "",
                unlocks: {
                    spec:"byzx",
                },
            }),
        }
    });


    dialogues["心魔之主"] = new Dialogue({
        name: "心魔之主",
        starting_text: "和峰大哥(?)对话",
        textlines: {
            "xm1": new Textline({ 
                is_unlocked: false,
                name: "峰……峰大哥。",
                text: "[峰]可可。<br>我很惊讶，你能够连闯四重幻境，<br>来到这里。不过，就到此为止了。",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm2"]}],
                },
                locks_lines: ["xm1"],
            }), 
            "xm2": new Textline({ 
                is_unlocked: false,
                name: "诶……？",
                text: "[峰]事实上，这些年以来，<br>我看着你接连闯过，<br>冰原、水牢、四重幻境。<br>我一直在注视着你的成长。<br><br>我甚至躲在那台扭蛋机里——<br>不过如果不是万亿分之一的奇迹，<br>你应该是不会发现的啦。<br><br>你的表现让我很满意，<br>所以你有资格——<br>称为我的灵魂奴仆。",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm3"]}],
                },
                locks_lines: ["xm2"],
            }), 
            "xm3": new Textline({ 
                is_unlocked: false,
                name: "我……我听不明白。",
                text: "[峰]话说到这里，还没有明白吗？<br>事实上，我很早就在留意你，<br>留意你身上的某种特质。<br>我知道百家和十三斧的一切计划，<br>因此借着他们来接近你，<br>并在你心中，悄无声息留下深刻的烙印。",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm4"]}],
                },
                locks_lines: ["xm3"],
            }), 
            "xm4": new Textline({ 
                is_unlocked: false,
                name: "烙印？我只记得……<span class='coin coin_moneySp'>1.21Δ</span>.",
                text: "[峰]……都现在了就别想着钱了！<br>来吧，放开你的身心。<br>我会庇护你，让你成为强者，<br>追随我去遍历广袤的世界。<br><br>[纳可]如果我说，不呢？<br>你在说谎——各种意义上的。<br>峰大哥带着我的时候，<br>我偷看过他的面板。<br>你以为就凭你这点水平，<br>就能模拟出<b><span style='color:#00fa9a'>百线流</span> <span style='color:#edec9f'>金空法则</span><br><span style='color:lime'>4.489垓</span> <span style='color:red'>167.24京</span> <span style='color:blue'>86.49京</span></b>的压迫感？",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm5"]}],
                },
                locks_lines: ["xm4"],
            }), 
            "xm5": new Textline({ 
                is_unlocked: false,
                name: "编造的理由未免太幼稚了吧？.",
                text: "(峰的身形变为了???)<br>[???]简直是一派胡言！<br>编属性都不编一下敏捷的吗！<br>这里可是RPG位面！<br><br><span class='message_sayuki'>[纱雪]诶诶？<br>意外想起了之前忘记的事情呢。<br>这可要多谢你。</span><br>[纳可]即使见过城主和左阿前辈，<br>这两位领域级高手，站在他们面前，<br>给人的感觉也没有峰那样的高深莫测……<br>所以，在见过真正的强者眼界之后……",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm6"]}],
                },
                locks_lines: ["xm5"],
            }), 
            "xm6": new Textline({ 
                is_unlocked: false,
                name: "仅仅你这番话，是不会让我动摇的哦。",
                text: "[心魔之主]你有资格知道我的身份，<br>我乃——心魔之主。<br>是你内心一切恐惧的事物、<br>一切负面情绪的源头。",
                unlocks: {
                    textlines: [{dialogue: "心魔之主", lines: ["xm7"]}],
                },
                locks_lines: ["xm6"],
            }), 
            "xm7": new Textline({ 
                is_unlocked: false,
                name: "一切的恐惧？你看看你的技能栏呢？",
                text: "[心魔之主]你有资格知道我的身份，<br>我乃——心魔之主。<br>是你内心一切恐惧的事物、<br>一切负面情绪的源头。<br>技能？看就看！<br>",
                unlocks: {
                    spec:"heartdemon-lord",
                    locations:["幻境核心 - IV"]
                },
                locks_lines: ["xm7"],
            }), 
        }
    });


    dialogues["溪月(核心)"] = new Dialogue({
        name: "溪月(核心)",
        starting_text: "和粉发少女[溪月]对话",
        textlines: {
            "hx11_1": new Textline({ 
                is_unlocked: true,
                name: "(睁眼)",
                text: "[溪月]欢迎来到，幻境核心的最深层——<br>幻境核心·现世。<br>不要东张西望啦，你找不到我的。<br>我在你的识海深处，通过意念来传递讯息。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx12"]}],
                },
                locks_lines: ["hx11_1"],
            }), 
            "hx12": new Textline({ 
                is_unlocked: false,
                name: "溪月小姐，为什么你会在这里？",
                text: "[纳可]还有，这幻境到底是怎么回事，<br>左阿前辈他——<br><br>[溪月]在这里就不要再叫那个家伙前辈了，呸。<br>他此刻正试图抹去你身上的灵魂印记，<br>无暇他顾，才让我找到机会溜了进来。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx13"]}],
                },
                locks_lines: ["hx12"],
            }), 
            "hx13": new Textline({ 
                is_unlocked: false,
                name: "诶？",
                text: "[溪月]长话短说吧——<br>也无所谓，意识传讯是很快的。<br>不会耽误你多少时间。<br>首先，还记得水牢中的“强榜”吗？<br>嗯，我是说，那个空缺着的第一位。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx14"]}],
                },
                locks_lines: ["hx13"],
            }), 
            "hx14": new Textline({ 
                is_unlocked: false,
                name: "为什么突然提起这个。",
                text: "[纳可]情报说，从数百年前开始，<br>第一的位置，就一直被蓝柒留空着。<br><br>[溪月]咯咯……当然是空着，<br>因为第一名已经离开了水牢，<br>并投靠了结界的主人。<br>说是投靠，可也不过是潜伏在左阿身边，<br>正好又对他有点利用价值，<br>便被他所接纳了——<br>同时，也得知了大量的情报。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx15"]}],
                },
                locks_lines: ["hx14"],
            }), 
            "hx15": new Textline({ 
                is_unlocked: false,
                name: "强榜曾经的第一位……是你？！",
                text: "[溪月]聪明聪明！果然，<br>和聪明的孩子说话就是享受啊。<br>虽然小蓝也和你一样聪明，<br>可惜她不喜欢讲话的。<br>以前在水牢里的时候，她……啊，跑题了。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx16"]}],
                },
                locks_lines: ["hx15"],
            }), 
            "hx16": new Textline({ 
                is_unlocked: false,
                name: "是说【蓝柒】吗。",
                text: "[纳可]……在我离开水牢时，<br>她曾对我说过一些让人半懂不懂的话。<br><br>[溪月]啊嘞，我大概能猜出那话是什么。<br>之所以她不把话说明白，<br>不是不想，而是不能。<br>整座水牢，都在那【左阿】的监视之中。<br>在传达一些消息时，一旦稍有不慎，<br>被他所怀疑，便可能遭致抹杀！",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx17"]}],
                },
                locks_lines: ["hx16"],
            }), 
            "hx17": new Textline({ 
                is_unlocked: false,
                name: "左阿，到底是一个什么样的人？。",
                text: "[溪月]他是<span class='realm_domain'>领域级</span>强者，<br>也是一个不折不扣的……疯子。<br><br>[纳可]那，那些珍贵的传承……<br>难不成？<br><br>[溪月]都是假象，看似他筛选天才接受传承，<br>而实际上，他只不过是想借此重塑自己的身体，<br>锤炼出能够容纳他灵魂的“容器”！<br>据我所知，水牢中的强者，<br>无论通过何种途径离开那里，<br>最后几乎无一例外，<br>都成为了那容器的一部分。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx18"]}],
                },
                locks_lines: ["hx17"],
            }), 
            "hx18": new Textline({ 
                is_unlocked: false,
                name: "什么——！",
                text: "[溪月]成为容器，最低标准便是……<br>鲜活的生命，天空级高阶实力。<br>如果你拥有三重领域，<br>毫无疑问也达到了这一点。<br>水牢的出口，会在你达到标准的时候，<br>召唤强者们走出去——<br>然后顺理成章，变成容器的一部分。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx19"]}],
                },
                locks_lines: ["hx18"],
            }), 
            "hx19": new Textline({ 
                is_unlocked: false,
                name: "那杀死其他所有强者是怎么回事？",
                text: "[溪月]那只是个幌子而已……<br>生死厮杀，永远是强者的催化剂。<br>历史上并没有人击杀过水牢中所有强者。<br>因为……误闯这片秘境的外来者，<br>会几乎源源不断地补充进来。<br>强者们的归宿只有被别人杀死，<br>老死，或是成为容器。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx20"]}],
                },
                locks_lines: ["hx19"],
            }), 
            "hx20": new Textline({ 
                is_unlocked: false,
                name: "“生死厮杀，永远是强者的催化剂”",
                text: "[纳可]“只要万千弱者中诞生一个强者，<br>对族群的价值便远大于万千弱者”<br>……好，我知道了。<br>你的血条什么时候亮？<br>(眼中闪烁着红蓝二色光华)<br><br>[溪月]咯咯……<br>小姑娘这种反应，<br>还是遇过的疯子太多了呢。<br>可惜纱雪没给我补属性，<br>所以我只能把我知道的情报都给你了！",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx21"]}],
                },
                locks_lines: ["hx20"],
            }), 
            "hx21": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt1)",
                text: "左阿，一个微不足道的小人物。<br>强手如云的混元门之中，<br>资质平平的他不受重视，<br>被同门排挤，受尽白眼。<br>在这个充满了竞争、杀伐的世界里，<br>弱者，永远只能活在最底层。<br>他拼命努力，无奈修炼天赋太差，无法改变什么。<br>直到有一次，他遇上了自己的天才师兄弟。<br>两人相谈甚欢，一时高兴，就多喝了几杯。<br>这一醉，就再也醒不过来。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx22"]}],
                },
                locks_lines: ["hx21"],
            }), 
            "hx22": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt2)",
                text: "在众人眼中，他放弃了自己的抱负，<br>整日呼朋引伴，饮酒作乐。<br>久而久之，也结交了几个贵人。<br>他终于能够在同门面前抬得起头来，<br>可任谁都没想到的是，<br>这只是他庞大计划的第一步。<br>那一日，宗门高层在荒兽森林里，<br>发现了他同门师兄弟的尸骸。<br>尸骸旁边是几头天空级的凶兽。<br>他显然刚经历了一番激烈的厮杀，<br>浑身浴血，脸上也沾染着泥土与灰尘。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx23"]}],
                },
                locks_lines: ["hx22"],
            }), 
            "hx23": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt3)",
                text: "在那之后左阿变得郁郁寡欢，<br>似乎师兄弟的死，对他影响很大。<br>他不再饮酒作乐，而是整日沉浸在练功房中修炼。<br>他的修为，自那之后，开始节节攀升。<br>众人以为他受到刺激突然开窍了，<br>纷纷对他刮目相看。<br>门主更是大喜过望，<br>甚至当即封他做少门主，<br>也就是未来混元门的接班人！<br><br>[溪月]嗯。就是这样。<br>这本该是一个励志的故事耶……<br>但是，小姑娘，你发现疑点了吗？",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx24"]}],
                },
                locks_lines: ["hx23"],
            }), 
            "hx24": new Textline({ 
                is_unlocked: false,
                name: "那位师兄弟的死因，有些蹊跷——",
                text: "[溪月]正确！后来，<br>混元门的门主也发现了事情的不对劲之处，<br>于是下令仔细追查这件事情——<br>",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx25"]}],
                },
                locks_lines: ["hx24"],
            }), 
            "hx25": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt4)",
                text: "在左阿身居高位之后，<br>他的性情变得更加肆无忌惮，毫不掩饰。<br>由于德不配位，仇视他的人越来越多。<br>纸是包不住火的——<br>那位师兄弟陨落的事情被重新提起，<br>许多门人向左阿发难，<br>分析事情的种种蹊跷之处。<br>门主乃是领域级强者，<br>一般人无法堪破的假象，<br>在他眼中却是无所遁形，<br>很快线索便被不断收集。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx26"]}],
                },
                locks_lines: ["hx25"],
            }), 
            "hx26": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt5)",
                text: "当真相大白，所有人醒悟过来，<br>那位同门师兄弟果真是被左阿所杀，<br>其天生元神体也为左阿所夺舍时，<br>为时已晚。众人惊恐地发现，<br>左阿利用少门主的职务之便，<br>多年之内，一直待在镇门之宝——<br>【时光殿】中修炼。<br>其修为早已超越表面上不知何几！<br>当虚伪的面具被撕开时，<br>不过百余年时间，<br>他竟已修成云霄级九阶！",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx27"]}],
                },
                locks_lines: ["hx26"],
            }), 
            "hx27": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt6)",
                text: "左阿冷眼扫视众人，<br>心狠手辣的他，主动出击，<br>门主欲要阻拦，却发现眼前的左阿不过是一个幻身。<br>而他的真身，早已以少门主的身份，<br>畅通无阻地前往一个又一个山门，<br>展开了一场一边倒的屠杀。<br>他是云霄级九阶，又夺舍了天生元神体，<br>那些大地、天空级的弟子，<br>甚至连云霄级的宗门长老都毫无还手之力！",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx28"]}],
                },
                locks_lines: ["hx27"],
            }), 
            "hx28": new Textline({ 
                is_unlocked: false,
                name: "(接受情报 pt7)",
                text: "整个混元门，只剩下门主能与之一战。<br>而那位门主，没有丝毫犹豫，<br>以自身生命为代价，与左阿拼死一搏。<br>但即使如此，混元门的损失依旧极为惨重。<br>这一幕落在其他几派眼中，<br>引得轩然大波。<br>门主身死。左阿肉体被毁，<br>却临阵突破，灵魂得以远遁而去。<br>镇门之宝【时光殿】，也被他带走。<br>不久，混元门被众多势力瓜分。曾经不可一世的最庞大势力……",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx29"]}],
                },
                locks_lines: ["hx28"],
            }), 
            "hx29": new Textline({ 
                is_unlocked: false,
                name: "就此消失在燕岗领的历史长河中。",
                text: "[溪月]后面的这一段，你已经知道啦。<br>就不需要再重复一遍了。<br>事情，就是如此。<br>混元门门主的家族，本来是燕岗领的名门望族。<br>在那场惊天动地的战争过后，<br>混元门消失，家族力量折损无数，家道中落。<br>那位门主是一个值得尊敬的人，<br>他以一己之力令整个门派免于被灭满门的下场。<br>另外，他也是——<br>我，还有蓝柒，我们的先祖。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx30"]}],
                },
                locks_lines: ["hx29"],
            }), 
            "hx30": new Textline({ 
                is_unlocked: false,
                name: "这样的感觉真的很不好受呢。",
                text: "[纳可]听着别人轻描淡写地讲述自己沉重的事情。<br><br>[溪月]啊，没关系的。<br>我现在很开心，因为看到了希望——<br>能够改写这段命运的希望。<br>我们家族世代隐忍，<br>足足十纪元之久过去，<br>期间不间断地搜集情报，<br>打听到了那左阿的下落，<br>以及他这些年的所作所为。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx31"]}],
                },
                locks_lines: ["hx30"],
            }), 
            "hx31": new Textline({ 
                is_unlocked: false,
                name: "…",
                text: "[溪月]我与蓝柒二人，<br>便是在这等条件下，<br>悄然伪装成寻常的冒险者，<br>潜伏在左阿的身侧，并……<br>伺机而动！<br>蓝柒她在水牢中的所为，<br>不是维护自己的地位，<br>而是在保护水牢里的强者，<br>避免他们变得更强，<br>达到成为“容器”的标准。<br><br>[纳可]呼……真是曲折的故事……<br>你们在等待吗？",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx32"]}],
                },
                locks_lines: ["hx31"],
            }), 
            "hx32": new Textline({ 
                is_unlocked: false,
                name: "等待能够逆转乾坤的力量出现？",
                text: "[溪月]是呀。我知道我们的计划很危险，<br>甚至可以说没有任何把握。<br>因为现在的左阿，<br>已经快要恢复曾经的状态。<br>这是杀死他的唯一机会，<br>我们只能孤注一掷。<br>哪怕付出牺牲，也都认了。<br>我和蓝柒——我们的家族已等了十纪元，<br>不想继续等待下去了。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx33"]}],
                },
                locks_lines: ["hx32"],
            }), 
            "hx33": new Textline({ 
                is_unlocked: false,
                name: "我相信你。",
                text: "[纳可]原来左阿囤积了那么多宝物……<br>这就解释得通了。<br>等等，这么说来姐姐岂不是很危险！<br><br>[溪月]唔唔，不用担心。<br>你的姐姐不是放在箱子里吗！<br>只要赶在左阿翻箱倒柜，<br>把她抓出来之前，<br>摧毁这里，她就不会有什么事。<br>我会尽我所能，保护你姐姐完好无缺地离开。",
                unlocks: {
                    textlines: [{dialogue: "溪月(核心)", lines: ["hx34"]}],
                },
                locks_lines: ["hx33"],
            }), 
            "hx34": new Textline({ 
                is_unlocked: false,
                name: "我也会全力以赴的！",
                text: "[纳可]那么，溪月小姐，合作愉快。<br><br>[溪月]……谢谢，拜托了……<br><br>",
                unlocks: {
                    locations:["幻境核心 - 6"],
                },
                locks_lines: ["hx34"],
            }), 
            "hx35": new Textline({ 
                is_unlocked: false,
                name: "那么，帮我开启最终决战之地吧！",
                text: "[溪月]嗯……准备好了！<br><br>",
                unlocks: {
                    locations:["幻境核心·决战"],
                    spec:'save',
                },
                locks_lines: ["hx35"],
            }), 
        }
    })
    dialogues["草场"] = new Dialogue({
        name: "草场",
        starting_text: "前往收割[绝音蕨]",
        textlines: {
            "grass": new Textline({ 
                is_unlocked: true,
                name: "...",
                text: "...",
                unlocks: {
                    spec:"grass-field",
                },
                
            }),
        }
    });
    dialogues["左阿(决战)"] = new Dialogue({
        name: "左阿(决战)",
        starting_text: "和左阿“前辈”对话",
        textlines: {
            "za1": new Textline({ 
                is_unlocked: true,
                name: "终于到了，支撑整片幻境的力量源泉……",
                text: "[左阿]恭喜你，小丫头。<br>活着走到这里，<br>代表你有资格获得我【左阿】的传承。<br>只不过——",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za2"]}],
                },
                locks_lines: ["za1"],
            }),
            "za2": new Textline({ 
                is_unlocked: false,
                name: "不用你揭开谜底，我已经知道了。",
                text: "[纳可]你编造了很多谎言，<br>真是让人失望，左阿前辈。<br><br>[左阿]啊哈哈哈哈哈，很好，有趣有趣。<br>看来事情，稍微有了那么一点点，<br>出乎意料的变化。",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za3"]}],
                },
                locks_lines: ["za2"],
            }),
            "za3": new Textline({ 
                is_unlocked: false,
                name: "你的时代已经过去了，前辈。",
                text: "[纳可]没有必要再在这里兴风作浪了。<br><br>[左阿]别废话了，如今我十万年的大计，<br>只差最后一步，<br>又岂会因为一个小丫头而放弃。<br>你知道我有多恨那个老不死的门主吧。<br>如果不是因为他，<br>我这等枭雄又岂会屈居这结界内十万年。",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za4"]}],
                },
                locks_lines: ["za3"],
            }),
            "za4": new Textline({ 
                is_unlocked: false,
                name: "做了这么多的事情，你还没有意识到自己的平平无奇吗？",
                text: "[纳可]你的路从最开始，就已经走错了。<br>十万年间，总共有二十三万余冒险者，<br>闯入了这里。<br>他们中未到天空级的二十万，<br>在踏入的一瞬间便化为了结界的养分。<br>你甚至没考虑去舔个包——<br>要是里面有人带着B6镭射枪这种宝物，<br>你也不要了？",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za5"]}],
                },
                locks_lines: ["za4"],
            }),
            "za5": new Textline({ 
                is_unlocked: false,
                name: "三万天空级，在水牢的时间加速下，",
                text: "[纳可]历经五十万年，无数场屠杀，<br>仅剩如今的几百人存活。<br>考虑到天空级的寿命仅为一万年……<br>如今存活者仍有数百人，<br>说明绝大部分都是自然死亡！<br>水牢里的氛围应该互相猜忌，<br>而不是和如今一样充满秩序！",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za6"]}],
                },
                locks_lines: ["za5"],
            }),
            "za6": new Textline({ 
                is_unlocked: false,
                name: "另外，还有二十五位云霄级强者，",
                text: "[纳可]由于已经足够作为容器，<br>因此被你毫不留情地直接杀死……<br>这就是你把灵魂放着不管的借口？<br><br>[左阿]小丫头，<br>不知道你从哪来的勇气，<br>开始说教我的水牢管理太烂了。<br>可你的修为对我来说，还是太嫩了。",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za7"]}],
                },
                locks_lines: ["za6"],
            }),
            "za7": new Textline({ 
                is_unlocked: false,
                name: "[左阿]开什么玩笑？",
                text: "[纳可]时间到了。<br>是时候蜕变了，领域力量。",
                unlocks: {
                    textlines: [{dialogue: "左阿(决战)", lines: ["za8"]}],
                    spec:"realm-IV",
                },
                locks_lines: ["za7"],
            }),
            "za8": new Textline({ 
                is_unlocked: false,
                name: "(警告⚠️:触发该剧情后快速返回将被禁用)",
                text: "[左阿]你的底牌只是如此吗？<br>[纳可]离结束还早呢。<br><br>【第三幕BOSS战已开始！】",
                unlocks: {
                    textlines: [{dialogue: "决战木牌", lines: ["S31"]},{dialogue: "决战木牌", lines: ["S32"]},{dialogue: "决战木牌", lines: ["S33"]}],
                    spec:"S3-start",
                },
                locks_lines: ["za8"],
            }),
        }
    });
    dialogues["决战木牌"] = new Dialogue({
        name: "决战木牌",
        starting_text: "查看boss战规则",
        textlines: {
            "S31": new Textline({ 
                is_unlocked: false,
                name: "【心之灵】和【灵魂之力】",
                text: "每击败一只【心之灵】，<br>都能获得1点【灵魂之力】！<br>当灵魂之力累计到5、10点后，你的生命上限增加20%！<br>累计到15、20点后，你的攻防敏上升1亿！<br>累计到25点后，封印将会完成！<br>封印完成后，<br>左阿的实力将被削弱<span style='color:aqua'>10081</span>倍，与纳可进入最终的决战！",
                unlocks: {
                },
                
            }),
            "S32": new Textline({ 
                is_unlocked: false,
                name: "仪表盘显示",
                text: "<img src='image/item/violet_ingot.png'>魂晶锭 代表着【灵魂之力】！，<br><img src='image/boss/B3706.png'><img src='image/boss/B3707.png'><img src='image/boss/B3708.png'>心之灵 代表场上此种心之灵剩余量！",
                unlocks: {
                },
                
            }),
            "S33": new Textline({ 
                is_unlocked: false,
                name: "我怎么回不去了",
                text: "最终决战一旦开始，就无法回头！<br>读档吧……我想我应该在外面就警告过你了。<br>当然，打完了还是可以回去的就是了。",
                unlocks: {
                },
                
            }),
        }
    });

    dialogues["冰溪月"] = new Dialogue({
        name: "冰溪月",
        starting_text: "和溪月对话",
        textlines: {
            "bx1": new Textline({ 
                is_unlocked: true,
                name: "(残留的水元素结界仍在水牢中流淌，)",
                text: "但那若隐若现的窒息感已然消散。<br>十几道身影，正围站在天光洒落的平台上。<br><br>[纳可]诶，诶？<br>所以说，这里的所有人，<br>都是来自溪月小姐……的家族？<br><br>[冰溪月]溪月只是暂时的名字，<br>重新自我介绍一下吧。<br>在下，冰家，<span style='color:aqua'>冰溪月</span>。<br>",
                unlocks: {
                    spec:"P3-1",
                    textlines: [{dialogue: "冰溪月", lines: ["bx2"]}],
                },
                
                locks_lines: ["bx1"],
            }),
            "bx2": new Textline({ 
                is_unlocked: false,
                name: "那……其他人呢？",
                text: "[冰溪月]嘻嘻，很抱歉到现在才告诉你。<br>不过也是没有办法的事情。<br>另外，强榜这二十个人，不能说全部，<br>但大多数都是被我们陆续安排进来，<br>作为死士一样潜伏的哦。<br>",
                unlocks: {
                    spec:"P3-2",
                    textlines: [{dialogue: "冰溪月", lines: ["bx3"]}],
                },
                
                locks_lines: ["bx2"],
            }),
            "bx3": new Textline({ 
                is_unlocked: false,
                name: "原来是这样，怪不得……",
                text: "[纳娜米]那么多拥有领域的强者聚集在这里。<br><br>[冰溪月]唔，事实上还不仅如此。<br>为了得到水牢的信息，<br>家族先后付出了几位，<br>云霄级前辈的性命为代价。",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx4"]}],
                },
                
                locks_lines: ["bx3"],
            }),
            "bx4": new Textline({ 
                is_unlocked: false,
                name: "是那些魂灵吗……",
                text: "",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx5"]}],
                    spec:"P3-3",
                },
                
                locks_lines: ["bx4"],
            }),
            "bx5": new Textline({ 
                is_unlocked: false,
                name: "所以，这些都在你们的计算之中吗？",
                text: "[纳娜米]那，那我和可可——<br><br>纳娜米的情绪突然有些激动，<br>虽然纳可最终成功破局，<br>但她本不想自己妹妹被牵扯进这种事情之中。<br><br>[纳可]姐姐，没关系的。<br>经历了这一切之后，<br>我感觉自己现在强的可怕。<br>回家后，也该和老爹谈谈了……<br>家主之位，自古能者居之！",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx6"]}],
                },
                
                locks_lines: ["bx5"],
            }),
            "bx6": new Textline({ 
                is_unlocked: false,
                name: "…",
                text: "",
                unlocks: {
                    spec:"P3-4",
                    textlines: [{dialogue: "冰溪月", lines: ["bx7"]}],
                },
                
                locks_lines: ["bx6"],
            }),
            "bx7": new Textline({ 
                is_unlocked: false,
                name: "唔，要走了吗？……",
                text: "[纳娜米]虽然还有很多想问的，<br>但你们背负的东西比想象的要沉重呢。<br>好好休息一下吧。<br><br>[莫尔]走吧，族中前辈早就等得着急了。<br>那么，就此别过，保重。<br>",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx8"]}],
                },
                locks_lines: ["bx7"],
            }),
            "bx8": new Textline({ 
                is_unlocked: false,
                name: "姐姐……刚才你说的，",
                text: "[纳可]在幻境里看到了前所未见的东西，<br>是真的吗？<br><br>[纳娜米]是啊，那片景象……真的很奇怪。<br>可可，你说你闯过的幻境是根据你的记忆，<br>生成与信念相背离的事物，试图让你堕入黑暗。<br>可我不记得我的记忆里有——<br>或者我曾去过那幻境中的地方。<br>一片金辉交映的天空，<br>巨兽翻腾衔云而舞，仙乐回荡震彻云霄。",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx9"]}],
                },
                locks_lines: ["bx8"],
            }),
            "bx9": new Textline({ 
                is_unlocked: false,
                name: "哇，听起来挺神奇的……",
                text: "[纳娜米]可是……<br>每当我试图看清那些兽影，听清那仙乐，<br>意识就好像被震得眩晕起来。",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx10"]}],
                },
                locks_lines: ["bx9"],
            }),
            "bx10": new Textline({ 
                is_unlocked: false,
                name: "每个人的幻境都有所不同……吗？",
                text: "[纳可]那姐姐，你有没有什么头绪呀。<br><br>[纳娜米]不知道，但我想回家族之后，<br>先闭关一段时间。<br>虽然怪异无比，但我走出来时，<br>却觉得领悟繁多。<br>就像那个地方藏着什么突破的契机一样。<br>",
                unlocks: {
                    textlines: [{dialogue: "冰溪月", lines: ["bx11"]}],
                },
                locks_lines: ["bx10"],
            }),
            "bx11": new Textline({ 
                is_unlocked: false,
                name: "太好了姐姐，我们快回去，",
                text: "[纳可]把消息告诉峰大哥和父亲他们……<br><br>[纳娜米]呼——好，此间事已了，是时候离开了。<br>",
                unlocks: {
                    locations:["纳家宝库"],
                },
                locks_lines: ["bx11"],
            }),
        }
    });

    dialogues["纳布(宝库)"] = new Dialogue({
        name: "纳布(宝库)",
        starting_text: "和 纳布(宝库) 对话",
        textlines: {
            "bk1": new Textline({ 
                is_unlocked: true,
                name: "我回来了~",
                text: "[纳布]可可！娜娜！没事吧，<br>我找你们找了",
                unlocks: {
                    spec:"age-check",
                    textlines: [{dialogue: "纳布(宝库)", lines: ["bk2"]}],
                },
                locks_lines: ["bk1"],
            }),
            "bk2": new Textline({ 
                is_unlocked: false,
                name: "我没关系的。",
                text: "[纳可]父亲大人，您说过的，<br>只有危险的地方才有机遇。<br>我能有现在的实力，<br>也正是拜这串生死危机所赐。<br><br>[纳布]<span class='realm_sky'>天空级巅峰</span>?领域四重?!!<br>不愧是我纳布……说吧，<br>这次回家族是为了什么?",
                unlocks: {
                    textlines: [{dialogue: "纳布(宝库)", lines: ["bk3"]}],
                },
                locks_lines: ["bk2"],
            }),
            "bk3": new Textline({ 
                is_unlocked: false,
                name: "听说……最近有个燕岗领狩猎大赛？",
                text: "[纳布]是啊……<span class='realm_cloudy'>云霄级</span>以下都可以参加。<br>31698纪元1372年那场兽潮后，<br>整个燕岗领的荒兽提升了一个档次。<br>狩猎大赛奖励不菲，<br>且云霄级荒兽材料支持带回家。",
                unlocks: {
                    textlines: [{dialogue: "纳布(宝库)", lines: ["bk4"]}],
                },
                locks_lines: ["bk3"],
            }),
            "bk4": new Textline({ 
                is_unlocked: false,
                name: "这样！那我要去！",
                text: "[纳布]可可可以，娜娜就算了……<br>对了，本来要传给你们纳家奇宝【伊芙】的。<br>可是，因为满燕岗领搜寻太久，<br>我也心生感悟，一朝破入了<span class='realm_cloudy'>云霄级</span>。<br>看来这家主之位，<br>就得由我再坐几年喽！",
                unlocks: {
                    textlines: [{dialogue: "纳布(宝库)", lines: ["bk5"]}],
                    locations:["狩猎大赛·城门战"],
                },
                locks_lines: ["bk4"],
            }),
            "bk5": new Textline({ 
                is_unlocked: false,
                name: "我不服！",
                text: "[纳布]年轻人有勇气是好事。<br>如果可可有实力击败我，<br>那我也就放心养老去了。",
                unlocks: {
                    locations:["纳家宝库 - X"],
                },
                locks_lines: ["bk5"],
            }),
            "bk6": new Textline({ 
                is_unlocked: false,
                name: "这下可以了吧？",
                text: "[纳布]好好好。<br>这是你要的东西。<br>呵，长大了……<br><br>[提醒]<br>获取了纳家奇宝【伊芙】！<br>家族系统 现已激活!",
                unlocks: {
                    flags: ["is_family_enabled"],
                },
                locks_lines: ["bk6"],
            }),
        },
    });




    dialogues["枫杏红"] = new Dialogue({
        name: "枫杏红",
        starting_text: "和 枫杏红 对话",
        textlines: {

            "fxh1": new Textline({ 
                is_unlocked: false,
                name: "什么办法可以融合<img src='image/item/evolve_1e17.png'>中等进化结晶",
                text: "[枫杏红]这片古墓之中，<br>游荡着许多亡灵生物，相信你也有所了解。<br>它们体内无法凝结能量核心，<br>炼化能量速度相当缓慢。<br>如果可以找到一只<span class='realm_cloudy'>云霄级三阶 +</span>，<br>饥不择食的亡灵生物，<br>投喂10个<img src='image/item/evolve_1e16_shard.png'>中等进化结晶碎片，<br>就有希望在它突破后气息不稳时斩杀当场，<br>取出初步炼化的<img src='image/item/evolve_1e17.png'>中等进化结晶。",
                unlocks: {
                    textlines: [{dialogue: "枫杏红", lines: ["fxh2"]}],
                },
                locks_lines: ["fxh1"],
            }),
            "fxh2": new Textline({ 
                is_unlocked: false,
                name: "怎样的亡灵生物适合狩猎？",
                text: "[枫杏红]即使刚刚突破到<span class='realm_cloudy'>云霄级四阶</span>，气息不稳，<br>目标也至少拥有接近<span class='realm_cloudy'>云霄级三阶 +</span>的实力。<br>所幸，古墓亡灵的实力很大程度上依赖于精血存量。<br>敏捷型狗类亡灵可能最佳，<br>因为它们十分脆弱，只要设法削减它们的生命，<br>即可轻易跨境逆伐。",
                unlocks: {
                    textlines: [{dialogue: "枫杏红", lines: ["fxh3"]}],
                },
                locks_lines: ["fxh2"],
            }),
            "fxh3": new Textline({ 
                is_unlocked: false,
                name: "说这么多你咋不帮我打？",
                text: "[枫杏红]燕岗领狩猎大赛有年龄限制的。<br>我这种3个纪元前的古人，<br>能混进来实属不易。<br>要是出手相助，恐怕顷刻即会被城主府押送回城。<br>因此，我也只能帮你把“饵料”布下了……",
                unlocks: {
                    textlines: [{dialogue: "枫杏红", lines: ["fxh4"]}],
                },
                locks_lines: ["fxh3"],
            }),
            "fxh4": new Textline({ 
                is_unlocked: false,
                name: "(提供10个<img src='image/item/evolve_1e16_shard.png'>中等进化结晶碎片)",
                text: "[枫杏红]",
                unlocks: {
                    spec: "C1-dog",
                },
            }),
        },
    });

    dialogues["石风雄"] = new Dialogue({
        name: "石风雄",
        starting_text: "和 石风雄 对话",
        textlines: {
            "sfx1": new Textline({ 
                is_unlocked: false,
                name: "城主大人……？你怎么在这里？",
                text: "[纳可]这里……不应该是，狩猎大赛的终点线吗？<br><br>[石风雄]本来确实是如此的，<br>我等误以为此地的最大机缘<br>就是一大块强度C6级的【冰髓精】，用作大赛奖励。<br>谁知那【冰髓精】居然只有外围一层，<br>它的内部包裹着一大块D6级【冰髓母】！<br>原有的优胜者把握不住这份机缘，<br>只能由我担下这因果了。",
                unlocks: {
                    textlines: [{dialogue: "石风雄", lines: ["sfx2"]}],
                },
                locks_lines: ["sfx1"],
            }),
            "sfx2": new Textline({ 
                is_unlocked: false,
                name: "……要不你赔我几千宇宙币吧。",
                text: "[石风雄]此言差矣……<br>不过小友你作为燕岗领新秀，<br>我若是在此将你镇压反倒落了那些老家伙的口实。<br>这样，我且为你指明一处历练之所，<br>权当补偿了。",
                unlocks: {
                    textlines: [{dialogue: "石风雄", lines: ["sfx3"]}],
                },
                locks_lines: ["sfx2"],
            }),
            "sfx3": new Textline({ 
                is_unlocked: false,
                name: "另外，请教一下，这【燕岗领排名】到底有啥用？",
                text: "[石风雄]这里面的数据都是，<br>1350纪元的一次战力普查查出来的。<br>所以即使小友你越阶杀敌，<br>数字也不会变就是了。<br>另外，每当有人抵达前1000时，<br>会进行全城广播……<br>但是自从触发了几次这个机制以来，<br>燕岗城隔音阵法的销量增加了26800%。<br>所以这广播也没什么意义就是了。<br>",
                unlocks: {
                    textlines: [{dialogue: "石风雄", lines: ["sfx4"]}],
                },
                locks_lines: ["sfx3"],
            }),
            "sfx4": new Textline({ 
                is_unlocked: false,
                name: "好了，该说历练之所地点了……",
                text: "[石风雄]燕岗城出发，面向北方，<br>7点23分40秒方向向前819.5万公里，<br>就是燕岗领与【清波领】的交界地带——<br>【毬毬山谷】，<br>也是燕岗领附近，为数不多的，<br>有云霄级中期强者活跃的区域。",
                unlocks: {
                    locations:["毬毬山谷"],
                },
                locks_lines: ["sfx4"],
            }),
        },
    });
    dialogues["玄铁方尖碑"] = new Dialogue({
        name: "玄铁方尖碑",
        starting_text: "感悟方尖碑上的痕迹",
        textlines: {
            "yxtc": new Textline({ 
                is_unlocked: false,
                name: "升华【映星花】",
                text: "【映星花】已经升格为【映星天彩】！<br>解锁技能【映星天彩】(经验~50级映星花)，<br>姿态【映星天彩·纯色】(初始~40级映星花·巨星)，<br>【映星天彩·虹彩】(~40级映星花·繁星)，<br>【映星天彩·双虹】(2连击,总dps略低于虹彩)，<br>【映星天彩·血杀】(吸血,总dps略低于虹彩)<br><br>注：【映星花·花海】无法升华。它已经达到了完美。",
                unlocks: {
                    stances: ["SR_Power","SR_Multi","SR_Double","SR_Blood"],
                },
                
                locks_lines: ["yxtc"],
            }),
        }
    });
    dialogues["地层钻探"] = new Dialogue({
        name: "地层钻探",
        starting_text: "【地层钻探】",
        textlines: {
            "dczt": new Textline({ 
                is_unlocked: false,
                name: "进行【地层钻探】",
                text: "...",
                unlocks: {
                    spec:"ground-digging",
                },
            }),
        }
    });

    dialogues["心之石像"] = new Dialogue({
        name: "心之石像",
        starting_text: "凝聚战斗中积累的感悟",
        textlines: {
            "clumbs": new Textline({ 
                is_unlocked: true,
                name: "荒兽森林感悟/点击就送！！(在1.10将被移除)",
                text: "...",
                unlocks: {
                    spec:"A1-fusion",
                },
                
                locks_lines: ["clumbs"],
            }),
        }
    });

	dialogues["布置聚灵阵"] = new Dialogue({
		name: "布置聚灵阵",
		starting_text: "布置/升级聚灵阵",
		textlines: {
			"check": new Textline({
				is_unlocked: true,
				name: "查看当前聚灵阵状态",
				text: "",
				unlocks: {
					spec: "formation_check",
				},
			}),
			"upgrade": new Textline({
				is_unlocked: true,
				name: "布置/升级聚灵阵",
				text: "",
				unlocks: {
					spec: "formation_upgrade",
				},
			}),
		},
	});
	
})();
// ==========================================================
// 魔力抵消器升级链 —— 动态显示逻辑
// 只要玩家物品栏或装备栏里存在某级魔力抵消器，
// 就直接显示对应下一级的升级选项（材料是否足够由点击时判断）
// ==========================================================
(function(){
    const zh = dialogues["与周远航对话"];
    if(!zh) return;
    if(!zh.textlines) zh.textlines = {};

    // 给 Textline 加一个动态可见性属性
    // display.js 里渲染对话时应当判断 line.is_dynamic_visible ? line.is_dynamic_visible() : line.is_unlocked
    // 为了不改太多，这里用一个小技巧：
    // 直接用 is_unlocked = true，然后在 update_displayed_textline_answer 里过滤掉条件不满足的
    // 但更简单的办法是在这里定义时，is_unlocked 用一个 getter

    for(const fromName of Object.keys(ma_off_chain)) {
        const chain = ma_off_chain[fromName];
        if(!chain.next) continue;

        const textlineKey = "升级" + fromName;
        if(zh.textlines[textlineKey]) continue;

        const line = new Textline({
            name: `升级 ${fromName} → ${chain.next}`,
            is_unlocked: false,
            text: "",
            unlocks: { spec: `ma_off_upgrade:${fromName}` },
        });

        // ★ 关键：动态判断是否显示
        line.getDynamicVisibility = function() {
            // 新的两级改造必须先经过封名书库调查；最终升级还需深入清除设施。
            if(fromName === "魔力抵消器·贰" && !window.global_flags?.lost_book_passage_found) return false;
            if(fromName === "魔力抵消器·叁" && !window.global_flags?.lost_boss_authorized) return false;
            // 装备栏里
            if(character.equipment.special?.name === fromName) return true;
            // 物品栏里
            const invKey = `{"id":"${fromName}"}`;
            return (character.inventory[invKey]?.count || 0) > 0;
        };

        // ★ 动态生成名字（显示材料数量）
        line.getDynamicName = function() {
            let nameStr = `升级 ${fromName} → ${chain.next}`;
            const parts = [];
            for(const mat in chain.cost) {
                const key = `{"id":"${mat}"}`;
                const have = character.inventory[key]?.count || 0;
                const need = chain.cost[mat];
                const ok = have >= need;
                parts.push(`<span style="color:${ok ? '#6f6' : '#f66'}">${mat}×${need}(${have})</span>`);
            }
            return `${nameStr}<br><span style="font-size:12px;">${parts.join(" + ")}</span>`;
        };

        zh.textlines[textlineKey] = line;
    }
})();

// ==========================================================================
// v0.08 剧情线：新生校内赛 -> 石猛商铺 -> 精灵求救 -> 校长与残图 -> 精灵商会
// ==========================================================================
(function(){

    // ------------------ 校内赛助手（每场结束后的过场） ------------------
    dialogues["新生校内赛助手"] = new Dialogue({
        name: "新生校内赛助手",
        is_unlocked: false,
        textlines: {
            "next_16": new Textline({
                name: "（第一轮结束）",
                is_unlocked: false,
                text: "裁判举手：「胜者——！」<br>"+
                      "看台上安静了一瞬，随后炸开一片喧哗。<br>"+
                      "石猛躺在地上，半天才爬起来，一边揉着脸一边瞪你：「你、你等着……」<br>"+
                      "下一轮，十六强。",
                locks_lines: ["next_16"],
                unlocks: { locations: ["新生校内赛 - 16强"] },
            }),
            "next_8": new Textline({
                name: "（十六强赛结束）",
                is_unlocked: false,
                text: "沈青云收剑入鞘，很干脆地认了输：「快，但没我快；狠，比我狠。」<br>"+
                      "他笑了笑：「八强，别输给陆行舟。」<br>"+
                      "下一轮，八强。",
                locks_lines: ["next_8"],
                unlocks: { locations: ["新生校内赛 - 8强"] },
            }),
            "next_4": new Textline({
                name: "（八强赛结束）",
                is_unlocked: false,
                text: "白小婉把双刃一合，蹲在地上直喘气：「不打了不打了，你这人怎么打不死啊……」<br>"+
                      "她抬头看你，眼睛发亮：「四强那位可是会真秘法的，你小心点。」<br>"+
                      "下一轮，四强。",
                locks_lines: ["next_4"],
                unlocks: { locations: ["新生校内赛 - 4强"] },
            }),
            "next_final": new Textline({
                name: "（四强赛结束）",
                is_unlocked: false,
                text: "陆行舟的剑「当」地掉在地上。<br>"+
                      "他愣了整整三息，才苦笑着说：「原来天剑也不是无敌的。」<br>"+
                      "他捡起剑，很认真地朝你抱了抱拳：「决赛，替我赢下来。」<br>"+
                      "下一场，决赛。对面是顾寒山。",
                locks_lines: ["next_final"],
                unlocks: { locations: ["新生校内赛 - 决赛"] },
            }),
            "champion": new Textline({
                name: "（决赛结束）",
                is_unlocked: false,
                text: "顾寒山后退三步，抬手止住了还想再战的念头。<br>"+
                      "「我输了。」他说得很平静，随即又补了一句，「——下一次不会了。」<br>"+
                      "整座演武楼静了足足十息，然后掌声从四面八方涌下来。<br>"+
                      "校长韩墨白站起身，抬手压了压，声音传遍全场：「本届新生校内赛的冠军，已经决出。」<br>"+
                      "「冠军，散场后到我那儿来一趟——奖励还没发。」<br>"+
                      "<br>散场时，你在演武楼门口被人拦住了。<br>"+
                      "是石猛。脸上还留着第一轮被打出来的印子，搓着手，笑得有点谄媚。<br>"+
                      "「大哥！大哥等一下！」他追上两步，「我服了，真的服了。」<br>"+
                      "「我这人打架不行，脑子倒是好使。主城的铺子怎么开，进货、定价、客流，我从小就跟着我爹算这些。」<br>"+
                      "「你出个名头罩着我，我替你赚钱，赚的钱六四分——不，七三分，你七我三！」<br>"+
                      "「铺子我已经看好地方了，就在主城街角，叫石记杂货。你点个头，我明天就开张。」<br>"+
                      "你点了点头。石猛当场乐得差点跳起来，转身就往主城跑，连脸上的伤都忘了揉。",
                locks_lines: ["champion"],
                unlocks: {
                    flags: ["shop_opened"],
                    locations: ["石记杂货"],
                    textlines: [
                        {dialogue: "与校长对话", lines: ["校内赛冠军"]},
                        {dialogue: "石猛", lines: ["打理店铺"]},
                        {dialogue: "精灵商会", lines: ["宣传店铺"]},
                    ],
                    dialogues: ["石猛"],
                },
            }),
        }
    });

    // ------------------ 校长：冠军奖励 ------------------
    dialogues["与校长对话"].textlines["校内赛冠军"] = new Textline({
        name: "（领取冠军奖励）",
        is_unlocked: false,
        text: "校长韩墨白把一杯茶推到你面前。<br>"+
              "「打得不错。尤其是四强和决赛那两场，看得我这把老骨头都有点手痒。」<br>"+
              "他从抽屉里翻出一枚金质徽章，放在桌上。<br>"+
              "「冠军奖金，还有这枚徽章。挂身上吧，学院里有点眼力见的人见了，麻烦会少很多。」<br>"+
              "「另外——」他顿了顿，「影部那边昨天递了份东西上来，说精灵一族派人来求援了，指名要学院帮忙。」<br>"+
              "「我本来打算让影部自己去，但你现在这个名声，去一趟比他们十个人都管用。」<br>"+
              "「去找影部导师问问详情吧。」",
        unlocks: {
            items: [
                { item_name: "新生赛·金徽章", count: 1 },
                { item_name: "聚气丹", count: 20 },
                { item_name: "贡献点", count: 50000 },
            ],
            spec: "money:5000000",
            textlines: [
                { dialogue: "与影部导师对话", lines: ["精灵求援"] },
            ],
            dialogues: ["石猛"],
        },
        locks_lines: ["校内赛冠军"],
    });

    // ------------------ 影部：精灵求援 ------------------
    dialogues["与影部导师对话"].textlines["精灵求援"] = new Textline({
        name: "（精灵一族的求援）",
        is_unlocked: false,
        text: "影部导师把一张薄薄的纸片推过来，纸上有一道淡淡的绿色叶脉印记。<br>"+
              "「精灵一族发来的消息。他们有一支小队进了邪恶沼泽，之后就断了联系。」<br>"+
              "「我们已经派了三批人进去，什么都没找到——连尸体都没有。」<br>"+
              "他敲了敲桌子：「沼泽太大，外围的毒瘴又压着搜寻的人。你要是愿意走一趟，学院不会亏待你。」<br>"+
              "他推过来一个布袋：「止血丹、雷符、治愈符。别逞强，能回来才叫本事。」",
        unlocks: {
            items: [
                { item_name: "止血丹", count: 20 },
                { item_name: "雷符", count: 5 },
                { item_name: "治愈符", count: 5 },
            ],
            locations: ["邪恶沼泽"],
            textlines: [
                { dialogue: "沼泽搜索", lines: ["搜索一"] },
                { dialogue: "学院飞舟点", lines: ["去邪恶沼泽（特别免费）"] },
            ],
            dialogues: ["沼泽搜索"],
        },
        locks_lines: ["精灵求援"],
    });

    // ------------------ 邪恶沼泽：搜索 ------------------
    dialogues["沼泽搜索"] = new Dialogue({
        name: "沼泽搜索",
        is_unlocked: false,
        textlines: {
            "搜索一": new Textline({
                name: "在沼泽里展开搜索（耗时较长）",
                is_unlocked: false,
                text: "",
                unlocks: { spec: "swamp_search_1" },
                locks_lines: ["搜索一"],
            }),
            "搜索二": new Textline({
                name: "顺着血迹继续追踪（耗时较短）",
                is_unlocked: false,
                text: "",
                unlocks: { spec: "swamp_search_2" },
                locks_lines: ["搜索二"],
            }),
        }
    });

    // ------------------ 精灵小队：脱困后的感谢 ------------------
    dialogues["精灵小队"] = new Dialogue({
        name: "精灵小队",
        is_unlocked: false,
        textlines: {
            "感谢": new Textline({
                name: "（精灵小队队长）",
                is_unlocked: false,
                text: "魔犬倒下的那一刻，围在中央的精灵们几乎同时松了一口气。<br>"+
                      "为首的女精灵拨开额前的湿发走过来，耳尖还带着战斗留下的红：「我是艾莉希尔，这队人的队长。」<br>"+
                      "「谢谢你。若不是你，我们大概会像前几批人一样，被那东西拖进沼泽深处。」<br>"+
                      "她抬手按在你肩上，指尖泛起一层淡绿色的光，你身上的伤口一点点合拢。<br>"+
                      "「报酬不多，但总得给。」她递来一张残破的图和一片永不枯黄的叶子。<br>"+
                      "「这张残图是我们前些日子意外得到的。刚拿到手，邪教的人就找上门来——一路追，一路杀。」<br>"+
                      "「我们守不住它。你拿着吧，说不定你们校长能看出点什么。」<br>"+
                      "「另外，拿着这片叶子，以后精灵一族都认你这份情。」",
                unlocks: {
                    spec: "elf_thanks",
                    items: [
                        { item_name: "精灵赠予的残图", count: 1 },
                        { item_name: "精灵信物", count: 1 },
                    ],
                    textlines: [
                        { dialogue: "与影部导师对话", lines: ["汇报情况"] },
                    ],
                },
                locks_lines: ["感谢"],
            }),
        }
    });

    // ------------------ 影部：汇报情况 ------------------
    dialogues["与影部导师对话"].textlines["汇报情况"] = new Textline({
        name: "（向影部汇报）",
        is_unlocked: false,
        text: "你把沼泽深处的事说了一遍，包括那些魔犬身上的咒印，和那个黑袍人念的祷词。<br>"+
              "影部导师听完，沉默了很久。<br>"+
              "「禁疗……那是专门用来对付我们这种靠恢复硬撑的人的术。」他把纸片翻过来，背面已经写满了字。<br>"+
              "「邪教在沼泽里找东西，而且找得很急。既然他们这么想要那张残图——」他抬眼，「这东西你留好。」<br>"+
              "「学院会加大对邪教的追踪。至于这张残图，去找校长看看吧，他年轻时游历过的地方比我们加起来都多。」<br>"+
              "「贡献点已经打到你徽章里了。」",
        unlocks: {
            items: [
                { item_name: "贡献点", count: 30000 },
            ],
            textlines: [
                { dialogue: "与校长对话", lines: ["残图请教"] },
            ],
        },
        locks_lines: ["汇报情况"],
    });

    // ------------------ 校长：辨认残图 ------------------
    dialogues["与校长对话"].textlines["残图请教"] = new Textline({
        name: "（向校长请教残图）",
        is_unlocked: false,
        text: "韩墨白把两块布片摊在桌上，看了很久。<br>"+
              "「这是秘境的残图。」他用指甲沿着断口刮了一下，「而且十有八九，是一处传承。」<br>"+
              "「年轻的时候我游历过不少地方，也拿到过类似的东西。后来……」他笑了笑，「后来忙起来，就丢在戒指里积灰了。」<br>"+
              "他摘下右手那枚戒指，翻找了一阵，捏出一片颜色发黄的残图，往桌上一按。<br>"+
              "两块残图的断口严丝合缝地咬在了一起。图上的山势连绵起来，中间隐约露出一道竖直的裂口。<br>"+
              "「四块。」他伸出四根手指，「一共四块才能拼全。你现在有两块了。」<br>"+
              "「邪教既然已经盯上这东西，就别让人知道你手里有。」他指尖在图上点了几下，一层极淡的墨色纹路顺着残图的边缘蔓延开来，随即隐没。<br>"+
              "「封印阵法，我加了一层。以后若是有人用术法追查残图，只会查到一片空白。」<br>"+
              "「主城的精灵商会应该会认得这些东西，去问问他们。精灵对古老地图的嗅觉，比人族灵敏得多。」",
        unlocks: {
            items: [
                { item_name: "韩墨白的残图", count: 1 },
            ],
            spec: "seal_map",
            textlines: [
                { dialogue: "精灵商会", lines: ["残图与推广"] },
            ],
            dialogues: ["精灵商会"],
        },
        locks_lines: ["残图请教"],
    });

    // ------------------ 主城 · 精灵商会 ------------------
    dialogues["精灵商会"] = new Dialogue({
        name: "精灵商会",
        is_unlocked: false,
        textlines: {
            "残图与推广": new Textline({
                name: "（拿出残图与精灵信物）",
                is_unlocked: false,
                text: "商会里飘着草木的清香。柜台后那位精灵看见你递过去的叶子，立刻放下了手里的账簿。<br>"+
                      "「世界树的叶子……你救过我们的族人。」<br>"+
                      "她仔细看过那两张残图，指尖在断口上摩挲了片刻：「这是古时的秘境图，我们族里也收着些来历不明的碎片。可惜，这里只有两片。」<br>"+
                      "「你身上有封印阵法的痕迹，很好。邪教那帮人若知道这图在你身上，会像疯狗一样追着不放。」<br>"+
                      "她从柜台下取出一个小木盒：「几颗世界树的果子，算我们的一点心意。吃下去，身子骨会结实些。」<br>"+
                      "「听说你在主城开了铺子？」她忽然笑了一下，「那正好——精灵商会可以替你宣传一番。我们的人脉，在主城还算管用。」<br>"+
                      "「有新的消息，我会让人知会你。」",
                unlocks: {
                    items: [
                        { item_name: "世界树生命果", count: 5 },
                    ],
                    spec: "elf_promo",
                },
                locks_lines: ["残图与推广"],
            }),
            "宣传店铺": new Textline({
                name: "（请商会帮忙宣传店铺）",
                is_unlocked: false,
                text: "你把铺子的事说了说，柜台后的精灵笑着点头：「小事。我们商会在主城还算有几个熟人。」<br>"+
                      "（如果店铺还没开张，这里就不会有反应。）",
                unlocks: { spec: "elf_promo" },
            }),
        }
    });

    // ------------------ 石猛：投奔 & 商铺 ------------------
    dialogues["石猛"] = new Dialogue({
        name: "石猛",
        is_unlocked: false,
        textlines: {
            "投奔": new Textline({
                name: "（石猛找上门来）",
                is_unlocked: false,
                text: "决赛散场时，石猛在演武楼门口拦住了你。<br>"+
                      "「大哥！」他搓着手，脸上还留着上一场被打出来的印子，「我服了，真的服了。」<br>"+
                      "「我这人打架不行，脑子倒是好使。你知道主城的铺子怎么开的吧？进货、定价、客流，我从小就跟着我爹算这些。」<br>"+
                      "「你出个名头罩着我，我替你赚钱，赚的钱六四分——不，七三分，你七我三！」<br>"+
                      "「铺子我已经看好了，就在主城街角。你点个头，我明天就开张。」",
                unlocks: {
                    flags: ["shop_opened"],
                    locations: ["石记杂货"],
                    textlines: [
                        { dialogue: "石猛", lines: ["打理店铺"] },
                        { dialogue: "精灵商会", lines: ["宣传店铺"] },
                    ],
                },
                locks_lines: ["投奔"],
            }),
            "打理店铺": new Textline({
                name: "（看看铺子的经营情况）",
                is_unlocked: false,
                text: "你推开门，石猛正踩着凳子擦货架，回头一咧嘴：「大哥，你来了。」<br>"+
                      "（打开店铺界面）",
                unlocks: { spec: "shop" },
            }),
        }
    });

})();

// ==========================================================================
// v0.12 炼丹大会：诱饵作战 -> 初赛/决赛 -> 邪教袭击 -> 颁奖 -> 后台
// ==========================================================================
(function(){

    // ---------------- 校长：把大会当诱饵 ----------------
    const inviteLine = new Textline({
        name: "（拿出炼丹大会的请柬）",
        is_unlocked: true,
        text: "你把请柬放在校长桌上。<br>"+
              "韩墨白拿起来对着光看了看，指腹在火漆印上蹭了两下。<br>"+
              "「大会……丹盟的彩头是一株九叶灵芝。这事半年前就贴在丹盟门口、传遍了主城，邪教不可能不知道。」<br>"+
              "「他们要的是这株药——那就让他们以为，药就在大会场上。」<br>"+
              "「但光有药不够。得让他们相信，会有人在大会上指认他们、揭他们的底。」<br>"+
              "他抬眼看你：「精灵一族。他们在沼泽杀了那么多人，最后却让精灵活着走出去了——这件事，邪教一定想知道为什么。」<br>"+
              "「你去跟精灵说。残图的事，先别提。」<br>"+
              "「学院这边我来调人，到时候会场四周会有人布阵、画符。」",
        unlocks: {
            flags: ["alchemy_meet_plan_started"],
            textlines: [{ dialogue: "精灵商会", lines: ["残图保密"] }],
        },
        locks_lines: ["炼丹大会的邀请"],
    });
    // 只有拿着请柬、且还没开始谈这件事时才显示
    inviteLine.getDynamicVisibility = () =>
        !global_flags.alchemy_meet_plan_started &&
        (character.inventory["{\"id\":\"炼丹大会邀请函\"}"]?.count || 0) > 0;
    dialogues["与校长对话"].textlines["炼丹大会的邀请"] = inviteLine;

    // ---------------- 精灵：作证 & 保密 ----------------
    dialogues["精灵商会"].textlines["残图保密"] = new Textline({
        name: "（请精灵一族在大会上作证）",
        is_unlocked: false,
        text: "艾莉希尔从后门进来的时候，身上还带着沼泽的湿气。<br>"+
              "你把校长的意思说了一遍。<br>"+
              "「让邪教以为我们只是运气好，从他们手里逃了出来？」她笑了一下，笑意没有到眼睛里，<br>"+
              "「行啊。我们欠你一条命，这点事算什么。」<br>"+
              "「大会那天，精灵一族会到丹盟作证。他们怎么围的我们、念的什么祷词、拿的什么刀，我都记得。」<br>"+
              "「残图的事——」她压低了声音，「精灵一族不会说出去。一个字都不会。」",
        unlocks: {
            textlines: [{ dialogue: "与林大师对话", lines: ["说明来意"] }],
        },
        locks_lines: ["残图保密"],
    });

    // ---------------- 林大师：丹盟表决 ----------------
    dialogues["与林大师对话"].textlines["说明来意"] = new Textline({
        name: "（向丹盟说明来意）",
        is_unlocked: false,
        text: "你把请柬、把沼泽的经过、把校长的打算，一样一样摆到林大师面前。<br>"+
              "你要是身上还带着那半页密信，就一并放在案上——纸角一露，旁边两位长老的脸色立刻变了。<br>"+
              "林大师把三位长老叫进了内堂。你在外面等了小半个时辰，听见里面拍过一次桌子，又有人说了一句「这是在拿丹盟的名声赌」。<br>"+
              "门再打开的时候，林大师把一张会场图纸摊在你面前。<br>"+
              "「赌了。」<br>"+
              "「彩头本来就是九叶灵芝——半年前就对外公布了，现在改反而打草惊蛇。」<br>"+
              "「药就摆在最显眼的位置。他们要抢，就让他们来抢。」<br>"+
              "「丹盟会挑几个弟子，以散修的身份参赛，混在看台和选手席里。」<br>"+
              "「阵法、符箓，交给你们学院。精灵那边说要放几只猫头鹰——随他们，反正丹盟不缺梁柱给鸟站。」<br>"+
              "「大会照常开。台上该炼丹的炼丹，台下该收网的收网。」",
        unlocks: {
            textlines: [{ dialogue: "与林大师对话", lines: ["布置安排"] }],
            dialogues: ["炼丹大会事务", "邪教密谋"],
            flags: ["alchemy_meet_approved_by_danmeng"],
        },
        locks_lines: ["说明来意"],
    });

    dialogues["与林大师对话"].textlines["布置安排"] = new Textline({
        name: "（听取布置安排）",
        is_unlocked: false,
        text: "",
        unlocks: { spec: "meet_plan_approve" },
    });

    // ---------------- 邪教那条线（过场） ----------------
    dialogues["邪教密谋"] = new Dialogue({
        name: "邪教密谋",
        is_unlocked: false,
        textlines: {
            "深夜的密谈": new Textline({
                name: "（会场一侧的暗影里）",
                locks_lines: ["深夜的密谈"],
                text: "「……追精灵的那批人，一个都没回来。」<br>"+
                      "「沼泽那边只找到一地魔犬的牙。有人帮了他们。」<br>"+
                      "「是谁不重要。重要的是——丹盟大会的彩头，是九叶灵芝。」<br>"+
                      "阴影里的人沉默了很久，才开口：<br>"+
                      "「让执事去。散修的衣裳、散修的名号，混进去。」<br>"+
                      "「能拿到药最好。拿不到——」<br>"+
                      "「就把场子砸了。药还在他们手里，我们总能再抢一次。」",
            }),
        }
    });

    // ---------------- 会场：大会事务 ----------------
    dialogues["炼丹大会事务"] = new Dialogue({
        name: "炼丹大会事务",
        is_unlocked: false,
        textlines: {
            // ★ 这三个是"交互类"选项：不能靠 locks_lines 无条件锁，
            // 否则条件不满足（没丹药/布置没做完）点一次就永远消失。
            // 改成在 main.js 的 spec 里判定成功后手动设 is_finished。
            "大会开始": new Textline({
                name: "大会开场，开始初赛",
                is_unlocked: true,
                text: "",
                unlocks: { spec: "meet_round1_start" },
            }),
            "初赛提交": new Textline({
                name: "提交初赛丹药",
                is_unlocked: false,
                text: "",
                unlocks: { spec: "meet_round1_submit" },
            }),
            "决赛提交": new Textline({
                name: "提交决赛丹药",
                is_unlocked: false,
                text: "",
                unlocks: { spec: "meet_final_submit" },
            }),
            "颁奖": new Textline({
                name: "（颁奖）",
                is_unlocked: false,
                text: "邪教执事被丹盟的锁灵绳捆了个结实，几个人把他拖下去的时候，他还在笑。<br>"+
                      "林大师站上看台，压了压手，会场慢慢安静下来。<br>"+
                      "「诸位受惊了。」他把一枚牌子高高举起，「本届炼丹大会的冠军，是代表战斗学院出场的——」<br>"+
                      "看台上先是零星的掌声，然后是整片。<br>"+
                      "「冠军的彩头，九叶灵芝，还有丹盟的一点心意。」<br>"+
                      "你把灵芝接过来的时候，掌心里沉甸甸的。",
                unlocks: {
                    items: [
                        { item_name: "九叶灵芝", count: 1 },
                        { item_name: "贡献点", count: 60000 },
                    ],
                    spec: "money:20000000",
                    textlines: [{ dialogue: "炼丹大会事务", lines: ["后台"] }],
                },
                locks_lines: ["颁奖"],
            }),
            "后台": new Textline({
                name: "（大会结束后去后台）",
                is_unlocked: false,
                text: "后台的灯比台上暗。<br>"+
                      "林大师、校长派来的执事、还有艾莉希尔，几个人围着一张桌子站着。<br>"+
                      "「这次的事，丹盟记下了。」林大师把一枚新打的徽章推过来，「不止丹盟——学院和精灵那边，也都认。」<br>"+
                      "徽章正面是一株燃着火的草，背面刻着三个字：知其险。<br>"+
                      "「拿着吧。」艾莉希尔说，「下次再有这种事……记得还叫我们。」<br>"+
                      "桌子的另一头，被捆着的邪教执事被推了进来。",
                unlocks: {
                    items: [{ item_name: "英勇徽章", count: 1 }],
                    textlines: [{ dialogue: "炼丹大会事务", lines: ["审问"] }],
                },
                locks_lines: ["后台"],
            }),
            "审问": new Textline({
                name: "（审问邪教执事）",
                is_unlocked: false,
                text: "「问吧。」丹盟的人把椅子摆好，「锁灵绳在，他说不了假话。」<br>"+
                      "黑袍下的老者抬起头，眼睛里没有恐惧，只有一点不耐烦：<br>"+
                      "「你们以为抓了我就完了？」<br>"+
                      "「药、图、门……你们知道的太少了。」<br>"+
                      "<br>他闭上嘴，不再多说。<br>"+
                      "艾莉希尔看了你一眼：「慢慢问。他跑不掉。」<br>"+
                      "<span style='color:#888'>（可以逐条追问线索；把三条都问完，再问他残图的位置）</span>",
                unlocks: {
                    textlines: [{ dialogue: "炼丹大会事务", lines: ["线索·药", "线索·图", "线索·门"] }],
                },
            }),
            "线索·药": new Textline({
                name: "（追问：他们要九叶灵芝做什么）",
                is_unlocked: false,
                text: "「九叶灵芝……你们以为是拿来吃的？」老者笑了一声。<br>"+
                      "「引魂丹。灵芝是主料，配上三味阴属的药材，能把一段不该醒的神魂叫醒。」<br>"+
                      "「叫醒谁？」<br>"+
                      "「你猜。」他闭上眼，「反正不在你们这儿。」",
                unlocks: { spec: "interrogation_clue_check:线索·药" },
                locks_lines: ["线索·药"],
            }),
            "线索·图": new Textline({
                name: "（追问：残图）",
                is_unlocked: false,
                text: "听到「残图」两个字，他终于正眼看了你们一下。<br>"+
                      "「四块。你们手上最多两块，我们手里有一块。」<br>"+
                      "「剩下那块……」他顿了顿，「在北边。雪埋着的地方。」<br>"+
                      "「我劝你别去。那儿的风会把人吹成冰，守门的东西也不喜欢活人。」",
                unlocks: { spec: "interrogation_clue_check:线索·图" },
                locks_lines: ["线索·图"],
            }),
            "线索·门": new Textline({
                name: "（追问：门）",
                is_unlocked: false,
                text: "「无光之门。」<br>"+
                      "「极北，雪原尽头。四块残图拼起来就是门的坐标。」<br>"+
                      "他把头往后一靠，语气忽然轻了下来：<br>"+
                      "「门后面有什么，我们也不知道。我们只知道，教主很想打开它。」<br>"+
                      "<br>窗外的鸟鸣又响了一声。<br>"+
                      "艾莉希尔走到窗边，把猫头鹰放进来：它爪子上绑着一小卷纸，纸上只画了一个字——「北」。<br>",
                unlocks: { spec: "interrogation_clue_check:线索·门" },
                locks_lines: ["线索·门"],
            }),
            "追问·残图": new Textline({
                name: "（追问：你们那块残图，在哪）",
                is_unlocked: false,
                text: "「你们手上有一块。」你说，「那你们自己那块呢？在哪？」<br>"+
                      "老者抬眼看你，很久没说话。锁灵绳在他手腕上磨出一圈红痕。<br>"+
                      "「……你想知道。」他忽然笑了，笑到嘴角裂开一条缝，「行啊。」<br>"+
                      "他往前倾了倾身子，声音压得很低——<br>"+
                      "「在——」<br>"+
                      "<br>第一个字刚出口，他整个人就弓了起来。<br>"+
                      "黑纹从他衣领里爬出来，顺着脖子缠上喉咙，像有谁在皮肉里收紧了一根线。<br>"+
                      "「呃——」他死死抓住椅子扶手，指甲在木头上刮出四道白痕。<br>"+
                      "丹盟的人扑上去，林大师脸色骤变：「神魂禁制！都别碰他！」<br>"+
                      "纹路爬到脸上，他的眼睛还睁着，直直看着你，喉咙里挤出半个音：<br>"+
                      "「……北。」<br>"+
                      "然后就不动了。<br>"+
                      "<br><span style='color:#888'>（丹盟的人验过：人已经死了。禁制是教主亲手种下的——只要他开口吐出那个位置，禁制就替他闭嘴。）</span>",
                unlocks: {
                    textlines: [{ dialogue: "炼丹大会事务", lines: ["对线索"] }],
                },
                // 人已经死了，【审问邪教执事】这个入口也不该再挂着
                locks_lines: ["追问·残图", "审问"],
            }),
            "对线索": new Textline({
                name: "（三方对线索）",
                is_unlocked: false,
                text: "灯被挪近了些。桌上的东西不多：一枚黑铁令牌、两张残图、一页记到一半的笔录，还有猫头鹰带回来的那个「北」字。<br>"+
                      "林大师先开口：「先说药。引魂丹，九叶灵芝是主料。他们要叫醒的东西——在门后面。」<br>"+
                      "艾莉希尔把残图并排铺开：「图。四块。你们手上两块——其中一块还是我们精灵给的。他们手里一块。剩下那块，还埋在雪里。」<br>"+
                      "学院来的执事接着说：「门在极北，雪原尽头。四块残图拼起来才是坐标。少一块，那门就是块石头。」<br>"+
                      "你指了指笔录最后那半个字：「他说北。」<br>"+
                      "屋里静了一会儿。<br>"+
                      "「他说不出位置，但他说了方向。」艾莉希尔把那个「北」字压在残图的边角上，「雪里那块，在北边——这话是他自己先说的。」<br>"+
                      "「他们那块不在他身上。」林大师掂了掂令牌，「这种令牌只发给跑腿的。真图在教主手里，他死了也带不走。」<br>"+
                      "「所以现在是二对一，还剩一块没人知道在哪。」执事敲了敲桌面，「他们缺你们手上这两块，你们缺他们那一块，也缺雪里那一块。谁先凑齐四块，谁先开门。」<br>"+
                      "「他们缺引魂丹。」你说。<br>"+
                      "「对。」林大师点头，「没有灵芝，他们叫不醒门后面的东西。这就是我们还有时间的原因。」<br>"+
                      "手指按在地图上，一路往北推，推到纸的边缘。<br>"+
                      "「北境。」艾莉希尔说，「从主城走。先坐地精火车到边境的城，再想办法往里走。」<br>"+
                      "<br><span style='color:#888'>（线索对上了：雪里那块在北境；邪教手上那块在教主处；必须赶在他们凑齐之前，先找到雪里的那块。）</span>",
                unlocks: {
                    textlines: [{ dialogue: "炼丹大会事务", lines: ["北上准备"] }],
                },
                locks_lines: ["对线索"],
            }),
            "北上准备": new Textline({
                name: "（领空间戒指，准备北上）",
                is_unlocked: false,
                text: "天没亮，丹盟后院的雪踩上去还是硬的。<br>"+
                      "林大师把一枚素白的戒指放在桌上：「空间戒指。装得下一间屋子——装不下人心。」<br>"+
                      "他指了指戒面里那枚青玉：「传讯玉简，千里之内能递一句话。真到了递不出去的地方，就靠你自己了。」<br>"+
                      "学院来的执事又添上三张符：「空间转移符。打不过就撕一张——它会把你往随机方向扔出几千里。不一定落在哪，但一定不在原地。」<br>"+
                      "艾莉希尔往里塞了一只小木匣：「精灵的伤药。别省着用。」<br>"+
                      "丹盟的人也放了两瓶丹药进来，说是「路上用」。<br>"+
                      "你把戒指戴上，戒面贴着指根，凉得像一块冰。<br>"+
                      "「北境那边，我们伸不进手。」林大师把地图卷起来递给你，「能走多远，看你自己。」<br>"+
                      "「车站那边我们先去打点。」学院来的执事说，「你收拾妥当了，就来主城北面的地精火车站。」<br>"+
                      "<br><span style='color:gold'>—— v0.11 · 序 ——</span><br>"+
                      "<span style='color:#888'>（下一段：主城 · 地精火车站，北上）</span>",
                unlocks: {
                    flags: ["beifang_depart"],
                    locations: ["地精火车站"],
                    items: [
                        { item_name: "空间戒指", count: 1 },
                        { item_name: "传讯玉简", count: 1 },
                        { item_name: "空间转移符", count: 3 },
                        { item_name: "清心丹", count: 2 },
                        { item_name: "九转回元丹", count: 1 },
                    ],
                },
                locks_lines: ["北上准备"],
            }),
        }
    });

    // ==========================================================
    // v0.11 序：旅途手记（随时查「下一步该去哪」）
    // 具体内容由 main.js 的 quest_hint_text() 按进度算，这里只留入口
    // ==========================================================
    dialogues["旅途手记"] = new Dialogue({
        name: "旅途手记",
        starting_text: "翻开手记",
        ending_text: "合上手记",
        textlines: {
            "看下一步": new Textline({
                name: "（看看接下来该去哪）",
                text: "你翻开手记，翻到写着字的那一页。<br>",
                unlocks: { spec: "quest_hint" },
            }),
        },
    });

    // ==========================================================
    // v0.11 序：主城 · 地精火车站（北上起点）
    // ==========================================================
    dialogues["地精火车站"] = new Dialogue({
        name: "地精火车站",
        starting_text: "看看车站",
        ending_text: "离开车站",
        textlines: {
            "站台": new Textline({
                name: "（在站台上看看）",
                text: "月台上堆着成箱的药材和用油布盖着的零件，几个地精正往车头里添煤。<br>"+
                      "学院和丹盟的人已经先到了，正围着车长谈包车厢的事。<br>"+
                      "艾莉希尔站在车厢门口，朝你抬了抬下巴：「就等你了。」<br>"+
                      "车长把一张票根拍在你手里：「明日卯时发车。往北，到边境的集市城。」<br>"+
                      "车厢老得像一件旧家具，绿漆掉了一半，木头被煤烟熏得发亮。<br>"+
                      "<br><span style='color:gold'>—— 序章 终 ——</span>",
            }),
            "上车": new Textline({
                name: "（上车，找座位）",
                text: "汽笛拉长，铁轨在脚下咔哒一声。<br>"+
                      "车轮碾过站台外的碎石，主城的轮廓一点点退到身后。<br>"+
                      "车厢里一半是货箱，一半是座位。你把行李塞到头顶的架子上，在靠窗的位置坐下。<br>"+
                      "<br><span style='color:#888'>（下一站：边境的集市城。前面还有很长的路。）</span>",
                unlocks: {
                    locations: ["地精火车 - 车厢"],
                    spec: "train_board",
                },
                locks_lines: ["上车"],
            }),
        },
    });

    // ==========================================================
    // v0.11 批次①：车厢 · 狼人与兽潮
    // ==========================================================
    dialogues["地精火车车厢"] = new Dialogue({
        name: "车厢",
        starting_text: "看看车厢",
        ending_text: "坐着",
        textlines: {
            "邻座": new Textline({
                name: "（看看邻座）",
                text: "对面坐着一个比你高出一头的兽人，灰毛从领口里钻出来，耳朵尖上缺了一小块。<br>"+
                      "他正把一枚硬币在指节上来回翻，看到你，咧嘴笑了笑：<br>"+
                      "「第一次坐这趟车？」他说话带着点北边的口音，「我叫洛恩。主城斗技场混过几年，后来去了战斗学院，跟一个人类一起打过几场。」<br>"+
                      "他目光落到你手上那枚戒指上，挑了挑眉：「这戒面……你是战斗学院的？」<br>"+
                      "「巧了。」他把硬币收进掌心，「那咱们算是同门。学院里的那套，我熟。」<br>"+
                      "<br>车窗外，北边的天色一点点暗下去。",
                unlocks: {
                    textlines: [{ dialogue: "地精火车车厢", lines: ["闲聊"] }],
                },
                locks_lines: ["邻座"],
            }),
            "闲聊": new Textline({
                name: "（和洛恩聊聊）",
                text: "「学院这几年怎么样？」洛恩靠在椅背上，「我走的时候，赵主任还没升职。」<br>"+
                      "你从新生赛讲到炼丹大会，他听得直点头，听到邪教的时候皱起眉：<br>"+
                      "「沼泽那事我也听过风。」他低声说，「北边不太平，黑气、没来由的兽群……都不是自然的东西。」<br>"+
                      "「所以这趟我才跟着来。」他把腰间的短刀往旁边挪了挪，「真出了事，你不用管我，顾好你自己就行。」",
                unlocks: {
                    textlines: [{ dialogue: "地精火车车厢", lines: ["警报"] }],
                },
                locks_lines: ["闲聊"],
            }),
            "警报": new Textline({
                name: "（车厢突然晃了一下）",
                text: "车厢猛地一沉，茶碗从桌上滑下去摔碎。<br>"+
                      "紧接着是第二下、第三下——货箱在地上滑动，有人的行李从架上掉下来。<br>"+
                      "窗外传来很低沉的闷响，像有什么大东西在远处奔跑。<br>"+
                      "洛恩一下子站起来，鼻翼动了动：「兽群。」<br>"+
                      "车头的汽笛连拉了三声。然后是刺耳的刹车，整列车被拽得往前一顿，停了下来。<br>"+
                      "车厢外，乘务长在砸门：「都别乱动！前面有东西在撞车！」<br>"+
                      "洛恩把短刀抽出来，回头看了你一眼：<br>"+
                      "「走吧。」他说，「总不能让地精自己去挡。」<br>"+
                      "<br><span style='color:gold'>—— 批次① · 中段 ——</span><br>"+
                      "<span style='color:#888'>（下一段：车厢外的兽潮，防御战 1 / 2）</span>",
                unlocks: {
                    textlines: [],
                    spec: "train_alarm",
                },
                locks_lines: ["警报"],
            }),
            "教学": new Textline({
                name: "（洛恩教你对付兽群）",
                is_unlocked: false,
                text: "第一波退下去，地上的黑纹还没散。<br>"+
                      "洛恩把刀往肩上一扛，走过来：「你这样打不行。」<br>"+
                      "「兽群不是排队上来送死的。」他抬手指了指夜色里又在聚拢的影子，「你要一出手就扫一片，别跟一只耗。」<br>"+
                      "他示范了一遍：刀锋走的是弧线，脚步始终侧着，三头犀牛一头都没躲开。<br>"+
                      "你照着做，手腕一沉，刀光扫出去。<br>"+
                      "「对，就是这个。」洛恩点头，「记住这个感觉。」<br>"+
                      "<br><span style='color:#888'>（学会了新姿态【群攻】：同时攻击 3 个目标，攻击力与攻速小幅提升）</span>",
                unlocks: {
                    stances: ["群攻"],
                    spec: "train_group_stance",
                },
                locks_lines: ["教学"],
            }),
            "感谢": new Textline({
                name: "（地精车长过来道谢）",
                is_unlocked: false,
                text: "最后一头犀牛倒下，荒野里终于安静下来。<br>"+
                      "地精们喘着气围拢过来，车长抹了一把脸上的灰，从怀里掏出一张边角烫着小火车的票：<br>"+
                      "「拿着，这张乘车券不要钱。」他把票塞给你，「以后坐我们的车，随便坐。」<br>"+
                      "洛恩靠在一节车厢上擦刀，冲你挑了下眉：「打得不错。」<br>"+
                      "车长又说：「这车头得修一阵。不过往西边有个小城，能补给，也有修零件的铺子——我们载你们一程。」",
                unlocks: {
                    items: [{ item_name: "地精乘车券", count: 1 }],
                    textlines: [{ dialogue: "地精火车车厢", lines: ["对地图"] }],
                    spec: "train_arrive",
                },
                locks_lines: ["感谢"],
            }),
            "对地图": new Textline({
                name: "（和地精对地图）",
                is_unlocked: false,
                text: "车长把一张周边区域的旧地图铺在货箱上，用指甲在上面划了几道：<br>"+
                      "「这里是火车停的地方。」他敲了敲一个墨点，「犀牛是从这边过来的——这片是它们的栖息地。」<br>"+
                      "「再往北，水就是从上游下来的。」他的手指往上移了一段，停在一处没标名字的地方，「最近那边不太干净。」<br>"+
                      "洛恩俯身看了半晌，抬头看你：「先去犀牛那儿看看。它们不会无缘无故往铁轨这边冲。」<br>"+
                      "<br><span style='color:gold'>—— 批次① · 终 ——</span><br>"+
                      "<span style='color:#888'>（下一段：魔犀栖息地）</span>",
                unlocks: {
                    flags: ["train_map_read"],
                    spec: "train_to_habitat",
                },
                locks_lines: ["对地图"],
            }),
        },
    });

    // ==========================================================
    // v0.11 批次②：魔犀栖息地（压制 → 问话 → 净化 → 契约）
    // ==========================================================
    dialogues["魔犀栖息地"] = new Dialogue({
        name: "魔犀栖息地",
        starting_text: "看看四周",
        ending_text: "离开",
        textlines: {
            "牛王": new Textline({
                name: "（走近被压制的犀牛王）",
                is_unlocked: false,
                text: "犀牛王趴在地上，一只角断了半截，喘得像破风箱。<br>"+
                      "它抬起头，喉咙里滚出一串低沉的音。<br>"+
                      "你听懂了——<span style='color:#87CEFA'>实时翻译</span>把它的话翻成一行字：<br>"+
                      "「……水。水里有东西。喝了，就吵。」<br>"+
                      "洛恩凑近看了看它角上的黑纹，皱眉：「这黑气比普通犀牛淡多了。」<br>"+
                      "<span style='color:#888'>（它说“吵”——大概是脑子里一直有声音。）</span>",
                unlocks: {
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["水"] }],
                },
                locks_lines: ["牛王"],
            }),
            "水": new Textline({
                name: "（检查它的状况）",
                is_unlocked: false,
                text: "你顺着它的目光看向坡下——那里有一条从北边流下来的溪。<br>"+
                      "溪水不浑，可水面浮着一层很淡的暗色，像油膜。<br>"+
                      "再检查犀牛王：黑气只在皮肉表层，没有往骨头里钻。<br>"+
                      "「入得不深。」洛恩说，「还能救。」<br>"+
                      "他抬头看了看天色：「不过靠我们俩，拔不干净。」",
                unlocks: {
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["传讯"] }],
                },
                locks_lines: ["水"],
            }),
            "传讯": new Textline({
                name: "（用传讯玉简联系校长）",
                is_unlocked: false,
                text: "你贴上玉简，把这边的情况说了一遍。<br>"+
                      "校长的声音隔了一会儿才回来，带着点没睡醒的沙哑：「魔气入体？多深？」<br>"+
                      "「表层。」你说，「但数量不少。」<br>"+
                      "「那就还有救。」他那边传来翻东西的声音，「净化符我这儿有现成的，清心咒也抄几份给你。」<br>"+
                      "「你现在在哪？」<br>"+
                      "你描述了一下：火车停在半路，北边一片荒坡，坡下有条溪。<br>"+
                      "「……行，我记下了。」校长顿了顿，「你回来一趟，东西当面给你。」",
                unlocks: {
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["回学院"] }],
                },
                locks_lines: ["传讯"],
            }),
            "回学院": new Textline({
                name: "（用空间锚点回学院）",
                is_unlocked: false,
                text: "你捏碎一枚空间锚点的引子。<br>"+
                      "眼前一花，再睁眼已经站在学院的走廊里。校长正端着茶站在门口，看见你愣了一下：<br>"+
                      "「你怎么——」他把后半句咽了回去，摆了摆手，「算了，不问。」<br>"+
                      "他从柜子里取出一叠符和一小卷抄本，塞进你手里：<br>"+
                      "「大范围净化符，展开能罩小半个营地。清心咒你带着，念一遍能压住魔气往外涌。」<br>"+
                      "「记住，」他补了一句，「入得不深的才救得回来。深了的……别硬救。」",
                unlocks: {
                    items: [{ item_name: "净化符", count: 3 }],
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["净化"] }],
                },
                locks_lines: ["回学院"],
            }),
            "净化": new Textline({
                name: "（回到栖息地，展开净化符）",
                is_unlocked: false,
                text: "你回到坡上，把净化符摊开。<br>"+
                      "符纸无风自燃，一圈淡金色的光从脚下铺开，漫过犀牛王，又漫向坡下聚着的兽群。<br>"+
                      "黑气像被烫到一样从皮肉里退出来，一缕缕散在光里。<br>"+
                      "犀牛王低吼了一声，挣扎着站起来，断角上的黑纹一点点褪成灰色。<br>"+
                      "它转过头，用剩下那半截角轻轻碰了推你的手背。<br>"+
                      "洛恩抱着胳膊在旁边看：「它认你了。」",
                unlocks: {
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["契约"] }],
                    spec: "habitat_purify",
                },
                locks_lines: ["净化"],
            }),
            "契约": new Textline({
                name: "（和犀牛王签订契约）",
                is_unlocked: false,
                text: "你把手按在它额头上。<br>"+
                      "它闭上眼，喉咙里滚出一声很轻的响，像是回应。<br>"+
                      "一道温热的联系顺着掌心缠上来——从此它跟你共享同一条命。<br>"+
                      "「成了。」洛恩吹了声口哨，「一头犀牛王当灵宠，北境这一趟没白来。」<br>"+
                      "<br><span style='color:#888'>（获得【契约灵宠·魔犀牛王】：攻击/防御 +5%，生命上限 +10%）</span>",
                unlocks: {
                    textlines: [{ dialogue: "魔犀栖息地", lines: ["上游"] }],
                    spec: "pet_contract",
                },
                locks_lines: ["契约"],
            }),
            "上游": new Textline({
                name: "（看看溪水的上游）",
                is_unlocked: false,
                text: "兽群安静下来，坡下只剩溪水的声音。<br>"+
                      "你蹲下来看那层暗色——它顺着水流从北边过来，一路没散。<br>"+
                      "「水是从上游来的。」洛恩说，「上面肯定有什么东西。」<br>"+
                      "犀牛王在你身边打了个响鼻，朝北边抬了抬头。<br>"+
                      "<br><span style='color:gold'>—— 批次② · 终 ——</span><br>"+
                      "<span style='color:#888'>（下一段：水上游的污染源）</span>",
                unlocks: {locations: ["黑水溪谷", "黑水溪谷 - 污染兽群"], dialogues:["黑水矿脉"]},
                locks_lines: ["上游"],
            }),
        },
    });

    // 北境篇：三个阶段与契约灵宠策略
    dialogues["黑水矿脉"] = new Dialogue({
        name:"黑水矿脉",is_unlocked:false,starting_text:"调查黑水",ending_text:"离开",
        textlines:{
            "溪水":new Textline({
                name:"（让魔犀牛王带路）",is_unlocked:false,
                text:"洛恩沿溪走了几步，发现岸边的黑色细砂。<br>犀牛王用半截断角拨开乱石，露出一段埋在泥里的旧铁轨。<br>「不是兽群惹的祸，」洛恩说，「是上游有人把脏东西倒进水里。」<br>你示意犀牛王先别冲动——它刚从魔气中获救，你不愿让它再冒险。",
                unlocks:{textlines:[{dialogue:"黑水矿脉",lines:["矿工"]}]},
                locks_lines:["溪水"]
            }),
            "矿工":new Textline({
                name:"（救下受伤矿工）",is_unlocked:false,
                text:"水蜥退去后，你们在石缝里找到一名矿工。<br>他断断续续地说，旧矿井里的采矿傀儡突然失控，黑水从最深处的晶核泵房涌出。<br>洛恩扶起矿工。犀牛王低头闻了闻矿工的伤口，轻轻用角碰了碰你的袖子。<br>「它认得这种污染，」洛恩说，「这次我们能救下更多人。」",
                unlocks:{locations:["北境废弃矿场","北境废弃矿场 - 旧矿井"],
                    textlines:[{dialogue:"黑水矿脉",lines:["矿图"]}]},
                locks_lines:["矿工"]
            }),
            "矿图":new Textline({
                name:"（研究旧矿图）",is_unlocked:false,
                text:"矿工交出一张沾着煤灰的旧图。外层矿道出产黑铁原矿，适合熔炼外甲材料。<br>晶体却不能直接服用——必须先以清心丹和净化符净化。<br>洛恩提醒你：别把矿洞里的东西直接吃下去。",
                locks_lines:["矿图"]
            }),
            "核心":new Textline({
                name:"（进入污染核心）",is_unlocked:false,
                text:"最后一具傀儡倒下，旧矿道尽头露出一个被封住的石门。<br>犀牛王顶住石门，断角上浮起一层淡金色的净化光。你顺势撬开机关。<br>门后，一座古代矿卫正在污染法阵前徘徊。<br>「它也被控制了。」洛恩低声说，「先停下它，再处理法阵。」",
                unlocks:{locations:["矿脉核心","矿脉核心 - 蚀脉矿卫"]},
                locks_lines:["核心"]
            }),
            "法阵":new Textline({
                name:"（调查矿卫身后的法阵）",is_unlocked:false,
                text:"矿卫终于停下。犀牛王走到晶核旁，轻轻顶住你伸出的手。<br>你用净化符封住了溢出的黑水，矿脉里的低语渐渐平息。<br>洛恩从法阵底部刮出一道暗红刻痕：它与此前邪教留下的血纹极为相似。<br>「这不是事故，」他说，「有人故意让整条河变成了试验场。」<br>你把纹样拓下，决定返回地精铁路的【北境中转站】追查运输记录。<br><span style='color:gold'>—— 北境篇·黑水矿脉 完 ——</span>",
                unlocks:{
                    flags:["blackwater_story_complete","bloodline_case_opened"],
                    locations:["北境中转站"],
                    dialogues:["北境货运线索"]
                },
                locks_lines:["法阵"]
            })
        }
    });
    dialogues["灵宠契约"] = new Dialogue({
        name:"灵宠契约",is_unlocked:false,starting_text:"查看魔犀牛王",ending_text:"关闭",
        textlines:{
            "介绍":new Textline({name:"（查看契约状态）",
                text:"魔犀牛王因你的净化而自愿缔结契约。<br>",
                unlocks:{spec:"pet_status"},
            }),
            "守护":new Textline({name:"策略：犀王守护",
                text:"",
                unlocks:{spec:"pet_mode:guard"}}),
            "冲锋":new Textline({name:"策略：破岩冲锋",
                text:"",
                unlocks:{spec:"pet_mode:charge"}}),
            "净化":new Textline({name:"策略：净化之角",
                text:"",
                unlocks:{spec:"pet_mode:cleanse"}})
        }
    });

    dialogues["技能进化"] = new Dialogue({
        name: "技能进化",
        is_unlocked: false,
        starting_text: "打开进化树",
        ending_text: "关闭",
        textlines: {
            "进化点": new Textline({
                name: "（查看进化点与价格）",
                text: "",
                unlocks: { spec: "skill_evo:status" },
            }),
            "换钱": new Textline({
                name: "用金钱兑换进化点",
                text: "",
                unlocks: { spec: "skill_evo:buy_money" },
            }),
            "换杀敌": new Textline({
                name: "用杀敌数兑换进化点",
                text: "",
                unlocks: { spec: "skill_evo:buy_kills" },
            }),
            "加点·锋锐": new Textline({ name: "加点：锋锐（攻击）", text: "", unlocks: { spec: "skill_evo:add:edge" } }),
            "加点·铁壁": new Textline({ name: "加点：铁壁（防御）", text: "", unlocks: { spec: "skill_evo:add:wall" } }),
            "加点·生机": new Textline({ name: "加点：生机（生命）", text: "", unlocks: { spec: "skill_evo:add:vital" } }),
            "加点·疾风": new Textline({ name: "加点：疾风（敏捷）", text: "", unlocks: { spec: "skill_evo:add:swift" } }),
            "加点·迅捷": new Textline({ name: "加点：迅捷（攻速）", text: "", unlocks: { spec: "skill_evo:add:quick" } }),
            "加点·精准": new Textline({ name: "加点：精准（暴击率）", text: "", unlocks: { spec: "skill_evo:add:precise" } }),
            "加点·战意": new Textline({ name: "加点：战意（暴击伤害）", text: "", unlocks: { spec: "skill_evo:add:fury" } }),
            "加点·剑心": new Textline({ name: "加点：剑心（持剑，需读剑心要诀）", text: "", unlocks: { spec: "skill_evo:add:sword" } }),
            "加点·影步": new Textline({ name: "加点：影步（持匕首，需读影步要诀）", text: "", unlocks: { spec: "skill_evo:add:dagger" } }),
            "加点·集中": new Textline({ name: "加点：集中（持弓，需读集中心法）", text: "", unlocks: { spec: "skill_evo:add:bow" } }),
            "洗点": new Textline({
                name: "洗点重加（免费，不退货币）",
                text: "",
                unlocks: { spec: "skill_evo:reset" },
            }),
        },
    });

})();


// ==========================================================
// 北境篇 · 血纹疑踪：承接已完成的法阵，所有关键剧情一次性触发。
// 各地图使用各自的对话，避免在仓库远程调查实验所。
// ==========================================================
;(function(){
    dialogues["北境货运线索"] = new Dialogue({
        name:"北境货运线索", is_unlocked:false, starting_text:"翻查货运记录", ending_text:"收好记录",
        textlines:{
            "拓片":new Textline({
                name:"（比对法阵血纹拓片）",is_unlocked:true,
                text:"中转站的地精货运员认出那道封印：不是矿洞刻的，而是货箱上的封存符。<br>"+
                    "「三批矿石，一批药材，还有一箱没写名字的东西，」货运员翻着登记册，"+
                    "「都在夜里转去了旧仓库。签收人只留一个红色的圆印。」<br>"+
                    "你和洛恩沿着装运单逐页比对，魔犀牛王在一处暗红墨痕上停住不动。",
                unlocks:{textlines:[{dialogue:"北境货运线索",lines:["复核"]}]},
                locks_lines:["拓片"]
            }),
            "复核":new Textline({
                name:"（复核夜间货运单）",is_unlocked:false,
                text:"登记册背后夹着一张被撕去一半的货票：『封存晶石／夜间转运／勿开箱』。<br>"+
                    "洛恩把票收起：「他们知道自己运的是什么。先去仓库，账册一定还在。」<br>"+
                    "你不准备惊动中转站的普通工人，决定从仓库外侧潜入。",
                unlocks:{flags:["bloodline_station_done"],
                    locations:["血纹转运仓库","血纹转运仓库 - 邪教巡守"]},
                locks_lines:["复核"]
            })
        }
    });
    dialogues["血纹仓库调查"] = new Dialogue({
        name:"血纹仓库调查",is_unlocked:true,starting_text:"检查货箱",ending_text:"离开货箱",
        textlines:{
            "账册":new Textline({
                name:"（清理巡守后搜查账册）",is_unlocked:false,
                text:"仓库中的账册没有记载购买方姓名，只列出『溪流污染』『兽群控制』『矿晶封存』三个栏位。<br>"+
                    "洛恩找到一列藏在假墙后的货箱。魔犀牛王突然踏地，断角上浮起微光：里面有人还活着。<br>"+
                    "你先阻止看守的血纹傀儡，再设法打开封条。",
                unlocks:{locations:["血纹转运仓库 - 血纹傀儡"],flags:["bloodline_ledger_found"]},
                locks_lines:["账册"]
            }),
            "暗门":new Textline({
                name:"（拆除封条，打开暗门）",is_unlocked:false,
                text:"傀儡倒下后，箱内不是矿石，而是用来运送活人的密封舱。<br>"+
                    "犀牛王用断角顶开舱盖，里面的幸存矿工艰难地指向仓库下方。<br>"+
                    "「血纹实验所，」洛恩照着墙上的刻字念出来，「黑水的真正制造者就在下面。」<br>"+
                    "你让矿工先回中转站求援，自己沿秘密货梯进入实验所。",
                unlocks:{flags:["bloodline_warehouse_done"],
                    locations:["血纹实验所","血纹实验所 - 外层封锁"]},
                locks_lines:["暗门"]
            })
        }
    });
    dialogues["血纹实验记录"] = new Dialogue({
        name:"血纹实验记录",is_unlocked:true,starting_text:"查看实验记录",ending_text:"合上记录",
        textlines:{
            "残页":new Textline({
                name:"（外层封锁解除后检查实验残页）",is_unlocked:false,
                text:"一排排玻璃容器已经破裂，账册把此前的事件分为三类：<br>"+
                    "沼泽，测试魔气在自然环境中的扩散；魔犀，测试生物侵蚀与控制；矿脉，测试矿晶与法阵的储能。<br>"+
                    "实验所要做的第四项，是让血纹把这些成果结合到人体中。<br>"+
                    "【系统：检测到异常生命能量。】<br>【正在解析……权限不足。】<br>"+
                    "洛恩脸色沉了下来。犀牛王把头靠向你，像在提醒你别忘了那些曾经被污染的同类。<br>"+
                    "你推开最深处的石门，术师维萨尔已经在那里等你。",
                unlocks:{flags:["bloodline_lab_core_open"],locations:["血纹实验所 - 维萨尔"]},
                locks_lines:["残页"]
            }),
            "结案":new Textline({
                name:"（清点证据，封存血纹核心）",is_unlocked:false,
                text:"血纹术师倒在破碎的祭台前。法阵的红光逐渐熄灭，矿脉深处再没有新的黑水涌出。<br>"+
                    "洛恩找到一份被烧去落款的密令：北境的实验已经结束，下一批材料另有去向。<br>"+
                    "你把核心与货运账册封存，交由学院、丹盟和精灵一族共同查验，避免证据再次失踪。<br>"+
                    "犀牛王在幸存者面前俯下头，任由他们触摸那截曾经受污染的断角。<br>"+
                    "【系统：生命侵蚀样本已记录。未找到完整源头。】<br>"+
                    "「北境这一处是结束了，」洛恩说，「可他们真正想做的事，恐怕才刚开始。」<br>"+
                    "<span style='color:gold'>—— 北境篇·血纹疑踪 完 ——</span><br>"+
                    "<span style='color:#888'>巡守与实验体区域仍可重复刷取材料，纯化血晶可在炼丹界面制作。</span>",
                unlocks:{flags:["bloodline_story_complete"]},locks_lines:["结案"]
            })
        }
    });
})();

dialogues["任务阁学姐"].textlines["北境委托-兽群"] = new Textline({name:"【常驻委托】坚硬皮革×20 → 400贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:400:坚硬皮革=20"}});
dialogues["任务阁学姐"].textlines["北境委托-硬角"] = new Textline({name:"【常驻委托】硬角碎片×10 → 500贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:500:硬角碎片=10"}});
dialogues["任务阁学姐"].textlines["北境委托-黑水"] = new Textline({name:"【常驻委托】黑水沉渣×30 → 300贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:300:黑水沉渣=30"}});
dialogues["任务阁学姐"].textlines["北境委托-矿物"] = new Textline({name:"【常驻委托】黑铁原矿×20 → 400贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:400:黑铁原矿=20"}});
dialogues["任务阁学姐"].textlines["北境委托-魔晶"] = new Textline({name:"【常驻委托】魔化宝石×10 → 500贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:500:魔化宝石=10"}});
dialogues["任务阁学姐"].textlines["北境委托-血纹"] = new Textline({name:"【常驻委托】血纹碎片×20 → 600贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:600:血纹碎片=20"}});
dialogues["任务阁学姐"].textlines["北境委托-精粹"] = new Textline({name:"【常驻委托】污染精粹×10 → 800贡献点",is_unlocked:false,text:"",unlocks:{spec:"repeat_turnin:800:污染精粹=10"}});


// v0.13.0 北境篇·归途暗影：旧剧情证据返回学院，三个势力的调查必须各自完成。
// 前情提要属于本篇首场；本版本终点将来可以改写成下一篇的前情提要。
;(function(){
    const flags = () => window.global_flags || {};
    const visible = (line, predicate) => {
        line.getDynamicVisibility = () => !line.is_finished && !!predicate(flags());
        return line;
    };
    const recap = new Textline({
        name:"【前情提要】北境案卷", is_unlocked:true,
        text:"<b>【前情提要 · 北境篇】</b><br>"+
            "你从未知平原一路来到主城，进入战斗学院，在新生赛中夺冠。<br>"+
            "邪恶沼泽的精灵求援牵出【残图】与邪教；炼丹大会上，你和校长、丹盟、精灵一族联手布下诱饵，截获了指向『无光之门』的邪教令牌。<br>"+
            "北上的地精火车遭遇兽潮，两场守卫战后，你在魔犀栖息地击败牛王并净化结契。<br>"+
            "沿黑水追查，你在矿脉核心击败【蚀脉矿卫】；从货票找到血纹转运仓库的密封舱，在实验所击败【血纹术师·维萨尔】。<br>"+
            "维萨尔留下的血纹核心、货运账册和一张无落款的密令都已封存，幕后主使与下一批货物的去向仍未知。<br>"+
            "<span style='color:#e6d19c'>现在，带着证据回到学院，让三方给出答案。</span>",
        unlocks:{flags:["return_shadow_recap_done"]},locks_lines:["前情提要"]
    });
    const convene = new Textline({
        name:"（向校长呈交血纹卷宗，召集三方会审）",is_unlocked:false,
        text:"韩墨白把矿脉拓片、血纹核心和货运账册一件件摆上长桌。<br>"+
            "「矿卫是守门的，术师是执刀的；谁在背后安排了这场实验，还没找到。」<br>"+
            "洛恩将幸存矿工的口供放在旁边，魔犀牛王则伏在门外，断角上的金光和桌上的血纹若有若无地呼应。<br>"+
            "校长决定先不把风声传出去：「丹盟查生命蜕变，精灵商会查图与纹路，我留在学院比对封印记录。」<br>"+
            "（下一步：前往主城【丹盟】找林大师、【精灵商会】找艾莉希尔，分别完成查证。）",
        unlocks:{flags:["return_shadow_council_open"]},locks_lines:["召集会审"]
    });
    const conclude = new Textline({
        name:"（三方合议：拼齐关于无光之门的线索）",is_unlocked:false,
        text:"丹盟的试验表明，血纹把生命力强行推进到下一阶段，但会透支本源；那不是修炼突破，而是偷来的资格。<br>"+
            "艾莉希尔展开残图，古老的门形纹路恰与邪教令牌上的刻印互相嵌合，却仍缺少另外两片地图。<br>"+
            "韩墨白把密令贴在烛火下：「这不是目的地，是一条交接路线。旧驿道的邮标被刮过，商队在回主城的途中可能已经遭到截杀。」<br>"+
            "【系统：检测到未登记的生命权限印记。匹配失败，来源不明。】<br>"+
            "犀王的断角发出微弱金光，林大师提出稳定净化的培养方法——这次不必再用魔气逼迫它。<br>"+
            "（解锁【归途旧驿道】调查；灵宠契约界面开放首次净化蜕变。）",
        unlocks:{flags:["return_shadow_council_done","pet_awakening_unlocked"],locations:["归途旧驿道"],dialogues:["归途旧驿道调查"]},
        locks_lines:["三方合议"]
    });
    const report = new Textline({
        name:"（回学院复核无落款密函）",is_unlocked:false,
        text:"旧驿道的密使已倒下。他随身携带的密函没有任何落款，只有一枚重叠的日蚀印记。<br>"+
            "林大师确认印记周围没有正常灵力波动；艾莉希尔却在残图背面的旧字母中找到了对应的数字。<br>"+
            "「这不是传送坐标，」韩墨白低声说，「是某座古代观星塔的观测记录编号。」<br>"+
            "系统忽然自行弹出提示：<br>【检测到未知权限印记。】<br>【正在比对宿主生命特征……】<br>【部分条件已满足。】<br>"+
            "【警告：该权限不属于当前系统记录。】<br>"+
            "你意识到邪教追求的『提前获得资格』，与自己身上的系统可能有某种联系，但眼下证据还不足以解释。<br>"+
            "你决定将密函交给三方分别封存副本，再循观星塔记录追查下一批货物。",
        unlocks:{flags:["return_shadow_story_complete"]},locks_lines:["密函复核"]
    });
    const ending = new Textline({
        // 保留旧存档的 textline key「当前版本终点」，仅修改展示名称和正文。
        name:"【前情提要】归途暗影·观星疑云",is_unlocked:false,
        text:"<b style='color:#ecd4a3'>—— 前情提要 · 北境篇《归途暗影》 ——</b><br>"+
            "在血纹实验所击败维萨尔后，你带着血纹核心和货运账册回到战斗学院。<br>"+
            "韩墨白主持三方会审：林大师确认血纹是透支生命以偷渡蜕变资格；艾莉希尔发现残图、邪教令牌和无光之门的刻痕相互嵌合。<br>"+
            "三方沿断掉的交接路线追到【归途旧驿道】。调查车辙后，你击败【影行密使】，取回烧去落款的密函。<br>"+
            "回学院复核时，密函上的日蚀印记被辨认为古代观测记录编号，而不是传送坐标。<br>"+
            "【系统：检测到未知生命权限印记，部分匹配成功；不属于当前记录。】<br>"+
            "<span style='color:#e6d19c'>尚未查明：谁签发密函、缺失的另外两片残图在哪，以及无光之门为何会回应你的系统。<br>"+
            "现在回到学院，与校长核对观测编号，寻找古代观星台。</span>",
        unlocks:{flags:["observatory_recap_done"]}
    });
    visible(recap, f=>f.bloodline_story_complete&&!f.return_shadow_recap_done);
    visible(convene, f=>f.bloodline_story_complete&&f.return_shadow_recap_done&&!f.return_shadow_council_open);
    visible(conclude, f=>f.return_shadow_council_open&&f.return_shadow_danmeng_done&&f.return_shadow_elf_done&&!f.return_shadow_council_done);
    visible(report, f=>f.return_shadow_letter_found&&!f.return_shadow_story_complete);
    // 可反复阅读；阅读后只写新篇标记，不改旧章已完成状态。
    ending.getDynamicVisibility = ()=>!!flags().return_shadow_story_complete;
    dialogues["归途暗影·学院"] = new Dialogue({
        name:"归途暗影·三方会审",is_unlocked:false,
        starting_text:"归途暗影 · 议事厅",ending_text:"暂离议事厅",
        textlines:{"前情提要":recap,"召集会审":convene,"三方合议":conclude,"密函复核":report,"当前版本终点":ending}
    });
    const dan = new Textline({
        name:"（请林大师检查血纹核心的生命反应）",is_unlocked:false,
        text:"林大师让你把血纹核心放在一圈清心阵纹中，先封住实验残留的侵蚀，再取出一缕活性纹路。<br>"+
            "纹路竟然像极了突破境界时的灵力波动，但始终缺少稳定的一环。<br>"+
            "「他们没有让人真正变强，」林大师合上记录，「只是提前透支了还没长成的命。难怪容器一旦失衡就会崩解。」<br>"+
            "他又看了看伏在庭院里的犀王：「它被你净化过，倒是极少数稳定下来的活例。我能给它拟一套不用魔气的培养法。」<br>"+
            "（丹盟完成一份证据分析，可返回学院合议。）",
        unlocks:{flags:["return_shadow_danmeng_done"]},locks_lines:["血纹分析"]
    });
    visible(dan,f=>f.return_shadow_council_open&&!f.return_shadow_danmeng_done);
    dialogues["归途暗影·丹盟"] = new Dialogue({name:"归途暗影·丹盟研究",is_unlocked:false,
        starting_text:"请林大师复查核心",ending_text:"告辞",textlines:{"血纹分析":dan}});
    const elf = new Textline({
        name:"（和艾莉希尔核对残图与血纹）",is_unlocked:false,
        text:"精灵商会的木桌上放着两张残图，边缘蒙着韩墨白的封印。艾莉希尔将血纹拓片移到图边，几道线条竟严丝合缝。<br>"+
            "「像是开门的资格，不是钥匙。」她说，「四张残图如今才有两张，别急着找门。」<br>"+
            "她又翻开商会封存的货运旧簿：「这道日蚀印，我在一封过期的驿站公函上见过。归途旧驿道这几日有不明车队活动。」<br>"+
            "（精灵商会完成一份证据分析，可返回学院合议。）",
        unlocks:{flags:["return_shadow_elf_done"]},locks_lines:["残图比对"]
    });
    visible(elf,f=>f.return_shadow_council_open&&!f.return_shadow_elf_done);
    dialogues["归途暗影·精灵商会"] = new Dialogue({name:"归途暗影·精灵档案",is_unlocked:false,
        starting_text:"核对精灵档案",ending_text:"收起残图",textlines:{"残图比对":elf}});
    const road = new Textline({
        name:"（调查驿道上的断轨和车辙）",is_unlocked:false,
        text:"旧驿道斜坡上留着三道深车辙，一辆空车倒扣在草丛里。洛恩从辐条上抠出几枚被火漆裹住的铜钉。<br>"+
            "犀王突然对着林影低吼。那里站着一名戴乌色面罩的信使，袖口有一条极淡的血纹。<br>"+
            "「把你们手里的账本留下，我会让你们活着回学院。」他把封口的信筒塞入衣襟，拔出了短刃。<br>"+
            "（解锁一次性挑战【归途旧驿道 - 影行密使】。）",
        unlocks:{flags:["return_shadow_road_clue_found"],locations:["归途旧驿道 - 影行密使"]},locks_lines:["断轨调查"]
    });
    visible(road,f=>f.return_shadow_council_done&&!f.return_shadow_road_clue_found);
    const letter = new Textline({
        name:"（从密使身上取回封口信筒）",is_unlocked:false,
        text:"你拆开信筒，里面只有一张印着日蚀纹样的密函，以及一段残缺的古老编号。<br>"+
            "正文刻意避开了地点和人名，只写着『样本已回收，后续交接改由观测档案核验』。<br>"+
            "洛恩指着信筒内壁的烧痕：「有人想把命令撕掉，结果只来得及烧去落款。」<br>"+
            "你决定回【战斗学院】让三方复核这道印记。",
        unlocks:{flags:["return_shadow_letter_found"],items:[{item_name:"无落款密函",count:1}]},locks_lines:["密函取回"]
    });
    visible(letter,f=>f.return_shadow_messenger_defeated&&!f.return_shadow_letter_found);
    dialogues["归途旧驿道调查"] = new Dialogue({name:"归途旧驿道调查",is_unlocked:false,
        starting_text:"调查驿道",ending_text:"停止调查",textlines:{"断轨调查":road,"密函取回":letter}});
    // 保留原策略，蜕变为可选养成，不成为主线卡点。
    const grow = new Textline({
        name:"（首次净化蜕变：硬角×6、净化灵晶×2、污染精粹×6）",is_unlocked:false,
        text:"林大师按三方会审结果配好的净化配方，就等你把材料凑齐。<br>",
        unlocks:{spec:"pet_awakening"}
    });
    grow.getDynamicVisibility=()=>!!(flags().pet_contract&&flags().pet_awakening_unlocked&&!flags().pet_awakening_done);
    dialogues["灵宠契约"].textlines["首次净化蜕变"] = grow;
    dialogues["灵宠契约"].textlines["蜕变状态"] = new Textline({
        name:"（查看灵宠培养进度）",text:"",unlocks:{spec:"pet_growth_status"}
    });
})();


// v0.14.0 北境篇·观星遗痕：上一章终点在原对话内改为前情提要。
// 每个调查步骤都依赖单独的 flag；清怪仅开放调查入口，不会直接跳过剧情。
;(function(){
    const flags = () => window.global_flags || {};
    const when = (line, test) => {
        line.getDynamicVisibility = () => !line.is_finished && !!test(flags());
        return line;
    };
    const textline = (name, text, unlocks, locks_lines = []) =>
        new Textline({name, text, unlocks, locks_lines});

    const authorize = when(textline(
        "（核对密函编号，确定古代观星台方位）",
        "韩墨白从学院旧藏的星历中找到了对应编号。那张纸不是门的钥匙，而是观测一场罕见日蚀的旧记录。<br>"+
        "艾莉希尔指出：日期被改写过三次，唯有观测角度没有变；真正的地点藏在数字之间。<br>"+
        "洛恩用铁尺量出北境山脊的倾角，恰好和记录最后一行吻合。校长抬起头：『旧驿道以北，有座荒废的观星台。』<br>"+
        "【系统：识别到未归档的天象索引。暂无法判断它是否安全。】<br>"+
        "（解锁【古代观星台】与第一处战斗图【断阶哨道】；击退巡卫后调查入口的刻印。）",
        {flags:["observatory_route_authorized"],locations:["古代观星台","古代观星台 - 断阶哨道"],dialogues:["观星台调查"]},
        ["核对编号"]
    ),f=>f.return_shadow_story_complete&&f.observatory_recap_done&&!f.observatory_route_authorized);

    const report = when(textline(
        "（向校长呈交星盘拓片与门前残印）",
        "学院灯火下，三方终于将两份观测记录压在同一张桌上。<br>"+
        "观星台记录的不是打开无光之门的方法，而是每次『资格检验』时被允许通过的生命状态。<br>"+
        "林大师在残印里检测到与血纹相似的生命震荡，却没有强制侵蚀的痕迹：古代装置原本只读取生命状态，并不制造生命。<br>"+
        "艾莉希尔却看见了更古老的警告：『门后无日月，入者须自证。』她推断还需找到另外两块残图，才能辨明门后通路。<br>"+
        "【系统：权限印记校验通过（残缺）。旧版登记方式无法解析。】<br>"+
        "韩墨白将拓片重新封好：『我们找到了门前，但还没有找到打开它的代价。先把活着的人带回来。』<br>"+
        "（完成北境篇《观星遗痕》，后续可继续重复刷取回廊材料；下一篇将追查无光之门的真正入口。）",
        {flags:["observatory_story_complete"]},["学院复核"]
    ),f=>f.observatory_seal_recovered&&!f.observatory_story_complete);

    const end = textline(
        "【当前版本终点】北境篇·观星遗痕",
        "<b style='color:#ecd4a3'>—— 当前版本终点 · 北境篇《观星遗痕》 ——</b><br>"+
        "<b>已完成：</b>复核观测编号；清理观星台三处战斗图并重启星盘；穿过失落回廊的三段阵线；击退【无光门守护者·星阙】，取回门前残印。<br>"+
        "<b>新线索：</b>无光之门会检验生命状态而非钥匙；系统权限与古代观测记录出现残缺共鸣，血纹是邪教试图仿造资格的危险旁门。<br>"+
        "<b>尚未揭晓：</b>两块遗失残图的下落、密函签发者与真正的门后世界。<br>"+
        "<span style='color:#e6d19c'>当前版本到此。六张战斗图可重复收集观星护甲素材，并获取星痕和镜痕；通过熔炼制作部件，或以共鸣印强化四件套。</span>"
    );
    end.getDynamicVisibility = () => !!flags().observatory_story_complete;
    dialogues["观星篇·学院"] = new Dialogue({
        name:"观星遗痕·学院档案",is_unlocked:false,
        starting_text:"观测档案 · 韩墨白",ending_text:"收起档案",
        textlines:{"核对编号":authorize,"学院复核":report,"当前版本终点":end}
    });

    const entrance = when(textline(
        "（调查断阶哨道尽头的刻印）",
        "断阶哨道的巡卫已经散去。你和洛恩在破裂的石阶下面发现一列细密刻度，每隔九格便缺少一颗嵌石。<br>"+
        "犀王用断角轻轻触碰缺口，暗淡的星图忽然倒映在湿润的石壁上，指向台内破损的观测室。<br>"+
        "『这里本来是用来校准星位的，』洛恩说，『后来有人粗暴拆走了校准部件。』<br>"+
        "（解锁【破碎观测室】。刻尺机偶可重复掉落【观测铜片】和【观星星痕】，后者在观星台深处更容易获得。）",
        {flags:["observatory_entrance_inspected"],locations:["古代观星台 - 破碎观测室"]},
        ["入口刻印"]
    ),f=>f.observatory_front_cleared&&!f.observatory_entrance_inspected);

    const chamber = when(textline(
        "（从观测室残镜中还原星盘顺序）",
        "破碎的观测镜像一场被中途打断的日蚀。你把密函上的数字对到石盘边缘，缺失的三颗星竟被刻在不同高度。<br>"+
        "洛恩注意到镜背有拖拽的痕迹：有人比你们先到一步，故意把通往内环的路径调乱了。<br>"+
        "【系统：观测索引残片已拼合。警告：索引指向未知权限检查区。】<br>"+
        "（解锁【星盘内环】。首次出现【镜面窥者】，会用镜返反制暴击；可收集【星盘齿片】，并更容易获得【观星星痕】。）",
        {flags:["observatory_inner_unlocked"],locations:["古代观星台 - 星盘内环"]},
        ["观测残镜"]
    ),f=>f.observatory_chamber_cleared&&f.observatory_entrance_inspected&&!f.observatory_inner_unlocked);

    const activate = when(textline(
        "（校准星盘，记录无光之门的投影）",
        "你让犀王守住摇晃的石环，再把观测室的三道缺刻逐一对齐。旧星盘在百年沉寂后第一次缓慢转动。<br>"+
        "星光没有照亮天穹，而是落向地下：观星台真正的观测对象竟是一条埋在山腹里的回廊。<br>"+
        "投影中央浮出一扇没有光的门，门旁只留下三个字：『核验中』。<br>"+
        "洛恩在石盘夹层里找到一张没有被烧毁的拓纸。<br>"+
        "（获得【星盘拓片】，解锁【失落回廊】及入口战斗图。拓片是保留证据，不会在任务阁消耗。）",
        {flags:["observatory_chart_decoded"],items:[{item_name:"星盘拓片",count:1}],
         locations:["失落回廊","失落回廊 - 入口残阵"],dialogues:["失落回廊调查"]},
        ["重启星盘"]
    ),f=>f.observatory_inner_cleared&&!f.observatory_chart_decoded);

    dialogues["观星台调查"] = new Dialogue({
        name:"古代观星台·现场调查",is_unlocked:false,
        starting_text:"检查旧观测台",ending_text:"继续搜查",
        textlines:{"入口刻印":entrance,"观测残镜":chamber,"重启星盘":activate}
    });

    const corridor = when(textline(
        "（推演入口残阵，找出安全路径）",
        "入口残阵的碎光凝成一道道锋利薄片。你清除巡阵偶后，才得以看清地板上的古老阵图。<br>"+
        "洛恩按星盘拓片的序列挪动石楔，前方的迷雾分出一条曲折的镜面通道。<br>"+
        "『这里不是拦住所有人，』他低声说，『是逼每一个进入者在镜子前报出自己的来历。』<br>"+
        "（解锁【折光镜廊】，新敌【折光术傀】会施加重伤；可收集【折光棱晶】与【回廊镜痕】。）",
        {flags:["observatory_corridor_route_found"],locations:["失落回廊 - 折光镜廊"]},
        ["残阵推演"]
    ),f=>f.observatory_corridor_front_cleared&&!f.observatory_corridor_route_found);

    const mirrors = when(textline(
        "（整理镜廊中的异文索引）",
        "镜廊的墙壁上刻着数百种不同的生命纹路，像一份被遗忘的通行名册。<br>"+
        "其中一栏被新鲜的血纹覆盖，底下的古字却未损坏：『伪造资格者，止步。』<br>"+
        "【系统：已检索到与宿主类似的权限残影。来源不明。】<br>"+
        "你拿到通往前庭的石门序列，决定先清理门前的执钥者，不急于触碰真正的无光之门。<br>"+
        "（解锁【门前庭】；【门庭执钥者】会短时禁疗，掉落【门庭铭片】，并更容易留下【回廊镜痕】。）",
        {flags:["observatory_mirror_index_found"],locations:["失落回廊 - 门前庭"]},
        ["镜廊索引"]
    ),f=>f.observatory_corridor_mirror_cleared&&f.observatory_corridor_route_found&&!f.observatory_mirror_index_found);

    const gate = when(textline(
        "（正位门前残环，唤醒守门者）",
        "门前庭最后一批守卫散开，通道尽头却并没有出现出口。倒悬的石环挡住了下沉的阶梯。<br>"+
        "犀王试图撞开石环，反而触动了几道以生命气息绘成的纹。你让它退到安全处，自己按星盘的顺序重新排列石片。<br>"+
        "黑暗里传来金属摩擦的回声，一尊从未属于邪教的古代守卫睁开眼睛。<br>"+
        "『没有通行资格的人，无法触碰这扇门。』它举起长戟，身后的机偶纷纷苏醒。<br>"+
        "（解锁一次性挑战【无光之门 - 守门者】，Boss 与一只机偶同波出现。星阙每5次行动会耗能减防并召唤护卫，请观察战斗栏中的状态图标。）",
        {flags:["observatory_gate_awakened"],locations:["无光之门 - 守门者"]},
        ["门前残环"]
    ),f=>f.observatory_corridor_court_cleared&&f.observatory_mirror_index_found&&!f.observatory_gate_awakened);

    const seal = when(textline(
        "（收起守门者留下的权限残印）",
        "星阙的长戟落地，暗金外壳上的纹路依次熄灭。它没有像血纹傀儡那样崩成污泥，而是将一小块印记托在掌心。<br>"+
        "『记录受损……核验不完整。』守门者最后看了你一眼，『你的气息不在这里，却也不属于此处。』<br>"+
        "【系统：检测到外部认证信息。试图读取……已取得残缺权限片段。】<br>"+
        "无光之门仍未打开。你收起残印，决定带证据返回学院，由三方查证后再决定是否继续深入。<br>"+
        "（获得唯一证据【门前残印】；回战斗学院进行【学院复核】。）",
        {flags:["observatory_seal_recovered"],items:[{item_name:"门前残印",count:1}]},
        ["权限残印"]
    ),f=>f.observatory_guardian_defeated&&!f.observatory_seal_recovered);

    dialogues["失落回廊调查"] = new Dialogue({
        name:"失落回廊·古代铭文",is_unlocked:false,
        starting_text:"辨认回廊刻文",ending_text:"离开石环",
        textlines:{"残阵推演":corridor,"镜廊索引":mirrors,"门前残环":gate,"权限残印":seal}
    });

    // 可重复任务仅消耗普通怪掉落；唯一证据与 Boss 掉落不作为常驻兑换材料。
    dialogues["任务阁学姐"].textlines["观星委托-星砂"] = new Textline({
        name:"【常驻委托】星砂碎屑×20 → 850贡献点",is_unlocked:false,text:"",
        unlocks:{spec:"repeat_turnin:850:星砂碎屑=20"}
    });
    dialogues["任务阁学姐"].textlines["观星委托-铜片"] = new Textline({
        name:"【常驻委托】观测铜片×15 → 1000贡献点",is_unlocked:false,text:"",
        unlocks:{spec:"repeat_turnin:1000:观测铜片=15"}
    });
    dialogues["任务阁学姐"].textlines["观星委托-棱晶"] = new Textline({
        name:"【常驻委托】折光棱晶×10 → 1300贡献点",is_unlocked:false,text:"",
        unlocks:{spec:"repeat_turnin:1300:折光棱晶=10"}
    });
    // v0.14.1：后半段地图的三份补充常驻委托。
    for(const [key,material,count,points] of [
        ["观星委托-齿片","星盘齿片",18,1100],
        ["观星委托-残阵","残阵符板",16,1200],
        ["观星委托-铭片","门庭铭片",12,1500],
    ]){
        dialogues["任务阁学姐"].textlines[key] = new Textline({
            name:`【常驻委托】${material}×${count} → ${points}贡献点`,
            is_unlocked:false,text:"",unlocks:{spec:`repeat_turnin:${points}:${material}=${count}`}
        });
    }

})();

// v0.15.0 北境篇·无光回声：将上一章末尾转为前情，新增分支核验与章节终点。
;(function(){
    const flags = () => window.global_flags || {};
    const once = (name,text,unlocks={},key=null,predicate=()=>true) => {
        const line=new Textline({name,text,unlocks,locks_lines:key?[key]:[]});
        line.getDynamicVisibility=()=>!line.is_finished && !!predicate(flags());
        return line;
    };
    const old = dialogues["观星篇·学院"]?.textlines?.["当前版本终点"];
    if(old){
        // 保留旧键和旧存档保存的 textline 状态；即使之前查看过旧终点，仍可再点前情。
        old.name="【前情提要】观星遗痕·无光门前";
        old.text="<b style='color:#e8c99b'>—— 前情提要 ·《观星遗痕》——</b><br>"+
            "密函的观测编号指向北境古代观星台。你与洛恩清理断阶、还原残镜、重启星盘，发现地下失落回廊记录的并不是开门方法，而是访客的生命状态。<br>"+
            "在门前庭，守门者星阙不断消耗星核并召唤余响护卫；击败它后获得【门前残印】。学院三方复核确认：邪教血纹是伪造通行资格的危险模仿，古代装置却会正常识别生命特征。<br>"+
            "残印里还藏着一条失名旧登记，年代古老得令三方惊讶。你想起自己来到此世的日子，心里一紧，却没有说出这份联想。林大师与精灵商会决定先查清记录来源。<br>"+
            "<span style='color:#e8d39d'>（阅读完前情后，在战斗学院查看《无光回声·三方会审》。）</span>";
        if(!old.unlocks.flags.includes("echo_recap_done")) old.unlocks.flags.push("echo_recap_done");
        if(!old.unlocks.dialogues.includes("无光回声·学院")) old.unlocks.dialogues.push("无光回声·学院");
        old.getDynamicVisibility=()=>!!flags().observatory_story_complete;
    }
    const council = once("（展示门前残印，启动无光之门复核）",
        "学院议事厅里，门前残印与星盘拓片并排浮在封印阵上。<br>"+
        "韩墨白指出，古代名册不是一张有形的纸，而是一套每次访问都会更新的生命记录。残印里一条被抹去姓名的档案，竟与你如今的气息产生相似回响。议事厅一时安静下来。<br>"+
        "『这不合常理。』韩墨白沉声道，『气息相近不能证明是同一人，更别说年代差得太远。先不要开启门后通路：林大师查污染，精灵商会查日期。在确认之前，此事不得外传。』<br>"+
        "（前往丹盟与主城精灵商会分别查证，两份报告完成后回学院合议。）",
        {flags:["echo_council_started"],dialogues:["无光回声·丹盟","无光回声·精灵商会"]},
        "议事厅初检",f=>f.observatory_story_complete&&f.echo_recap_done&&!f.echo_council_started);
    const authorize=once("（合议：确定门后接驳道的安全路线）",
        "林大师测出残印具有自校验的生命纹路，纯化后的魔犀牛王靠近时也不会受到侵蚀。<br>"+
        "精灵商会的旧簿果然保留着相同的古老日期，登记人的姓名却被完整刮去。艾莉希尔皱眉：『这日期不对，年代也太久远。我们连那位访客究竟是谁都不知道，怎么能仅凭气息就认定身份？』<br>"+
        "洛恩在残印内侧找到一条隐藏的回路：守门者后方还有沉星接驳道，里面的档案比无光之门更古老。<br>"+
        "（解锁【沉星接驳道】与【残轨哨区】。先清理战斗图，再调查残轨线索。）",
        {flags:["echo_route_authorized"],locations:["沉星接驳道","沉星接驳道 - 残轨哨区"],dialogues:["沉星接驳道调查"]},
        "合议确认路线",f=>f.echo_council_started&&f.echo_danmeng_done&&f.echo_elf_done&&!f.echo_route_authorized);
    const report=once("（向校长提交零号档案残页）",
        "你将零号归档者留下的残页交回学院。林大师指着同一失名编号旁矛盾的两行记录：『已入境』与『尚未出现』。『古语中的入境，或许只是进入门内核验界域，并不能用来推断一个人的来历。』<br>"+
        "艾莉希尔确认，这些刻度属于真正的古代档案，并非邪教最近添写。她罕见地收起笑意：『越是解释不通，越不能贸然宣称知道那人是谁。请先封存原件。』<br>"+
        "只有你眼前浮现出旁人看不见的字：【系统：检测到疑似早期访问记录。登记日期早于宿主本次降临；记录身份未确认。权限不足，无法判定是否属于宿主。】<br>"+
        "韩墨白将三方拓本分别封入档案盒：『先保住证据。尤其是与你气息相近的那份记录，暂时只限在场的人知晓。』你没有解释刚才的系统讯息。<br>"+
        "（完成北境篇《无光回声》；六张战斗图继续开放，用于刷取各地图的回声护甲材料。）",
        {flags:["echo_story_complete"]},"残页复核",f=>f.echo_archive_page_recovered&&!f.echo_story_complete);
    const end = new Textline({
        name:"【当前版本终点】北境篇·无光回声",
        text:"<b style='color:#e8c99b'>—— 当前版本终点 ·《无光回声》 ——</b><br>"+
             "<b>重要流程：</b>学院三方复核门前残印；林大师确认生命纹路未受污染；精灵商会复原被抹去的访客日期；清理沉星接驳道、封存档案廊和内侧核验庭；击败【权限归档者·零号】。<br>"+
             "<b>新发现：</b>古代档案同时写有『已入境』与『尚未出现』两种相互矛盾的状态。三方只确认失名记录与古老日期；只有你从私密系统提示里读到了早于本次降临的时间，身份仍未确认。<br>"+
             "<b>未解之谜：</b>谁删掉了访客的名字？记录为何会与你的气息共鸣？这究竟与你有关，还是古代装置发生了误认？无光之门的内层通往哪里？<br>"+
             "<span style='color:#e8d39d'>当前版本到此；六张战斗图可反复刷取各自的精炼材料、锻造回声护甲部件。</span>"
    });
    end.getDynamicVisibility=()=>!!flags().echo_story_complete;
    dialogues["无光回声·学院"] = new Dialogue({name:"无光回声·三方会审",is_unlocked:false,
        starting_text:"无光回声 · 学院议事厅",ending_text:"暂离议事厅",
        textlines:{"议事厅初检":council,"合议确认路线":authorize,"残页复核":report,"当前版本终点":end}});
    const dan=once("（请林大师复核残印里的生命状态）",
        "林大师先用净化符确认血纹没有残留，再用银针触碰残印的两个时间刻度。光芒分别落在年代相差极远的核验印记上，他反复检查仍无法让结果统一。<br>"+
        "『奇怪，同一套核验术怎么会给出两个不同的时刻？』林大师思索片刻，『也可能是装置认错了对象。别拿魔化宝石强行灌注残印，更别凭这东西推断一个人的身世。』<br>"+
        "（已完成丹盟查证；前往精灵商会，或回学院继续等待另一份报告。）",
        {flags:["echo_danmeng_done"]},"生命核验",f=>f.echo_council_started&&!f.echo_danmeng_done);
    dialogues["无光回声·丹盟"]=new Dialogue({name:"无光回声·林大师复核",is_unlocked:false,
        starting_text:"生命纹路复核",ending_text:"告辞",textlines:{"生命核验":dan}});
    const elf=once("（请艾莉希尔比对古代访客登记）",
        "艾莉希尔摊开精灵商会留存的旧纸档，日蚀刻度与门前残印完全吻合，唯独登记者的姓名被利刃剜去。她脸上的笑意渐渐消失。<br>"+
        "『这份记录比商会保存的多数历书都古老。』她压低声音，『若有人用你的气息伪造登记，至少应该留下篡改痕迹，可这里没有。我们不知道访客是谁——这件事先保密，好吗？』你想起自己的来历，却什么也没有说。<br>"+
        "（精灵商会已提供日期复核；带回学院合议。）",
        {flags:["echo_elf_done"]},"失名记录",f=>f.echo_council_started&&!f.echo_elf_done);
    dialogues["无光回声·精灵商会"]=new Dialogue({name:"无光回声·精灵旧档",is_unlocked:false,
        starting_text:"古代访客档案",ending_text:"收好旧簿",textlines:{"失名记录":elf}});
    const road=once("（清理残轨哨区后检查断裂的车轨）",
        "残轨哨区的旧守卫停止运作，洛恩发现轨道是从门里向外运输档案的。沿着刻有『回收』的铜管，你们摸到一处被封存的转运厅。<br>"+
        "（解锁【旧式转运站】，其中守卫会以节拍反制提高高攻速流派的战斗压力。）",
        {flags:["echo_rail_inspected"],locations:["沉星接驳道 - 旧式转运站"]},
        "断轨调查",f=>f.echo_front_cleared&&!f.echo_rail_inspected);
    const signal=once("（修复转运厅的逆光信标）",
        "转运厅深处的残破信标仍向门内发送空白编号。你与洛恩调节铜针位置，逆光一闪，旁侧书柜的墙壁缓缓升起。<br>"+
        "【系统：检测到批量归档通道。未知权限等待验证。】<br>"+
        "（解锁【封存档案廊】与第一张【失名书架】战斗图。）",
        {flags:["echo_signal_repaired"],locations:["封存档案廊","封存档案廊 - 失名书架"],dialogues:["封存档案廊调查"]},
        "逆光信标",f=>f.echo_station_cleared&&f.echo_rail_inspected&&!f.echo_signal_repaired);
    dialogues["沉星接驳道调查"]=new Dialogue({name:"沉星接驳道·遗存调查",is_unlocked:false,
        starting_text:"查看接驳道",ending_text:"结束调查",textlines:{"断轨调查":road,"逆光信标":signal}});
    const namecheck=once("（检查书架上被删去姓名的访客名册）",
        "失名书架的档案卡片没有姓名，只有境界、气息和访问时间。每张卡的背面都有相同的灰白指纹，像有人把整段身份删除。<br>"+
        "（解锁【校验中枢】，新的封存机偶会守护未损坏的记录。）",
        {flags:["echo_names_read"],locations:["封存档案廊 - 校验中枢"]},
        "访客失名",f=>f.echo_shelf_cleared&&!f.echo_names_read);
    const central=once("（将两套时间记录交叉校验）",
        "校验中枢保留两份互不承认的名册：同一个失名编号，一份标为『尚未出现』，另一份却写着『已入境』。两份记录的年代相差悬殊，没有人能确认哪份可信。<br>"+
        "洛恩来回核对，脸色渐渐凝重：『像是有人不愿让这两份记录放在一起。』他推断这里的守卫并非保护秘密，而是阻止矛盾记录同时公开。通道末端出现一座没有窗户的核验庭。<br>"+
        "（解锁【内侧核验庭】与【镜检前厅】。）",
        {flags:["echo_index_verified"],locations:["内侧核验庭","内侧核验庭 - 镜检前厅"],dialogues:["内侧核验庭调查"]},
        "校验中枢",f=>f.echo_central_cleared&&f.echo_names_read&&!f.echo_index_verified);
    dialogues["封存档案廊调查"]=new Dialogue({name:"封存档案廊·访客名册",is_unlocked:false,
        starting_text:"翻检封存档案",ending_text:"合上档册",textlines:{"访客失名":namecheck,"校验中枢":central}});
    const seal=once("（调查镜检前厅的核验铜牌）",
        "一排破碎铜牌记载着核心记录的运行方式：每四次管理者行动便会尝试重建一枚可攻击的记录核心。<br>"+
        "只要核心仍在，后方归档者便能读取玩家的进攻方式并降低所受伤害；打碎核心可令校正暂时失效。<br>"+
        "（解锁【执行阵列】，继续调查真正的归档者。）",
        {flags:["echo_token_examined"],locations:["内侧核验庭 - 执行阵列"]},
        "核验铜牌",f=>f.echo_mirror_cleared&&!f.echo_token_examined);
    const launch=once("（解除执行阵列封锁，启动零号归档程序）",
        "执行阵列熄灭后，中央白玉盘上出现一行古字：『异常生命信息，进入重归档程序。』<br>"+
        "一道机械声音传来：『记录状态、纠正偏差、封存残余。』归档者零号随即苏醒，身边浮着可被破坏的记录核心。<br>"+
        "【系统：外部权限申请被拒绝。建议先破坏记录核心，解除保护后再攻击主体。】<br>"+
        "（解锁一次性挑战【无光回声 - 权限归档者】；三阶段会在战斗栏显示，净化灵宠可缓解终局重伤。）",
        {flags:["echo_boss_awakened"],locations:["无光回声 - 权限归档者"]},
        "零号启动",f=>f.echo_array_cleared&&f.echo_token_examined&&!f.echo_boss_awakened);
    const recover=once("（从零号残骸中收起未销毁的访客残页）",
        "归档者零号的指示灯逐一熄灭，它最后的命令并不是抹除访客，而是『保留矛盾记录』。<br>"+
        "你找到一页尚可阅读的档案：同一失名编号旁同时标注『已入境』与『尚未出现』，落款被更高权限的印记覆盖。<br>"+
        "只有你能看见的系统讯息一闪而过：【记录时间早于宿主本次降临；身份校验失败。当前权限不足，无法确认是否为同一生命。】你收敛神色，没有对洛恩说出这段提示。<br>"+
        "（获得唯一【零号档案残页】；返回【战斗学院】进行三方归档。）",
        {flags:["echo_archive_page_recovered"],items:[{item_name:"零号档案残页",count:1}]},
        "访客残页",f=>f.echo_boss_defeated&&!f.echo_archive_page_recovered);
    dialogues["内侧核验庭调查"]=new Dialogue({name:"内侧核验庭·权限档案",is_unlocked:false,
        starting_text:"查看权限核验台",ending_text:"暂离核验庭",
        textlines:{"核验铜牌":seal,"零号启动":launch,"访客残页":recover}});
    // 任务阁长期可重复兑换六个区域材料，不使用唯一残页。
    const commissions=[
        ["接驳-残轨","残轨铁屑",24,950],["接驳-信标","逆光导线",20,1100],
        ["档案-名册","失名纸片",18,1250],["档案-校验","封存墨晶",15,1450],
        ["核验-铜牌","核验铜牌",12,1700],["核验-阵列","归档铭片",10,1950]
    ];
    for(const [id,material,count,points] of commissions){
        dialogues["任务阁学姐"].textlines[`回声委托-${id}`] = new Textline({
            name:`【常驻委托】${material}×${count} → ${points}贡献点`,is_unlocked:false,
            text:"",unlocks:{spec:`repeat_turnin:${points}:${material}=${count}`}
        });
    }
})();


// 失名回执：没有强制赋予主角别名；「空页 Q-07」只是古代档案的临时编号，不等于穿越身份。
// 失名只表示档案内容被机械划除，不能篡改 NPC 记忆。
;(function(){
    const flags=()=>window.global_flags||{};
    const once=(key,name,text,unlocks,pred)=>{
        const line=new Textline({name,text,unlocks,locks_lines:[key]});
        line.getDynamicVisibility=()=>!!pred(flags())&&!line.is_finished;
        return line;
    };
    const old=dialogues["无光回声·学院"]?.textlines?.["当前版本终点"];
    if(old){
        old.name="【前情提要】无光回声·失名索引";
        old.text="<b>—— 前情提要 · 北境《无光回声》 ——</b><br>"+
            "你与洛恩清理沉星接驳道、封存档案廊和内侧核验庭，击败了归档者零号。它的记录核能模拟你的战斗习惯；击破核心后，三方保存了零号档案残页。<br>"+
            "残页上的『已入境』『尚未出现』相互冲突，访客姓名已被抹去。系统提示中的登记日期早于你来到这里的时间。<br>"+
            "残页上还有一道逐渐消退的印纹。学院决定追查这份记录的来源。<span style='color:#e5ce96'>阅读后到学院议事厅开启《失名回执》。</span>";
        old.unlocks.flags ||= [];
        old.unlocks.dialogues ||= [];
        if(!old.unlocks.flags.includes("lost_recap_done"))old.unlocks.flags.push("lost_recap_done");
        if(!old.unlocks.dialogues.includes("失名回执·学院"))old.unlocks.dialogues.push("失名回执·学院");
        old.getDynamicVisibility=()=>!!flags().echo_story_complete;
    }
    const council=once("档案封存","（查验残页上消失的墨纹）",
        "韩墨白将残页摊在桌上：『墨纹只在姓名栏消退，这不像自然褪色。』林大师取出一枚封存符：『先把剩下的印纹固定住，我回丹盟查查这种工艺。』<br>"+
        "艾莉希尔指着页角的钢印：『这倒像是商会旧账簿里的转运印记。我去翻翻那几册货运记录。』<br>（前往丹盟和主城精灵商会调查。）",
        {flags:["lost_council_started"],dialogues:["失名回执·丹盟","失名回执·精灵商会"]},
        f=>f.echo_story_complete&&f.lost_recap_done&&!f.lost_council_started);
    const route=once("再查路线","（三方合议，决定先去失名驿路）",
        "林大师确认有人利用古代热印机械逐字铲除卷宗姓名；艾莉希尔复原了驿站物流凭证。<br>"+
        "洛恩认出北境旧轨尽头的一座驿站，主动陪你调查。校长嘱咐：『带上拓本，原件留在学院封存。沿途若有新的印记，尽量完整记录下来。』<br>"+
        "（解锁【失名驿路】与【荒废驿站】。）",
        {flags:["lost_route_authorized"],locations:["失名驿路","失名驿路 - 荒废驿站"],dialogues:["失名驿路调查"]},
        f=>f.lost_council_started&&f.lost_danmeng_done&&f.lost_elf_done&&!f.lost_route_authorized);
    const report=once("归档结案","（把原令拓本交给校长复核）",
        "你在学院展示【失名原令拓本】。韩墨白将它与零号残页并排放好：『两处印纹吻合。看来墨衡只是执行者，发出命令的另有其人。』<br>"+
        "校长将两份证据封入档案盒，安排继续追查指令来源。你眼前忽然浮现一行系统讯息：【空页 Q-07：权限字段部分匹配。上级指令通道仍处于活动状态。】<br>"+
        "（章节完成。三个区域可继续探索；新材料可制作道具、锻造武器部件，或在炼器楼升级魔力抵消器。）",
        {flags:["lost_story_complete"]},f=>f.lost_evidence_recovered&&!f.lost_story_complete);
    const end=new Textline({name:"【当前版本终点】失名回执",text:
        "<b>—— 当前版本终点 ·《失名回执》 ——</b><br>"+
        "<b>过程：</b>学院三方会审、驿路封信复原、书库印芯比对、清除设施控制台，以及封名执行官·墨衡之战。<br>"+
        "<b>结论：</b>古代档案遭到有计划的销毁。墨衡的清除指令来自一个仍在活动的外部权限。<br>"+
        "<b>悬念：</b>谁仍在向古代设施发送命令？空页 Q-07 的权限字段为何与系统相似？<br>"+
        "<span style='color:#e8d39d'>当前章节到此，九张战斗图可继续刷材料；混合图一次覆盖本区域所有主要掉落。</span>"});
    end.getDynamicVisibility=()=>!!flags().lost_story_complete;
    dialogues["失名回执·学院"]=new Dialogue({name:"失名回执·三方会审",is_unlocked:false,
        starting_text:"学院·封存记录议事厅",ending_text:"离开会审",
        textlines:{"档案封存":council,"再查路线":route,"归档结案":report,"当前版本终点":end}});
    dialogues["失名回执·丹盟"]=new Dialogue({name:"失名回执·林大师",is_unlocked:false,
        textlines:{"封存术研究":once("封存术研究","（请林大师检验残页上的封存印纹）",
            "林大师以灵力固定残存的印纹，取出一片薄铜试着拓印：『这不是普通墨迹，而是古代热印机关留下的刻痕。』<br>"+
            "『姓名栏经过反复磨刻，原文已经很难复原。不过，印记的边缘还留着机关的编号。』",
            {flags:["lost_danmeng_done"]},f=>f.lost_council_started&&!f.lost_danmeng_done)}});
    dialogues["失名回执·精灵商会"]=new Dialogue({name:"失名回执·艾莉希尔",is_unlocked:false,
        textlines:{"物流残章":once("物流残章","（核对被删改的古代驿站收发单）",
            "艾莉希尔将零号残页的钢印拓在薄纸上。『这是一条失效许久的古代物流线路，末端还有自动归档设施。』<br>"+
            "她从账簿中抽出一张泛黄的线路图：『你看，几座驿站都沿着旧轨分布。末站的印记与残页一致，把这份图带给校长吧。』",
            {flags:["lost_elf_done"]},f=>f.lost_council_started&&!f.lost_elf_done)}});
    const roadA=once("驿站封简","（清理驿站后复原押送登记）",
        "封简兵已经停机。洛恩找到一张仍能辨认印泥的线路单，指向断封运输道。<br>（开放第二张战斗图；前一区域仍可重复刷材料。）",
        {flags:["lost_road_note_found"],locations:["失名驿路 - 断封运输道"]},f=>f.lost_road_front_cleared&&!f.lost_road_note_found);
    const roadB=once("封存货运清单","（检查断封运输道最后一批卷宗）",
        "你将锁扣铜片拼成一张转运清单：所有收件人姓名都被刮去，收件地却保存着『封名书库』。<br>"+
        "（开放【封名书库】与第一张书库战斗图，同时开放【驿路混合巡检】，后者一图可刷齐本区两种材料。）",
        {flags:["lost_road_manifest_found"],locations:["封名书库","封名书库 - 落灰书架","失名驿路 - 驿路混合巡检"],dialogues:["封名书库调查"]},
        f=>f.lost_road_second_cleared&&f.lost_road_note_found&&!f.lost_road_manifest_found);
    dialogues["失名驿路调查"]=new Dialogue({name:"失名驿路·调查",is_unlocked:false,
        textlines:{"驿站封简":roadA,"封存货运清单":roadB}});
    const bookA=once("书架封印","（清理书架，检查失名的具体方式）",
        "书页偶的刻刀已经停下。灰纹覆盖了档册的姓名栏，封卷印记却仍然完整，似乎能用来追溯卷宗的流向。<br>（开放封卷印厅。）",
        {flags:["lost_book_index_read"],locations:["封名书库 - 封卷印厅"]},
        f=>f.lost_book_front_cleared&&!f.lost_book_index_read);
    const bookB=once("书库出入簿","（比对封卷印芯上的指令签名）",
        "印芯的时间戳持续延续到最近几日。墨迹虽然古老，但删档命令仍在不断送入。<br>"+
        "洛恩在账簿背面找到通往【清除设施】的隐蔽路标。<br>（开放书库混合图与清除设施第一张战斗图。）",
        {flags:["lost_book_passage_found"],locations:["清除设施","清除设施 - 回收通道","封名书库 - 书库混合守卫"],dialogues:["清除设施调查"]},
        f=>f.lost_book_second_cleared&&f.lost_book_index_read&&!f.lost_book_passage_found);
    dialogues["封名书库调查"]=new Dialogue({name:"封名书库·档案索引",is_unlocked:false,
        textlines:{"书架封印":bookA,"书库出入簿":bookB}});
    const facilityA=once("机械回执","（清理回收通道，找到中央刻印）",
        "中央装置不断核对卷宗序号。你关闭一组回收刀片，发现核心禁区仍有新命令输入。<br>（开放核心禁区。）",
        {flags:["lost_facility_switch_read"],locations:["清除设施 - 核心禁区"]},
        f=>f.lost_facility_front_cleared&&!f.lost_facility_switch_read);
    const facilityB=once("核心授权","（解除核心禁区安全阀，唤醒执行官）",
        "档案室的主机发出警报：『未登记查阅。启动超负荷销档。』<br>"+
        "你发现墨衡每处理一轮命令，都会烧毁自身的机械线路。这种过载会消耗生命，也让它受到额外伤害。<br>"+
        "（解锁一次性挑战【封名执行官·墨衡】；同时开放【全域归档混战】刷齐回收印砂与执令残片。）",
        {flags:["lost_boss_authorized"],locations:["失名回执 - 封名执行官","清除设施 - 全域归档混战"]},
        f=>f.lost_facility_second_cleared&&f.lost_facility_switch_read&&!f.lost_boss_authorized);
    const recover=once("原令拓本","（拾起仍未销毁的命令拓本）",
        "墨衡停止运行，最后屏幕上显示：『命令来源：未知外部权限；销档对象：编号空页 Q-07；验证未完成。』<br>"+
        "洛恩说：『它明明知道哪个档案被删除，却不知道是谁下的命令。』<br>"+
        "系统提示：【已记录指令签名。上级权限通道尚未关闭。】<br>"+
        "（获得唯一证据【失名原令拓本】，回学院找校长结案。）",
        {flags:["lost_evidence_recovered"],items:[{item_name:"失名原令拓本",count:1}]},
        f=>f.lost_boss_defeated&&!f.lost_evidence_recovered);
    dialogues["清除设施调查"]=new Dialogue({name:"清除设施·主控台",is_unlocked:false,
        textlines:{"机械回执":facilityA,"核心授权":facilityB,"原令拓本":recover}});
    // 同区两类材料各可重复交付，不消耗饰品或唯一剧情物品。
    for(const [id,mat,count,points] of [["驿路","驿路旧纸",24,1000],
            ["书库","失名墨页",20,1450],["设施","回收印砂",18,1900]]){
        dialogues["任务阁学姐"].textlines[`失名委托-${id}`]=new Textline({
            name:`【常驻委托】${mat}×${count} → ${points}贡献点`,is_unlocked:false,
            text:"",unlocks:{spec:`repeat_turnin:${points}:${mat}=${count}`}});
    }
})();

export { dialogues, ma_off_chain, Dialogue, Textline };