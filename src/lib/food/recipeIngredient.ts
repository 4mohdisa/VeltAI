// A new recipe's ingredient (src/app/food/new-recipe.tsx): a per 100 g search hit scaled to the
// grams typed for it. Calories are whole numbers; fibre, protein, carbs and fat keep their decimals.
import type { RecipeIngredient } from '@/lib/api';
import type { FoodResult } from '@/lib/mock/data';

/** Scale a per-100g search hit to a fixed gram quantity: calories, plus fibre,
 *  protein, carbs and fat, each per 100 g by grams. */
export function ingredientFrom(food: FoodResult, grams: number): RecipeIngredient {
  const scale = (per100?: number | null) => ((per100 ?? 0) * grams) / 100;
  return {
    food_name: food.name,
    quantity_g: grams,
    calories: Math.round(scale(food.kcalPer100)),
    protein: scale(food.protein),
    carbs: scale(food.carbs),
    fat: scale(food.fat),
    fibre: scale(food.fibre),
  };
}
