#!/bin/zsh
set -euo pipefail

FTP_HOST="ftp.tiendanube.com"
FTP_PORT="21"
FTP_USER="suizaoutdoor"
FTP_PASS="E26E2zFV"
BASE_DIR="/Users/Usuario1/Desktop/TiendaNube-Suiza-Toluca/TiendaNube-Suiza-Toluca-dev"

FILES=(
  "snipplets/tawk-chat.tpl"
  "static/css/style-critical.scss"
  "snipplets/svg/comments.tpl"
)

cd "$BASE_DIR"

echo "Subiendo últimos cambios..."
for file in "${FILES[@]}"; do
  echo "→ $file"
  curl --silent --show-error --fail \
    --ftp-ssl \
    --ftp-pasv \
    --ftp-create-dirs \
    --user "$FTP_USER:$FTP_PASS" \
    --upload-file "$file" \
    "ftp://$FTP_HOST:$FTP_PORT/$file"
done

echo "Listo. Últimos cambios subidos."
