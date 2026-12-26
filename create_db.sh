#!/usr/bin/env bash

mkdir -p dist
sqlite3 blue.db <<EOF
CREATE TABLE IF NOT EXISTS followers (
    did TEXT PRIMARY KEY NOT NULL,
    handle TEXT NOT NULL,
    displayName TEXT NULL,
    avatar TEXT NULL,
    updated NUMBER NOT NULL DEFAULT 1,
    created TEXT NOT NULL DEFAULT (DATETIME('now'))
);
CREATE TABLE IF NOT EXISTS sticky (
    uri TEXT PRIMARY KEY NOT NULL,
    created TEXT NOT NULL DEFAULT (DATETIME('now'))
);
CREATE TABLE IF NOT EXISTS follow_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    did TEXT NOT NULL,
    handle TEXT NOT NULL,
    displayName TEXT NULL,
    event TEXT NOT NULL CHECK (event IN ('follow', 'unfollow')),
    created TEXT NOT NULL DEFAULT (DATETIME('now'))
);
CREATE INDEX IF NOT EXISTS follow_history_did ON follow_history (did);
-- Start the history of existing followers from when they were first seen
INSERT INTO follow_history (did, handle, displayName, event, created)
SELECT did, handle, displayName, 'follow', created
FROM followers
WHERE did NOT IN (SELECT did FROM follow_history)
ORDER BY created;
EOF

echo "Database 'blue.db' created successfully."
