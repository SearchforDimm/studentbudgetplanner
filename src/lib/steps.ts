export const STEPS = ['saldo', 'uang-masuk', 'kebutuhan', 'akademik'] as const
export type Step = (typeof STEPS)[number]
