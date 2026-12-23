#!/usr/bin/env python3
"""NEXUS · import dei cataloghi preparati fuori, senza far uscire la chiave dei dati (ELSAP_CHIAVE).

  chiave    (Actions) stampa la chiave PUBBLICA ricavata da ELSAP_CHIAVE → _importa/chiave_pubblica.txt
  sigilla   (fuori)   chiude un pacchetto con la sola chiave pubblica: lo riapre solo chi ha ELSAP_CHIAVE
  cifra     (Actions) riapre i pacchetti _importa/*.sig e scrive cat/<slug>/ cifrato come il resto del sito
  elenco    (Actions) aggiunge i cataloghi a dati/cataloghi.json e dati/prodotti.json (mai sostituzioni) e aggiorna sw.js
"""
import sys, os, io, json, base64, tarfile
from pathlib import Path
from cryptography.hazmat.primitives import hashes, serialization as S
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

IMP = Path(os.environ.get("IMPORTA", "_importa"))
grezza = lambda p: p.public_bytes(S.Encoding.Raw, S.PublicFormat.Raw)
kdf = lambda k, info: HKDF(hashes.SHA256(), 32, None, info).derive(k)
segreta = lambda: X25519PrivateKey.from_private_bytes(kdf(base64.b64decode(os.environ["ELSAP_CHIAVE"].strip()), b"nexus-sigillo-v1"))


def chiudi(pub, dati, nome):
    e = X25519PrivateKey.generate(); ep = grezza(e.public_key()); n = os.urandom(12)
    k = kdf(e.exchange(X25519PublicKey.from_public_bytes(pub)), b"nexus-pacchetto-v1" + ep + pub)
    return b"ELSAPSIG1" + ep + n + AESGCM(k).encrypt(n, dati, nome.encode())


def riapri(buf, nome):
    assert buf[:9] == b"ELSAPSIG1", "pacchetto non valido"
    s = segreta(); ep, n = buf[9:41], buf[41:53]
    k = kdf(s.exchange(X25519PublicKey.from_public_bytes(ep)), b"nexus-pacchetto-v1" + ep + grezza(s.public_key()))
    return AESGCM(k).decrypt(n, buf[53:], nome.encode())


def fase_cifra():
    import carica
    for f in sorted(IMP.glob("*.sig")):
        slug = f.stem; n = 0
        with tarfile.open(fileobj=io.BytesIO(riapri(f.read_bytes(), f.name))) as t:
            for m in t:
                p = Path(m.name)
                if not m.isfile() or p.is_absolute() or ".." in p.parts:
                    continue
                dati = t.extractfile(m).read()
                if p.name in ("catalogo.json", "prodotti.json"):      # restano nel pacchetto, servono alla fase elenco
                    continue
                carica.scrivi(f"cat/{slug}/{p.as_posix()}", dati); n += 1
        print(slug, n, "file cifrati")


def fase_elenco():
    import carica
    cs = carica.leggi("dati/cataloghi.json"); P = carica.leggi("dati/prodotti.json")
    assert cs and P, "elenco del sito non leggibile"
    prima, voci = len(cs), json.loads(riapri((IMP / "elenco.dat").read_bytes(), "elenco.dat"))
    slug = {x["slug"] for x in cs}; num = {x["numero"]: x["nome"] for x in cs}
    for v in voci["cataloghi"]:
        if v["slug"] in slug or v["numero"] in num:
            sys.exit(f"STOP: {v['slug']} o il numero {v['numero']} c'è già. Non cambio niente.")
    cs = sorted(cs + voci["cataloghi"], key=lambda x: x["numero"]); P["prodotti"] += voci["prodotti"]
    carica.scrivi("dati/cataloghi.json", json.dumps(cs, ensure_ascii=False).encode())
    carica.scrivi("dati/prodotti.json", json.dumps(P, ensure_ascii=False, separators=(",", ":")).encode())
    carica.aggiorna_sw()
    print(f"Cataloghi: {prima} → {len(cs)} · prodotti aggiunti {len(voci['prodotti'])}")


if __name__ == "__main__":
    a = sys.argv[1]
    if a == "chiave":
        IMP.mkdir(exist_ok=True); (IMP / "chiave_pubblica.txt").write_text(base64.b64encode(grezza(segreta().public_key())).decode())
    elif a == "sigilla":                       # sigilla <chiave_pubblica.txt> <file> <uscita>
        pub = base64.b64decode(Path(sys.argv[2]).read_text()); u = Path(sys.argv[4])
        u.write_bytes(chiudi(pub, Path(sys.argv[3]).read_bytes(), u.name))
    else:
        {"cifra": fase_cifra, "elenco": fase_elenco}[a]()
