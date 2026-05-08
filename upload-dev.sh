#!/bin/zsh
set -euo pipefail

FTP_HOST="ftp.tiendanube.com"
FTP_PORT="21"
FTP_USER="suizaoutdoor"
FTP_PASS="E26E2zFV"
LOCAL_DIR="/Users/Usuario1/Desktop/TiendaNube-Suiza-Toluca/TiendaNube-Suiza-Toluca-dev"

cd "$LOCAL_DIR"

echo "Subiendo tema dev desde: $LOCAL_DIR"

find config layouts snipplets static templates -type f | while IFS= read -r file; do
  echo "→ $file"
  curl --silent --show-error --fail \
    --ftp-ssl \
    --ftp-pasv \
    --ftp-create-dirs \
    --user "$FTP_USER:$FTP_PASS" \
    --upload-file "$file" \
    "ftp://$FTP_HOST:$FTP_PORT/$file"
done

echo "Listo. Subida completada."
