"""Render the data-driven parts of index.html.

Sources, all in data/: publications.json, news.json, linkedin.json, repos.json
and the "activities" list in cv_data.json. Edit those files, then run:

    python scripts/build_site.py
"""
import json
import re
from datetime import date
from html import escape
from itertools import groupby
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ME = "Benaissa Dekhici"
# Activities shown up front; everything else goes under "Earlier and other activities".
FEATURED = 6


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def publications():
    out = []
    items = sorted(load("publications.json")["publications"], key=lambda p: -int(p["year"]))
    for year, group in groupby(items, key=lambda p: p["year"]):
        out.append(f'<div class="year"><h3>{escape(year)}</h3><ul>')
        for p in group:
            authors = escape(p["authors"]).replace(ME, f"<b>{ME}</b>")
            out.append(f'<li data-type="{escape(p["type"])}"><a href="{escape(p["url"])}">{escape(p["title"])}</a>')
            out.append(f'<p>{authors}</p><p>{escape(p["venue"])}</p>')
            if p.get("abstract"):
                out.append(f'<details><summary>Abstract</summary><p>{escape(p["abstract"])}</p></details>')
            out.append("</li>")
        out.append("</ul></div>")
    return "\n".join(out)


def talk(a):
    text = re.sub(r"\s*Available on YouTube \((\S+?)\)\.?", r' <a href="\1">Watch on YouTube</a>',
                  escape(a["description"], quote=False))
    return (f'<li><span class="when">{escape(a["date"])}</span><div><strong>{escape(a["event"])}</strong>'
            f'<p>{escape(a["location"])}. {text}</p></div></li>')


def talks():
    items = load("cv_data.json")["activities"]
    first, rest = items[:FEATURED], items[FEATURED:]
    return "\n".join(['<ul class="talks">', *map(talk, first), "</ul>",
                      '<details class="more"><summary>Earlier and other activities</summary><ul class="talks">',
                      *map(talk, rest), "</ul></details>"])


def news():
    items = load("news.json") + load("linkedin.json")
    items.sort(key=lambda n: n["date"], reverse=True)
    out = ['<ul class="news">']
    for n in items:
        day = date.fromisoformat(n["date"])
        source = "LinkedIn" if "linkedin.com/" in n["url"] else "BiofuelAi"
        out.append(f'<li><p class="when">{day.day} {day:%B %Y}, {source}</p>'
                   f'<a href="{escape(n["url"])}">{escape(n["title"])}</a></li>')
    return "\n".join([*out, "</ul>"])


def repos(group):
    out = ['<ul class="repos">']
    for r in load("repos.json"):
        if r["group"] != group:
            continue
        facts = [{"Jupyter Notebook": "Python notebooks"}.get(r.get("language"), r.get("language"))]
        if r.get("stars"):
            facts.append(f'{r["stars"]} star' + ("s" if r["stars"] > 1 else ""))
        demo = f' <a href="{escape(r["demo"])}">Open in Colab</a>' if r.get("demo") else ""
        out.append(f'<li><h4><a href="https://github.com/benmola/{escape(r["name"])}">{escape(r["title"])}</a></h4>'
                   f'<p>{escape(r["about"])}{demo}</p><p class="tools">{escape(", ".join(filter(None, facts)))}</p></li>')
    return "\n".join([*out, "</ul>"])


def main():
    page = ROOT / "index.html"
    html = page.read_text(encoding="utf-8")
    for name, content in (
            ("news", news()), ("repos-digestion", repos("digestion")), ("repos-other", repos("other")),
            ("publications", publications()), ("talks", talks())):
        pattern = rf"(<!-- build:{name} -->\n).*?(<!-- /build:{name} -->)"
        html, n = re.subn(pattern, lambda m: m[1] + content + "\n" + m[2], html, flags=re.S)
        if n != 1:
            raise SystemExit(f"Expected one build:{name} block in index.html, found {n}")
    page.write_text(html, encoding="utf-8", newline="\n")
    print("Updated index.html")


if __name__ == "__main__":
    main()
