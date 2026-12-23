#!/usr/bin/env bash
# Makes the pair of keys for the database backups (ADR-0010). Run it once, on your own computer.
#   - The private key goes to your home folder, locked with a passphrase you choose.
#   - The public certificate goes to the repository: it can only lock backups, not open them.
set -euo pipefail

key=${1:-$HOME/altamayoz-backup-key.pem}
cert="$(cd "$(dirname "$0")" && pwd)/backup-cert.pem"
for f in "$key" "$cert"; do
  [[ ! -e $f ]] || { echo "$f already exists. A new key cannot open old backups, so nothing was changed." >&2; exit 1; }
done

openssl version | grep -q '^OpenSSL [3-9]' || { echo "This needs OpenSSL 3 (brew install openssl)" >&2; exit 1; }

echo "Choose a passphrase of 12 characters or more. Nothing shows while you type."
umask 077
trap 'rm -f "$key.new" "$cert.new"' EXIT
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -aes-256-cbc -quiet -out "$key.new"
echo "Type the same passphrase once more, to make the public certificate."
openssl req -x509 -sha256 -days 3650 -subj "/CN=AL TAMAYOZ backups" -key "$key.new" -out "$cert.new"
mv "$key.new" "$key"
mv "$cert.new" "$cert"
chmod 644 "$cert"
echo
echo "Private key: $key"
echo "Keep a second copy somewhere else, and the passphrase in your password manager."
echo "Without both, no backup can be opened."
