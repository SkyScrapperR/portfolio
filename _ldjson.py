#!/usr/bin/env python3
"""Add JSON-LD (Person/ItemList on index, Article per case study) + font preload."""
import json, os, re, glob

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = "https://skyscrapperr.github.io/portfolio"

FONT_TAG = '<link rel="preload" href="{p}assets/fonts/SpaceGrotesk-latin.woff2" as="font" type="font/woff2" crossorigin>\n<link rel="preload" href="{p}assets/fonts/SpaceGrotesk-latin-ext.woff2" as="font" type="font/woff2" crossorigin>\n'

def inject(path, extra_css_links=""):
    with open(path) as f: html = f.read()
    p = "../" if "/case-studies/" in path else ""
    font = FONT_TAG.format(p=p)
    if "rel=\"preload\"" not in html:
        html = html.replace('<link rel="stylesheet"', font + '<link rel="stylesheet"', 1)
    with open(path, "w") as f: f.write(html)

# --- index: Person + ItemList ---
index = os.path.join(ROOT, "index.html")
inject(index)
with open(index) as f: html = f.read()
with open(os.path.join(ROOT, "_projects.json")) as f:
    projects = json.load(f)
items = [{"@type": "ListItem", "position": i + 1,
          "name": p["name"], "url": f"{BASE}/case-studies/{p['slug']}.html"}
         for i, p in enumerate(projects)]
ld = {"@context": "https://schema.org", "@graph": [
    {"@type": "Person", "@id": f"{BASE}/#person", "name": "Skyscraper",
     "alternateName": "SkyScrapperR", "jobTitle": "Web Developer",
     "url": BASE, "sameAs": ["https://github.com/SkyScrapperR"]},
    {"@type": "ItemList", "name": "Proyek Pilihan", "itemListElement": items},
]}
tag = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>"
if "application/ld+json" not in html:
    html = html.replace("</head>", tag + "\n</head>")
with open(index, "w") as f: f.write(html)

# --- case studies: Article ---
for path in sorted(glob.glob(os.path.join(ROOT, "case-studies", "*.html"))):
    inject(path)
    with open(path) as f: html = f.read()
    if "application/ld+json" in html: continue
    slug = os.path.basename(path)[:-5]
    title = re.search(r"<title>(.*?)</title>", html)
    desc = re.search(r'name="description" content="([^"]*)"', html)
    meta = re.search(r'href="([^"]*github\.com/SkyScrapperR/[^"]*)"', html)
    if not (title and desc): continue
    title, desc = title.group(1), desc.group(1)
    proj = next((p for p in projects if p["slug"] == slug), None)
    ld = {"@context": "https://schema.org", "@type": "Article",
          "headline": title, "description": desc,
          "url": f"{BASE}/case-studies/{slug}.html",
          "inLanguage": "id", "author": {"@id": f"{BASE}/#person"},
          "publisher": {"@id": f"{BASE}/#person"},
          "mainEntityOfPage": f"{BASE}/case-studies/{slug}.html"}
    if proj and proj.get("date"):
        ld["datePublished"] = ld["dateModified"] = proj["date"]
    if meta: ld["about"] = {"@type": "SoftwareApplication", "name": title.split(" — ")[0], "url": meta.group(1)}
    tag = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>"
    html = html.replace("</head>", tag + "\n</head>")
    with open(path, "w") as f: f.write(html)
    print("ld+json:", slug)

print("done")
