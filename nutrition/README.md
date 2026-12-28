# FitGenie recipe catalogue

The planner uses 60 recipes built from 61 ingredient records. They include 18 breakfasts, 27 main dishes and 15 snacks. Every recipe combines ingredients from both sources. These dishes are FitGenie estimates, not dishes officially analysed or endorsed by USDA or ICMR–NIN.

## Kerala menu

The 25 added combinations are adaptations of [Fathi7ma, Kerala Recipes & Meal Pairings](https://huggingface.co/datasets/Fathi7ma/kerala-recipes/tree/5c698bbed0552f3826ef14226b490f78da336509), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We used the 89-dish table for Malayalam labels and dish ideas and checked combinations against the pairing graph. Of 25 adaptations, 22 contain at least one documented pairing. The rest are FitGenie variations. The menu also includes six previously available regional options.

To regenerate the metadata, download kerala_dishes.csv and meal_pairs.json from that revision. From the project root run `python nutrition/import_kerala.py ../kerala_dishes.csv ../meal_pairs.json` before the nutrient build below. The curated serving sizes and ingredient substitutions are in kerala.csv. Examples include tilapia for local fish, parboiled rice for matta, coconut kernel to approximate the coconut used in gravies, and brown sugar for jaggery. These changes make the recipes estimates. The dataset is not the source of the calorie counts.

A local weekly selection ranks compatible regional recipes using variety, documented pairings and profile preferences. A muscle-building goal gives protein density extra weight. My plan remains available separately. Serving weights include water, while nutrition uses the listed edible ingredient weights. Recipes are suggestions, not complete cooking instructions.

## Data and attribution

- U.S. Department of Agriculture, Agricultural Research Service. [FoodData Central](https://fdc.nal.usda.gov/download-datasets/), SR Legacy, April 2018. We used 26 food records from the [USDA CSV archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip). Numeric identifiers are FDC IDs.
- Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. [Indian Food Composition Tables 2017](https://nin.res.in/ebooks/IFCT2017_16122024.pdf). National Institute of Nutrition, Indian Council of Medical Research, Hyderabad, Telangana, India. We used 35 ingredient codes from the third-party [@ifct2017/compositions 2.0.9 transcription](https://www.npmjs.com/package/@ifct2017/compositions/v/2.0.9). The adapter licence is included. See the original book for usage terms. NIN requires prior written permission for electronic storage or reproduction of its publication to create a product. Confirm the required rights before distributing a product. Neither raw archive is included.

## How to read the numbers

Each line in recipes.csv defines a dish. B means breakfast, M means lunch or dinner, and S means snack. Ingredient pairs give a record ID followed by a colon and edible grams. IFCT grain and pulse weights are dry unless otherwise identified. USDA entries use the preparation state in the record name. Use the stated cooked quantities for cooked ingredients. Always prepare foods appropriately before eating. Added spices, water and optional garnishes are outside the calculation.

The builder multiplies each nutrient per 100 g by the ingredient weight divided by 100 and sums the results. USDA uses nutrient IDs 1008, 1003, 1005 and 1004 for energy, protein, carbohydrate and fat. IFCT uses enerc divided by 4.18 as specified in section 3.6, protcnt, choavldf and fatce. The carbohydrate estimate combines available carbohydrate from IFCT with carbohydrate by difference from USDA. Definitions differ, so these values are unsuitable for medical carbohydrate dosing. Energy is summed directly from source values.

The serving weight is an estimated yield after preparation, including absorbed water. Plan quantities scale all ingredients together. Actual yield, brands, cooking loss and oil retention vary. Weigh a finished batch for more accurate portioning. The planner aims at the daily energy budget with shares of 25%, 35%, 10% and 30% for breakfast, lunch, snack and dinner. Macros are the estimated totals of selected meals. They may differ from the profile's macro goals.

Known exclusions match ingredient names, dish names and synonyms. Unknown exclusions stop automated planning. This is not a certified allergy checker. It cannot check package labels, cross-contact or unlisted ingredients. For medical restrictions use general tracking and seek professional advice.

## Rebuild from authorised copies

Normal use needs no download or USDA key. For reproducible development, place the exact archives outside the project. Download the USDA CSV archive linked above. In that download directory run `npm pack @ifct2017/compositions@2.0.9`. Run the following command from the project root, changing the paths as needed.

```sh
python nutrition/build.py ../FoodData_Central_sr_legacy_food_csv_2018-04.zip ../ifct2017-compositions-2.0.9.tgz
```

The Python 3.11+ builder verifies both archive checksums before reading the CSV members. It writes identical recipe JSON files for mobile and FastAPI, then generates cloud/meal_upgrade.sql using planner.sql. When editing a published recipe assign a new versioned ID and retain the older row so that past logs remain reproducible. The upgrade skips existing IDs.

## Worked example

[example-week.json](example-week.json) uses the request's fictional 22-year-old vegetarian example, moderate activity, 45 minutes, no equipment, a 07:00 wake time and three workout days. The last two are example defaults. It uses a fixed rotation and no external service. Reproduce it in the backend environment with `PYTHONPATH=. python ../nutrition/example.py` from backend. This is a software test fixture. Exercise IDs are placeholders and the file should not be inserted into a live database.
