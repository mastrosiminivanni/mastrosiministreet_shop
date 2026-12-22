"""Scontorna la prima foto di ogni capo in vendita: il capo resta, lo sfondo sparisce.

I ritagli servono alla scena del furgone in home. Per ogni capo escono:
  <cartella>/<id>.webp          il capo (davanti)
  <cartella>/<id>-retro.webp    il retro, se la foto mostra davanti e dietro affiancati
  <cartella>/indice.json        { id: { foto, w, h, retro?: { w, h } } }, oppure { foto, no: "perche'" } se scartato

Un ritaglio dubbio (contorno incerto, capo bucato, maniche tagliate dalla foto) si scarta: quel capo resta con la foto normale.
Per scartarne uno a mano: nell'indice si scrive "no" al posto delle misure e si cancella il file.
Lavora solo sui capi nuovi o con la foto cambiata, quindi si puo' lanciare a ogni pubblicazione (lo fa pages.yml).
I ritagli fatti durante una pubblicazione non finiscono nel repository: si tengono da parte in RITAGLI_FATTI per la prossima.

Uso: python scripts/ritagli/ritaglia.py public/ritagli   (servono NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
     python scripts/ritagli/ritaglia.py <cartella> --file foto1.webp foto2.webp   (prova su foto locali)
"""

import io
import json
import os
import pathlib
import shutil
import sys
import urllib.request

import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage

# BiRefNet, licenza MIT, nella versione leggera pubblicata dal progetto rembg
MODELLO = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx"
CACHE = pathlib.Path(os.environ.get("RITAGLI_CACHE", ".ritagli-cache"))
FATTI = pathlib.Path(os.environ["RITAGLI_FATTI"]) if os.environ.get("RITAGLI_FATTI") else None
LATO = 1024
MEDIA = np.array([0.485, 0.456, 0.406], np.float32)
SCARTO = np.array([0.229, 0.224, 0.225], np.float32)
ALTEZZA_MAX, LARGHEZZA_MAX = 760, 760
# cambia questo numero quando cambiano le regole: i ritagli gia' fatti si rifanno
VERSIONE = 1


def scarica(url: str, chiave: str | None = None) -> bytes:
    intestazioni = {"apikey": chiave, "Authorization": f"Bearer {chiave}"} if chiave else {}
    with urllib.request.urlopen(urllib.request.Request(url, headers=intestazioni), timeout=300) as r:
        return r.read()


def modello() -> ort.InferenceSession:
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / MODELLO.rsplit("/", 1)[1]
    if not f.exists():
        parziale = f.with_suffix(".parziale")
        parziale.write_bytes(scarica(MODELLO))
        parziale.rename(f)
    return ort.InferenceSession(str(f), providers=["CPUExecutionProvider"])


def maschera(sessione: ort.InferenceSession, img: Image.Image) -> np.ndarray:
    """Quanto ogni pixel appartiene al capo, da 0 a 1, alla misura della foto."""
    x = np.asarray(img.resize((LATO, LATO), Image.Resampling.LANCZOS), np.float32) / 255
    x = ((x - MEDIA) / SCARTO).transpose(2, 0, 1)[None]
    y = sessione.run(None, {sessione.get_inputs()[0].name: x})[0].reshape(LATO, LATO)
    y = 1 / (1 + np.exp(-y))
    m = Image.fromarray((y * 255).astype(np.uint8)).resize(img.size, Image.Resampling.LANCZOS)
    return np.asarray(m, np.float32) / 255


def pezzi(m: np.ndarray) -> list[np.ndarray]:
    """Le figure nella foto, dalla piu' grande. Scritte e sporcizia (meno del 12% della prima) si buttano."""
    # si assottiglia prima di contare, sempre di piu': davanti e dietro che si toccano appena restano due figure
    for quota in (90, 40, 22):
        nucleo = ndimage.binary_erosion(m > 0.5, iterations=max(2, m.shape[1] // quota))
        etichette, n = ndimage.label(nucleo)
        if n == 0:
            return []
        aree = ndimage.sum_labels(np.ones_like(m), etichette, range(1, n + 1))
        grandi = [int(i) + 1 for i in np.argsort(aree)[::-1] if aree[i] > aree.max() * 0.12]
        if len(grandi) > 1:
            break
    # ogni pixel va alla figura grande piu' vicina, ma solo se le e' attaccato
    solo_grandi = np.where(np.isin(etichette, grandi), etichette, 0)
    vicino = ndimage.distance_transform_edt(solo_grandi == 0, return_distances=False, return_indices=True)
    di_chi = solo_grandi[vicino[0], vicino[1]]
    fuori = []
    for g in grandi:
        attaccati, _ = ndimage.label((di_chi == g) & (m > 0.08))
        mia = np.bincount(attaccati[solo_grandi == g]).argmax()
        fuori.append(np.where(attaccati == mia, m, 0))
    return fuori


def difetti(m: np.ndarray) -> list[str]:
    """Perche' questo ritaglio non va mostrato. Lista vuota: e' buono."""
    pieno = m > 0.5
    area = pieno.sum()
    problemi = []
    if area < pieno.size * 0.06:
        problemi.append("troppo piccolo")
    incerti = ((m > 0.15) & (m < 0.85)).sum() / area
    if incerti > 0.05:
        problemi.append(f"contorno incerto {incerti:.2f}")
    chiuso = ndimage.binary_closing(np.pad(pieno, 40), iterations=30)[40:-40, 40:-40]
    morsi = 1 - area / ndimage.binary_fill_holes(chiuso | pieno).sum()
    if morsi > 0.12:
        problemi.append(f"bucato o morsicato {morsi:.2f}")
    h, w = m.shape
    lati = {"sinistra": pieno[:, 0].sum() / h, "destra": pieno[:, -1].sum() / h, "sopra": pieno[0].sum() / w, "sotto": pieno[-1].sum() / w}
    for lato, quanto in lati.items():
        if quanto > 0.16:
            problemi.append(f"tagliato a {lato} {quanto:.2f}")
    return problemi


def ritaglia(img: Image.Image, m: np.ndarray) -> Image.Image:
    """Foto + maschera -> capo su trasparente, senza l'alone del vecchio sfondo sul bordo."""
    a = np.clip((m - 0.12) / 0.8, 0, 1)
    rgb = np.asarray(img)
    # sul bordo il colore e' mischiato allo sfondo: si prende quello del pixel sicuro piu' vicino
    sicuro = ndimage.binary_erosion(m > 0.95, iterations=2)
    vicino = ndimage.distance_transform_edt(~sicuro, return_distances=False, return_indices=True)
    rgb = np.where((~sicuro)[..., None], rgb[vicino[0], vicino[1]], rgb)
    righe, colonne = np.where(a > 0.03)
    y0, y1, x0, x1 = righe.min(), righe.max() + 1, colonne.min(), colonne.max() + 1
    fuori = Image.fromarray(np.dstack([rgb, (a * 255).astype(np.uint8)]).astype(np.uint8), "RGBA").crop((x0, y0, x1, y1))
    fuori.thumbnail((LARGHEZZA_MAX, ALTEZZA_MAX), Image.Resampling.LANCZOS)
    return fuori


def lavora(sessione, img: Image.Image, cartella: pathlib.Path, nome: str) -> tuple[dict | None, list[str]]:
    m = maschera(sessione, img)
    figure = pezzi(m)
    if not figure or len(figure) > 2:
        return None, [f"{len(figure)} figure"]
    if len(figure) == 2:
        aree = [(f > 0.5).sum() for f in figure]
        if aree[1] < aree[0] * 0.6:
            return None, ["seconda figura troppo piccola"]
        # davanti e dietro: il davanti e' quello a sinistra, o sopra se sono in colonna
        centri = [ndimage.center_of_mass(f > 0.5) for f in figure]
        asse = 1 if abs(centri[0][1] - centri[1][1]) > abs(centri[0][0] - centri[1][0]) else 0
        figure.sort(key=lambda f: ndimage.center_of_mass(f > 0.5)[asse])
    problemi = [p for f in figure for p in difetti(f)]
    if problemi:
        return None, problemi
    voce: dict = {}
    for f, coda in zip(figure, ["", "-retro"]):
        r = ritaglia(img, f)
        r.save(cartella / f"{nome}{coda}.webp", quality=80, alpha_quality=85, method=6)
        if coda:
            voce["retro"] = {"w": r.width, "h": r.height}
        else:
            voce |= {"w": r.width, "h": r.height}
    return voce, []


def capi_in_vendita() -> list[tuple[str, str]]:
    base, chiave = os.environ["NEXT_PUBLIC_SUPABASE_URL"], os.environ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
    righe = json.loads(scarica(f"{base}/rest/v1/products?select=id,images&status=eq.published&order=created_at.desc", chiave))
    return [(r["id"], r["images"][0]) for r in righe if r["images"]]


def leggi_indice(cartella: pathlib.Path | None) -> dict:
    f = cartella / "indice.json" if cartella else None
    return json.loads(f.read_text()) if f and f.exists() else {}


def nomi_file(nome: str, voce: dict) -> list[str]:
    return [] if "no" in voce else [f"{nome}.webp"] + ([f"{nome}-retro.webp"] if "retro" in voce else [])


def gia_fatto(nome: str, foto: str, cartella: pathlib.Path) -> dict | None:
    """Il ritaglio di questa stessa foto, dal repository (che ha la precedenza: li' si scarta a mano) o dall'ultima volta."""
    for da in (cartella, FATTI):
        voce = leggi_indice(da).get(nome)
        if voce and voce["foto"] == foto and voce["v"] == VERSIONE and all((da / f).exists() for f in nomi_file(nome, voce)):
            if da != cartella:
                for f in nomi_file(nome, voce):
                    shutil.copy(da / f, cartella / f)
            return voce
    return None


def main() -> None:
    cartella = pathlib.Path(sys.argv[1])
    cartella.mkdir(parents=True, exist_ok=True)
    if "--file" in sys.argv:
        da_fare = [(pathlib.Path(f).parent.name + "-" + pathlib.Path(f).stem, f) for f in sys.argv[sys.argv.index("--file") + 1 :]]
    else:
        da_fare = capi_in_vendita()
    indice, sessione = {}, None
    for nome, foto in da_fare:
        if voce := gia_fatto(nome, foto, cartella):
            indice[nome] = voce
            continue
        sessione = sessione or modello()
        try:
            dati = pathlib.Path(foto).read_bytes() if "--file" in sys.argv else scarica(f"{os.environ['NEXT_PUBLIC_SUPABASE_URL']}/storage/v1/object/public/capi/{foto}")
            voce, problemi = lavora(sessione, Image.open(io.BytesIO(dati)).convert("RGB"), cartella, nome)
        except Exception as e:  # una foto rotta non ferma le altre; si riprova alla prossima pubblicazione
            print(f"{nome}: errore, {e}", flush=True)
            continue
        # si ricorda anche lo scarto ("no"), cosi' non si rifa' ogni volta
        indice[nome] = {"foto": foto, "v": VERSIONE, **(voce or {"no": ", ".join(problemi)})}
        print(f"{nome}: {'ok' if voce else 'scartato, ' + ', '.join(problemi)}", flush=True)
    (cartella / "indice.json").write_text(json.dumps(indice, ensure_ascii=False, indent=1) + "\n")
    tenuti = {f for nome, voce in indice.items() for f in nomi_file(nome, voce)}
    for f in cartella.glob("*.webp"):  # capi venduti o tolti
        if f.name not in tenuti:
            f.unlink()
    if FATTI:
        shutil.rmtree(FATTI, ignore_errors=True)
        shutil.copytree(cartella, FATTI)
    print(f"{len(tenuti)} ritagli buoni su {len(da_fare)} capi")


if __name__ == "__main__":
    main()
