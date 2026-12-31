CREATE TABLE IF NOT EXISTS ebook_downloads (
  book TEXT NOT NULL,
  source TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (book, source, day)
);
