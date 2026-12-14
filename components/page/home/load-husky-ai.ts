export type HuskyAiComponent = (typeof import('@/components/core/husky/husky-ai'))['default'];

/**
 * LAB-3589: the Husky chat (with its syntax highlighter) is a separate chunk. `/` fetches it only for a shared answer
 * (`?showmodal=husky&discoverid=<slug>`), so other visits to `/` load none of it.
 */
export const loadHuskyAi = (): Promise<HuskyAiComponent> =>
  import('@/components/core/husky/husky-ai').then((m) => m.default);
