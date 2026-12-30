#!/usr/bin/env python3
"""Regenerate the site catalog from the files inside assets/."""
from pathlib import Path
import json
import hashlib

ROOT=Path(__file__).resolve().parents[1]
CATEGORIES=("photography","paper-cutting","mix")
IMAGE_EXT={".jpg",".jpeg",".png",".webp",".gif",".avif"}
NOTE_EXT={".txt",".md"}
METADATA=ROOT/"data/metadata.json"
meta=json.loads(METADATA.read_text(encoding="utf-8")) if METADATA.exists() else {}
items=[]
for category in CATEGORIES:
    folder=ROOT/"assets"/category
    folder.mkdir(parents=True,exist_ok=True)
    for file in sorted(folder.rglob("*")):
        if not file.is_file() or file.name.startswith(".") or any(p.startswith(".") for p in file.relative_to(folder).parts):
            continue
        ext=file.suffix.lower()
        if ext not in IMAGE_EXT and (category!="mix" or ext not in NOTE_EXT):
            continue
        relative=file.relative_to(ROOT).as_posix()
        info=meta.get(relative,{})
        if info.get("hidden",False):
            continue
        item={"id":hashlib.sha256(relative.encode()).hexdigest()[:16],"category":category,"title":info.get("title",""),"alt":info.get("alt",file.stem),"date":info.get("date",""),"order":info.get("order",9999),"image":relative if ext in IMAGE_EXT else "","note":info.get("note","")}
        for field in ("original", "full", "width", "height"):
            if field in info:
                item[field] = info[field]
        if ext in NOTE_EXT:
            item["note"]=file.read_text(encoding="utf-8").strip()
            item["title"]=item["title"] or file.stem.replace("-"," ").replace("_"," ")
            if not item["note"]: continue
        items.append(item)
items.sort(key=lambda i:(CATEGORIES.index(i["category"]),i["order"],i["id"]))
data=json.dumps(items,ensure_ascii=False,indent=2)
(ROOT/"data/catalog.json").write_text(data+"\n",encoding="utf-8")
# JavaScript mirror allows a preview by double-clicking index.html without a local server.
(ROOT/"data/catalog.js").write_text("window.SITE_CATALOG = "+data+";\n",encoding="utf-8")
print("Catalog updated:",len(items),"entries")
