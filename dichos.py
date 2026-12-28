#!/usr/bin/env python3
"""Discursos y entrevistas de bancos centrales, leídos de sus canales oficiales.
Uso:
  python3 dichos.py          lista lo publicado en los últimos 10 días que todavía no está en datos/dichos.json
  python3 dichos.py URL      muestra el texto de un discurso (solo de los sitios oficiales de abajo)
Para publicar los resúmenes: python3 actualizar.py --dichos X.json"""
import concurrent.futures as cf
import datetime as dt
import email.utils
import html
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

DIAS = 10
AR = dt.timezone(dt.timedelta(hours=-3))
ARCHIVO = pathlib.Path(__file__).resolve().parent / "datos" / "dichos.json"
# nombre, canal, qué entradas cuentan como dichos (por título, enlace o descripción)
CANALES = [
    ("Fed", "https://www.federalreserve.gov/feeds/speeches.xml", r"."),
    ("Fed", "https://www.federalreserve.gov/feeds/testimony.xml", r"."),
    ("Fed", "https://www.federalreserve.gov/feeds/press_monetary.xml", r"FOMC statement|Minutes of the Federal Open Market"),
    ("BCE", "https://www.ecb.europa.eu/rss/press.html", r"/press/(key|inter|press_conference)/"),
    ("Banco de Inglaterra", "https://www.bankofengland.co.uk/rss/speeches", r"."),
    ("Banco de Japón", "https://www.boj.or.jp/en/rss/whatsnew.xml", r"^(Speech|Remarks|Summary of Opinions|Statement on Monetary)"),
    ("Banco de Canadá", "https://www.bankofcanada.ca/content_type/speeches/feed/", r"bankofcanada\.ca/20\d\d/"),
    ("Banco Nacional Suizo", "https://www.snb.ch/public/en/rss/speeches", r"."),
    # El BIS junta a los demás: Fed de Nueva York, RBA, RBNZ y otros.
    ("BIS", "https://www.bis.org/doclist/cbspeeches.rss", r"Federal Reserve Bank of|Reserve Bank of (Australia|New Zealand)|People's Bank of China"),
]
SITIOS = {urllib.parse.urlparse(c[1]).hostname.replace("www.", "") for c in CANALES}


def oficial(url):
    u = urllib.parse.urlparse(url)
    h = (u.hostname or "").replace("www.", "")
    return u.scheme in ("http", "https") and h in SITIOS


def bajar(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; valenttiel-macro)"})
    with urllib.request.urlopen(req, timeout=25) as r:
        if not oficial(r.url):
            raise ValueError("redirige fuera del sitio oficial")
        return r.read(4_000_000), r.headers.get_content_type()


def limpio(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<!\[CDATA\[|\]\]>|<[^>]+>", " ", s))).strip()


def fecha(s):
    try:
        t = email.utils.parsedate_to_datetime(re.sub(r"\bZ$", "+0000", s))
    except (TypeError, ValueError):
        t = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    return (t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)).astimezone(AR)


def leer(canal):
    nombre, url, filtro = canal
    xml = bajar(url)[0].decode("utf-8", "replace")
    out = []
    for it in re.findall(r"<(?:item|entry)\b.*?</(?:item|entry)>", xml, re.S):
        def g(*ns):
            for n in ns:
                m = re.search(rf"<{n}\b[^>]*>(.*?)</{n}>", it, re.S)
                if m and limpio(m[1]):
                    return limpio(m[1])
            return ""
        e = {"banco": nombre, "titulo": g("title"), "url": re.sub(r"(?<!:)//", "/", g("link")).replace("http://", "https://"), "detalle": g("description")[:220]}
        if not re.search(filtro, e["titulo"]) and not re.search(filtro, e["url"]) and not re.search(filtro, e["detalle"]):
            continue
        try:
            e["cuando"] = fecha(g("pubDate", "dc:date", "updated"))
        except ValueError:
            continue
        out.append(e)
    return out


def pendientes():
    try:
        d = json.loads(ARCHIVO.read_text(encoding="utf-8"))
    except FileNotFoundError:
        d = {}
    ya = {x["fuente"]["url"] for x in d.get("dichos", [])} | set(d.get("vistos", []))
    desde, todos, fallas = dt.datetime.now(AR) - dt.timedelta(days=DIAS), [], []
    with cf.ThreadPoolExecutor(len(CANALES)) as ex:
        for c, f in [(c, ex.submit(leer, c)) for c in CANALES]:
            try:
                todos += f.result()
            except Exception as x:
                fallas.append(f"{c[0]} ({c[1]}): {x}")
    lista = sorted((e for e in todos if e["cuando"] >= desde and e["url"] not in ya), key=lambda e: e["cuando"], reverse=True)
    return lista, fallas


def texto(url):
    if not oficial(url):
        sys.exit("Solo se leen los sitios oficiales: " + ", ".join(sorted(SITIOS)))
    cuerpo, tipo = bajar(url)
    if "pdf" in tipo:
        sys.exit("Es un PDF: leelo con WebFetch.")
    s = cuerpo.decode("utf-8", "replace")
    pdfs = sorted({urllib.parse.urljoin(url, x) for x in re.findall(r'href="([^"]+\.pdf)"', s)})
    s = re.sub(r"<!--.*?-->|<(script|style|nav|header|footer|noscript|svg|button|form)\b.*?</\1>", " ", s, flags=re.S | re.I)
    m = re.search(r"<main\b.*?</main>|<article\b.*?</article>", s, re.S | re.I)
    s = re.sub(r"\s+", " ", m[0] if m else s)  # las etiquetas partidas en varias líneas no se cuelan como texto
    s = re.sub(r"</(p|h\d|li|div|blockquote)>|<br ?/?>", "\n", s, flags=re.I)
    t = "\n".join(p for p in (limpio(p) for p in s.split("\n")) if len(p) > 40)
    if len(t) < 1500 and pdfs:  # el Banco de Japón y otros publican solo una portada con el PDF
        t += "\nEl texto completo está en PDF, leelo con WebFetch:\n" + "\n".join(pdfs[:3])
    return t


if __name__ == "__main__":
    if len(sys.argv) == 2:
        print(texto(sys.argv[1])[:45000])
    else:
        lista, fallas = pendientes()
        for e in lista:
            print(f"- {e['cuando'].isoformat(timespec='minutes')} | {e['banco']} | {e['titulo']}\n  {e['url']}\n  {e['detalle']}")
        print(f"{len(lista)} sin resumir de los últimos {DIAS} días.")
        for x in fallas:
            print("No respondió:", x)
