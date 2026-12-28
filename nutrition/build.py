"""Build original mixed recipes from pinned source archives. No API credentials required."""

import csv
import hashlib
import io
import json
import tarfile
import zipfile
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / "nutrition"
# Synonyms are also matched against exclusions. Add aliases before adding new ingredients.
GROUPS = {
    "milk dairy lactose curd yogurt yoghurt paneer": "L003 171284 170903",
    "egg eggs": "173424",
    "chicken poultry meat": "171477",
    "fish seafood tilapia": "175177",
    "soy soya soybean tofu": "172446 172475",
    "wheat gluten atta": "A019 A022 172688",
    "oat oats gluten": "173904",
    "peanut peanuts groundnut groundnuts nuts nut": "173806 172470",
    "nuts nut tree_nuts almond almonds": "H001",
    "nuts nut tree_nuts walnut walnuts": "170187",
    "coconut coconut_oil": "171412 H007",
    "chickpeas chickpea chana kadala bengal_gram": "173757",
    "rice": "A011 A014 A015 169704",
    "moong mung green_gram": "B010 B011",
    "dal lentil lentils": "B003 B010 B011 B013 B021 172421",
    "rajma kidney_beans": "B020",
    "legume legumes pulses": "B003 B005 B010 B011 B013 B020 B021 D061 172421 173757 173806 172470 172446 172475",
    "seeds chia": "170554",
    "peas pea": "D061",
    "millet millets": "A005 A010 A016",
    "tree_nuts nut nuts": "H007 171412",
    "black_gram urad": "B003",
    "red_gram toor": "B021",
    "oils oil": "171412 171413 171025 172336",
    "banana bananas": "E010 E012",
    "onion onions": "G017",
    "tomato tomatoes": "D076",
    "cabbage": "169975", "lemon citrus": "167747", "sugar": "168833",
    "payar cherupayar": "B011 B010", "payar vanpayar cowpea": "B005",
    "mutta": "173424", "meen": "175177", "thenga": "H007 171412",
}


def checked(path, digest):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("Expected the release specified in nutrition/README.md")
    return path


def inputs(fdc, ifct):
    data = {}
    with zipfile.ZipFile(
        checked(fdc, "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0")
    ) as z:

        def rows(name):
            path = next(p for p in z.namelist() if p.endswith("/" + name + ".csv"))
            return csv.DictReader(io.TextIOWrapper(z.open(path), encoding="utf-8-sig"))

        nutrients = ("1008", "1003", "1005", "1004")
        names = {r["fdc_id"]: r["description"] for r in rows("food")}
        totals = {}
        for r in rows("food_nutrient"):
            n = r["nutrient_id"]
            if n in nutrients:
                totals.setdefault(r["fdc_id"], {})[n] = float(r["amount"])
        for code, v in totals.items():
            if all(n in v for n in nutrients):
                data[code] = (names[code], [v[n] for n in nutrients])
    with tarfile.open(
        checked(
            ifct, "623e31d4ea355cc829429c2d8e776fbdb5eba953ea713bad2b01c962d3e2cfd5"
        )
    ) as t:
        rows = csv.reader(
            io.TextIOWrapper(t.extractfile("package/index.csv"), encoding="utf-8-sig")
        )
        keys = [k.split("; ")[-1] for k in next(rows)]
        for row in rows:
            r = dict(zip(keys, row))
            if all(r[k] for k in ("enerc", "protcnt", "choavldf", "fatce")):
                data[r["code"]] = (
                    r["name"],
                    [
                        float(r["enerc"]) / 4.18,
                        float(r["protcnt"]),
                        float(r["choavldf"]),
                        float(r["fatce"]),
                    ],
                )
    return data


def compile_recipes(data):
    recipes = []
    for row in csv.DictReader((HERE / "recipes.csv").read_text().splitlines()):
        ingredients = dict(item.split(":") for item in row["ingredients"].split())
        if len(ingredients) != len(row["ingredients"].split()):
            raise ValueError("Duplicate ingredient")
        tags = {
            tag.replace("_", " ")
            for aliases, codes in GROUPS.items()
            if ingredients.keys() & set(codes.split())
            for tag in aliases.split()
        }
        diets = ["any", "non_vegetarian"]
        if not tags & {"fish", "chicken"}:
            diets.append("eggetarian")
            if "egg" not in tags:
                diets.append("vegetarian")
                if "milk" not in tags:
                    diets.append("vegan")
        parts = []
        total = [0.0, 0.0, 0.0, 0.0]
        for code, g in ingredients.items():
            name, nutrients = data[code]
            tags.add(name.lower())
            parts.append(
                dict(
                    name=name,
                    grams=int(g),
                    ref=("USDA " if code.isdigit() else "IFCT ") + code,
                )
            )
            for i, v in enumerate(nutrients):
                total[i] += int(g) * v / 100
        if len({p["ref"].split()[0] for p in parts}) != 2:
            raise ValueError(row["key"])
        kcal, protein, carbs, fat = [round(n, 2) for n in total]
        recipes.append(
            dict(
                id="recipe-v1-" + row["key"],
                name=row["name"],
                source="IFCT17+USDA-SR",
                reference_grams=int(row["estimated_serving_g"]),
                calories_per_ref=kcal,
                protein_g=protein,
                carbs_g=carbs,
                fats_g=fat,
                diet_tags=diets,
                allergen_tags=sorted(tags),
                meal_types={
                    "B": ["breakfast"],
                    "M": ["lunch", "dinner"],
                    "S": ["snack"],
                }[row["meal"]],
                ingredients=parts,
            )
        )
    if len({r["id"] for r in recipes}) != len(recipes):
        raise ValueError("Duplicate recipe ID")
    return recipes


def write(recipes):
    for folder in ("backend/app/data", "mobile/src/data"):
        (ROOT / folder / "recipes.json").write_text(
            json.dumps(recipes, indent=2) + "\n"
        )
    records = [{k: v for k, v in r.items() if k != "ingredients"} for r in recipes]
    seed = (
        """-- Generated by nutrition/build.py for an existing FitGenie cloud database.
begin;
insert into public.foods select * from jsonb_populate_recordset(null::public.foods, $catalogue$
"""
        + json.dumps(records, indent=1)
        + """
$catalogue$::jsonb) on conflict (id) do nothing;
"""
    )
    (ROOT / "cloud/meal_upgrade.sql").write_text(
        seed + (HERE / "planner.sql").read_text() + "\ncommit;\n"
    )


if __name__ == "__main__":
    write(compile_recipes(inputs(*sys.argv[1:])))
