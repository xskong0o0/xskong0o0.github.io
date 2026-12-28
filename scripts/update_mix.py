#!/usr/bin/env python3
"""Build a portable fallback index from HTML documents inside mix/."""
from pathlib import Path
from html.parser import HTMLParser
from datetime import date
import hashlib
import json
import re

ROOT=Path(__file__).resolve().parents[1]
FOLDER=ROOT/"mix"

class PageHead(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.head=True
        self.in_title=False
        self.title=[]
        self.meta={}
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if tag=="body": self.head=False
        if not self.head:return
        if tag=="title":self.in_title=True
        if tag=="meta" and values.get("name"):
            key=values["name"].lower()
            self.meta.setdefault(key,[]).append(values.get("content",""))
    def handle_endtag(self,tag):
        if tag=="title":self.in_title=False
        elif tag=="head":self.head=False
    def handle_data(self,data):
        if self.head and self.in_title:self.title.append(data)

def valid_date(value):
    if not isinstance(value,str):return False
    try:date.fromisoformat(value[:10])
    except ValueError:return False
    return bool(re.match(r"^\d{4}-\d{2}-\d{2}(?:T|$)",value))

def filename_date(name):
    match=re.match(r"^(\d{4})[-_](\d{2})[-_](\d{2})(?:[-_ .]|$)",name) or re.match(r"^(\d{2})(\d{2})(\d{2})(?:[-_ .]|$)",name)
    if not match:return ""
    year,month,day=match.groups()
    if len(year)==2:year="20"+year
    value=f"{year}-{month}-{day}"
    return value if valid_date(value) else ""

FOLDER.mkdir(exist_ok=True)
pages=[]
for file in sorted(FOLDER.rglob("*")):
    if not file.is_file() or file.suffix.lower() not in {".html",".htm"}:continue
    if any(p.startswith(".") for p in file.relative_to(FOLDER).parts):continue
    data=file.read_bytes()
    parser=PageHead()
    parser.feed(data.decode("utf-8-sig",errors="replace"))
    meta=parser.meta
    def one(names):
        return next((v.strip() for name in names for v in meta.get(name,[]) if v.strip()),"")
    cats=[]
    for name in ("tag","tags","category","categories"):
        for value in meta.get(name,[]):
            for tag in re.split(r"[,;|]",value):
                if tag.strip() and tag.strip().lower() not in [c.lower() for c in cats]:cats.append(tag.strip())
    created=one(("date","created","createdat","published","publish-date"))
    if not valid_date(created):created=filename_date(file.name)
    pages.append({
        "path":file.relative_to(ROOT).as_posix(),
        "title":"".join(parser.title).strip() or re.sub(r"[_-]+"," ",file.stem),
        "description":one(("description",)),
        "categories":cats,
        "date":created,
        "sha":hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest(),
    })
pages.sort(key=lambda p:p["path"])
pages.sort(key=lambda p:p["date"],reverse=True)
payload=json.dumps(pages,ensure_ascii=False,indent=2)
(FOLDER/"pages.json").write_text(payload+"\n",encoding="utf-8")
(FOLDER/"pages.js").write_text("window.MIX_PAGES = "+payload+";\n",encoding="utf-8")
print("Mix pages indexed:",len(pages))
