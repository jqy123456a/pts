export const progressCSS = `
.pts-progress .pts2-sheet{background:#faf6eb!important;color:#493c2b;font:14px/1.55 "Microsoft YaHei",sans-serif;text-shadow:none;}
.pts-progress .pts2-sheet>div:first-child{background:#f6efdf;color:#563a21;}
.pts-progress .pts2-scrollbody{padding:10px 16px 14px!important;}
.pts-progress .pts-fixed-actions{background:#f2e9d7;}
.pts-progress .pts-fixed-actions>.pts2-btn{color:#653e20;background:#fffaf0;padding:9px 22px;}
.pts-progress :is(section,article,table,button,span,small,i,em,b,p,h3,img){box-sizing:border-box;}
.pts-progress .ledger{position:relative;isolation:isolate;overflow:hidden;background:#f0e6ce;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 20px;border-radius:8px;border:1px solid #d8c9ad;color:#564533;margin-bottom:12px;}
.pts-progress .ledger>svg{position:absolute;left:17%;top:0;width:51%;height:100%;z-index:-1;opacity:.82;mask-image:linear-gradient(90deg,transparent,#000 16%,#000 80%,transparent);}
.ledger>i{display:grid;place-items:center;font:600 19px SimSun,serif;width:32px;height:32px;border:3px double #fff5d9;border-radius:5px;background:#44695a;color:#fff7de;transform:rotate(-5deg);}
.pts-market .ledger>i{background:#825629;}
.elite-win .ledger>i{background:#952f20;}
.elite-win .ledger{background:#f3e0cc;border-color:#cca983;}
.ledger>strong{margin-right:auto;font:600 21px SimSun,serif;letter-spacing:2px;}
.ledger>span{padding:3px 9px;border-radius:5px;background:#fffaf0cb;border:1px solid #af936a44;font-size:14px;}
.pts-progress [data-tone]{--tone:#704928;--wash:#eee5d4;}
.pts-progress [data-tone=common]{--tone:#436748;--wash:#e4eddf;}
.pts-progress [data-tone=excellent]{--tone:#2d6283;--wash:#e0edf3;}
.pts-progress [data-tone=strong]{--tone:#8c590a;--wash:#f7e6bf;}
.pts-progress [data-tone=heal]{--tone:#176955;--wash:#d9eee7;}
.pts-progress [data-tone=stat]{--tone:#98392e;--wash:#f5e0d9;}
.pts-progress [data-tone=transform]{--tone:#724880;--wash:#ede2f2;}
.pts-progress [data-tone=gold]{--tone:#936806;--wash:#faedb2;}
.pts-progress .market-grid,.pts-progress .spoils{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:3px 2px 6px;}
.pts-progress .offer{display:flex;width:100%;min-width:0;cursor:pointer;position:relative;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:9px;padding:15px;text-align:left;white-space:normal;background:linear-gradient(165deg,#fffef9,#fbf6ea);border:1px solid #d7c9ae;border-top:3px solid var(--tone);border-radius:9px;color:#493f32;font:14px/1.55 "Microsoft YaHei",sans-serif;box-shadow:0 3px 7px #4a362510;transition:border-color .15s,box-shadow .15s;}
.pts-progress .offer:is(:hover,:focus-visible):enabled{transform:none;border-color:var(--tone);box-shadow:0 0 0 1px var(--tone),0 4px 10px #603b2229;}
.pts-progress .offer:active:enabled{background:var(--wash);}
.pts-progress .offer>.offer-head{display:flex;align-items:center;gap:10px;justify-content:flex-start;color:var(--tone);}
.pts-progress .offer-mark{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;border:1px solid currentColor;background:var(--wash);font:600 22px SimSun,serif;}
.offer-mark svg{width:65%;height:65%;}
.pts-progress .offer-label{min-width:0;}
.pts-progress .offer-label strong{display:block;color:var(--tone);font:600 19px/1.45 SimSun,serif;}
.pts-progress .offer-label small{display:block;color:var(--tone);font:12px/1.5 "Microsoft YaHei",sans-serif;margin:0;}
.pts-progress .offer-head em{margin-left:auto;white-space:nowrap;flex:none;}
.offer-delta{background:var(--wash);color:var(--tone);font:600 18px/1.7 Georgia,serif;text-align:center;border-radius:5px;}
.offer-note{white-space:pre-line;overflow-wrap:anywhere;}
.pts-progress .market-item:disabled{cursor:default;opacity:1;}
.pts-progress .market-item em{background:#a54030;color:white;padding:0 8px;border-radius:3px;font:13px/1.5 "Microsoft YaHei",sans-serif;}
.pts-progress .market-item del{color:#8b8272;font-size:12px;font-weight:400;}
.pts-progress .market-item b{margin-top:auto;padding-top:6px;border-top:1px solid #e7ddc9;color:#895918;font-size:15px;display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;}
.pts-progress .market-item b small{font-weight:400;margin-left:auto;color:#a13e2a;}
.pts-progress .market-item.inactive{opacity:1;filter:grayscale(1);background:#eeeae1;color:#746c5c;}
.pts-progress .market-item:disabled b{color:#756957;}
.pts-progress .market-item:disabled:not(.inactive){background:#f6f2ea;border-top-color:#ab9d88;}
.pts-progress .spoils .offer{width:100%;max-width:none;min-height:282px;padding:19px;gap:13px;}
.pts-progress .spoils .offer-head{flex-direction:column;text-align:center;border-bottom:1px solid #d8c8aa88;padding-bottom:10px;}
.spoils .offer-mark{width:58px;height:58px;box-shadow:0 0 0 3px #fffdfa,0 0 0 4px var(--wash);}
.spoils .offer-label strong{font-size:22px;letter-spacing:1px;}
.pts-progress .spoils .offer-delta{font-size:24px;}
.pts-progress .pts-pair-art{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:5px;width:100%;font:13px/1.4 "Microsoft YaHei",sans-serif;letter-spacing:0;color:#493448;}
.pts-pair-art i{font:20px Georgia;color:#815288;}
.pts-pair-art .ink-card{display:flex;align-items:center;justify-content:center;gap:3px;min-width:0;border:1px solid #c9b99a;border-radius:5px;background:#fffaf1;padding:3px;overflow-wrap:anywhere;}
.ink-card img{display:block;object-fit:contain;flex:none;width:29px;height:34px;border-radius:2px;}
.ink-card[data-element=fire]{color:#a22e20;}
.ink-card[data-element=thunder]{color:#40569d;}
.pts-progress .offer[data-key=transform] .offer-note{font-size:12px;text-align:center;color:var(--tone);}
.pts-progress .pts-pair{display:flex;width:min(490px,100%);padding:8px 12px;flex-wrap:wrap;gap:8px;letter-spacing:0;}
.pts-progress .pts-pair small{font:12px "Microsoft YaHei",sans-serif;}
.pts-progress .pts-pair .pts-pair-art{font-size:16px;flex:1 1 290px;}
.pts-progress .pts-pair .ink-card img{width:43px;height:51px;}
.pts-progress .spoils>.offer:only-child{grid-column:1/-1;max-width:380px;justify-self:center;}
.pts-conversion .pts2-paper{display:block;margin:auto;max-width:660px;width:100%;}
.pts-progress .pts-fixed-actions{text-align:center;}
.pts-conversion .pts2-foot{padding:5px 10px;}
.pts-growth .ledger{padding:7px 16px;}
.pts-growth .growth-art{display:block;flex:none;width:54px;height:68px;background-size:cover;background-position:top center;border:1px solid #bfa578;border-radius:5px;}
.growth-layout{display:grid;grid-template-columns:minmax(0,42fr) minmax(0,58fr);gap:14px;text-align:left;}
.growth-layout>section{min-width:0;padding:0 14px 14px;border:1px solid #dacdb6;border-radius:8px;background:#fffdf6;}
.growth-layout h3{margin:15px 0 10px;padding-left:8px;border-left:3px solid #973c28;font:600 17px SimSun,serif;letter-spacing:1px;}
.growth-layout p{margin:5px 0;font:13px/1.65 "Microsoft YaHei",sans-serif;white-space:pre-line;overflow-wrap:anywhere;}
.growth-layout .growth-stats p{color:#78674e;}
.growth-layout table{width:100%;text-align:center;font-size:13px;border-collapse:collapse;table-layout:auto;}
.growth-layout :is(td,th){padding:7px 3px;border-bottom:1px solid #ece1cb;}
.growth-layout th{font-weight:500;background:#f3ead7;}
.growth-layout td:nth-child(3){color:#963d2c;}
.growth-layout td:last-child{font-weight:bold;color:#235e50;}
.growth-layout article{padding:8px 0;border-bottom:1px dashed #e0d1b5;}
.growth-layout article strong{font:600 17px SimSun,serif;color:var(--tone);}
.growth-layout article small:not(:empty){display:inline-block;margin-left:8px;padding:1px 6px;background:var(--wash);color:var(--tone);border-radius:4px;font-size:12px;}
.growth-layout .pts-pair-art{margin-top:6px;}
.growth-layout .camp-note{background:#e3ede4;padding:7px;border-radius:4px;}

@media(max-height:720px),(max-width:900px){
 .pts-progress .ledger{gap:6px;padding:6px 10px;margin-bottom:7px;}
 .ledger>strong{font-size:18px;}
 .ledger>span{padding:2px 6px;font-size:13px;}
 .pts-progress .spoils,.pts-progress .market-grid{gap:9px;}
 .pts-progress .offer,.pts-progress .spoils .offer{padding:10px;gap:6px;font-size:13px;line-height:1.45;min-height:0;}
 .pts-progress .spoils .offer{min-height:213px;}
 .pts-progress .spoils .offer-head{flex-direction:row;text-align:left;padding-bottom:6px;}
 .pts-progress .offer-mark{width:33px;height:33px;}
 .pts-progress .offer-label strong{font-size:17px;}
 .pts-progress .offer>.offer-head{gap:6px;}
 .pts-progress .pts-pair-art{gap:2px;font-size:12px;}
 .offer .ink-card img{width:22px;height:26px;}
 .pts-progress .offer-delta{line-height:1.4;}
 .growth-layout>section{padding:0 10px 10px;}
 .growth-layout h3{margin:10px 0 6px;}
 .growth-layout :is(td,th){padding:5px 2px;}
 .growth-layout article{padding:5px 0;}
 .growth-layout p{margin:4px 0;line-height:1.5;}
 .growth-layout .pts-pair-art{margin-top:4px;}
 .growth-layout .ink-card img{height:29px;}
 .pts-growth .growth-art{height:56px;width:44px;}
}
@media(max-width:720px){
 .pts-progress .market-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
 .pts-progress .spoils,.growth-layout{grid-template-columns:1fr;}
 .pts-progress .spoils .offer{min-height:0;}
 .pts-progress .ledger{flex-wrap:wrap;}
 .pts-progress .pts-fixed-actions button.pts2-btn{font-size:13px;padding:8px;}
}
@media(max-width:480px){.pts-progress .market-grid{grid-template-columns:1fr;}}
@media(prefers-reduced-motion:no-preference){
 .pts-progress .offer{animation:pts-reveal .24s ease-out;}
 .pts-progress .market-item.inactive{animation:pts-stamp .28s ease-out;}
 @keyframes pts-reveal{from{opacity:.4;transform:translateY(5px);}to{opacity:1;transform:none;}}
 @keyframes pts-stamp{from{box-shadow:inset 0 0 0 3px #ac8041;}to{box-shadow:none;}}
}
`;
