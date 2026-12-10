import type { Core as SourceCore } from "@modules/core";
import type { Core as BuiltCore } from "../../dist/main";

export function checkCoreCompatibility(source: SourceCore, built: BuiltCore): void {
  const fromSource: BuiltCore = source;
  const fromBuilt: SourceCore = built;
  void [fromSource, fromBuilt];
}
