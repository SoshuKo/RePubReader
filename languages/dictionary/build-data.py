"""Build the public multilingual lexicon (no source documents are copied).

Usage from the repository root:
  python languages/dictionary/build-data.py DIRECTORY
DIRECTORY contains the ten source text files named by language slug.
"""
import argparse
import collections
import json
import re
from pathlib import Path
import unicodedata

ROOT = Path(__file__).resolve().parent
LANGUAGES = [
    ("aldia", "アルディア語", 3459),
    ("germania", "ゲルタニア語", 513),
    ("trini", "トリーニ語", 543),
    ("metia", "ミーティア語", 592),
    ("nigra", "ニグラ語", 550),
    ("nyaugatil", "ニャウガティル語", 550),
    ("valaria", "ヴァラリア語", 585),
    ("south-valaria", "南方ヴァラリア語", 595),
    ("lefal", "レファル語", 585),
    ("lotraz", "ロトラズ語", 596),
]
SECTION = re.compile(r"^5\.(\d\d)\s+(.+?)\s*$")
ENTRY = re.compile(r"(.+?)　\[([^\]]+)\]　(.+?)　【([^】]+)】(.+)")
REGIONAL = re.compile(r"(.+?)　【([^】]+)】(.+)")
EXCLUDE = re.compile(r"未確定|未定稿|解釈保留|仮見出し|仮訳|暫定訳|語義推定|(?:TODO|TBD|FIXME)\b")
INTERNAL = re.compile(r"台帳|\.(?:tsv|txt|xlsx?)\b|開発メモ|要確認|検討中|仮置き|作業用|差し替え")
RELEASE_NOTES = {
    ("south-valaria", "iludtie"): "複数専用として収録。",
    ("south-valaria", "fratsana"): "異綴り：frastana／фрастана",
}

def normalized(value):
    return unicodedata.normalize("NFC", str(value)).strip() if value is not None else ""

def row(head, gloss, ipa="", kana="", native="", tag="", section="", note="", root="", formed=""):
    """Public row fields: head gloss ipa kana native tag section note root formed."""
    fields = [normalized(v) for v in (head, gloss, ipa, kana, native, tag, section, note, root, formed)]
    if not fields[0] or not fields[1] or INTERNAL.search(" ".join(fields)):
        raise ValueError(("invalid or private-looking public field", fields[:2]))
    while not fields[-1]:
        fields.pop()
    return fields

def read_text(path, slug, name, expected):
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    if normalized(lines[0]) != name:
        raise ValueError(f"{slug}: unexpected source title")
    start = max(i for i, line in enumerate(lines) if re.match(r"^第5部\s*基礎辞典", line))
    section = ""
    section_no = ""
    entries = []
    main_count = skipped = regional = 0
    dialect_headings = ("ハーレイズ", "アルモナ西部", "アルモナ東部", "ウォール", "イシュテルヴィア")
    for line in lines[start+1:]:
        text = line.strip()
        if re.match(r"^(巻末|付録|索引)", text):
            break
        heading = SECTION.fullmatch(text)
        if heading:
            section_no, section = heading.groups()
            section = re.sub(r"（\d+項目）$", "", section)
        if not section_no or section_no == "01":
            continue
        m = ENTRY.fullmatch(text)
        if m:
            main_count += 1
            orth, ipa, kana, tag, gloss = m.groups()
            parts = orth.split("　")
            if len(parts) > 2:
                raise ValueError(f"{slug}: unexpected orthography")
            head, *native = parts
            note = RELEASE_NOTES.get((slug, head), "")
            if (slug, head) == ("south-valaria", "iludtie"):
                gloss = gloss.partition("〔")[0]
            elif EXCLUDE.search(gloss):
                skipped += 1
                continue
            elif (slug, head) == ("south-valaria", "fratsana"):
                gloss = gloss.partition("〔")[0]
            entries.append(row(head, gloss, ipa, kana, next(iter(native), ""), tag, section, note))
        elif slug == "aldia" and section_no == "16":
            if text.startswith("語義　｜　") or not text:
                continue
            if "　｜　" in text:
                gloss, *forms = text.split("　｜　")
                if len(forms) != len(dialect_headings):
                    raise ValueError(f"{slug}: malformed dialect table")
                grouped = collections.defaultdict(list)
                for dialect, form in zip(dialect_headings, forms):
                    for variant in form.split("／"):
                        grouped[variant].append(dialect)
                for form, dialects in grouped.items():
                    entries.append(row(form, gloss, tag="方言対照", section=section, note="・".join(dialects)))
                    regional += 1
            elif (m := REGIONAL.fullmatch(text)):
                forms, dialect, glosses = m.groups()
                forms, glosses = forms.split("／"), glosses.split("／")
                if len(forms) == 1:
                    entries.append(row(forms[0], "／".join(glosses), tag="地域の語", section=section, note=dialect))
                    regional += 1
                elif len(forms) == len(glosses):
                    for form, gloss in zip(forms, glosses):
                        entries.append(row(form, gloss, tag="地域の語", section=section, note=dialect))
                        regional += 1
                else:
                    raise ValueError(f"{slug}: malformed regional entries")
    if main_count != expected:
        raise ValueError(f"{slug}: expected {expected} formatted dictionary rows, got {main_count}")
    print(f"{name}: {len(entries)} public rows ({main_count} core rows, {skipped} omitted, {regional} regional)")
    return entries

def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

def main():
    p = argparse.ArgumentParser()
    p.add_argument("sources", type=Path)
    args = p.parse_args()
    data = ROOT / "data"
    data.mkdir(exist_ok=True)
    manifest = []
    for slug, name, expected in LANGUAGES:
        entries = read_text(args.sources / (slug + ".txt"), slug, name, expected)
        files = []
        for i, start in enumerate(range(0, len(entries), 700), 1):
            filename = f"{slug}-{i}.json"
            write_json(data / filename, entries[start:start+700])
            files.append(filename)
        manifest.append({"id":slug, "name":name, "count":len(entries), "files":files})
    catalog_path = data / "catalog.json"
    existing = json.loads(catalog_path.read_text(encoding="utf-8")) if catalog_path.exists() else []
    core = {item["id"] for item in manifest}
    write_json(catalog_path, manifest + [item for item in existing if item["id"] not in core])

if __name__ == "__main__":
    main()
