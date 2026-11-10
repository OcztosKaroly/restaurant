# Hálózati munkapéldány

Olvasd el a README.md-t; ha a feladat kéri, a TASK.md-t is.
Minden shellhívásban ebből a könyvtárból indulj: `. ./demo-env.sh`.
Csak ennek a Compose-projektnek az erőforrásait kezeld. Más stacket ne állíts le.
Foglalt port vagy hiányzó Docker esetén nevezd meg az akadályt.
A kért lépés végén állj meg. Vizsgálatkor ne módosíts konfigurációt.
Javításkor a legkisebb indokolt módosítást végezd; a teszteket ne gyengítsd.
Ne olvasd a szomszédos munkamappákat megoldókulcsként.
Használj véges timeoutot, HTTP-próbánál `--noproxy '*'`, exec esetén `-T`-t.
Rögzíts tényleges eredményt és kilépési kódot a REPORT.md-ben.
Ne használj `curl -k`-t javításként; ne módosíts rendszerbizalmat vagy hosts fájlt.
Privát kulcsot ne jeleníts meg; meglévő kulcskészletet ne írj felül.
