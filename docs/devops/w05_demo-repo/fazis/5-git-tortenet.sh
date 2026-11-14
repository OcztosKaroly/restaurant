#!/usr/bin/env bash
# 5. fázis – A törölt titok a Git-történetben.
# Egy KÜLÖN, új gyakorló-tárolóban (.lab/history) elkövetünk egy kitalált titkot, majd töröljük.
# A kurzus vagy a hallgatók saját Git-történetéhez nem nyúl.
source "$(dirname "$0")/kozos.sh"

R=.lab/history
MINTA='DEMO_ONLY_history_fixture_not_a_real_credential'   # kitalált, NEM működő jelszó
g() { git -C "$R" -c user.name='Local Lab' -c user.email='lab@example.invalid' -c commit.gpgsign=false "$@"; }

cim "5. fázis – Törölt titok a Git-történetben"

lepes "Gyakorló-tároló: 1. mentés a titokkal, 2. mentés a titok törlésével"
if [[ -d "$R" && ! -d "$R/.git" ]]; then
  # Egy korábbi, félbeszakadt futás maradéka: tiszta lappal újrakezdjük.
  figyelem "Félbemaradt korábbi próba maradékát találtam – újrakezdem."
  rm -rf "$R" .lab/history-snapshot
fi
if [[ -d "$R/.git" ]]; then
  figyelem "Már létezik (korábban lefutott) – a meglévőt mutatom."
else
  mkdir -p "$R"
  g init -q
  g symbolic-ref HEAD refs/heads/main   # régebbi Gitnél (2.28 előtt) nincs „init -b”
  printf 'API_TOKEN=%s\n' "$MINTA" > "$R/config.env"
  g add config.env && g commit -q -m "Konfiguráció hozzáadása"
  rm "$R/config.env"
  printf 'A config.env-et töröltük.\n' > "$R/README.md"
  g add -A && g commit -q -m "Titok eltávolítása"
  jo "Elkészült"
fi
g log --oneline | sed 's/^/    /'

lepes "Fájlok MOST (a legutóbbi mentésben)"
g ls-tree -r --name-only HEAD | sed 's/^/    /'
lepes "Fájlok EGGYEL KORÁBBAN"
g ls-tree -r --name-only HEAD~1 | sed 's/^/    /'
lepes "A „törölt” tartalom ma is előhívható (kitalált minta, nem valódi jelszó):"
g show HEAD~1:config.env | sed 's/^/    /'

lepes "Titokkereső (Trivy) a régi állapot másolatán"
mkdir -p .lab/history-snapshot
g show HEAD~1:config.env > .lab/history-snapshot/config.env
# A scanner csak a másolatot és a saját szabályát látja.
TRIVY_MOUNTS=(-v "$GYOKER/.lab/history-snapshot:/scan:ro" -v "$GYOKER/policy/trivy-secret.yaml:/szabaly.yaml:ro")
kod=0
trivy_futtat --quiet fs --scanners secret --secret-config /szabaly.yaml --exit-code 1 /scan || kod=$?
if [[ "$kod" -eq 1 ]]; then
  jo "A titokkereső megtalálta a mintát (kilépési kód: 1 = találat)."
elif [[ "$kod" -eq 0 ]]; then
  figyelem "A titokkereső nem talált semmit."
else
  rossz "A titokkereső hibával állt le (kód: $kod)."
fi

lepes "Tanulság"
info "A fájl a mostani állapotból eltűnt, a történetből nem. Aki lemásolta a tárolót, annál is megvan."
info "A törlés NEM tiltja le a jelszót. Ehhez a szolgáltatásnál kell cserélni: bash fazis/6-jelszocsere.sh"