export type PerturbationType =
  | 'RECURRING_EXPENSE'
  | 'RECURRING_INCOME'
  | 'ONE_OFF_EXPENSE'
  | 'ONE_OFF_INCOME'
  | 'CATEGORY_ADJUSTMENT';

export type GoalImpactStatus = 'ON_TRACK' | 'ACCELERATED' | 'DELAYED' | 'UNACHIEVABLE';

export type SimulationRiskAssessment = 'LOW_IMPACT' | 'MODERATE_IMPACT' | 'HIGH_DEFICIT_RISK';

export interface Perturbation {
  type: PerturbationType;
  name: string;
  amount?: string;
  percentageDelta?: number;
  categoryId?: string;
  startMonth?: number;
  durationMonths?: number;
  targetMonth?: number;
}

export interface RunSimulationInput {
  currency?: string;
  horizonMonths?: number;
  perturbations: Perturbation[];
}

export interface MonthlyComparisonPoint {
  monthIndex: number;
  monthDate: string;
  baselineBalance: string;
  simulatedBalance: string;
  monthlyDelta: string;
  baselineNetFlow: string;
  simulatedNetFlow: string;
}

export interface GoalImpact {
  goalId: string;
  goalName: string;
  targetAmount: string;
  currentSaved: string;
  targetDate: string;
  baselineEstimatedMonth: string | null;
  simulatedEstimatedMonth: string | null;
  delayMonths: number | null;
  status: GoalImpactStatus;
}

export interface SimulationSummary {
  baselineEndBalance: string;
  simulatedEndBalance: string;
  netDelta: string;
  minimumSimulatedBalance: string;
  minimumBalanceMonth: number;
  isDeficitProjected: boolean;
  riskAssessment: SimulationRiskAssessment;
}

export interface SimulationResult {
  currency: string;
  horizonMonths: number;
  startingBalance: string;
  summary: SimulationSummary;
  monthlyComparison: MonthlyComparisonPoint[];
  goalImpacts: GoalImpact[];
}

export interface SimulationPreset {
  id: string;
  title: string;
  description: string;
  perturbations: Perturbation[];
}

export interface SimulationResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
