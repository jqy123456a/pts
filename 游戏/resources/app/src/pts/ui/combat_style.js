// 使用独立作用域，保留引擎的 transform 供出牌、选牌和伤害动画使用。
export const combatCSS = `
.pts-battle-land{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 34%,#fffdf1,#e7dfca 75%,#c6b794)}
.pts-battle-land svg{width:100%;height:100%;display:block}
.pts-battle-land:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 56%,#897c5522 66%,#41331eee 100%)}
.pts-battle-meta{font:600 16px/1.4 SimSun,serif;color:#794220;letter-spacing:1px;text-shadow:none;white-space:nowrap}
#window.pts-battle #system.pts-toolbar{gap:4px}
@media(max-width:1100px){
 #window.pts-battle #system.pts-toolbar>div{gap:2px}
 #window.pts-battle #system.pts-toolbar>div>div{padding:4px 5px!important;font-size:13px!important}
 .pts-battle-meta{font-size:13px;letter-spacing:0}
}
@media(max-width:850px){
 .pts-battle-meta{position:absolute;top:42px;left:50%;transform:translateX(-50%);background:#fff9ebed;border:1px solid #ceb892;border-radius:0 0 8px 8px;padding:1px 10px}
 #window.pts-battle #system.pts-toolbar{padding:4px!important;overflow:visible}
 #window.pts-battle #system.pts-toolbar>div>div{font-size:12px!important;min-width:26px;padding:4px!important}
 #window.pts-battle #system.pts-toolbar>div>.pts-zoom-reset{min-width:48px}
}
#window.pts-battle #arenalog{display:none!important}
#window.pts-battle #arena>.player{outline:2px solid #805c31;outline-offset:1px;box-shadow:0 5px 13px #361f0866!important}
#window.pts-battle #arena>.player:not([data-position="0"]){
 left:calc(50% - 60px + var(--seat,0) * min(24%,320px))!important;
 top:max(18px,calc(68px / var(--pts-scale) - 36px))!important;margin:0!important;transform-origin:top center}
.pts-battle #arena[data-number="3"]>.player[data-position="1"]{--seat:.65}
.pts-battle #arena[data-number="3"]>.player[data-position="2"]{--seat:-.65}
.pts-battle #arena[data-number="4"]>.player[data-position="1"]{--seat:1}
.pts-battle #arena[data-number="4"]>.player[data-position="3"]{--seat:-1}
#window.pts-battle #arena>.player.pts-acting{outline:3px solid #ffcc52;box-shadow:0 0 0 6px #96551d,0 0 22px #ec9e24!important}
#window.pts-battle #arena.selecting>.player.selectable:not(.selected){outline:3px dashed #a85224;outline-offset:5px;cursor:pointer}
#window.pts-battle #arena>.player.selected{outline:4px solid #bb291e;outline-offset:3px;box-shadow:0 0 0 6px #ffdfba,0 0 16px #9d190e!important}
.pts-battle .player>.identity>div{font:700 16px/24px SimSun!important;text-shadow:none!important;background:#922e22;color:#fff3d8!important;border:1px solid #e4b467;border-radius:4px;width:23px;text-align:center}
.pts-battle .player[data-position="0"]>.identity>div{background:#275953}
.pts-battle .player>.name:not(.name2){background:#25190ac4;padding:3px 1px;border-radius:3px;color:#fff7dc!important;text-shadow:none!important}
.pts-battle .player>.name[data-group]:not(.name2):after{content:attr(data-group);position:absolute;top:-18px;left:0;width:100%;text-align:center;color:#ffe8ac;background:#49371fe0;font:14px/19px SimSun;border-radius:3px}
.pts-battle .player>.marks:has(>:nth-child(8)){width:42px;max-height:170px;height:170px;overflow:auto;scrollbar-width:thin}
.pts-battle .player>.hp{filter:drop-shadow(0 1px 2px #171005)}
.pts-battle .player>.count{border-radius:4px;background-color:#392913!important}
.pts-battle .player[data-position="0"]>.count{translate:0 -6px}
.pts-battle .player>.marks{overflow:visible}
.pts-battle .player>.marks>.markcount,.pts-battle .marks .markcount{background:#483217!important;color:white!important}
.pts-battle #arena>.player>.equips{background:#1b180e55}
#window.pts-battle #control{display:flex;align-items:flex-end;justify-content:center;gap:7px;position:absolute;
 left:138px!important;right:4px;width:auto!important;top:auto!important;bottom:190px!important;height:auto!important;
 pointer-events:none;transition:none!important;transform:none!important}
#window.pts-battle #control>.control:not(.hidden,.removing,[style*="display: none"]){display:flex!important;align-items:center;position:relative!important;left:auto!important;top:auto!important;
 transform:none!important;margin:0!important;max-width:100%;height:auto!important;box-sizing:border-box;pointer-events:auto;
 flex:0 1 auto;overflow:auto;scrollbar-width:thin;scrollbar-color:#987748 #eadac1}
#window.pts-battle #control>.control:not(.pts-buttons){flex-shrink:0;max-width:100%}
#window.pts-battle #control:has(>.control:nth-child(3))>.control:not(.pts-buttons,.stayleft){flex-shrink:1;min-width:60px}
#window.pts-battle #control>.control.removing{display:none!important}
#window.pts-battle #control>.control>div{position:relative;box-sizing:border-box;white-space:nowrap;
 padding:0 10px!important;min-width:52px;font:600 16px/36px "Microsoft YaHei",sans-serif!important;height:36px!important;flex:none;cursor:pointer}
#window.pts-battle #control>.control.pts-buttons{flex-wrap:wrap;gap:4px;justify-content:center;max-height:84px;padding:4px;min-width:0}
#window.pts-battle #control>.control.pts-buttons>div{border-radius:5px;background:#fffbef;border:1px solid #c9b189;line-height:34px!important;padding:0 8px!important}
#window.pts-battle #control>.control.pts-buttons>div:before{content:attr(data-badge);display:inline-block;font:12px/17px SimSun;margin-right:5px;border-radius:3px;width:17px;background:#8d602f;color:#fff}
#window.pts-battle #control>.control.pts-buttons>[data-kind=武将]:before{background:#953823}
#window.pts-battle #control>.control.pts-buttons>[data-kind=转化]:before{background:#32665b}
#window.pts-battle #control>.control.pts-buttons>[data-kind=转化]{color:#265e53!important;border-color:#85a699}
#window.pts-battle #control>.control>div:hover{color:white!important;background:#8e3b24!important}
#window.pts-battle #control>.control>div:active{box-shadow:inset 0 2px 6px #230e08a8}
.pts-battle-hint,.pts-battle .dialog.nobutton .caption{font:600 16px/1.5 "Microsoft YaHei",sans-serif!important;text-shadow:none!important;color:#fff5da!important}
.pts-battle-hint{position:absolute;left:50%;transform:translateX(-50%);background:#47341efa;padding:4px 18px;border-radius:20px;pointer-events:none;border:1px solid #dbb572}
.pts-battle .dialog.nobutton{background:#3c2d1de8!important;border:1px solid #c3a471;border-radius:9px}
.pts-battle #me .handcards>.card.selectable{outline:1px solid #ad7f38}
.pts-battle #me .handcards>.card.selected{outline:3px solid #ffcf54;box-shadow:0 0 10px #ff9b1a!important}
.pts-battle #me .handcards>.card.pts-convert{box-shadow:inset 0 -4px #2c8275}
.pts-battle #me .handcards>.card.pts-convert>.image:after{content:"转";position:absolute;bottom:4px;left:4px;background:#23685e;color:#fff;z-index:4;border-radius:4px;font:14px/18px SimSun;width:18px;text-align:center}
.pts-battle #me .handcards>.card:hover{outline:2px solid #deb567}
.pts-battle:not(.pts-still) #me .handcards>.card:hover:not(.selected){scale:1.045;transform-origin:bottom left}
.pts-battle #me .scrollh{scrollbar-width:thin;scrollbar-color:#e9c58b #473420;overscroll-behavior:contain}
.pts-book-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px}
.pts-book-list article{padding:12px;border-radius:8px;background:#fffaf0;border:1px solid #dccdb0;color:#4c3722;font:15px/1.6 "Microsoft YaHei"}
.pts-book-list small{display:block;margin:4px 0;color:#8b5832}
.pts-book-list article[data-status=当前可选] small{color:#1f6557;font-weight:bold}
.pts-book-list article[data-status=已失效]{opacity:.62}
.pts-book-list p,.pts-battle-log p{margin:5px 0}
.pts-battle-log{font:16px/1.7 "Microsoft YaHei";color:#4b3721}
.pts-battle-log p{border-bottom:1px solid #dfd0b5;padding:5px}
.pts-battle #arena>.dialog.nobutton:has(.caption:only-child){top:auto!important;bottom:var(--pts-prompt,250px)!important;max-height:24%;margin:0!important}
.pts-battle.pts-compact #arena>.player:not([data-position="0"]){scale:.72}
.pts-battle.pts-compact #control>.control.pts-buttons{max-height:72px!important}
.pts-battle.pts-compact #arena:has(>.card.thrown)>.dialog.nobutton:has(.caption:only-child){left:1%!important;width:37%!important}
.pts-battle.pts-compact #arena>.dialog.nobutton .caption{font-size:15px!important;padding:4px 7px!important}
#window.pts-battle.pts-compact #control>.control.pts-buttons>div{height:30px!important;line-height:28px!important;font-size:14px!important;padding:0 5px!important}
#window.pts-battle #control>.control.pts-buttons{overflow-y:auto!important;scrollbar-gutter:stable}
#window.pts-battle #control>.control.pts-buttons.pts-overflow{border-right:4px solid #957247;scroll-snap-type:y proximity;scroll-padding:4px}
.pts-buttons.pts-overflow>div{scroll-snap-align:start}
#window.pts-battle #arena:has(.pts-hand-nav:not([hidden])) #control{right:96px}
.pts-hand-nav{position:absolute;right:4px;bottom:194px;display:flex;gap:4px;pointer-events:auto;z-index:12}
.pts-hand-nav[hidden]{display:none}
.pts-hand-nav button{font:700 16px/24px Georgia;border:1px solid #ac8150;border-radius:4px;background:#fff0d2;color:#613917;cursor:pointer;width:36px}
.pts-hand-nav button:disabled{opacity:.5;cursor:default}
@media(prefers-reduced-motion:reduce){.pts-battle #me .card:hover{scale:none!important}}
`;
