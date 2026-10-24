#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then
  umask 077
  setup_secret=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
  sed "s/^SETUP_TOKEN=$/SETUP_TOKEN=$setup_secret/" .env.example > .env
fi
mkdir -p data backups
