import React, { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Header, Page, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useExecuteQuery, useParseQuery } from "@/hooks/use-query-engine";
import { TranslationFunction, useI18n } from "@/i18n";
import { ExecuteQueryResult, QueryAST } from "@/types/query";
import { QueryPromptChips } from "./components/QueryPromptChips";
import { QueryResultCard } from "./components/QueryResultCard";
import { QuerySkeleton } from "./components/QuerySkeleton";

const createSchema = (t: TranslationFunction) => z.object({
  query: z.string().trim().min(1, t("query.validation.required")).max(300, t("query.validation.max")),
});

type QueryFormValues = z.infer<ReturnType<typeof createSchema>>;

const QueryPage: React.FC = () => {
  const { t } = useI18n();
  const { openSnackbar } = useSnackbar();
  const parseMutation = useParseQuery();
  const executeMutation = useExecuteQuery();
  const schema = useMemo(() => createSchema(t), [t]);
  const [currentAst, setCurrentAst] = useState<QueryAST | null>(null);
  const [result, setResult] = useState<ExecuteQueryResult | null>(null);
  const {
    handleSubmit,
    register,
    setValue,
    formState: { errors },
  } = useForm<QueryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { query: "" },
  });
  const isLoading = parseMutation.isPending || executeMutation.isPending;

  const runQuery = async (query: string) => {
    setCurrentAst(null);
    setResult(null);
    try {
      const parseResponse = await parseMutation.mutateAsync(query.trim());
      const ast = parseResponse.data.ast;
      setCurrentAst(ast);
      const executeResponse = await executeMutation.mutateAsync({ ast });
      setResult(executeResponse.data);
    } catch {
      openSnackbar({ type: "error", text: t("query.executeError") });
    }
  };

  const selectPrompt = (prompt: string) => {
    setValue("query", prompt, { shouldDirty: true, shouldValidate: true });
    void runQuery(prompt);
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t("query.pageTitle")} showBackIcon={true} />

      <div className="mx-auto max-w-md space-y-5 p-4">
        <Card className="space-y-1 border border-clay-primary/30 bg-clay-surface p-4 shadow-clay-raised">
          <h3 className="font-baloo text-sm font-bold text-clay-primary">{t("query.bannerTitle")}</h3>
          <p className="text-xs font-medium leading-relaxed text-clay-text-muted">
            {t("query.bannerDesc")}
          </p>
        </Card>

        <Card className="p-4 shadow-clay-raised">
          <form className="space-y-3" onSubmit={handleSubmit(({ query }) => runQuery(query))} noValidate>
            <Input
              label={t("query.inputLabel")}
              placeholder={t("query.inputPlaceholder")}
              maxLength={300}
              disabled={isLoading}
              error={errors.query?.message}
              {...register("query")}
            />
            <Button type="submit" variant="primary" fullWidth disabled={isLoading} className="text-sm">
              {isLoading ? t("common.processing") : t("query.runBtn")}
            </Button>
          </form>
        </Card>

        <QueryPromptChips onSelectPrompt={selectPrompt} disabled={isLoading} />

        {isLoading && <QuerySkeleton />}

        {!isLoading && result && (
          <QueryResultCard result={result} ast={currentAst || undefined} />
        )}
      </div>
    </Page>
  );
};

export default QueryPage;
