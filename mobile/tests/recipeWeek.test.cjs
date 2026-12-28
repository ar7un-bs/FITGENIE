const { test } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const file = path.resolve(__dirname, "../src/services/recipeWeek.ts");
const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    esModuleInterop: true,
  },
}).outputText;
const api = {};
new Function("exports", "require", compiled)(api, createRequire(file));
const p = {
  dietPreference: "vegan",
  age: 24,
  gender: "Female",
  calorieGoal: 2000,
  restrictions: ["gluten", "peanuts"],
  safetyFlags: [],
};
test("Every recipe has both source IDs, and the two app catalogues agree", () => {
  const mobile = require("../src/data/recipes.json");
  assert.equal(api.recipeById.size, 35);
  for (const r of mobile) {
    assert.ok(r.ingredients.some((i) => /^USDA [0-9]+$/.test(i.ref)));
    assert.ok(r.ingredients.some((i) => /^IFCT [A-Z][0-9]+$/.test(i.ref)));
  }
  const backend = path.resolve(
    __dirname,
    "../../backend/app/data/recipes.json",
  );
  if (fs.existsSync(backend)) assert.deepEqual(mobile, require(backend));
});
test("Demo returns a varied seven-day menu and never drops exclusions", () => {
  const days = api.previewWeek(p);
  assert.equal(days.length, 7);
  for (const d of days) {
    assert.equal(Object.keys(d.meals).length, 4);
    assert.ok(Math.abs(d.estimated_calories - 2000) < 5);
    assert.notEqual(d.meals.lunch.food_id, d.meals.dinner.food_id);
    for (const m of Object.values(d.meals)) {
      const f = api.recipeById.get(m.food_id);
      assert.ok(f.diet_tags.includes("vegan"));
      assert.ok(!p.restrictions.some((x) => f.allergen_tags.includes(x)));
    }
  }
  for (const patch of [
    { age: 17 },
    { safetyFlags: ["review"] },
    { restrictions: ["not recognised"] },
    { calorieGoal: 0 },
  ]) {
    assert.equal(api.previewWeek({ ...p, ...patch }).length, 0);
  }
});
