/** The name of the database rule that an error broke, if any. */
export const constraintOf = (error: unknown) =>
  error instanceof Error && "constraint" in error ? error.constraint : undefined;
