Ez a projekt egy egyszemélyes fejlesztésű kis egyetemi projekt. A lényeg az, hogy egy MEAN stackes alkalmazást fejlesszünk le. Angulart és scss-t használon, rg parancsok nem érhetőek el.
A témája egy étterem foglalós oldal. Több étterem van felsorolva az oldalon, ezek közül lehet választani, és nyitvatartás és kapacitás alapján lehet foglalni. 
Fontos a szervezettség és a struktúráltság, a duplikációk elkerülése.

Felépítését tekintve van egy szerver oldal és egy kliens oldal. A szerveren készítjük a MongoDB-t, ellenőrizzük az érkező adatokat. Helyet foglalnak továbbá a middlewarek és backendes servicek.
A kliens oldalon kapnak helyet a stílusok, és az oldalak és a hozzájuk tartozó logika, és az alap ellenőrzések (amiket egyébként szerver oldalon is ellenőrzünk, ha itt minden rendben van, de minimalizáljuk a szerver terhelését.) Fontos a komponensekre bontás, és hogy a több helyen használt elemek ki legyenek szervezve.

A munkamenet kezelése JWT-vel van megoldva.

A környezet konténerizálva van, és úgy kell megoldani, hogy más eszközre helyezéskor minden rendben legyen, elég legyen csak a docker-compose futtatása.

Az elnevezések során angol nyelvet használunk, kommentekhez és inline dokumentációhoz angol nyelvet használunk, de a külön dokumentumokba, dokumentum fájlokba magyarul írunk.
