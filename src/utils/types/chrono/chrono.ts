export type DateInput = number | Date;
export type TimeUnit = "ms" | "seconds" | "minutes" | "hours" | "days";

export interface ExpiryOptions {
  minutes?: number;
  hours?: number;
  days?: number;
  weeks?: number;
}

export interface ExpiryDiff {
  diff: number;
  isExpired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}
