export const rosterCSS = `
#arena .pts-heroes>.content-container{overflow:hidden!important;}
#arena .pts-heroes>.content-container>.content{position:absolute!important;inset:0!important;height:100%!important;margin:0!important;transform:none!important;}
.pts-roster{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(300px,32%,400px);grid-template-rows:auto minmax(0,1fr);color:#43382b;font:14px/1.5 "Microsoft YaHei",sans-serif;text-shadow:none;text-align:left;--rule:1px solid #d9cbb1;}
.pts-roster :is(section,header,aside,footer,nav,article,h3,h4,p,span,select,input,button,small){box-sizing:border-box;position:static;margin:0;min-width:0;min-height:0;}
.pts-roster :is(header,footer,nav,.factions){display:flex;align-items:center;gap:7px;padding:10px 16px;}
.pts-roster header{grid-column:1/-1;background:linear-gradient(110deg,#efe4cb,#fbf8ee);border-bottom:var(--rule);padding:14px 18px;gap:16px;}
.pts-roster header strong,.pts-roster h3,.pts-roster h4{font:600 21px/1.35 SimSun,serif;color:#432f20;letter-spacing:2px;}
.pts-roster header em{font:600 16px Georgia;color:#963e2a;}
.pts-roster :is(button,input,select){border:1px solid #cdbb99;border-radius:6px;color:#5d4329;background:#fffbf1;font:14px/1.35 "Microsoft YaHei",sans-serif;padding:7px 11px;cursor:pointer;white-space:nowrap;}
.pts-roster input{background:#fffefa;width:36%;margin-left:auto;cursor:text;}
.pts-roster :focus-visible{outline:2px solid #b38339;outline-offset:1px;}
.pts-roster button:hover:not(:disabled){border-color:#9e732c;background:#f2e1bf;}
.pts-roster button:disabled{opacity:.5;cursor:default;}
.pts-roster button.tdnode,.pts-roster button[aria-pressed=true]{color:#fff9e8;background:var(--faction,#775028);border-color:transparent;}
.pts-roster button:is(.tdnode,[aria-pressed=true],.pts-deploy):hover:not(:disabled){background:#673216;}
.roster-left,.pts-roster aside{display:flex;flex-direction:column;overflow:hidden;}
.pts-roster nav{padding-bottom:5px;flex-wrap:wrap;}
.pts-roster select{max-width:24%;}
.pts-roster select:first-of-type{margin-left:auto;}
.pts-roster .factions{padding-top:3px;flex-wrap:wrap;border-bottom:var(--rule);}
.pts-roster .factions button{background:transparent;color:var(--faction);border-color:transparent;font-weight:bold;padding:4px 11px;}
.pts-roster .factions button[aria-pressed=true]{background:var(--faction);color:white;}
.pts-roster .roster-scroll,.pts-roster .hero-skills{flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b29972 #efe7d6;}
.pts-roster .roster-scroll{padding:14px 16px;scroll-padding:10px;}
#arena .pts-roster .buttons{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:12px;position:static!important;width:auto!important;margin:0!important;padding:0!important;}
#arena .pts-roster .buttons .button.character{position:relative!important;box-sizing:border-box;width:100%!important;height:auto!important;aspect-ratio: .81;margin:0!important;vertical-align:top;transition:box-shadow .15s;cursor:pointer;}
#arena .pts-roster .buttons .character.nodisplay{display:none!important;}
#arena .pts-roster .buttons .character.chosen-hero{box-shadow:0 0 0 3px #a03928,0 0 0 5px #e8c47a!important;}
.pts-roster .character>.name{background:linear-gradient(90deg,#27180ede,#27180e61);padding:3px 1px;border-radius:4px;line-height:1.12!important;}
.pts-roster .character .hero-star{display:none;}
.pts-roster .character.starred .hero-star{display:block;position:absolute;bottom:3px;right:3px;z-index:5;color:#ffe086;background:#5b2e17ed;font:16px/21px sans-serif;text-align:center;width:21px;border-radius:50%;pointer-events:none;}
.pts-roster .no-heroes{text-align:center;padding:36px 0;color:#856c4c;}
.pts-roster footer{border-top:var(--rule);background:#efe6d3;flex:none;}
.pts-roster footer span{margin-right:auto;color:#735936;}
.pts-roster .clear-filter{background:transparent;border-color:transparent;}
.pts-roster aside{border-left:var(--rule);background:#faf5e8;}
.pts-roster .hero-profile{position:relative;isolation:isolate;display:flex;align-items:center;gap:16px;height:35%;max-height:300px;flex:none;background:#f2ead7;border-bottom:var(--rule);overflow:hidden;}
.pts-roster .hero-profile[hidden]{display:none;}
.hero-profile>svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;opacity:.56;}
.pts-roster .hero-art{position:relative;flex:0 0 45%;height:100%;background-size:contain!important;background-repeat:no-repeat;background-position:center!important;}
.hero-profile section{max-height:100%;overflow:auto;padding:8px 6px 8px 0;}
.pts-roster .hero-group{display:inline-block;font:600 14px/1.45 SimSun,serif;color:white;padding:1px 7px;border-radius:3px;}
.pts-roster h3{margin:7px 0 0;font-size:24px;overflow-wrap:anywhere;}
.hero-profile .hero-pack{color:#715834;font-size:12px;}
.hero-profile p{font-size:13px;color:#63492b;}
.hero-profile .hero-hp{margin-top:10px;color:#315e4c;}
.pts-roster .hero-skills{padding:0 18px;user-select:text;}
.pts-roster article{padding:15px 0;border-bottom:1px dashed #d5c4a7;}
.pts-roster h4{font-size:18px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;}
.pts-roster small{font:12px/1.55 "Microsoft YaHei",sans-serif;letter-spacing:0;padding:1px 6px;border-radius:3px;background:#e9e1d1;color:#544829;}
.pts-roster .awaken{background:#e8e0ed;color:#69417d;}
.pts-roster .limited{background:#f2ddd5;color:#92311c;}
.pts-roster .locked-tag{background:#dce7e4;color:#30574f;}
.pts-roster .hero-skills p{margin:6px 0;line-height:1.75;white-space:pre-line;overflow-wrap:anywhere;}
.pts-roster .pts-deploy{flex:1;background:linear-gradient(#a64832,#812e22);color:#fff4d9;border-color:#842f24;letter-spacing:3px;font-weight:bold;}
.pts-roster .pts-favorite{min-width:95px;}
@media(max-width:960px),(max-height:600px){
 .pts-roster{grid-template-columns:minmax(0,1fr) 36%;font-size:13px;}
 .pts-roster :is(header,nav,.factions,footer){gap:4px;padding:6px 8px;}
 .pts-roster :is(button,input,select),.pts-roster .factions button{padding:5px 6px;font-size:12px;}
 .pts-roster .roster-scroll{padding:10px;}
 #arena .pts-roster .buttons{grid-template-columns:repeat(auto-fill,minmax(77px,1fr));gap:10px;}
 .pts-roster .hero-profile{gap:6px;height:34%;}
 .pts-roster h3{font-size:18px;margin-top:3px;}
 .pts-roster .hero-skills{padding:0 10px;}
 .pts-roster article{padding:10px 0;}
 .hero-profile .hero-hp{margin-top:3px;}
 .hero-profile p{font-size:12px;}
 .pts-roster .pts-favorite{min-width:72px;}
}
@media(max-width:720px){
 .pts-roster{grid-template-columns:minmax(0,1fr) 39%;}
 .pts-roster header strong{font-size:16px;letter-spacing:0;}
 .pts-roster select{max-width:22%;}
 .pts-roster .factions button{padding:4px 6px;}
 .pts-roster .hero-art{flex-basis:40%;}
}
`;
