import { DatabaseSync } from 'node:sqlite'

interface HistoryRow {
    did: string
    handle: string
    displayName: string | null
    event: 'follow' | 'unfollow'
    created: string
}

/** Accepts x.bsky.social, @x.bsky.social, x@bsky.social, a bsky.app profile URL or a DID. */
function toActor(input: string): string {
    const actor = input.trim().replace(/^https?:\/\/bsky\.app\/profile\//, '').replace(/[/?#].*$/, '').replace(/^@/, '')
    return actor.startsWith('did:') ? actor : actor.replace('@', '.').toLowerCase()
}

/** The follow and unfollow events of an account, oldest first, one line each. */
export function followHistory(input: string, dbPath: string = 'blue.db'): string[] {
    const actor = toActor(input)
    const db = new DatabaseSync(dbPath, { readOnly: true })
    try {
        // Events are matched by DID, so they are found under any handle the account was seen with
        const rows = db.prepare(
            `SELECT did, handle, displayName, event, created
             FROM follow_history
             WHERE did IN (
                SELECT did FROM follow_history WHERE did = :actor OR LOWER(handle) = :actor
                UNION
                SELECT did FROM followers WHERE did = :actor OR LOWER(handle) = :actor
             )
             ORDER BY did, id`
        ).all({ actor }) as unknown as HistoryRow[]
        if (rows.length === 0) {
            return [`No follow history for ${actor}`]
        }
        return rows.map(row => {
            const name = row.displayName ? `${row.displayName} - ` : ''
            const event = row.event === 'follow' ? 'followed  ' : 'unfollowed'
            return `${row.created} UTC  ${event}  ${name}https://bsky.app/profile/${row.handle}`
        })
    } finally {
        db.close()
    }
}
