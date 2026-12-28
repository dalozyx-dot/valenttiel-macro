#!/usr/bin/env python3
"""Respaldo sin IA: corre solo en GitHub (.github/workflows/respaldo.yml) aunque Claude no funcione.
Deja en datos/respaldo.json los discursos oficiales que nadie resumió todavía y los resultados de las
subastas del Tesoro, y renueva la copia del calendario si quedó vieja. No escribe análisis.
Uso:
  python3 respaldo.py            actualiza los archivos
  python3 respaldo.py --subir    además los publica"""
import datetime as dt
import json
import sys
import urllib.request
import zoneinfo

import actualizar
import dichos

RUTA = actualizar.DATOS / "respaldo.json"
TESORO = "https://www.treasurydirect.gov/TA_WS/securities/auctioned?format=json&days=100"
TIPOS = {"Note": "notas", "Bond": "bonos", "TIPS": "TIPS"}  # las que se publican con rendimiento
CALENDARIO_VIEJO = dt.timedelta(hours=8)


def leer(ruta):
    try:
        return json.loads(ruta.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return {}


def discursos(viejos):
    """Lo que está publicado y sin resumir. Si un canal no responde, se conserva lo que ya se sabía de él."""
    lista, fallas = dichos.pendientes()
    nuevos = [{"banco": e["banco"], "titulo": e["titulo"][:200], "cuando": e["cuando"].isoformat(timespec="minutes"), "url": e["url"]} for e in lista]
    d = leer(dichos.ARCHIVO)
    ya = {x["url"] for x in nuevos} | {x["fuente"]["url"] for x in d.get("dichos", [])} | set(d.get("vistos", []))
    desde = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=dichos.DIAS)
    nuevos += [x for x in viejos if x["url"] not in ya and dt.datetime.fromisoformat(x["cuando"]) >= desde]
    return sorted(nuevos, key=lambda x: dt.datetime.fromisoformat(x["cuando"]), reverse=True)[:20], fallas


def subastas(viejas):
    try:
        req = urllib.request.Request(TESORO, headers={"User-Agent": "Mozilla/5.0 (compatible; valenttiel-macro)"})
        with urllib.request.urlopen(req, timeout=40) as r:
            todas = json.load(r)
        ny, out = zoneinfo.ZoneInfo("America/New_York"), []
        for x in todas:
            anos = str(x.get("originalSecurityTerm") or "").removesuffix("-Year")
            if x.get("type") not in TIPOS or not anos.isdigit() or not x.get("highYield"):
                continue
            t = dt.datetime.strptime(x["competitiveAuctionCloseDate"][:10] + " " + x["competitiveAuctionCloseTime"], "%Y-%m-%d %I:%M %p").replace(tzinfo=ny)
            out.append({"cuando": t.astimezone(dichos.AR).isoformat(timespec="minutes"), "tipo": TIPOS[x["type"]], "anos": int(anos),
                        "tasa": f'{float(x["highYield"]):.3f}'.replace(".", ",") + "%",
                        "cobertura": f'{float(x["bidToCoverRatio"]):.2f}'.replace(".", ",") if x.get("bidToCoverRatio") else ""})
        if not out:
            raise ValueError("lista vacía")
        out.sort(key=lambda x: x["cuando"], reverse=True)
        for i, x in enumerate(out):
            x["anterior"] = next((y["tasa"] for y in out[i + 1:] if (y["tipo"], y["anos"]) == (x["tipo"], x["anos"])), "")
        desde = (dt.datetime.now(dichos.AR) - dt.timedelta(days=8)).isoformat()
        return [x for x in out if x["cuando"] >= desde], []
    except Exception as x:
        return viejas, [f"Tesoro: {x}"]


def main():
    viejo = leer(RUTA)
    ds, f1 = discursos(viejo.get("discursos", []))
    ss, f2 = subastas(viejo.get("subastas", []))
    nuevo = {"discursos": ds, "subastas": ss}
    if nuevo != {k: viejo.get(k) for k in nuevo}:
        nuevo["actualizado"] = dt.datetime.now(dichos.AR).isoformat(timespec="seconds")
        RUTA.write_text(json.dumps(nuevo, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    leido = leer(actualizar.DATOS / "mundo.json").get("leido")
    if not leido or dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(leido.replace("Z", "+00:00")) > CALENDARIO_VIEJO:
        actualizar.mundo()
    print(f"{len(ds)} discursos sin resumir, {len(ss)} subastas.", *[f"No respondió: {x}" for x in f1 + f2], sep="\n")
    if sys.argv[1:] == ["--subir"]:
        actualizar.subir("Respaldo automático")
    if len(f1) == len(dichos.CANALES) and f2:
        sys.exit("No respondió ninguna fuente.")


if __name__ == "__main__":
    main()
