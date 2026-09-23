CREATE TABLE IF NOT EXISTS saved_article_tags (
  user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_id varchar NOT NULL,
  tags json NOT NULL DEFAULT '[]'::json,
  PRIMARY KEY (user_id, article_id)
);