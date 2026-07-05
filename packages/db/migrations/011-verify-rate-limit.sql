-- Abuse-prevention counter for the public engagement-gate verify endpoint.
-- The verify endpoint is intentionally unauthenticated (LP visitors call it),
-- but knowing a gate_id lets anyone trigger createDelivery side effects. This
-- table tracks attempts per (gate_id, key) inside a fixed time window so the
-- endpoint can reject excessive attempts. Rows are keyed by window so they can
-- be pruned/overwritten cheaply.
CREATE TABLE IF NOT EXISTS verify_rate_limit (
  gate_id TEXT NOT NULL,
  rl_key TEXT NOT NULL,          -- caller identity: ip:<addr> or user:<x_user_id>
  window_start INTEGER NOT NULL, -- unix epoch seconds, floored to window size
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (gate_id, rl_key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_verify_rate_limit_window
  ON verify_rate_limit (window_start);
