import React from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SimulationPreset } from "@/types/simulation";
import { useI18n } from "@/i18n";

interface SimulationPresetsProps {
  presets: SimulationPreset[];
  onSelect: (preset: SimulationPreset) => void;
}

export const SimulationPresets: React.FC<SimulationPresetsProps> = ({ presets, onSelect }) => {
  const { t } = useI18n();
  const translatedPresetText = (preset: SimulationPreset, field: "title" | "description") => {
    const key = `simulations.presets.${preset.id}.${field}`;
    const translated = t(key);
    return translated === key ? preset[field] : translated;
  };

  return (
    <div className="space-y-2.5">
      <h3 className="clay-title-h3 text-clay-text text-xs font-baloo">
        {t("simulations.presetTemplates")}
      </h3>
      {presets.length === 0 && (
        <Card className="p-4 text-center text-xs text-clay-text-muted">
          {t("simulations.noPresets")}
        </Card>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        {presets.map((preset) => (
          <Button
            key={preset.id}
            onClick={() => onSelect(preset)}
            variant="secondary"
            className="h-auto min-h-28 flex-col items-stretch justify-between p-3.5 text-left"
          >
            <div>
              <h4 className="line-clamp-2 font-baloo text-xs font-bold text-clay-text">
                {translatedPresetText(preset, "title")}
              </h4>
              <p className="text-[11px] text-clay-text-muted mt-1 line-clamp-2 leading-relaxed">
                {translatedPresetText(preset, "description")}
              </p>
            </div>
            <span className="text-[10px] font-bold text-clay-primary mt-2 flex items-center gap-1">
              {t("simulations.applyTemplate")} &rarr;
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
};
