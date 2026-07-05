// Guard rails for destructive / bulk MCP operations.
//
// The X Harness tools are single-target today, but the destructive ones
// (send_dm, create_post/thread, follow/unfollow, delete_*) have real,
// irreversible side effects. A hard per-call ceiling ensures a malformed or
// runaway request cannot fan out into a mass action (DM-blasting, bulk posting)
// even if a caller passes an array of targets.

// Max targets a single destructive tool call may act on. Overridable via env.
export const MAX_BULK = Math.max(1, Number(process.env.X_HARNESS_MAX_BULK) || 50);

/**
 * Throw if `value` is an array longer than MAX_BULK. Single (non-array) values
 * always pass — this only caps fan-out, it does not change single-target calls.
 *
 * @param label human-readable operation name for the error message
 * @param value the argument to check (an array of targets, or a single value)
 */
export function assertBulkLimit(label: string, value: unknown): void {
  if (Array.isArray(value) && value.length > MAX_BULK) {
    throw new Error(
      `Refusing ${label}: ${value.length} targets exceeds the per-call limit of ${MAX_BULK}.`,
    );
  }
}
