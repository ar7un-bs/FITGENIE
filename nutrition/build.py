"""Build the Kerala catalogue from the pinned IFCT transcription."""
import csv
import hashlib
import io
import json
import tarfile
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / "nutrition"
# Synonyms are also matched against exclusions. Add aliases before adding new ingredients.
GROUPS = {
    "egg eggs mutta": "M004",
    "chicken poultry meat": "N003",
    "fish seafood meen": "P034 P071 P083",
    "wheat gluten atta": "A019 A022",
    "ragi finger_millet millet millets": "A010",
    "peanut peanuts groundnut groundnuts nuts nut": "H012",
    "tree_nuts nut nuts": "H007 H005",
    "cashews cashew": "H005",
    "coconut thenga": "H007",
    "chickpeas chickpea chana kadala bengal_gram": "B002",
    "rice": "A011 A014 A015",
    "moong mung green_gram payar cherupayar": "B010 B011",
    "dal lentil lentils parippu": "B003 B010 B011 B021",
    "legume legumes pulses": "B002 B003 B005 B010 B011 B021 D061 H012",
    "peas pea": "D061",
    "black_gram urad": "B003",
    "red_gram toor": "B021",
    "banana bananas": "E010 E011 E012",
    "onion onions": "G017",
    "tomato tomatoes": "D076",
    "cabbage": "C015", "lemon citrus": "E033", "sugar jaggery": "I001",
    "payar vanpayar cowpea": "B005",
    "spinach cheera": "C033",
    "dates": "E017", "jackfruit chakka": "E030",
    "milk dairy lactose curd yogurt yoghurt paneer": "L002",
}


def checked(path, digest):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != digest:
        raise ValueError("Expected the release specified in nutrition/README.md")
    return path


def inputs(ifct):
    data = {}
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
            if not code[0].isalpha() or nutrients[0] <= 0:
                raise ValueError(f"Missing energy for {code}")
            tags.add(name.lower())
            parts.append(
                dict(
                    name=name,
                    grams=int(g),
                    ref="IFCT " + code,
                )
            )
            for i, v in enumerate(nutrients):
                total[i] += int(g) * v / 100
        if not parts or any(v <= 0 for v in map(int, ingredients.values())):
            raise ValueError(row["key"])
        if row["meal"] == "S" and not any(c.startswith("E") for c in ingredients):
            raise ValueError(row["key"])
        kcal, protein, carbs, fat = [round(n, 2) for n in total]
        recipes.append(
            dict(
                id="kerala-v2-" + row["key"],
                name=row["name"],
                source="IFCT17-KL2",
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
