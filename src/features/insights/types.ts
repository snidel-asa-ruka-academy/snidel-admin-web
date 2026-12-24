export type FitSkewType = "RUNS_SMALL" | "RUNS_LARGE" | "TRUE_TO_SIZE" | "WATCH";

export interface FitAlertItem {
  productId: number;
  productName: string;
  productSlug: string;
  totalReviews: number;
  runsSmallCount: number;
  trueToSizeCount: number;
  runsLargeCount: number;
  skewType: FitSkewType;
  skewPct: number;
  recommendation: string;
  isStrongAlert?: boolean;
}

export interface RestockPriorityItem {
  productId: number;
  productName: string;
  productSlug: string;
  waitingRestockCount: number;
  wishlistCount: number;
  totalStock: number;
  demandScore: number;
}

export interface MerchandisingInsights {
  fitAlerts: FitAlertItem[];
  restockPriority: RestockPriorityItem[];
}
