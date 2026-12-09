"use strict";

// 归途暗影：空间锚点大地图。坐标仅用于布局；地点是否可见与可传送始终读取游戏 locations。
// Locked locations never expose their names or unlock themselves. No save schema changes.
const NS = "http://www.w3.org/2000/svg";
const ANCHOR_NODES = [
    ["系统空间2",130,180,"system"],
    ["未知平原",120,510,"field"],["乡村小镇",280,485,"town"],
    ["主城",460,450,"city"],["中心广场",470,315,"town"],
    ["城外墓园",380,630,"danger"],["邪恶沼泽",600,665,"danger"],["矿山",760,735,"danger"],
    ["丹盟",755,220,"town"],
    ["炼丹大会会场",890,145,"story"],["战斗学院",690,370,"academy"],
    ["你的住宅",855,325,"rest"],["演武楼",845,420,"academy"],
    ["任务阁",845,515,"academy"],["影部",685,530,"academy"],
    ["阵法楼",985,565,"academy"],["炼器楼",980,465,"academy"],["符篆楼",982,635,"academy"],
    ["地精火车站",1020,270,"north"],["魔犀栖息地",1170,330,"north"],
    ["北境中转站",1160,185,"north"],["黑水溪谷",1285,370,"north"],
    ["北境废弃矿场",1395,465,"north"],["矿脉核心",1500,570,"danger"],
    ["血纹转运仓库",1360,220,"north"],["血纹实验所",1500,265,"danger"],
    ["归途旧驿道",1140,600,"story"],
    ["古代观星台",1300,690,"story"],["失落回廊",1500,745,"mystery"],
];
const LINKS = [
    ["未知平原","乡村小镇"],["乡村小镇","主城"],["乡村小镇","城外墓园"],
    ["主城","中心广场"],["主城","城外墓园"],["主城","邪恶沼泽"],
    ["主城","矿山"],["中心广场","战斗学院"],
    ["主城","丹盟"],["丹盟","炼丹大会会场"],["主城","地精火车站"],
    ["战斗学院","你的住宅"],["战斗学院","演武楼"],
    ["战斗学院","任务阁"],["战斗学院","影部"],
    ["战斗学院","炼器楼"],["战斗学院","阵法楼"],
    ["战斗学院","符篆楼"],["地精火车站","魔犀栖息地"],
    ["地精火车站","北境中转站"],["北境中转站","血纹转运仓库"],
    ["血纹转运仓库","血纹实验所"],["魔犀栖息地","黑水溪谷"],
    ["黑水溪谷","北境废弃矿场"],["北境废弃矿场","矿脉核心"],
    ["魔犀栖息地","北境中转站"],["主城","归途旧驿道"],
    ["城外墓园","归途旧驿道"],
    ["归途旧驿道","古代观星台"],["古代观星台","失落回廊"],
];
const COLORS = {
    system:"#ac91e5",field:"#9fd879",town:"#d7d091",city:"#f3d789",
    academy:"#8fb6e3",rest:"#bfd5d3",danger:"#e6a17e",north:"#8acdc1",
    story:"#edd188",mystery:"#859492"
};
let activeOverlay = null;
let onEscape = null;

function element(name, attributes = {}, content) {
    const el = document.createElementNS(NS, name);
    for(const [key,value] of Object.entries(attributes)) el.setAttribute(key, String(value));
    if(content !== undefined) el.textContent = String(content);
    return el;
}

function installStyle() {
    if(document.getElementById("otherworld-anchor-css")) return;
    const style = document.createElement("style");
    style.id = "otherworld-anchor-css";
    style.textContent = `
    .ow-anchor-overlay {position:fixed; inset:0; z-index:2147483000; background:rgba(5,13,17,.88); display:flex; align-items:center;justify-content:center; padding:18px; box-sizing:border-box; font-family:inherit;}
    .ow-anchor-modal {width:min(96vw,1630px); max-height:94vh; min-height:540px; display:flex; flex-direction:column; background:#172e2d; color:#e6e8dd; border:1px solid #82948b; border-radius:12px; box-shadow:0 22px 75px rgba(0,0,0,.55); overflow:hidden;}
    .ow-anchor-head {display:flex;align-items:center;gap:14px; justify-content:space-between; padding:16px 22px; border-bottom:1px solid #61756a;}
    .ow-anchor-title {font-size:20px;font-weight:800;letter-spacing:.1em;color:#f1dfae}
    .ow-anchor-caption {font-size:12px;color:#adc5bd;margin-top:5px;}
    .ow-anchor-close {padding:5px 13px; background:#31514b; color:#fff; border:1px solid #79958a; font-size:18px; border-radius:6px;cursor:pointer;}
    .ow-anchor-body {flex:1;min-height:0; overflow:auto; overscroll-behavior:contain; background:radial-gradient(ellipse at 60% 35%,#294742 0%,#172b2e 70%);}
    .ow-anchor-chart {display:block;min-width:950px;width:100%;height:auto;min-height:540px;}
    .ow-anchor-line {stroke:#75948a;stroke-width:2.2;opacity:.58;fill:none;}
    .ow-anchor-line-sealed {stroke:#526b66;stroke-dasharray:5 6;opacity:.3;}
    .ow-anchor-node {cursor:pointer; outline:none;}
    .ow-anchor-node .ow-node-box {fill:#253c3d; stroke:#7b9890;stroke-width:1.7; transition:fill .2s,stroke .2s;}
    .ow-anchor-node:hover .ow-node-box,.ow-anchor-node:focus .ow-node-box {fill:#315a50;stroke:#f0d99f;stroke-width:2.6;}
    .ow-anchor-node text {font-size:16px;fill:#edf3ed;text-anchor:middle;dominant-baseline:central;pointer-events:none;font-weight:600;}
    .ow-anchor-node .ow-dot {stroke:#142c2a;stroke-width:2;pointer-events:none;}
    .ow-anchor-node.ow-current .ow-node-box {fill:#365d44;stroke:#b9ef9f;stroke-width:2.8;}
    .ow-anchor-locked .ow-node-box {fill:#1d3031;stroke:#455c59;stroke-dasharray:3 5;}
    .ow-anchor-locked text {fill:#708681;font-size:13px;font-weight:400;}
    .ow-anchor-region {fill:#cbdacf;opacity:.32;font-size:28px;letter-spacing:.32em;font-weight:700;}
    .ow-anchor-foot {display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:11px 20px;border-top:1px solid #60776d;background:#152827;font-size:13px;color:#c6d3c7;}
    .ow-anchor-foot strong {color:#a9e8ad;}
    .ow-anchor-key {display:flex;gap:14px;align-items:center;flex-wrap:wrap;}
    .ow-anchor-key span::before {content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--key);margin-right:6px;}
    @media(max-width:680px) {.ow-anchor-overlay{padding:5px}.ow-anchor-modal{width:100%;max-height:98vh;min-height:420px}.ow-anchor-head{padding:10px 13px}.ow-anchor-title{font-size:16px}.ow-anchor-chart{min-width:820px}.ow-anchor-foot{padding:8px 12px}}
    `;
    document.head.appendChild(style);
}

function closeAnchorMap() {
    if(activeOverlay) {activeOverlay.remove();activeOverlay = null;}
    if(onEscape) {document.removeEventListener("keydown",onEscape);onEscape=null;}
}

function openAnchorMap({locations, travel}) {
    closeAnchorMap();
    if(!locations?.["空间锚点"]?.is_unlocked) return;
    installStyle();
    const overlay = document.createElement("div"); overlay.className="ow-anchor-overlay";
    overlay.setAttribute("role","presentation");
    const modal=document.createElement("section");modal.className="ow-anchor-modal";
    modal.setAttribute("role","dialog"); modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","空间锚点地图");
    const head=document.createElement("header");head.className="ow-anchor-head";
    const headText=document.createElement("div");
    const title=document.createElement("div");title.className="ow-anchor-title";title.textContent="空间锚点 · 异界地图";
    const subtitle=document.createElement("div");subtitle.className="ow-anchor-caption";subtitle.textContent="已探索地点会显现真名，点击标记立即传送 · 灰色封印不可传送";
    headText.append(title,subtitle);
    const closer=document.createElement("button");closer.type="button";closer.className="ow-anchor-close";closer.textContent="✕ 关闭";closer.addEventListener("click",closeAnchorMap);
    head.append(headText,closer);
    const body=document.createElement("div");body.className="ow-anchor-body";
    const svg=element("svg",{viewBox:"0 0 1640 820",class:"ow-anchor-chart",role:"img","aria-label":"异界传送地点分布图"});
    svg.append(element("text",{x:345,y:88,class:"ow-anchor-region"},"人族诸城"));
    svg.append(element("text",{x:1200,y:88,class:"ow-anchor-region"},"北境迷雾"));
    const nodeIndex=new Map(ANCHOR_NODES.map(([name,x,y,type])=>[name,{name,x,y,type}]));
    let activeCount=0;
    const isReady=name=> {
        const loc=locations[name];
        return !!(loc?.is_unlocked && !loc.is_finished && Array.isArray(loc.connected_locations));
    };
    // 不能只显示手工排布的节点：任何在旧存档中已探索的普通区域也应可传送。
    // 尚未解锁的补充地点不遍历、不列名，更不会提前泄露未来区域名称。
    const extraNames=Object.keys(locations).filter(name=>name!=="空间锚点" &&
        !nodeIndex.has(name) && isReady(name));
    const extraRows=Math.ceil(extraNames.length/8);
    if(extraRows) svg.setAttribute("viewBox",`0 0 1640 ${920+extraRows*74}`);
    for(const [a,b] of LINKS){
        const p=nodeIndex.get(a),q=nodeIndex.get(b);
        if(!p||!q) continue;
        const ready=isReady(a)&&isReady(b);
        const path=element("line",{x1:p.x,y1:p.y,x2:q.x,y2:q.y,class:ready?"ow-anchor-line":"ow-anchor-line ow-anchor-line-sealed"});
        svg.append(path);
    }
    function addAnchorNode(name,x,y,type,unlocked){
        if(unlocked) activeCount++;
        const group=element("g",{transform:`translate(${x} ${y})`,class:unlocked?"ow-anchor-node":"ow-anchor-locked"});
        if(unlocked){group.setAttribute("tabindex","0");group.setAttribute("role","button");group.setAttribute("aria-label","传送至"+name);}
        const width=Math.max(106,Math.min(175,[...name].length*17+34));
        group.append(element("rect",{x:-width/2,y:-25,width,height:50,rx:9,class:"ow-node-box"}));
        group.append(element("circle",{cx:-width/2+12,cy:-24,r:9,class:"ow-dot",fill:unlocked?(COLORS[type]||COLORS.town):"#334b49"}));
        group.append(element("text",{x:6,y:1},unlocked?name:"···"));
        if(unlocked){
            const go=()=>{
                if(!isReady(name)) return;
                closeAnchorMap();
                travel(name);
            };
            group.addEventListener("click",go);
            group.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();go();}});
            group.append(element("title",{},`传送至 ${name}`));
        } else group.append(element("title",{},"尚未探索"));
        svg.append(group);
    }
    for(const [name,x,y,type] of ANCHOR_NODES) addAnchorNode(name,x,y,type,isReady(name));
    if(extraNames.length){
        svg.append(element("line",{x1:85,y1:845,x2:1540,y2:845,class:"ow-anchor-line"}));
        svg.append(element("text",{x:110,y:886,class:"ow-anchor-region"},"其他已探索地点"));
        extraNames.forEach((name,i)=>{
            addAnchorNode(name,140+(i%8)*196,952+Math.floor(i/8)*74,"town",true);
        });
    }
    body.append(svg);
    const foot=document.createElement("footer");foot.className="ow-anchor-foot";
    const n=document.createElement("div");n.innerHTML=`已激活 <strong>${activeCount}</strong> 处锚点 · 其余已探索地点已自动收录 · 灰色地点待剧情解锁`;
    const key=document.createElement("div");key.className="ow-anchor-key";
    for(const [color,label] of [[COLORS.city,"主城"],[COLORS.academy,"学院"],[COLORS.north,"北境"],[COLORS.danger,"危险地带"]]){
        const el=document.createElement("span");el.style.setProperty("--key",color);el.textContent=label;key.append(el);
    }
    foot.append(n,key);modal.append(head,body,foot);overlay.append(modal);document.body.append(overlay);
    overlay.addEventListener("mousedown",ev=>{if(ev.target===overlay)closeAnchorMap();});
    onEscape=ev=>{if(ev.key==="Escape")closeAnchorMap();};document.addEventListener("keydown",onEscape);
    activeOverlay=overlay;
    closer.focus({preventScroll:true});
}

export { openAnchorMap, closeAnchorMap, ANCHOR_NODES };
