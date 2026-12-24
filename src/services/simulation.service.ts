import { apiClient } from "@/lib/api-client";
import {
  RunSimulationInput,
  SimulationPreset,
  SimulationResponse,
  SimulationResult,
} from "@/types/simulation";

function ensureSuccess<T>(response: SimulationResponse<T>): SimulationResponse<T> {
  if (response.success === false) {
    throw new Error(response.message || "Simulation request failed");
  }
  return response;
}

export const simulationService = {
  async runSimulation(input: RunSimulationInput): Promise<SimulationResponse<SimulationResult>> {
    const response = await apiClient.post<SimulationResponse<SimulationResult>>(
      "/forecast/simulations/run",
      input,
    );
    return ensureSuccess(response.data);
  },

  async getPresets(): Promise<SimulationResponse<SimulationPreset[]>> {
    const response = await apiClient.get<SimulationResponse<SimulationPreset[]>>(
      "/forecast/simulations/presets",
    );
    return ensureSuccess(response.data);
  },
};
