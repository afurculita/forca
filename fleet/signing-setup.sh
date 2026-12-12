#!/usr/bin/env bash
# One-time setup: a self-signed code signing certificate for fleet Mac builds.
#
# Why: without an Apple certificate every build is signed "ad hoc", so each daily build
# looks like a new app to macOS. It then asks again for permissions (screen recording,
# folders) and for Keychain access. A certificate that stays the same gives every build
# the same signature, so macOS keeps those answers.
#
# The certificate lives in its own keychain with a random password stored in
# ~/.config/orca-fleet/, so builds can sign without asking for your login password.
# Safe to run again: it does nothing when the identity already exists.
set -euo pipefail

IDENTITY="Orca Fleet Code Signing"
KEYCHAIN="$HOME/Library/Keychains/orca-fleet-signing.keychain-db"
CONFIG_DIR="$HOME/.config/orca-fleet"
PASSWORD_FILE="$CONFIG_DIR/keychain-password"

say() { printf 'fleet signing: %s\n' "$*"; }

if [ -f "$KEYCHAIN" ] && security find-certificate -c "$IDENTITY" "$KEYCHAIN" >/dev/null 2>&1; then
  say "the identity \"$IDENTITY\" already exists in $KEYCHAIN"
  exit 0
fi

mkdir -p "$CONFIG_DIR"
chmod 700 "$CONFIG_DIR"
if [ ! -f "$PASSWORD_FILE" ]; then
  (umask 077 && openssl rand -hex 32 >"$PASSWORD_FILE")
fi
password="$(cat "$PASSWORD_FILE")"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cat >"$work/cert.cnf" <<EOF
[req]
distinguished_name = dn
prompt = no
x509_extensions = ext
[dn]
CN = $IDENTITY
[ext]
basicConstraints = critical, CA:false
keyUsage = critical, digitalSignature
extendedKeyUsage = critical, codeSigning
subjectKeyIdentifier = hash
EOF
openssl req -x509 -newkey rsa:3072 -nodes -days 3650 -config "$work/cert.cnf" \
  -keyout "$work/key.pem" -out "$work/cert.pem" 2>/dev/null
# Why: macOS's importer only reads the older PKCS#12 encryption.
openssl pkcs12 -export -legacy -inkey "$work/key.pem" -in "$work/cert.pem" \
  -name "$IDENTITY" -passout "pass:$password" -out "$work/identity.p12"

if [ ! -f "$KEYCHAIN" ]; then
  security create-keychain -p "$password" "$KEYCHAIN"
fi
security set-keychain-settings "$KEYCHAIN" # no auto-lock timeout
security unlock-keychain -p "$password" "$KEYCHAIN"
security import "$work/identity.p12" -k "$KEYCHAIN" -P "$password" \
  -T /usr/bin/codesign -T /usr/bin/security
# Why: lets codesign use the key without a "codesign wants to access key" dialog.
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$password" "$KEYCHAIN" >/dev/null

# Add the keychain to the search list so codesign and electron-builder can find it.
current=()
while IFS= read -r entry; do
  entry="${entry#"${entry%%[![:space:]]*}"}"
  entry="${entry//\"/}"
  [ -n "$entry" ] && current+=("$entry")
done < <(security list-keychains -d user)
if ! printf '%s\n' "${current[@]}" | grep -qx "$KEYCHAIN"; then
  security list-keychains -d user -s "${current[@]}" "$KEYCHAIN"
fi

# Why: electron-builder only uses identities macOS trusts for code signing. This trusts
# the certificate for your user only, and macOS asks for your login password once.
security add-trusted-cert -r trustRoot -p codeSign -k "$KEYCHAIN" "$work/cert.pem"

say "made \"$IDENTITY\" in $KEYCHAIN"
say "certificate SHA-1: $(openssl x509 -in "$work/cert.pem" -noout -fingerprint -sha1 | cut -d= -f2)"
