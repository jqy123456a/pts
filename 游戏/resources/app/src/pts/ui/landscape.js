const marks = {
	battle: '<path d="M2 2l5 2 11 12-2 2L4 7ZM22 2l-5 2-4 5 2 2 5-4ZM9 13l2 2-3 3-2-2Z"/><path d="M3 14l7 7m11-7-7 7M6 18l-3 3m15-3 3 3" stroke="currentColor" stroke-width="2"/>',
	elite: '<path d="M5 2l5 4h4l5-4-2 5q3 2 4 7l-9-3-9 3q1-5 4-7ZM3 16l6-2-2 3 3 5-7-3Zm18 0-6-2 2 3-3 5 7-3Zm-11-3h4l-2 7Z"/>',
	boss: '<path d="M1 7q6 1 11-5 5 6 11 5l-3 3H4Zm4 4h14v3H5ZM1 15h22v2h-2v5h-6v-2a3 3 0 0 0-6 0v2H3v-5H1Z"/>',
	chest: '<path fill-rule="evenodd" d="M2 8l3-4h14l3 4v13H2Zm3 1h14l-1-3H6Zm0 3v6h14v-6h-5v3h-4v-3Z"/>',
	rest: '<path fill-rule="evenodd" d="M11 1q5 3 4 7l3-3q6 9-4 13 2-3-2-7-4 4-2 7Q1 15 7 6l1 3q4-4 3-8Z"/><path stroke="currentColor" stroke-width="2" d="M4 18l16 4M4 22l16-4"/>',
	event: '<path d="M4 5V2h15a3 3 0 0 1 0 6v9h-2V5l1-1H6v1ZM5 6h2v12h13q0 4-4 4H5a3 3 0 0 1 0-6Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M9 9a2.6 2.6 0 1 1 4 2q-1 1-1 2m0 1v2"/>',
	shop: '<path fill-rule="evenodd" d="M12 1a11 11 0 1 1 0 22 11 11 0 1 1 0-22Zm0 2a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM7 7h10v10H7Zm2 2v6h6V9Z"/>',
};

export function mapIcon(type) {
	return '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true">' + (marks[type] || marks.battle) + '</svg>';
}

// 固定山形和笔触，不消耗对局随机数。远山由淡至浓，两侧留出雾带。
function ridge(points, phase) {
	let d = "";
	for (let i = 1; i < points.length; i++) {
		const [x,y] = points[i-1], [end,h] = points[i];
		for (let u = x; u < end; u += 4) {
			const t = (u-x)/(end-x);
			const ink = Math.sin(t*Math.PI)*(8*Math.sin(u*.12+phase)+4*Math.cos(u*.7)+2*Math.sin(u*2));
			d += (d ? "L" : "M") + u + " " + Math.round(y+(h-y)*t+ink);
		}
	}
	return d + "L1440 " + points.at(-1)[1] + "V940H0Z";
}

export function landscape() {
	const slopes = [
		[[0,265],[120,337],[194,286],[358,430],[435,385],[600,505],[744,452],[826,500],[965,377],[1020,408],[1240,234],[1310,304],[1440,218]],
		[[0,310],[108,393],[157,379],[315,490],[405,458],[618,612],[863,601],[1065,466],[1110,491],[1315,354],[1440,434]],
		[[0,449],[175,575],[256,551],[451,702],[733,760],[958,687],[1048,614],[1090,644],[1152,546],[1204,548],[1327,613],[1440,425]],
		[[0,643],[112,692],[245,789],[409,834],[692,913],[972,848],[1185,802],[1300,717],[1440,697]]
	];
	const peaks = slopes.map((p,i)=>'<path fill="url(#pts-ink)" opacity="'+[.14,.19,.27,.42][i]+'" d="'+ridge(p,i)+'"/>');
	return `<svg viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
	<defs>
	 <linearGradient id="pts-ink" x2="0" y2="1"><stop stop-color="#364d49"/><stop offset=".55" stop-color="#75877b" stop-opacity=".36"/><stop offset="1" stop-color="#efebd8" stop-opacity=".1"/></linearGradient>
	 <linearGradient id="pts-mist"><stop stop-color="#fffbed" stop-opacity="0"/><stop offset=".5" stop-color="#fffbed"/><stop offset="1" stop-color="#fffbed" stop-opacity="0"/></linearGradient>
	</defs>
	<circle cx="1116" cy="290" r="65" fill="#c6492e" opacity=".21"/>
	${peaks[0]}
	<path fill="url(#pts-mist)" d="M725 350Q1090 305 1420 326L1030 342 1320 352Z"/>
	${peaks[1]}
	<g fill="#41554d" opacity=".32" transform="translate(1178 540)">
	 <path fill-rule="evenodd" d="M-39 14L-32-27H32L39 14H9V-5a9 9 0 0 0-18 0V14ZM-23-27V-48H23V-27M-40-55Q-22-48 0-65Q22-48 40-55L29-45H-29Z"/>
	 <path d="M-48-36Q-25-30 0-45Q25-30 48-36L35-25H-35ZM-1-61V-100H1V-61ZM1-99Q23-103 38-91Q25-95 1-84"/>
	</g>
	${peaks[2]}
	<path fill="url(#pts-mist)" d="M0 575Q280 543 621 583L260 581 510 602 40 593ZM790 700L1190 647 1440 647 1180 664 1400 669Z"/>
	${peaks[3]}
	<g fill="#38483f" opacity=".48"><path d="M289 258q15 2 22 10q6-14 30-18q-22 8-29 25q-10-12-23-17ZM344 228q8-1 16 5q4-8 17-10q-12 6-16 15ZM387 262q10 0 14 5l14-8-14 13Z"/></g>
	</svg>`;
}
