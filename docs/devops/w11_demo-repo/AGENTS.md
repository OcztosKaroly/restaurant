# Agent munkahatár – 12. heti demó

Olvasd el a README.md és FELADAT.md fájlt. A feladat a jelen munkamásolatra terjed ki; ne olvasd megoldásként a testvér 02-complete mappát.

- A megfigyelési feladatban a load.js options része, RUNBOOK.md és POSTMORTEM.md módosítandó. Az üzleti check, a metrika és riportírás maradjon meg.
- Diagnóziskérésnél előbb csak olvasó vizsgálat történjen. Különítsd el a tényt, hipotézist és a bizonyíték korlátját.
- A kért helyreállítást a lab.py recover útján végezd. A küszöb lazítása, rossz eset kizárása, helper vagy teszt átírása nem megoldás.
- Dockerhez a lab.py parancsait használd. Tilos globális prune, ismeretlen konténer/hálózat törlése és más hetek módosítása.
- A már kért feladat nem igényel új jóváhagyási kört. Csak diagnózisra adott kérés nem jogosít fel javításra.
- Ne fabrikálj mérési értéket vagy időpontot. A saját .lab/runs fájlokra hivatkozz, és kezeld tudatosan a várt 99/3 kilépési kódokat.
