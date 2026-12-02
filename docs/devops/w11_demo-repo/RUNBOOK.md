# Helyreállítási runbook – referencia

## Tünet és hatókör

A `GET /quotes/42` 20 iteráció/s mellett részben 503-at ad, p95-e meghaladja a 250 ms-ot. A scrape közben működhet. A k6 business_success és request count együtt értékelendő; a különálló HTTP 200 nem zárja ki a terhelési problémát.

## Első megfigyelések

1. A `.lab/latest.json` alapján azonosítsd a mérést, a konfigurációt és a script-hash-t.
2. Olvasd a hivatkozott `summary.json`, `api.log` és `queries.json` fájlt. Rögzítsd a kezdő és befejező időpontot.
3. Vesd össze a `work_ms`, `wait_ms`, release és `capacity_wait_timeout` mezőket. A 4 munkakeret és a lassulás együtt magyarázhatja a telítődést; a sleep-alapú modell nem CPU-mérés.
4. Ne keverd össze a k6 teljes futási eloszlását a Grafana 15 s ablakával.
5. A kiválasztott kérés `X-Request-ID` értéke alapján keresd meg ugyanazt az
   azonosítót az API válaszfejlécében, a JSON `request_id` mezőjében és az
   `api.log` strukturált bejegyzésében; ez 200 és 503 esetén is elvárt.

## Beavatkozás és ellenőrzés

A korábban működő jó profil visszaállítása:

```bash
python3 lab.py recover
python3 lab.py probe
python3 lab.py load recovery
python3 lab.py verify --phase ready
```

Elvárt: minden parancs0-val zárul; kb.600 kérés, üzleti siker >99%, p95<250ms, dropped0. A verify jelenlegi konfigurációval és scripttel futott, legfeljebb5perces riportot kér. A beavatkozás előtti rossz mérés nem recovery-bizonyíték.

Ha a mérés nem teljesül, ne lazítsd a thresholdot. Ellenőrizd a runtime fájlt, a terhelőgép állapotát, a kéréskódot, a szolgáltatás logját és az aktív/várakozó munkát. Ha a baseline sem reprodukálható, állítsd meg az incidenskísérletet és rendezd a környezetet.

## Kiadási kontroll

```bash
python3 lab.py gate good
python3 lab.py gate slow
```

A jó jelölt0-val elfogadott. A lassú jelölt3-mal elutasított, az előző konfiguráció visszaáll. A 3-as kód itt várt eredmény; más hibakód nem minősíthető automatikusan sikeres védelemnek. Ezután `load after-gate`, `verify --phase ready` kell.

## Megőrzés és takarítás

A `.lab/runs` és `.lab/gate.json` mappát/fájlt a postmortemhez őrizd meg. A `down` a saját mérési volume-okat törli, a helyi bizonyítékokat megtartja. Kényszerített process- vagy gépleállás után ellenőrizd a runtime állapotot és a saját konténereket; a kapu SIGKILL ellen nem garantál visszaállítást.
