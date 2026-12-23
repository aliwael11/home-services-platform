# Backups

How the staging database is backed up and restored. The reasons are in [ADR-0010](../adr/0010-database-backups.md).

**Every day at about 04:23 in Riyadh**, the [Database backup](https://github.com/aliwael11/home-services-platform/actions/workflows/backup.yml) workflow:
1. dumps the database with a read-only user;
2. restores the dump into a throwaway database and compares the number of rows in every table;
3. encrypts the dump and keeps it for 30 days.

Login codes, sessions and notification addresses are left out. After a restore everybody logs in again.

If a run fails, GitHub emails the person who last changed the schedule. The log never shows names, numbers or the database's address, because anyone can read it.

## Setup (once, by the Product Owner)

Needs Docker, OpenSSL 3 (`brew install openssl`) and the GitHub CLI, logged in.

**1. The key.** Run this in the project folder, and choose a passphrase of 12 characters or more:

```bash
scripts/backup/make-key.sh
```

It makes two files:
- `altamayoz-backup-key.pem` in your home folder: the **private key**. Keep a second copy somewhere else, and the passphrase in your password manager. **Without both, no backup can be opened.** Never commit or send it.
- `scripts/backup/backup-cert.pem`: the public certificate. It goes into the repository. It can only lock backups.

**2. The read-only database user.** In Neon, open **SQL Editor**, choose a long password made of letters and numbers only, and run:

```sql
CREATE ROLE backup_reader LOGIN PASSWORD 'your-long-password';
GRANT USAGE ON SCHEMA public TO backup_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO backup_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO backup_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO backup_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO backup_reader;
```

Run it as the user that applies the migrations (Neon's default one). The last two lines cover tables that come later.

**3. The secret.** In Neon, press **Connect** and copy the connection string. Then run this, and paste the string and the password of `backup_reader` when it asks:

```bash
scripts/backup/set-secret.sh
```

It puts the read-only user in the address, checks that it can read every table and change none, and saves it in GitHub's secrets as `BACKUP_DATABASE_URL`.

**4. Try it.** Actions → **Database backup** → **Run workflow**. Then restore that backup once, as below.

## Restore

1. Open the run in [Actions](https://github.com/aliwael11/home-services-platform/actions/workflows/backup.yml), download `altamayoz-staging-backup`, and unzip it.
2. Open it on your computer. It asks for the passphrase:

```bash
scripts/backup/restore.sh ~/Downloads/altamayoz-staging-backup/altamayoz-staging-YYYY-MM-DD.cms
```

This makes a local database and prints how many customers and orders it has. The real database is not touched.

3. To bring the data back for real, make a **new, empty** Neon database, put its address in `NEW_DATABASE_URL`, and copy:

```bash
docker exec -e NEW_DATABASE_URL altamayoz-restored sh -c 'pg_dump -U postgres --schema=public --clean --if-exists --no-owner --no-privileges postgres | psql "$NEW_DATABASE_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction'
```

4. **Delete again the accounts deleted since the backup**, before anyone uses the new database. If the old database can still be read, this lists them:

```sql
SELECT id, deleted_at FROM users WHERE deleted_at > '<time of the backup>';
```

If it can't, the API's log has a line `Customer account deleted` with the ID of each one, for as long as the host keeps logs. Production needs a safer record of deletions than that ([going-live checklist](going-live.md)).

5. Change `DATABASE_URL` in Render to the new address. The API applies any newer migrations when it starts. Give the new database its `backup_reader` too, and update the GitHub secret.
6. Remove the local copy: `docker rm -fv altamayoz-restored`.

## Limits
- Up to a day of data can be lost.
- GitHub can start a scheduled run late, or skip one when it is busy.
- In a public repository, GitHub **stops the schedule after 60 days without activity**. Turn it on again from the workflow's page.
- Changing the key doesn't change old backups: they still need the old one.
