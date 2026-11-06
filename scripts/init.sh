#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
setup_secret=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
mysql_secret=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
mysql_root_secret=$(od -An -N32 -tx1 /dev/urandom | tr -d ' \n')
if [ ! -f .env ]; then
  sed -e "s/^SETUP_TOKEN=$/SETUP_TOKEN=$setup_secret/" -e "s/^MYSQL_PASSWORD=$/MYSQL_PASSWORD=$mysql_secret/" -e "s/^MYSQL_ROOT_PASSWORD=$/MYSQL_ROOT_PASSWORD=$mysql_root_secret/" .env.example > .env
else
  if ! awk -F= '$1=="DB_ENGINE" {found=1} END {exit !found}' .env; then printf '\nDB_ENGINE=mysql\n' >> .env; fi
  # Append missing settings without changing existing credentials or paths.
  awk -F= 'FNR==NR { if ($0 ~ /^MYSQL_[A-Z_]+=/) seen[$1]=1; next } /^MYSQL_[A-Z_]+=/ && !seen[$1] { print }' .env .env.example | sed -e "s/^MYSQL_PASSWORD=$/MYSQL_PASSWORD=$mysql_secret/" -e "s/^MYSQL_ROOT_PASSWORD=$/MYSQL_ROOT_PASSWORD=$mysql_root_secret/" > .env.mysql-new
  cat .env.mysql-new >> .env
  rm .env.mysql-new
fi
mkdir -p data backups
