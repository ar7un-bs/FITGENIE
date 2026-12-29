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
test("Only IFCT dishes and fruit are available in both catalogues", () => {
  const mobile = require("../src/data/recipes.json");
  assert.equal(api.recipeById.size, 42);
  for (const r of mobile) {
    assert.match(r.id, /^kerala-v2-/);
    assert.equal(r.source, 'IFCT17-KL2');
    assert.ok(r.ingredients.length && r.calories_per_ref > 0);
    if (r.meal_types.includes('snack'))
      assert.ok(r.ingredients.some(i => /^IFCT E/.test(i.ref)));
    assert.ok(r.ingredients.every((i) => /^IFCT [A-Z][0-9]+$/.test(i.ref)));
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

test('Saved portions survive activation verbatim and old menus cannot appear as new ones', () => {
  for (const dietPreference of ['any', 'vegan', 'vegetarian', 'eggetarian', 'non_vegetarian']) {
    const days = api.previewWeek({ ...p, dietPreference });
    assert.equal(days.length, 7);
    const ids = new Set();
    for (const day of days) {
      for (const m of Object.values(day.meals)) {
        const f = api.recipeById.get(m.food_id);
        assert.ok(f.diet_tags.includes(dietPreference));
        assert.ok(!f.allergen_tags.includes('peanuts'));
        ids.add(f.id);
      }
    }
    assert.ok(ids.size >= 10);
    days[1].meals.breakfast.amount_g = 312;
    const draft = { status: 'draft', plan_json: { days } };
    assert.equal(api.savedWeek(draft), days);
    assert.deepEqual(api.savedWeek({ ...draft, status: 'active' }), days);
    days[3].meals.lunch.food_id = 'recipe-v1-old';
    assert.deepEqual(api.savedWeek(draft), []);
    assert.deepEqual(api.savedWeek(null), []);
  }
});

test('Logging follows local midnight including the Sunday to Monday rollover', () => {
  const sun = new Date(2027, 0, 3, 23, 59, 59);
  const mon = new Date(2027, 0, 4, 0, 0, 0);
  assert.equal(api.canLogDay(6, sun), true);
  assert.equal(api.canLogDay(0, sun), false);
  assert.equal(api.canLogDay(6, mon), false);
  assert.equal(api.canLogDay(0, mon), true);
  for (let weekday = 0; weekday < 7; weekday++) {
    const date = new Date(2027, 0, 4 + weekday, 13);
    for (let viewed = 0; viewed < 7; viewed++)
      assert.equal(api.canLogDay(viewed, date), weekday === viewed);
  }
});
