import assert from "node:assert/strict";
import { test } from "node:test";
import { SCENARIOS, speakersOf } from "../../shared/scenarios.ts";
import { voiceOf } from "../../shared/voices.ts";
import { splitReplies, splitReply } from "./api.ts";
import { scriptReply, scriptReview } from "./script.ts";

for (const s of SCENARIOS) {
  test(`${s.id}: every model answer is accepted and moves the scene on`, () => {
    s.beats.slice(0, -1).forEach((b, i) => {
      assert.ok(b.replies.length >= 2);
      for (const r of b.replies) {
        assert.equal(scriptReply(s, i, r.zh, 0).next, i + 1, r.zh);
        assert.equal(scriptReview(s, i, r.zh, [r.zh]).verdict, "good", r.zh);
      }
    });
  });
  test(`${s.id}: the model answers can meet every goal`, () => {
    const said = s.beats.flatMap((b) => b.replies.map((r) => r.zh));
    assert.deepEqual(scriptReview(s, 0, said[0], said).goalsMet, s.goals.map((_, i) => i));
  });
}

test("classic mistakes are corrected", () => {
  const cafe = SCENARIOS.find((s) => s.id === "cafe")!;
  const fix = (t: string) => scriptReview(cafe, 0, t, [t]).corrected;
  assert.equal(fix("我要二杯咖啡"), "我要两杯咖啡");
  assert.equal(fix("我要一个咖啡"), "我要一杯咖啡");
  assert.equal(fix("我不有钱"), "我没有钱");
  assert.equal(scriptReview(cafe, 0, "我要第二个咖啡", []).corrected, "");
});

test("English doesn't advance the scene", () => {
  assert.equal(scriptReply(SCENARIOS[0], 0, "how much", 0).next, 0);
});

test("streamed replies split into Chinese and English", () => {
  assert.deepEqual(splitReply("你好"), { zh: "你好", en: "", complete: false });
  assert.deepEqual(splitReply("你好！\n"), { zh: "你好！", en: "", complete: true });
  assert.deepEqual(splitReply("你好！\nEN"), { zh: "你好！", en: "", complete: true });
  assert.deepEqual(splitReply("你好！\nEN: Hello there!"), { zh: "你好！", en: "Hello there!", complete: true });
  assert.deepEqual(splitReply("你好！ EN: Hi"), { zh: "你好！", en: "Hi", complete: true });
});

test("everyone who speaks has a voice of their own", () => {
  const ids = SCENARIOS.flatMap((s) => speakersOf(s).map((c) => c.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(ids.map((id) => voiceOf(id)?.name)).size, ids.length);
  for (const s of SCENARIOS) for (const b of s.beats) for (const by of [b.by ?? s.id, ...(b.also ?? []).map((l) => l.by)]) assert.ok(speakersOf(s).some((c) => c.id === by), by);
});

test("a group's reply is split by who is speaking, at every point while it arrives", () => {
  const cast = speakersOf(SCENARIOS.find((s) => s.others)!);
  const [a, b] = cast;
  const full = `${a.zh}：好啊！\nEN: Sure!\n${b.zh}：别太贵。\nEN: Not too pricey.`;
  assert.deepEqual(splitReplies(full, cast), [
    { by: a.id, zh: "好啊！", en: "Sure!", complete: true },
    { by: b.id, zh: "别太贵。", en: "Not too pricey.", complete: true },
  ]);
  for (let i = 0; i <= full.length; i++) for (const p of splitReplies(full.slice(0, i), cast)) {
    assert.ok(p.by === a.id ? "好啊！".startsWith(p.zh) && "Sure!".startsWith(p.en) : "别太贵。".startsWith(p.zh) && "Not too pricey.".startsWith(p.en), `${i}: ${JSON.stringify(p)}`);
  }
});

test("menu orders are whole phrases with a measure word", () => {
  for (const s of SCENARIOS) for (const d of s.menu?.sections.flatMap((x) => x.dishes) ?? []) assert.match(d.order, /^一[份个条碗壶杯瓶]/, d.zh);
});
