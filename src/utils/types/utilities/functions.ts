export type DebouncedFunction = ((...args: unknown[]) => void) & { cancel: () => void };

export interface TaskMeasurement {
  time: number;
  result: unknown;
}
