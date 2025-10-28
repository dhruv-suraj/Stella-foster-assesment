-- Add deleted_at column to call_logs table
ALTER TABLE call_logs
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- Create index on call_logs.deleted_at if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_calllogs_deleted_at ON call_logs(deleted_at);

-- Verify the column was added
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_name = 'call_logs'
AND column_name = 'deleted_at'
ORDER BY ordinal_position;
