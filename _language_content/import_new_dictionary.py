"""Extract ten reviewed lexicons into the public multilingual dictionary format.

Usage: python build-new-data.py SOURCE_DIR OUTPUT_DIR
Source files must be named by language slug; no source texts are exported.
Use --merge-catalog to update an existing dictionary data directory. This
retains the order and row files of languages not handled by this importer.
"""
from pathlib import Path
from collections import Counter
import argparse
import json
import re
import unicodedata

LANGUAGES = (
    ("soran", "ソラン語", 2000),
    ("nurketo", "ヌルケト語", 1994),
    ("deltai", "デルタイ語", 1450),
    ("knyuun", "クニューン語", 1073),
    ("fokoi", "フォーコイ語", 1087),
    ("riten", "リーテン語", 1062),
    ("torska", "トルスカ語", 705),
    ("durgu", "ドゥルグ語", 744),
    ("tamak", "タマク語", 736),
    ("karabar", "カラバル語", 2330),
)
GENERAL = re.compile(r"(?P<head>[^　]+)　\[(?P<ipa>[^\]]+)\]　(?P<kana>[^　]+)　【(?P<tag>[^】]+)】(?P<gloss>.+)")
SORAN = re.compile(r"(?P<num>\d{4})　(?P<head>[^　]+)　\[(?P<ipa>[^\]]+)\]　【(?P<native>[^】]+)】　(?P<gloss>.+)")
NURKETO = re.compile(r"(?P<num>\d{4})　(?P<head>[^　]+)　【(?P<tag>[^】]+)】　(?P<gloss>.+)")
KNYUUN = re.compile(r"(?P<num>\d{4})　(?P<head>[^　]+)　\[(?P<ipa>[^\]]+)\]　【(?P<tag>[^】]+)】(?P<gloss>.+)")
KARABAR = re.compile(r"(?P<num>\d{4})　(?P<head>[^　]+)　\[(?P<ipa>[^\]]+)\]　【(?P<tag>[^】]+)】(?P<gloss>[^　]+)(?:　／　(?P<native>[^　]+))?")
SECTION = re.compile(r"^5\.(\d\d)　(.+?)\s*$")
END = re.compile(r"^(ラテン文字順索引|巻末|付録|第[6-9]部|5\.18　アルファベット順索引)")
PRIVATE = re.compile(r"アプリオリ|a[\s-]*priori|未確定|未定稿|暫定案|要確認|解釈保留|開発用|開発メモ|作業メモ|作業用メモ|内部メモ|次稿|台帳|\.tsv\b|\.(?:txt|xlsx?)\b|\b(?:TODO|FIXME|TBD)\b",re.I)
PLACEHOLDER = frozenset(("", "—", "-", "―", "なし", "…"))

def clean(value):
    value = unicodedata.normalize("NFC", (value or "").strip())
    return "" if value in PLACEHOLDER else value

def as_row(values):
    fields = [clean(values.get(k, "")) for k in ("head", "gloss", "ipa", "kana", "native", "tag", "section", "note", "root", "formed")]
    while len(fields) > 2 and not fields[-1]:
        fields.pop()
    return fields

def lexical_metadata(slug, row, line):
    if slug == "soran":
        match = re.match(r"^分野：([^｜]+)｜成立：",line.strip())
        if not match: raise ValueError("missing semantic field")
        return {"section": match[1]}
    if slug == "nurketo":
        match = re.match(r"^語中形：([^｜]+)｜対応表記：([^｜]+)｜分野・層：([^｜]+)｜",line.strip())
        if not match: raise ValueError("missing lexical annotation")
        medial, corresponding, domain = (clean(value) for value in match.groups())
        return {
            "native": corresponding if re.search(r"[\u3400-\u9fff]",corresponding) else "",
            "section": domain if domain != "既存" else "",
            "note" : ("語中形：" + medial) if medial else "",
        }
    if slug == "knyuun":
        match = re.match(r"^語根 (.+?)(?:；|$)",line.strip())
        if not match: raise ValueError("missing root annotation")
        noun_class = re.search(r"(?:^|；)クラス([1-6])(?=$|；)",line.strip())
        return {"root": match[1], "note": ("クラス" + noun_class[1]) if noun_class else ""}
    return {}

def karabar_metadata(values, lines):
    # Root/composition and linguistic usage only. Do not import the
    # development/attestation commentary or comparative notes.
    fields = lines[0].strip().split("；")
    if not fields[0].startswith("語根 "):
        raise ValueError("missing Karabar root")
    notes = []
    for raw in lines[1:]:
        line = raw.strip()
        if not line or re.match(r"^\d{4}　|^5\.|^巻末",line):
            break
        if line.startswith(("クラス形：","語義の区別：","関連形：")) or re.fullmatch(r"[^。]+(?:です|を意味します|を指します)。",line):
            if not PRIVATE.search(line):
                notes.append(line)
    if values["tag"] == "品詞未確定":
        values["tag"] = ""
    return {"root":fields[0].removeprefix("語根 "),
            "formed":next((field.removeprefix("構成 ") for field in fields[1:] if field.startswith("構成 ")), ""),
            "note":"　".join(notes)}

def read_dictionary(src, slug, name, expected):
    source = src.read_text(encoding="utf-8-sig").splitlines()
    if clean(source[0]) != name: raise ValueError(f"{slug}: unexpected source")
    start = max(i for i,line in enumerate(source) if re.match(r"^第5部\s*基礎辞典",line))
    pattern = {"soran": SORAN,"nurketo":NURKETO,"knyuun":KNYUUN,"karabar":KARABAR}.get(slug,GENERAL)
    section = ""
    out = []
    excluded = 0
    seen_numbers = set()
    for i, line in enumerate(source[start+1:],start+1):
        line = line.strip()
        if END.match(line):
            break
        if heading := SECTION.match(line):
            section = re.sub(r"（(?:\d+項目|既存辞典)）$","",heading[2])
            continue
        if not (match := pattern.fullmatch(line)):
            continue
        values = match.groupdict()
        if number := values.get("num"):
            if number in seen_numbers:
                raise ValueError(f"{slug}: duplicate entry ID {number}")
            seen_numbers.add(number)
        if slug == "nurketo" and values["head"] == "〔原綴り未確定〕":
            excluded += 1
            continue
        if section and section != "語彙一覧":
            values["section"] = section
        if slug == "karabar":
            values.update(karabar_metadata(values,source[i+1:i+5]))
        else:
            values.update(lexical_metadata(slug,values,source[i+1]))
        # Only public lexical columns are permitted; notes here are exclusively
        # the separately parsed medial form or noun class.
        row = as_row(values)
        if not row[0] or not row[1] or any(PRIVATE.search(value) for value in row):
            raise ValueError(f"{slug}:{i+1}: invalid or editorial content")
        out.append(row)
    if len(out)+excluded != expected:
        raise ValueError(f"{slug}: expected {expected}, found {len(out)} + {excluded}")
    if slug in ("soran","nurketo","karabar") and seen_numbers != {f"{n:04d}" for n in range(1,expected+1)}:
        raise ValueError(f"{slug}: nonconsecutive IDs")
    duplicate_rows = [row for row,n in Counter(tuple(row) for row in out).items() if n>1]
    if duplicate_rows:
        print(f"{slug}: {len(duplicate_rows)} repeated source rows, removing exact copies only")
        out = [list(row) for row in dict.fromkeys(map(tuple,out))]
    print(f"{slug}: {len(out)} published from {expected}; {excluded} unresolved headwords omitted")
    return out

def write_json(path,value):
    path.write_text(json.dumps(value,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("sources",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--merge-catalog",action="store_true",
                        help="extend existing catalog.json while retaining other languages and their order")
    parser.add_argument("--only",choices=[item[0] for item in LANGUAGES],action="append",
                        help="import only selected language(s), leaving all other row files untouched")
    args = parser.parse_args()
    languages = [item for item in LANGUAGES if not args.only or item[0] in args.only]
    catalog_path = args.output / ("catalog.json" if args.merge_catalog else "catalog-new.json")
    catalog = json.loads(catalog_path.read_text(encoding="utf-8")) if args.merge_catalog else []
    known = {language["id"]:i for i,language in enumerate(catalog)}
    if len(known) != len(catalog):
        raise ValueError("catalog has repeated language IDs")
    dataset = {slug:read_dictionary(args.sources/f"{slug}.txt",slug,name,expected)
               for slug,name,expected in languages}
    args.output.mkdir(parents=True,exist_ok=True)
    for slug,name,_ in languages:
        rows = dataset[slug]
        files = []
        for i,start in enumerate(range(0,len(rows),700),1):
            file = f"{slug}-{i}.json"
            write_json(args.output / file,rows[start:start+700])
            files.append(file)
        entry = {"id":slug,"name":name,"count":len(rows),"files":files}
        if slug in known:
            catalog[known[slug]] = entry
        else:
            catalog.append(entry)
    write_json(catalog_path,catalog)

if __name__ == "__main__":
    main()
