# How FitGenie builds a plan

The signed-in app uses FastAPI. Quick Demo uses sample targets and a local menu. The alternative direct SQL setup has its own planner. Neither runs these Python models.

## What changes for users

- Saving a profile creates a new week. Opening Diet upgrades a week that predates portion optimisation and keeps its workout schedule. Recipe IDs and logs stay intact.
- In Diet, open **Why these meals?** to see the selection rationale and daily targets. The day card flags macro differences over 10% of the target. This display threshold is a design choice.
- In profile setup, enable **Regular heat exposure** for frequent work or training in hot conditions. This is a manual setting. No location or weather service is used.
- In **Water & Sleep**, log three nights in two weeks to see a forecast. The displayed bedtime uses the current target and saved wake time. Saved plans retain their generation-time estimates.
- The optional **Gemini suggestions** switch controls plan selection separately from photo and video analysis. The app still works without a Gemini key.

## Meal ranking and portions

The server first filters the 60 Kerala recipes by diet, exclusions, meal slot and feasible serving size. A cosine similarity score compares the energy contribution of protein, carbohydrate and fat against the target distribution. After four different days of confirmed food logs in 28 days, the planner also compares ingredient tags to the user's history. The ranker encourages variety and accounts for goal and optional model suggestions.

For each day, SciPy HiGHS solves a linear program for the four selected recipe portions. It minimises the sum of absolute deviations in protein, carbohydrate and fat divided by their respective targets. Energy stays at the day's target before rounding to grams. Portion multipliers stay within 0.4 to 2.2 reference servings and within 20% of their starting sizes. The starting energy shares are 25%, 35%, 10% and 30%. These also provide fallback portions if the solver cannot find a solution. Portion optimisation cannot guarantee every nutrient target or choose ingredients outside the catalogue.

The existing energy formula remains in place. The following numbers are app defaults for planning, not validated individual prescriptions.

| Input | Calculation |
| --- | --- |
| Protein | Start at 1.6 g/kg for muscle gain, 1.3 for fat loss, otherwise 1.2 for active or very active profiles and 1.0 for others. Bound to 10–25% of calories. |
| Fat and carbohydrate | Allocate 25% of calories to fat for active or very active profiles, otherwise 30%. Carbohydrate receives the remaining energy. Round grams for display. |
| Water | Start at 32 ml/kg. Add 0, 100, 200, 300 or 400 ml as activity rises from sedentary to very active. Add 200 ml for regular heat exposure. Round to 50 ml and bound to 1.5–3.5 L. This is a tracking estimate, not a limit or fluid replacement protocol. |
| Sleep forecast | Use the latest entry per local date. Ignore missing days. Use up to seven nights from the past 14 days with weights increasing from 1 for the oldest to N for the newest. A forecast requires three nights. |
| Sleep goal | Start at 8 hours for ages 18–64 and 7.5 hours for ages 65 and over. A longer recent pattern can raise this in half-hour steps up to 9 and 8 hours respectively. Short nights do not reduce the goal. This predicts logged behaviour, not biological sleep requirements. |

Tracking-only accounts receive no automated weekly plan. People with medical conditions, significant allergies or restrictions on diet, fluids or exercise should use general tracking and discuss individual needs with a qualified professional.

## Workouts and explanations

Logistic regression estimates exercise completion from at least eight observations over four distinct logged sessions in 28 days, with both completion and skip examples. Equipment and level filters apply before ranking. Gemini may influence the ranking but cannot override those filters or set intensity.

With permission and a configured server key, Gemini can rank catalogue choices and select structured reasons. The backend validates IDs, sleep-tip codes and explanation codes. It uses fixed wording for the selected reasons and suppresses unsupported history claims. No raw sleep logs or location are sent. Failure or missing consent uses local recommendations and explanations. No new shared training dataset is required.

## Evidence and limits

[Health Canada reference tables](https://www.canada.ca/content/dam/hc-sc/migration/hc-sc/fn-an/alt_formats/hpfb-dgpsa/pdf/nutrition/dri_tables-eng.pdf) cover macronutrient ranges. [NIH sports nutrition](https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/) discusses protein for athletes. [CDC water guidance](https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/index.html) identifies activity and hot climates as factors. [CDC sleep guidance](https://www.cdc.gov/sleep/about/index.html) gives age-specific recommendations. Those sources do not validate FitGenie's particular coefficients, forecasts or recipe yields. See [catalogue limitations](nutrition/README.md).

## Release verification

Install the updated backend requirements and deploy FastAPI first. No new database columns are required. Run the backend tests against an isolated test database. Run the mobile type check, API tests and Android export. Test with a signed-in adult profile, with a tracking-only profile and with Gemini disabled. Verify that a compatible week is reused and a corrected sleep entry counts once. A native Android build is required when upgrading from the earlier app without expo-video.
