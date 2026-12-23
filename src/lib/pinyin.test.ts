import assert from "node:assert/strict";
import { test } from "node:test";
import { annotate } from "./pinyin.ts";

const read = (s: string) => annotate(s).flatMap((x) => x.pinyin ?? []).join(" ");

const CASES: [string, string][] = [
  ["橘子六块钱一斤", "jú zi liù kuài qián yì jīn"],
  ["长这么大了", "zhǎng zhè me dà le"],
  ["你这次待几天", "nǐ zhè cì dāi jǐ tiān"],
  ["你什么时候有空", "nǐ shén me shí hou yǒu kòng"],
  ["你的中文说得不错", "nǐ de zhōng wén shuō de bú cuò"],
  ["我得走了", "wǒ děi zǒu le"],
  ["我觉得很好", "wǒ jué de hěn hǎo"],
  ["去哪儿", "qù nǎ r"],
  ["我儿子", "wǒ ér zi"],
  ["电子", "diàn zǐ"],
  ["有一个银行", "yǒu yí ge yín háng"],
  ["慢慢地走", "màn màn de zǒu"],
  ["谢谢，多少钱", "xiè xie duō shao qián"],
  ["我还要一把青菜", "wǒ hái yào yì bǎ qīng cài"],
  ["我不知道", "wǒ bù zhī dào"],
  ["橘子多少钱一斤", "jú zi duō shao qián yì jīn"],
  ["您也一起来吧", "nín yě yì qǐ lái ba"],
  ["来一碗担担面", "lái yì wǎn dàn dàn miàn"],
  ["我有点儿晕机", "wǒ yǒu diǎn r yùn jī"],
];
for (const [zh, want] of CASES) test(zh, () => assert.equal(read(zh), want));
