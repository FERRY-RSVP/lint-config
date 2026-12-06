// The correct specifier: resolved at runtime through the import map. No error.
import { useState } from "@esm.sh/react";

export const value = useState;
