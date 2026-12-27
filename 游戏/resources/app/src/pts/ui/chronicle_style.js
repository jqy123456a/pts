export const chronicleCSS = `
.pts-chronicle .pts2-sheet{color:#443722;background:#faf6e9!important;text-shadow:none;font:15px/1.65 "Microsoft YaHei",sans-serif}
.pts-chronicle .pts2-scrollbody{padding:14px 20px!important}
.pts-chronicle .pts-fixed-actions{background:#f4ebd7}
.pts-chronicle .pts-fixed-actions:has(>button){text-align:center}
.pts-chronicle .pts-fixed-actions button{cursor:pointer;border:1px solid #8d5b2e;border-radius:6px;padding:8px 32px;color:#fffae9;background:#805124;font-size:15px}
.pts-chronicle .pts-fixed-actions button:hover{background:#923629}
.ink-actions{display:flex;align-items:center;justify-content:space-between;padding:0 12px}
.ink-scene{position:relative;isolation:isolate;overflow:hidden;border-radius:8px;background:#eee4cc;border:1px solid #cdb995;text-align:left}
.ink-scene svg{position:absolute;inset:0;width:100%;height:100%;opacity:.7;z-index:-2}
.ink-scene .ink-portrait{position:absolute!important;inset:0 0 0 auto;width:31%;height:100%;background-position:center 20%;background-size:cover;mask-image:linear-gradient(90deg,transparent,#000 42%);z-index:-1}
.ink-scene article{padding:22px 0 22px 4%;width:68%}
.ink-scene small,.ink-options small{color:#8c452e;font-weight:600;letter-spacing:2px}
.ink-scene h3{font:bold 32px/1.35 SimSun,serif;letter-spacing:4px;margin:6px 0;color:#8d3024}
.pts-defeat .ink-scene h3{color:#374d4e}
.pts-defeat .ink-portrait{filter:grayscale(.8)}
.ink-scene p{margin:4px 0 0;line-height:1.85;color:#322917}
.ink-options{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:14px 0 0}
.ink-options .pts2-card{width:100%;min-width:0;align-items:start;text-align:left;padding:15px 20px;border:1px solid #d0bb94;background:linear-gradient(145deg,#fffdf7,#f6eddb);font:15px/1.55 "Microsoft YaHei";color:#43351e}
.ink-options .pts2-card.pick:hover,.ink-options button:focus-visible{transform:translateY(-2px);border-color:#946533;box-shadow:0 3px 9px #75401320;background:#fffbec}
.ink-options strong{font:bold 21px/1.6 SimSun,serif}
.ink-options button:disabled{filter:grayscale(.86);color:#756e62;background:#eee9df}
.ink-options em{position:absolute;right:12px;top:10px;font:13px/1.5 "Microsoft YaHei"}
.pts-chronicle h4{text-align:left;color:#72512e;font:bold 17px/1.5 SimSun;margin:13px 0 6px;letter-spacing:2px}
.ink-route{display:grid;grid-template-columns:repeat(15,1fr);gap:3px}
.ink-route span{display:grid;justify-items:center;gap:1px;padding:3px 0;border-radius:5px;background:#ede6d5;color:#44594e;font-size:12px}
.ink-route i{width:20px;height:20px}
.ink-route .fallen{background:#85392b;color:#fff8e7}
.pts-victory .ink-route span:last-child{background:#89632a;color:#fff8e7}
.ink-growth{display:grid;grid-template-columns:repeat(4,1fr);background:#f1e5ce;border-radius:6px;padding:9px 0;gap:4px}
.ink-growth strong{color:#943624;font:600 21px Georgia;margin-left:10px}
.ink-line{display:flex;gap:6px;flex-wrap:wrap;align-items:center;text-align:left;margin-top:10px;font-size:14px}
.ink-line b{min-width:96px;color:#674722}
.ink-line span{padding:1px 9px;border:1px solid #d5c09c;background:#fffaf0;border-radius:5px}
@media(max-width:720px),(max-height:590px){
 .pts-chronicle .pts2-scrollbody{padding:8px 12px!important}
 .ink-scene article{padding:10px 0 10px 3%}
 .ink-scene h3{font-size:23px;margin:2px 0}
 .ink-scene p,.ink-options .pts2-card,.ink-growth{font-size:13px;line-height:1.55}
 .ink-options{gap:8px;margin-top:8px}
 .ink-options .pts2-card{padding:8px 10px}
 .ink-options strong{font-size:18px}
 .ink-growth strong{display:block;margin:0}
 .ink-route{grid-template-columns:repeat(8,1fr)}
}
`;
