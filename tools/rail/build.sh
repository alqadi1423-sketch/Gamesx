#!/bin/sh
# builds public/js/rail3d.js: the picture of «سكة الخطر» (tools/rail/look.js) with the parts of three.js it uses.
# Run it after changing look.js. It installs the two tools in a folder of its own, nothing is added to the project.
set -e
cd "$(dirname "$0")/../.."
W="${RAIL_TOOLS:-$(mktemp -d)}"
[ -d "$W/node_modules/three" ] || (cd "$W" && npm init -y >/dev/null && npm i --silent three@0.170.0 esbuild@0.24.2)
NODE_PATH="$W/node_modules" "$W/node_modules/.bin/esbuild" tools/rail/look.js --bundle --minify --format=iife --target=es2019 --legal-comments=inline --outfile=public/js/rail3d.js
