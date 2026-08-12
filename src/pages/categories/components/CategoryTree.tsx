import React, { useEffect, useState } from "react";
import { CategoryArtwork } from "@/components/shared/CategoryArtwork";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ChevronDownIcon, ChevronRightIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { getCategoryDisplayName } from "@/lib/category-format";
import { Category, CategoryTreeNode } from "@/types/category";

interface CategoryTreeProps {
  nodes: CategoryTreeNode[];
  expandAll: boolean;
  onEdit: (category: Category) => void;
  onArchive: (category: Category) => void;
  onRestore: (category: Category) => void;
}

interface CategoryNodeProps extends Omit<CategoryTreeProps, "nodes"> {
  node: CategoryTreeNode;
  depth: number;
}

const CategoryNode: React.FC<CategoryNodeProps> = ({
  node,
  depth,
  expandAll,
  onArchive,
  onEdit,
  onRestore,
}) => {
  const { t } = useI18n();
  const hasChildren = node.children.length > 0;
  const displayName = getCategoryDisplayName(node, t);
  const [isExpanded, setIsExpanded] = useState(depth === 0);

  useEffect(() => {
    if (expandAll) setIsExpanded(true);
  }, [expandAll]);

  return (
    <li className={depth > 0 ? "ml-4 border-l-2 border-clay-border/55 pl-3" : ""}>
      <Card className={`!rounded-clay p-4 ${node.isArchived ? "bg-clay-text-muted/10" : ""}`}>
        <div className="flex items-start gap-3">
          <button
            type="button"
            disabled={!hasChildren}
            aria-label={isExpanded ? t("category.collapse") : t("category.expand")}
            aria-expanded={hasChildren ? isExpanded : undefined}
            onClick={() => setIsExpanded((current) => !current)}
            className={`mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out ${hasChildren ? "bg-clay-bg shadow-clay-pressed hover:text-clay-primary" : "opacity-0"}`}
          >
            {isExpanded ? <ChevronDownIcon size={15} /> : <ChevronRightIcon size={15} />}
          </button>

          <CategoryArtwork icon={node.icon} color={node.color} archived={node.isArchived} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-baloo text-base font-bold text-clay-text">{displayName}</h3>
              <Badge type={node.type === "INCOME" ? "income" : "expense"}>
                {t(`category.type.${node.type.toLocaleLowerCase()}`)}
              </Badge>
              <Badge type={node.isSystem ? "info" : "primary"}>
                {node.isSystem ? t("category.system") : t("category.personal")}
              </Badge>
              {node.isArchived && <Badge type="warning">{t("common.archived")}</Badge>}
            </div>
            <p className="clay-caption mt-1">
              {hasChildren
                ? t("category.childCount", { count: node.children.length })
                : depth > 0
                  ? t("category.childCategory")
                  : t("category.rootCategory")}
            </p>
          </div>
        </div>

        {!node.isSystem && (
          <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-clay-text-muted/10 pt-3">
            {!node.isArchived && (
              <>
                <Button variant="ghost" className="px-3 py-1 text-sm" onClick={() => onEdit(node)}>
                  {t("common.edit")}
                </Button>
                <Button variant="ghost" className="px-3 py-1 text-sm text-clay-expense" onClick={() => onArchive(node)}>
                  {t("category.archive")}
                </Button>
              </>
            )}
            {node.isArchived && (
              <Button variant="secondary" className="px-3 py-1 text-sm" onClick={() => onRestore(node)}>
                {t("category.restore")}
              </Button>
            )}
          </div>
        )}
      </Card>

      {hasChildren && isExpanded && (
        <ul className="mt-3 flex flex-col gap-3">
          {node.children.map((child) => (
            <CategoryNode
              key={child.id}
              node={child}
              depth={depth + 1}
              expandAll={expandAll}
              onEdit={onEdit}
              onArchive={onArchive}
              onRestore={onRestore}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

export const CategoryTree: React.FC<CategoryTreeProps> = ({ nodes, ...props }) => (
  <ul className="flex flex-col gap-4">
    {nodes.map((node) => <CategoryNode key={node.id} node={node} depth={0} {...props} />)}
  </ul>
);
