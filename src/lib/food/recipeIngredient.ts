// A new recipe's ingredient (src/app/food/new-recipe.tsx): a per 100 g search hit scaled to the
// grams typed for it, and back. Calories are whole numbers; fibre, protein, carbs and fat keep their decimals.
// The barcode sheet (src/app/food/detail.tsx) seeds a product's first serving the same way.
import type { RecipeIngredient } from '@/lib/api';
import { basisOf } from '@/lib/food/detailSubject';
import type { FoodResult } from '@/lib/mock/data';

/** The per 100 g food an ingredient is edited from, through basisOf. An ingredient always has a
 *  weight above 0 (the quantity step refuses anything else); one without reads as all zeros. */
export function ingredientFood(ing: RecipeIngredient): FoodResult {
  const basis = basisOf({ quantityG: ing.quantity_g, calories: ing.calories, protein: ing.protein, carbs: ing.carbs, fat: ing.fat, fibre: ing.fibre });
  return {
    name: ing.food_name,
    kcalPer100: basis?.calories ?? 0,
    protein: basis?.protein ?? 0,
    carbs: basis?.carbs ?? 0,
    fat: basis?.fat ?? 0,
    fibre: basis?.fibre ?? 0,
  };
}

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
