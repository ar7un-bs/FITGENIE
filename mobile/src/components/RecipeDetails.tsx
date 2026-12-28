import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppContext } from "../context/AppContext";
import { recipeById } from "../services/recipeWeek";
import type { BackendPlanMeal } from "../types/health";

export function RecipeDetails({ meal }: { meal: BackendPlanMeal }) {
  const { theme: t } = useAppContext();
  const [open, setOpen] = useState(false);
  const recipe = recipeById.get(meal.food_id);
  if (!recipe) return null;
  return (
    <View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={"Ingredients for " + meal.name}
        onPress={() => setOpen((v) => !v)}
        style={{
          flexDirection: "row",
          gap: 6,
          alignItems: "center",
          minHeight: 40,
        }}
      >
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={15}
          color={t.textPrimary}
        />
        <Text style={{ fontWeight: "700", color: t.textPrimary, fontSize: 13 }}>
          Ingredients
        </Text>
      </TouchableOpacity>
      {open && (
        <View style={{ gap: 8 }}>
          {recipe.ingredients.map((i) => (
            <View key={i.ref}>
              <Text
                style={{ color: t.textPrimary, lineHeight: 18, fontSize: 13 }}
              >
                {Math.round(
                  ((i.grams * meal.amount_g) / recipe.reference_grams) * 10,
                ) / 10}{" "}
                g · {i.name}
              </Text>
              <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                {i.ref}
              </Text>
            </View>
          ))}
          <Text
            style={{ color: t.textSecondary, fontSize: 12, lineHeight: 18 }}
          >
            Ingredient weights are before cooking unless marked cooked. The
            final weight is an estimate. Check labels for allergens and log any
            extras.
          </Text>
        </View>
      )}
    </View>
  );
}
