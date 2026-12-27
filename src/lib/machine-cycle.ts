export const MACHINE_CYCLE = {
  washMinutes: 60,
  unloadMinutes: 10,
} as const;

export const MACHINE_BLOCK_MINUTES =
  MACHINE_CYCLE.washMinutes + MACHINE_CYCLE.unloadMinutes;
