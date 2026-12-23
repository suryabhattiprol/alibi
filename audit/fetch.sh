# Downloads the lesson and practice pages into audit/cache/pages (git-ignored), one per second. Run: zsh audit/fetch.sh
cd "${0:A:h}/cache" && mkdir -p pages
UA="Mozilla/5.0 (compatible; practice-set-audit/1.0)"
get(){ [ -s "pages/$1.html" ] && return; curl -sS -A "$UA" -w "$1 %{http_code}\n" "https://im.kendallhunt.com/k5/teachers/$2.html" -o "pages/$1.html"; sleep 1; }
for u in 3-3 2-7 4-4 2-2 5-5; do get g${u/-/u}_practice grade-${u%-*}/unit-${u#*-}/practice; done
for spec in "4 4 1 2 3 4 5 18 19 20 21 22" "5 5 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16" "3 3 7 8 9 10 11 12" "2 7 1 2 3 4 12 13 14 15 16" "2 2 1 2 3 4 5 6 7 8 9 10"; do set -- ${=spec}; g=$1; u=$2; shift 2; for l in "$@"; do get g${g}u${u}_l$l grade-$g/unit-$u/lesson-$l/lesson; done; done
