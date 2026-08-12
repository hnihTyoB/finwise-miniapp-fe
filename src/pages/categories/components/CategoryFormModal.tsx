import React, { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { TranslationFunction, useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { Category, CategoryInput, CategoryTreeNode, TransactionType } from "@/types/category";

const CATEGORY_COLORS = [
  "#16A34A", "#0D9488", "#3B82F6", "#6366F1", "#A855F7", "#EC4899", "#EF4444", "#F97316", "#EAB308", "#64748B",
];

const CATEGORY_ICONS = [
  "briefcase", "trending-up", "utensils", "shopping-basket", "car", "shopping-bag", "receipt", "heart-pulse", "gamepad-2", "graduation-cap", "home", "gift", "circle-plus",
];

const createCategorySchema = (t: TranslationFunction) => z.object({
  name: z.string().trim().min(1, t("validation.categoryNameRequired")).max(100, t("validation.categoryNameMax")),
  type: z.enum(["INCOME", "EXPENSE"]),
  parentId: z.string(),
  icon: z.string().trim().min(1).max(100),
  color: z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, t("validation.colorInvalid")),
});

type CategoryFormValues = z.infer<ReturnType<typeof createCategorySchema>>;

interface CategoryFormModalProps {
  isOpen: boolean;
  category?: Category;
  categoryTree: CategoryTreeNode[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CategoryInput) => void;
}

interface FlatCategoryOption {
  category: CategoryTreeNode;
  depth: number;
}

function flattenTree(nodes: CategoryTreeNode[], depth = 0): FlatCategoryOption[] {
  return nodes.flatMap((node) => [
    { category: node, depth },
    ...flattenTree(node.children, depth + 1),
  ]);
}

function collectDescendantIds(nodes: CategoryTreeNode[], categoryId: string): Set<string> {
  const descendants = new Set<string>();
  const visit = (node: CategoryTreeNode, isDescendant: boolean) => {
    const childOfTarget = isDescendant || node.parentId === categoryId;
    if (childOfTarget) descendants.add(node.id);
    node.children.forEach((child) => visit(child, childOfTarget));
  };
  nodes.forEach((node) => visit(node, false));
  return descendants;
}

function getDefaultValues(category?: Category): CategoryFormValues {
  return {
    name: category?.name || "",
    type: category?.type || "EXPENSE",
    parentId: category?.parentId || "",
    icon: category?.icon || "circle-plus",
    color: category?.color || "#8B7CF6",
  };
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  category,
  categoryTree,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const { t } = useI18n();
  const schema = useMemo(() => createCategorySchema(t), [t]);
  const formId = category ? `edit-category-${category.id}` : "create-category";
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getDefaultValues(category),
  });

  useEffect(() => {
    if (isOpen) reset(getDefaultValues(category));
  }, [category, isOpen, reset]);

  const selectedType = watch("type") as TransactionType;
  const selectedParent = watch("parentId");
  const selectedIcon = watch("icon");
  const selectedColor = watch("color");
  const descendants = useMemo(
    () => category ? collectDescendantIds(categoryTree, category.id) : new Set<string>(),
    [category, categoryTree],
  );
  const parentOptions = useMemo(() => [
    { value: "", label: t("category.form.noParent") },
    ...flattenTree(categoryTree)
      .filter(({ category: option }) => (
        option.type === selectedType
        && !option.isArchived
        && option.id !== category?.id
        && !descendants.has(option.id)
      ))
      .map(({ category: option, depth }) => ({
        value: option.id,
        label: `${"— ".repeat(Math.min(depth, 3))}${getCategoryDisplayName(option, t)}${option.isSystem ? ` · ${t("category.system")}` : ""}`,
      })),
  ], [category?.id, categoryTree, descendants, selectedType, t]);

  useEffect(() => {
    if (selectedParent && !parentOptions.some((option) => option.value === selectedParent)) {
      setValue("parentId", "");
    }
  }, [parentOptions, selectedParent, setValue]);

  const submitForm = (values: CategoryFormValues) => {
    onSubmit({
      name: values.name.trim(),
      type: values.type,
      parentId: values.parentId || null,
      icon: values.icon,
      color: values.color,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={category ? t("category.form.editTitle") : t("category.form.createTitle")}
      footer={(
        <>
          <Button type="button" variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : category ? t("category.form.saveChanges") : t("category.create")}
          </Button>
        </>
      )}
    >
      <form id={formId} className="flex flex-col gap-4" onSubmit={handleSubmit(submitForm)}>
        <div className="flex items-center gap-3 rounded-clay bg-clay-bg p-3 shadow-clay-pressed">
          <CategoryArtwork icon={selectedIcon} color={selectedColor} />
          <div>
            <p className="font-baloo font-bold text-clay-text">{t("category.form.preview")}</p>
            <p className="clay-caption">{t("category.form.previewHint")}</p>
          </div>
        </div>

        <Input
          label={t("category.form.name")}
          placeholder={t("category.form.namePlaceholder")}
          error={errors.name?.message}
          disabled={isSubmitting}
          {...register("name")}
        />

        <Select
          label={t("category.form.type")}
          options={[
            { value: "EXPENSE", label: t("category.type.expense") },
            { value: "INCOME", label: t("category.type.income") },
          ]}
          error={errors.type?.message}
          disabled={isSubmitting}
          {...register("type")}
        />

        <Select
          label={t("category.form.parent")}
          options={parentOptions}
          error={errors.parentId?.message}
          disabled={isSubmitting}
          {...register("parentId")}
        />
        <p className="clay-caption -mt-2 px-1">{t("category.form.parentHint")}</p>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("category.form.icon")}</legend>
          <div className="grid grid-cols-5 gap-2">
            {CATEGORY_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                aria-label={t(`category.icons.${icon}`)}
                aria-pressed={selectedIcon === icon}
                disabled={isSubmitting}
                className={`flex justify-center rounded-clay-sm p-1.5 transition-all duration-200 ease-in-out ${selectedIcon === icon ? "bg-clay-primary/20 shadow-clay-pressed" : "bg-clay-bg shadow-clay-raised"}`}
                onClick={() => setValue("icon", icon, { shouldValidate: true })}
              >
                <CategoryArtwork icon={icon} color={selectedColor} size="sm" />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("category.form.color")}</legend>
          <div className="flex flex-wrap gap-3 px-1">
            {CATEGORY_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={t("category.form.chooseColor", { color })}
                aria-pressed={selectedColor === color}
                disabled={isSubmitting}
                className={`h-9 w-9 rounded-full border-2 transition-all duration-200 ease-in-out ${selectedColor === color ? "scale-110 border-clay-text shadow-clay-raised" : "border-clay-highlight/70"}`}
                style={{ backgroundColor: color }}
                onClick={() => setValue("color", color, { shouldValidate: true })}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
};
