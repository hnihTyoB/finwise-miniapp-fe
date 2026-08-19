import { useMutation, useQuery } from "@tanstack/react-query";
import { simulationService } from "@/services/simulation.service";
import { RunSimulationInput } from "@/types/simulation";

export const SIMULATION_QUERY_KEYS = {
  all: ["simulations"] as const,
  presets: ["simulations", "presets"] as const,
};

export function useSimulationPresets() {
  return useQuery({
    queryKey: SIMULATION_QUERY_KEYS.presets,
    queryFn: () => simulationService.getPresets(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useRunSimulation() {
  return useMutation({
    mutationFn: (input: RunSimulationInput) => simulationService.runSimulation(input),
  });
}
