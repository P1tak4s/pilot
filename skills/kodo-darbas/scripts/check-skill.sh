#!/usr/bin/env bash
# Checks the kodo-darbas skill stays small and clean: line caps, no em dash, router paths exist.
set -u
cd "$(dirname "$0")/.." || exit 1
fail=0
n=$(wc -l < SKILL.md)
[ "$n" -le 250 ] || { echo "SKILL.md has $n lines (cap 250)"; fail=1; }
for f in references/*.md; do
  n=$(wc -l < "$f"); [ "$n" -le 150 ] || { echo "$f has $n lines (cap 150)"; fail=1; }
done
for f in references/stack/*.md; do
  n=$(wc -l < "$f"); [ "$n" -le 80 ] || { echo "$f has $n lines (cap 80)"; fail=1; }
done
hits=$(grep -rl $'\xe2\x80\x94' SKILL.md references scripts README.md 2>/dev/null)
[ -z "$hits" ] || { echo "em dash (U+2014) in: $hits"; fail=1; }
for p in $(grep -o 'references/[a-z-]*\.md' SKILL.md | sort -u); do
  [ -f "$p" ] || { echo "missing: $p"; fail=1; }
done
for s in typescript react nextjs vite tanstack-query zod drizzle postgres supabase; do
  [ -f "references/stack/$s.md" ] || { echo "missing: references/stack/$s.md"; fail=1; }
done
for c in references/stack/*.md; do
  for p in $(grep -o '\.\./deep/[A-Za-z0-9/._-]*' "$c" | sed 's/[.,)]*$//' | sort -u); do
    [ -e "references/stack/$p" ] || { echo "$c points to missing $p"; fail=1; }
  done
done
[ "$fail" -eq 0 ] && echo "OK"
exit "$fail"
