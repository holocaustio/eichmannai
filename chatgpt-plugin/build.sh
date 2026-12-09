#!/usr/bin/env bash
# Builds the submission ZIP: plugin.json and mcp.json at the root, icons under assets/.
set -euo pipefail
cd "$(dirname "$0")"
python3 -m json.tool plugin.json > /dev/null
python3 -m json.tool mcp.json > /dev/null
rm -f eichmann-trial-plugin.zip
zip -q -r eichmann-trial-plugin.zip plugin.json mcp.json assets/logo.png assets/icon.png
unzip -l eichmann-trial-plugin.zip
