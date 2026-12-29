# FitGenie Kerala menu

The active catalogue contains 60 options. There are 18 breakfasts, 24 dishes for lunch or dinner and 18 fruit snacks. Each snack contains fruit, sometimes with rice flakes, nuts, coconut or milk. All nutrient estimates use IFCT ingredient records. The foods are recipe adaptations, not lab-tested servings.

## Catalogue update

This revision adds 18 FitGenie recipe combinations to the original 42. The final 18 rows of [recipes.csv](recipes.csv) contain five breakfasts, eight mains and five snacks. Examples include pathiri with mutta roast, choru with ayala curry and cheera thoran, and mango with aval and coconut. The IFCT edition and the external pairing dataset are unchanged. These are calculated recipe records, not new model training data. The mobile and FastAPI JSON files and optional SQL seed are generated from the same CSV.

Saved compatible weeks retain their food IDs. New weeks can use the expanded menu. The FastAPI ranker uses nutrient similarity, serving size, goals and, after four logged days in the last 28, similarity to logged meals. Gemini selection requires a configured server key and the user's separate plan consent. Logging and profile data are not part of the distributed catalogue.

## Sources and limitations

- Longvah T, Ananthan R, Bhaskarachary K and Venkaiah K. [Indian Food Composition Tables 2017](https://nin.res.in/ebooks/IFCT2017_16122024.pdf), ICMR–National Institute of Nutrition, Hyderabad. The build reads the [@ifct2017/compositions 2.0.9 transcription](https://www.npmjs.com/package/@ifct2017/compositions/v/2.0.9). See [the adapter licence](IFCT-adapter-LICENSE.txt). The original book includes terms for electronic use in products. Confirm permission before wider distribution.
- Regional dish names and combinations adapted from [Fathi7ma, Kerala Recipes & Meal Pairings](https://huggingface.co/datasets/Fathi7ma/kerala-recipes/tree/5c698bbed0552f3826ef14226b490f78da336509), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The project uses English names, different combinations, portions and nutrition estimates. The pairing dataset does not supply nutrient values.

The meal codes in recipes.csv are B for breakfast, M for lunch or dinner and S for snacks. Each ingredient code is followed by its edible grams. Rice and pulse weights refer to dry foods. Oil, garnishes and spices outside the listed weights are excluded. The recipes assume no added oil. The total serving weight estimates the finished yield including water. Actual cooking methods can change these estimates. These suggestions cannot rule out allergens or cross-contact.

The builder sums energy, protein, available carbohydrate and fat from the listed quantities. It divides IFCT energy in kJ by 4.18. The serving calculator scales these totals to the planned grams. The starting meal shares are 25%, 35%, 10% and 30%. FastAPI adjusts these using [linear programming](../RECOMMENDATIONS.md). Recommendations use the profile's targets and exclusions. The Python planner ranks compatible options by nutrient similarity and portion size, with meal history when available. Optional Gemini choices are validated against those same options.

## Rebuild

Run the following from the repository root using an authorised copy of the pinned transcription.

```sh
python nutrition/build.py ../ifct2017-compositions-2.0.9.tgz
```

The builder checks the archive digest, writes matching mobile and API catalogues, and generates cloud/meal_upgrade.sql. Keep IDs stable for logged meals. Assign a new ID if changing a published dish. The active source is IFCT17-KL2. The API adds missing records on startup and retains older rows for historical logs. To regenerate the [illustrative week](example-week.json), run `PYTHONPATH=. python ../nutrition/example.py` from backend with its dependencies installed.
