import { TranslationFunction } from "@/i18n";
import { Category } from "@/types/category";

const SYSTEM_CATEGORY_NAME_KEYS: Readonly<Record<string, string>> = {
  Salary: "category.systemNames.salary",
  Investment: "category.systemNames.investment",
  "Other Income": "category.systemNames.otherIncome",
  "Food & Dining": "category.systemNames.foodDining",
  Groceries: "category.systemNames.groceries",
  Restaurants: "category.systemNames.restaurants",
  Transport: "category.systemNames.transport",
  Shopping: "category.systemNames.shopping",
  "Bills & Utilities": "category.systemNames.billsUtilities",
  Health: "category.systemNames.health",
  Entertainment: "category.systemNames.entertainment",
  Education: "category.systemNames.education",
  "Other Expense": "category.systemNames.otherExpense",
};

export function getCategoryDisplayName(
  category: { isSystem?: boolean; name: string },
  t: TranslationFunction,
): string {
  const isSystemCategory =
    category.isSystem ||
    (category.isSystem === undefined && category.name in SYSTEM_CATEGORY_NAME_KEYS);

  if (!isSystemCategory) return category.name;

  const translationKey = SYSTEM_CATEGORY_NAME_KEYS[category.name];
  return translationKey ? t(translationKey) : category.name;
}

export function normalizeCategorySearch(value: string, locale: string): string {
  return value
    .trim()
    .toLocaleLowerCase(locale)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}
