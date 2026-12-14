// pino-roll ships no types. Only the options used in logging/logger.ts are declared (ADR-0011).
declare module 'pino-roll' {
  import type { DestinationStream } from 'pino';

  interface PinoRollOptions {
    file: string;
    frequency?: 'daily' | 'hourly' | number;
    dateFormat?: string;
    limit?: { count?: number; removeOtherLogFiles?: boolean };
    mkdir?: boolean;
    /** Passed to SonicBoom. */
    sync?: boolean;
  }

  export default function roll(options: PinoRollOptions): Promise<DestinationStream>;
}
