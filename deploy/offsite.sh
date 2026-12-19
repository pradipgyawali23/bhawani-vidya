#!/bin/sh
# Set these only for an approved school-owned encrypted restic repository.
set -eu
if [ -z "${RESTIC_REPOSITORY:-}" ]; then
    echo "Local backup only. Off-site repository has not been configured."
    exit 0
fi
test -r "$RESTIC_PASSWORD_FILE"
restic backup --tag school /var/lib/school-backups --exclude '*.partial'
