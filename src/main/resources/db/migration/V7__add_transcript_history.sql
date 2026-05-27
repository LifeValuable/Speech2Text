-- V7__add_transcript_history.sql
-- Stores transcript edit history for undo/redo persistence across sessions

CREATE TABLE transcript_edit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    version_index INT NOT NULL,
    action_name VARCHAR(255) NOT NULL DEFAULT 'Change',
    state_json TEXT NOT NULL,          -- полный JSON состояния (speakers, paragraphs)
    created_at TIMESTAMP DEFAULT now(),
    UNIQUE (task_id, version_index)
);

CREATE INDEX idx_transcript_edit_history_task ON transcript_edit_history(task_id, version_index);