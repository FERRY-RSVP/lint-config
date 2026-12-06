// A bare "react" import — the mistake the import-map boundary catches. It must
// be "@esm.sh/react". useState is re-exported so this is not also an
// unused-import error; the only error should be no-restricted-imports.
import { useState } from "react";

export const value = useState;
