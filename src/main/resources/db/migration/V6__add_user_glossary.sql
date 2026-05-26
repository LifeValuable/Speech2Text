CREATE TABLE IF NOT EXISTS user_glossary_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wrong_word VARCHAR(512) NOT NULL,
    correct_word VARCHAR(512) NOT NULL,
    UNIQUE (user_id, wrong_word)
);

CREATE TABLE IF NOT EXISTS user_filler_words (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word VARCHAR(512) NOT NULL,
    UNIQUE (user_id, word)
);
