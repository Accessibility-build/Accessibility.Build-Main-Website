-- The daily check of a monitored page, which costs credits like any other tool. Its own entry keeps
-- it apart from runs of the URL Auditor. Additive; apply explicitly like 0024, and before deploying
-- the code: without it a daily check cannot be charged, so it fails and is tried again an hour later.
ALTER TYPE "tool_type" ADD VALUE IF NOT EXISTS 'page_monitor_check';
