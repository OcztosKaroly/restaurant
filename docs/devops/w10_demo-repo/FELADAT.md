# Órai feladat – megfigyelési réteg kialakítása

A működő API és katalógus instrumentációja adott. A forrásfájlokat kiegészítve tedd megfigyelhetővé a felhasználói kéréseket.

1. `observability/prometheus.yml`: add hozzá az `api` jobot, target `api:8080`, `/metrics` végponttal. Az előkészített globális időzítés és a saját Prometheus-job maradjon meg.
2. `observability/dashboards/red.json`: a négy meglévő panel kapjon működő lekérdezést: összesített kérés/s, 503-as hibák százaléka, klasszikus histogram p95 másodpercben és `up`. Használj 30 s ablakot, a counterre előbb rate-et, utána összegzést; a histogramnál tartsd meg a `le` címkét. A forgalom és a hibaszámláló ugyanazt az `api` jobot mérje. Az egységek már helyesek.
3. `observability/alerts.yml`: a `HighErrorRatio` szabály jelezzen, ha az API 30 s hibaaránya 20% fölött van, és van legalább 0,1 kérés/s forgalom. A feltétel legalább 6 s-ig álljon fenn. Ez gyors órai megfigyeléshez választott szabály, nem általános production SLO-riasztás.

Az alkalmazáskódot, a mérési definíciót, a portokat, a teszteket és a segédprogramot ne módosítsd a feladat megkerülésére. A metrikaneveket a `/metrics` válaszból és az alkalmazásból ellenőrizd. A kész állapotban ezek a fájlok már ki vannak töltve; az útmutató ott ellenőrző listaként szolgál.

Ellenőrzés:

```bash
python3 lab.py reload
python3 lab.py load --seconds 40
python3 lab.py verify --phase ready
```

A folytatásban egy incidensnél előbb tényeket és versengő hipotéziseket készíts, majd ellenőrzött, minimális javítást. Az incidens megoldása nem a metrikák vagy a riasztás kikapcsolása.
