"""Olvasható összefoglalók a fázisszkriptekhez. Nem kell közvetlenül futtatni.

  python3 fazis/segedek.py osszegzes baseline|fixed
  python3 fazis/segedek.py osszevet baseline fixed

Csak a standard könyvtárat használja. A leltárt soha nem azonosítja a biztonsággal.
"""
import json
import sys
import tarfile
from collections import Counter
from pathlib import Path

SULYOK = ("CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN")


def betolt(valtozat):
    mappa = Path("reports") / valtozat
    statusz = (mappa / "STATUS.txt").read_text() if (mappa / "STATUS.txt").exists() else ""
    if not statusz.startswith("COLLECTED"):
        sys.exit(f"  ✘ A(z) {valtozat} vizsgálat nem teljes vagy hiányzik. "
                 f"Futtasd: bash fazis/2-atvilagitas.sh {valtozat}")
    sbom = json.loads((mappa / "sbom.cdx.json").read_text())
    jelentes = json.loads((mappa / "vulnerabilities.json").read_text())
    return mappa, sbom, jelentes


def config_digest(valtozat):
    """A mentett csomag config digestje, közvetlenül a tar fájlból.
    Régi és containerd-alapú Docker-tárolóval is ugyanazt adja (a docker inspect Id nem)."""
    with tarfile.open(Path("dist") / valtozat / "image.tar") as tar:
        manifest = json.load(tar.extractfile("manifest.json"))
    nev = manifest[0]["Config"].split("/")[-1]
    return "sha256:" + (nev[:-5] if nev.endswith(".json") else nev)


def sbom_image_id(sbom):
    for p in sbom.get("metadata", {}).get("component", {}).get("properties", []):
        if p.get("name") == "aquasecurity:trivy:ImageID":
            return p.get("value")
    return None


def okoszisztema(komponens):
    purl = komponens.get("purl", "")
    return purl[4:].split("/")[0] if purl.startswith("pkg:") else "egyéb"


def leletek(jelentes):
    """(osztály, cél, lelet) hármasok. Osztály: os-pkgs = alapimage rendszercsomagjai,
    lang-pkgs = programnyelvi (itt Python-) csomagok."""
    for eredmeny in jelentes.get("Results", []) or []:
        for lelet in eredmeny.get("Vulnerabilities") or []:
            yield eredmeny.get("Class", "?"), eredmeny.get("Target", "?"), lelet


def sulyossag_sor(szamlalo):
    return "  ".join(f"{s}: {szamlalo.get(s, 0)}" for s in SULYOK)


def azonossag(valtozat, sbom, jelentes):
    try:
        cfg = config_digest(valtozat)
    except (OSError, KeyError, ValueError) as hiba:
        print(f"  ! A csomag azonosítója nem olvasható a tar fájlból: {hiba}")
        return
    a = jelentes.get("Metadata", {}).get("ImageID")
    b = sbom_image_id(sbom)
    if cfg == a == b:
        print(f"  ✔ A csomag és mindkét jelentés ugyanarra az image-re vonatkozik: {cfg[:19]}…")
    else:
        print("  ✘ Az azonosítók NEM egyeznek – a jelentések nem biztos, hogy ehhez a csomaghoz tartoznak!")
        print(f"      csomag (tar): {cfg}\n      sérülékenységi jelentés: {a}\n      SBOM: {b}")


def osszegzes(valtozat):
    mappa, sbom, jelentes = betolt(valtozat)
    meta = json.loads((mappa / "database-metadata.json").read_text())
    print(f"  Vizsgálat ideje (UTC):   {(mappa / 'scanned-at.txt').read_text().strip()}")
    print(f"  Hibaadatbázis frissítve: {meta.get('UpdatedAt', '?')}")
    azonossag(valtozat, sbom, jelentes)

    komponensek = komponens_lista(sbom.get("components", []))
    tipusok = Counter(okoszisztema(k) for k in komponensek)
    print(f"\n  ÖSSZETEVŐK (SBOM): {len(komponensek)} tétel – "
          + ", ".join(f"{t}: {db}" for t, db in tipusok.most_common()))
    print("    (pkg:deb = az alapimage Debian-csomagjai, pkg:pypi = Python-csomagok)")

    os_db, nyelvi = Counter(), []
    for osztaly, cel, lelet in leletek(jelentes):
        if osztaly == "lang-pkgs":
            nyelvi.append((cel, lelet))
        else:
            os_db[lelet.get("Severity", "UNKNOWN")] += 1

    print(f"\n  ISMERT SÉRÜLÉKENYSÉGEK – rendszercsomagok (alapimage): {sum(os_db.values())} db")
    print(f"    {sulyossag_sor(os_db)}")
    print(f"\n  ISMERT SÉRÜLÉKENYSÉGEK – Python-csomagok: {len(nyelvi)} db")
    if nyelvi:
        print(f"    {'csomag':<20}{'telepített':<12}{'azonosító':<22}{'súlyosság':<11}{'javítva ebben':<16}hol")
        for cel, l in sorted(nyelvi, key=lambda x: (SULYOK.index(x[1].get("Severity", "UNKNOWN"))
                                                       if x[1].get("Severity") in SULYOK else 9,
                                                       x[1].get("PkgName", ""))):
            print(f"    {l.get('PkgName', '?'):<20}{l.get('InstalledVersion', '?'):<12}"
                  f"{l.get('VulnerabilityID', '?'):<22}{l.get('Severity', '?'):<11}"
                  f"{l.get('FixedVersion') or '–':<16}{l.get('PkgPath') or cel}")
    print("\n  A darabszám nem biztonsági pontszám. A részletek: " + str(mappa / "vulnerabilities.json"))


def komponens_lista(komponensek):
    return [k for k in komponensek if k.get("type") != "operating-system"]


def verziok(sbom):
    return {(okoszisztema(k), k.get("name")): k.get("version") for k in komponens_lista(sbom.get("components", []))}


def lelet_kulcsok(jelentes):
    return {(l.get("PkgName"), l.get("VulnerabilityID")): l for _, _, l in leletek(jelentes)}


def osszevet(regi, uj):
    _, sbom_r, jel_r = betolt(regi)
    _, sbom_u, jel_u = betolt(uj)
    print(f"  {regi}:"); azonossag(regi, sbom_r, jel_r)
    print(f"  {uj}:"); azonossag(uj, sbom_u, jel_u)

    vr, vu = verziok(sbom_r), verziok(sbom_u)
    valtozott = sorted(k for k in vr.keys() & vu.keys() if vr[k] != vu[k])
    print("\n  MEGVÁLTOZOTT ÖSSZETEVŐK (nem csak az, amit szándékosan átírtunk!):")
    for k in valtozott:
        print(f"    {k[1]:<24} {vr[k]} → {vu[k]}   ({k[0]})")
    for k in sorted(vu.keys() - vr.keys()):
        print(f"    {k[1]:<24} új: {vu[k]}   ({k[0]})")
    for k in sorted(vr.keys() - vu.keys()):
        print(f"    {k[1]:<24} eltűnt: {vr[k]}   ({k[0]})")
    if not (valtozott or vu.keys() ^ vr.keys()):
        print("    nincs változás")

    lr, lu = lelet_kulcsok(jel_r), lelet_kulcsok(jel_u)
    eltunt, uj_lelet, maradt = lr.keys() - lu.keys(), lu.keys() - lr.keys(), lr.keys() & lu.keys()
    print(f"\n  LELETEK: eltűnt {len(eltunt)}, új {len(uj_lelet)}, megmaradt {len(maradt)}")
    for cimke, halmaz, forras in (("eltűnt", eltunt, lr), ("ÚJ", uj_lelet, lu)):
        for k in sorted(halmaz):
            print(f"    {cimke:<7} {k[0]:<20} {k[1]:<22} {forras[k].get('Severity', '?')}")
    print(f"\n  A javított csomagban maradt leletek súlyosság szerint:\n    "
          + sulyossag_sor(Counter(l.get("Severity", "UNKNOWN") for l in lu.values())))


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "osszegzes" and sys.argv[2] in ("baseline", "fixed"):
        osszegzes(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "osszevet":
        osszevet(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
