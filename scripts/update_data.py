"""Refresh the data behind the site. Run daily by .github/workflows/update_site.yml.

  Publications  OpenAlex, matched on ORCID   -> data/publications.json
  News          BiofuelAi's website          -> data/news.json
  Repositories  GitHub                       -> data/repos.json

Hand-written entries are never overwritten. If a source is unavailable its data
is left as it was. Standard library only.
"""
import difflib
import html
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
ORCID = "0000-0002-2660-1029"
GITHUB_USER = "benmola"
NEWS_API = ("https://biofuelai.com/wp-json/wp/v2/posts?per_page=50"
            "&_fields=date,title,link,content")
NEWS_LATEST = 4    # newest company posts to keep, whoever they are about
NEWS_ABOUT_ME = 5  # plus the newest posts that name me
PREPRINT_SERVERS = ("arxiv", "biorxiv", "chemrxiv", "ssrn", "engrxiv")


def fetch(url):
    headers = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as r:
        return json.load(r)


def read(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def write(name, value):
    (DATA / name).write_text(json.dumps(value, ensure_ascii=False, indent=4) + "\n",
                             encoding="utf-8", newline="\n")


def text(markup):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", markup or ""))).strip()


def key(title):
    return re.sub(r"[^a-z0-9]+", " ", text(title).lower()).strip()


def same(a, b):
    a, b = key(a), key(b)
    return a == b or a.startswith(b) or b.startswith(a) or difflib.SequenceMatcher(None, a, b).ratio() > 0.92


def kind(work):
    source = (work.get("primary_location") or {}).get("source") or {}
    name = (source.get("display_name") or "").lower()
    if any(s in name for s in PREPRINT_SERVERS):
        return "preprint"
    if source.get("type") == "repository" or not name:
        return None  # datasets, repository copies and incomplete records
    if source.get("type") == "conference" or re.search(
            r"proceedings|conference|symposium|control transactions", name):
        return "conference"
    return "journal" if work["type"] in ("article", "review") else None


def abstract(work):
    index = work.get("abstract_inverted_index") or {}
    return " ".join(w for _, w in sorted((i, w) for w, places in index.items() for i in places))


def europe_pmc(link):
    """Some publishers withhold abstracts from OpenAlex; Europe PMC often has them."""
    doi = link.split("doi.org/")[-1]
    found = fetch("https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&query="
                  + urllib.parse.quote(f'DOI:"{doi}"'))["resultList"]["result"]
    return text(found[0].get("abstractText")) if found else ""


def update_publications():
    data = read("publications.json")
    known = data["publications"]
    url = (f"https://api.openalex.org/works?filter=author.orcid:{ORCID}"
           "&per-page=100&sort=publication_date:desc")
    added = []
    for work in fetch(url)["results"]:
        title, link, type_ = text(work.get("title")), work.get("doi"), kind(work)
        if not (title and link and type_ and link.startswith("https://")):
            continue
        match = next((p for p in known if p["url"].lower() == link.lower() or same(p["title"], title)), None)
        if match and not (match["type"] == "preprint" and type_ != "preprint"):
            continue
        if match:  # a preprint has now been published
            known.remove(match)
        source = work["primary_location"]["source"]["display_name"]
        volume = (work.get("biblio") or {}).get("volume")
        known.append({
            "title": title,
            "authors": ", ".join(a["author"]["display_name"] for a in work["authorships"]),
            "venue": f"{source}, vol. {volume}" if volume else source,
            "year": str(work["publication_year"]),
            "type": type_,
            "abstract": abstract(work) or (match or {}).get("abstract", ""),
            "url": link,
        })
        added.append(title)
    filled = 0
    for p in known:
        if not p["abstract"] and "doi.org/" in p["url"]:
            p["abstract"] = europe_pmc(p["url"])
            filled += bool(p["abstract"])
    if added or filled:
        known.sort(key=lambda p: -int(p["year"]))
        write("publications.json", data)
    return f"{len(added)} new {added}, {filled} abstracts filled in"


def update_news():
    posts = [{"date": p["date"][:10], "title": text(p["title"]["rendered"]), "url": p["link"],
              "about_me": "Dekhici" in p["content"]["rendered"]}
             for p in fetch(NEWS_API) if re.match(r"https://(www\.)?biofuelai\.com/", p["link"])]
    if not posts:
        raise ValueError("no posts returned")
    posts.sort(key=lambda p: p["date"], reverse=True)
    mine = [p for p in posts if p["about_me"]][:NEWS_ABOUT_ME]
    keep = [p for p in posts if p in posts[:NEWS_LATEST] or p in mine]
    write("news.json", keep)
    return f"{len(keep)} posts"


def update_repos():
    """Refresh the listed repositories. Any other repository of mine with the
    GitHub topic "portfolio" is added automatically."""
    data = read("repos.json")
    live = {r["name"]: r for r in fetch(f"https://api.github.com/users/{GITHUB_USER}/repos?per_page=100")}
    listed = {r["name"] for r in data}
    for name, repo in live.items():
        if name not in listed and "portfolio" in repo.get("topics", []):
            data.append({"name": name, "title": name, "group": "other", "about": repo["description"] or ""})
    for entry in data:
        repo = live.get(entry["name"])
        if repo:
            entry.update(stars=repo["stargazers_count"], language=repo["language"])
    write("repos.json", data)
    return f"{len(data)} repositories"


def main():
    failed = 0
    for job in (update_publications, update_news, update_repos):
        try:
            print(f"{job.__name__}: {job()}")
        except Exception as error:  # one source being down must not stop the others
            failed += 1
            print(f"::warning::{job.__name__} skipped: {error!r}")
    sys.exit(1 if failed == 3 else 0)


if __name__ == "__main__":
    main()
