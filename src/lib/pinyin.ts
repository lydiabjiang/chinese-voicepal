import { customPinyin, pinyin } from "pinyin-pro";

/**
 * pinyin-pro is good at most characters but gives dictionary tones where speech uses a
 * neutral tone (谢谢, 橘子, 晚上) and misreads some very common words (有空, 待几天).
 * Learners copy what they see, so correct those here.
 */
const WORDS: Record<string, string> = {
  // neutral tones
  什么: "shén me", 时候: "shí hou", 朋友: "péng you", 地方: "dì fang", 晚上: "wǎn shang", 早上: "zǎo shang",
  明白: "míng bai", 关系: "guān xi", 没关系: "méi guān xi", 舒服: "shū fu", 东西: "dōng xi", 哪里: "nǎ li", 这里: "zhè li", 那里: "nà li",
  漂亮: "piào liang", 知道: "zhī dao", 不知道: "bù zhī dào", 告诉: "gào su", 先生: "xiān sheng", 学生: "xué sheng", 医生: "yī shēng",
  名字: "míng zi", 衣服: "yī fu", 休息: "xiū xi", 意思: "yì si", 客气: "kè qi", 事情: "shì qing", 消息: "xiāo xi",
  味道: "wèi dao", 便宜: "pián yi", 麻烦: "má fan", 聪明: "cōng ming", 热闹: "rè nao", 打算: "dǎ suan", 眼睛: "yǎn jing",
  太太: "tài tai", 丈夫: "zhàng fu", 师傅: "shī fu", 亲戚: "qīn qi", 姑娘: "gū niang", 觉得: "jué de", 记得: "jì de",
  谢谢: "xiè xie", 爸爸: "bà ba", 妈妈: "mā ma", 哥哥: "gē ge", 姐姐: "jiě jie", 弟弟: "dì di", 妹妹: "mèi mei",
  爷爷: "yé ye", 奶奶: "nǎi nai", 叔叔: "shū shu", 姑姑: "gū gu", 大爷: "dà ye", 外面: "wài mian", 里面: "lǐ mian", 前面: "qián mian",
  后面: "hòu mian", 上面: "shàng mian", 下面: "xià mian", 旁边: "páng biān", 出来: "chū lai", 进来: "jìn lai", 起来: "qǐ lai", 回来: "huí lai", 过来: "guò lai",
  尝尝: "cháng chang", 看看: "kàn kan", 试试: "shì shi", 等等: "děng deng", 想想: "xiǎng xiang", 听听: "tīng ting",
  说说: "shuō shuo", 坐坐: "zuò zuo", 聊聊: "liáo liao", 问问: "wèn wen", 走走: "zǒu zou",
  // readings that depend on the word
  有空: "yǒu kòng", 没空: "méi kòng", 空闲: "kòng xián", 长大: "zhǎng dà", 长这么: "zhǎng zhè me", 长得: "zhǎng de", 又长高: "yòu zhǎng gāo",
  还书: "huán shū", 还钱: "huán qián", 还给: "huán gěi", 多少: "duō shao", 打的: "dǎ dī", 倒水: "dào shuǐ", 待会: "dāi huì",
  好嘞: "hǎo lei", 干什么: "gàn shén me", 教我: "jiāo wǒ", 教你: "jiāo nǐ", 教中文: "jiāo zhōng wén", 教汉语: "jiāo hàn yǔ", 教书: "jiāo shū",
  担担面: "dàn dàn miàn", 一起来: "yì qǐ lái", 晕机: "yùn jī", 晕车: "yùn chē", 嗨: "hāi", 嗯: "èn", 好客: "hào kè",
};
customPinyin(WORDS);

const FORMAL_ZI = new Set(["电", "原", "女", "男", "王", "孔", "弟", "父", "母", "分", "量", "君", "天"]);
const SUBJECTS = /[我你您他她它们咱也还就都可总]/;

export type Syllable = { char: string; pinyin: string | null };

export function annotate(text: string): Syllable[] {
  const all = pinyin(text, { type: "all" });
  const chars = all.map((c) => c.origin);
  return all.map((c, i) => {
    if (!c.isZh) return { char: c.origin, pinyin: null };
    const prev = chars[i - 1] ?? "";
    const next = chars[i + 1] ?? "";
    const afterHan = all[i - 1]?.isZh ?? false;
    let p = c.pinyin;
    switch (c.origin) {
      case "儿":
        // The -r ending: 哪儿, 点儿, 一会儿. Not 儿子 or 女儿.
        if (/[点这那哪会事玩味花劲块]/.test(prev)) p = "r";
        break;
      case "子":
        if (afterHan && !FORMAL_ZI.has(prev) && !/[女孙弹]/.test(next)) p = "zi";
        break;
      case "个":
        if (afterHan && !/[人性子]/.test(next)) p = "ge";
        break;
      case "得":
        if (/[到奖分]/.test(next) || /[取获值难懂]/.test(prev)) break;
        p = !afterHan || SUBJECTS.test(prev) ? "děi" : "de";
        break;
      case "地":
        if (prev && prev === chars[i - 2]) p = "de";
        break;
      case "待":
        // “To stay” is dāi. 等待, 招待, 接待, 期待 and 对待 keep dài.
        if (!/[等招接期对看优虐]/.test(prev)) p = "dāi";
        break;
    }
    return { char: c.origin, pinyin: p };
  });
}
