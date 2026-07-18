-- Run this in your Supabase SQL Editor to instantly enable Realtime
-- for the group deals progress bars without needing the Dashboard UI!

BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;

ALTER PUBLICATION supabase_realtime ADD TABLE deal_participants;
