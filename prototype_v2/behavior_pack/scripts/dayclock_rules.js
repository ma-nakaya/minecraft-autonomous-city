// Sky time is separate from simulation/action clocks. 20 server ticks per pulse.
export const CLOCK_KEY="lanternmap:dayclock.v1",PULSE_TICKS=20;
export function skyAdvance(absolute){if(!Number.isSafeInteger(absolute)||absolute<0)return null;const tod=absolute%24000;return absolute+(tod>=12000&&tod<22500?15:7)}
export function clockPhase(tod){return tod<4000?"朝":tod<10500?"昼":tod<12000?"夕方":tod<22500?"夜":"明け方"}
