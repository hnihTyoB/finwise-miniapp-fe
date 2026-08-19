import React, { useState } from "react";
import { Header, Page, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useRunSimulation, useSimulationPresets } from "@/hooks/use-simulations";
import { useI18n } from "@/i18n";
import { Perturbation, RunSimulationInput, SimulationPreset, SimulationResult } from "@/types/simulation";
import { SimulationControls } from "./components/SimulationControls";
import { SimulationPresets } from "./components/SimulationPresets";
import { SimulationResults } from "./components/SimulationResults";
import { SimulationSkeleton } from "./components/SimulationSkeleton";

const SimulationsPage: React.FC = () => {
  const { t } = useI18n();
  const { openSnackbar } = useSnackbar();
  const presetsQuery = useSimulationPresets();
  const runMutation = useRunSimulation();
  const [months, setMonths] = useState(12);
  const [perturbations, setPerturbations] = useState<Perturbation[]>([]);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);

  const handleApplyPreset = (preset: SimulationPreset) => {
    const presetTitleKey = `simulations.presets.${preset.id}.title`;
    const translatedTitle = t(presetTitleKey);
    setPerturbations(preset.perturbations);
    setSimulationResult(null);
    openSnackbar({
      type: "info",
      text: t("simulations.templateApplied", {
        name: translatedTitle === presetTitleKey ? preset.title : translatedTitle,
      }),
    });
  };

  const handleRun = async () => {
    const input: RunSimulationInput = {
      horizonMonths: months,
      perturbations,
    };

    setSimulationResult(null);
    try {
      const response = await runMutation.mutateAsync(input);
      setSimulationResult(response.data);
    } catch {
      openSnackbar({ type: "error", text: t("simulations.runError") });
    }
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t("simulations.pageTitle")} showBackIcon={true} />

      <div className="mx-auto max-w-md space-y-5 p-4">
        {presetsQuery.isLoading && <SimulationSkeleton />}

        {!presetsQuery.isLoading && presetsQuery.isError && (
          <Card className="space-y-3 border border-clay-expense/30 bg-clay-expense-soft p-5 text-center">
            <p className="text-xs font-bold text-clay-expense">{t("simulations.presetsFetchError")}</p>
            <Button
              variant="secondary"
              className="px-4 text-sm"
              onClick={() => void presetsQuery.refetch()}
            >
              {t("common.retry")}
            </Button>
          </Card>
        )}

        {!presetsQuery.isLoading && !presetsQuery.isError && (
          <SimulationPresets
            presets={presetsQuery.data?.data || []}
            onSelect={handleApplyPreset}
          />
        )}

        {!presetsQuery.isLoading && (
          <SimulationControls
            months={months}
            onMonthsChange={setMonths}
            perturbations={perturbations}
            onAddPerturbation={(perturbation) => {
              setPerturbations((current) => [...current, perturbation]);
              setSimulationResult(null);
            }}
            onRemovePerturbation={(index) => {
              setPerturbations((current) => current.filter((_, itemIndex) => itemIndex !== index));
              setSimulationResult(null);
            }}
            onRun={() => void handleRun()}
            isLoading={runMutation.isPending}
          />
        )}

        {simulationResult && <SimulationResults result={simulationResult} />}
      </div>
    </Page>
  );
};

export default SimulationsPage;
