import type { Enums } from '@/types/database.types';

export type AccountTier = Enums<'account_tier'>;

export const ACTIVE_PLAN_LIMIT: Record<AccountTier, number> = {
  free: 2,
  pro: 50,
};

export type ProBillingCycle = 'annual' | 'monthly';

export const PRO_OFFERS: { cycle: ProBillingCycle; packageId: string }[] = [
  { cycle: 'annual', packageId: 'nascente_pro_annual' },
  { cycle: 'monthly', packageId: 'nascente_pro_monthly' },
];

export const DEFAULT_PRO_OFFER: ProBillingCycle = 'annual';

export class PlanLimitError extends Error {
  readonly limit: number;
  constructor(limit: number) {
    super('PLAN_LIMIT_REACHED');
    this.name = 'PlanLimitError';
    this.limit = limit;
  }
}

export function isPlanLimitError(error: unknown): error is PlanLimitError {
  return error instanceof PlanLimitError;
}
