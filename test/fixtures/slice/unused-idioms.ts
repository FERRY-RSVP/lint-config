export function omitAndCatch(obj: Record<string, unknown>) {
  // `secret` is unused but extracted only to omit it from `rest`.
  const { secret, ...rest } = obj;
  try {
    return rest;
  } catch (_error) {
    // intentionally-unused caught error, underscore-prefixed
    return {};
  }
}
