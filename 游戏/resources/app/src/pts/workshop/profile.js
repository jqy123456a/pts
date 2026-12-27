// 只允许数据字段进入原引擎，绝不转发作品对象或自定义回调。
export const groups = {wei:"魏",shu:"蜀",wu:"吴",qun:"群",jin:"晋",shen:"神"};
export const sexes = {male:"男",female:"女"};
export const skillLimit = 6;
export function profile(data,name) {
	const {sex,group,hp,maxHp,hujia,skills,img,enabled} = data;
	if (typeof sex!=="string" || !Object.hasOwn(sexes,sex) ||
		typeof group!=="string" || !Object.hasOwn(groups,group)) throw Error("武将性别或势力无效");
	if (![hp,maxHp,hujia].every(Number.isInteger) || hp<1 || hp>maxHp || maxHp>10 || hujia<0 || hujia>5)
		throw Error("体力须为 1 至 10 且不超过上限，护甲须为 0 至 5");
	if (typeof enabled!=="boolean") throw Error("启用状态无效");
	if (enabled && !/^[\p{L}\p{N}· ]{1,12}$/u.test(name)) throw Error("启用时名称限 1 至 12 个汉字、字母、数字、空格或间隔号");
	if (!Array.isArray(skills) || skills.length>skillLimit || new Set(skills).size!==skills.length ||
		skills.some(id=>typeof id!=="string" || !/^[\p{L}\p{N}_-]{1,100}$/u.test(id))) throw Error("技能重复或格式错误");
	if (typeof img!=="string" || img.length>800000 || (img && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(img)))
		throw Error("立绘格式无效，请重新上传");
	return {sex,group,hp,maxHp,hujia,skills:[...skills],img,enabled};
}
