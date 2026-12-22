import assert from "node:assert/strict";
import { test } from "node:test";
import { Limiter } from "./limits.ts";

const make = () => new Limiter([{ name: "everyone", max: 5, ms: 1000 }, { name: "browser", max: 2, ms: 100 }]);

test("stops a browser at its limit, and lets others carry on", () => {
  const l = make();
  assert.equal(l.take({ everyone: "all", browser: "a" }, 0), null);
  assert.equal(l.take({ everyone: "all", browser: "a" }, 0), null);
  assert.equal(l.take({ everyone: "all", browser: "a" }, 0)?.rule, "browser");
  assert.equal(l.take({ everyone: "all", browser: "b" }, 0), null);
});

test("allows more once the time is up", () => {
  const l = make();
  for (let i = 0; i < 3; i++) l.take({ everyone: "all", browser: "a" }, 0);
  assert.equal(l.take({ everyone: "all", browser: "a" }, 101), null);
});

test("the shared limit holds however many browsers there are, and refused requests aren't counted", () => {
  const l = make();
  for (let i = 0; i < 5; i++) assert.equal(l.take({ everyone: "all", browser: `b${i}` }, 0), null);
  assert.equal(l.full("everyone", "all", 0), true);
  assert.equal(l.take({ everyone: "all", browser: "new" }, 0)?.rule, "everyone");
  assert.equal(l.full("browser", "new", 0), false);
  assert.equal(l.full("everyone", "all", 1001), false);
});
