// Import modules
import { Core } from "./modules/core";
import { Utilities } from "./modules/utilities";
import { Storage } from "./modules/storage";
import { Chrono } from "./modules/chrono/chrono";

export { $ } from "./modules/core";
export type { SelectorInput, CreationAttributes } from "./modules/core";

// Named exports
export { Core, Utilities, Storage, Chrono };

// Default export (optional)
// export const QuokkaJS = {
//   Core,
//   $,
//   Storage,
//   Utilities,
//   Chrono,
// };
