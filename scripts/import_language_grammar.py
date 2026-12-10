"""Convert approved lines from the grammar source edition into site content.

The original files are never copied into the repository. The input is a private
directory with one TXT per language and the separate line-level review manifest.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

CHAPTER = re.compile(r'^([1-4]\.\d{2})[\s　]+(.+)$')
PART = re.compile(r'^第([1-4])部[\s　]*(.+)$')
SUBHEAD = re.compile(r'^【([^】]+)】$')
RULE = re.compile(r'^\s*[━─═—－-]{4,}\s*$')
PAD = re.compile(r'(?:[　\t]+| {2,}) *')
SEPS = re.compile(r'\s*｜\s*')
ALDIA_TABLE = {
    '通常の綴り 語頭の綴り 音価':3,
}
LABELS = ('形','語形','区分','字母','分類','語幹','日本語','音価','音素','用法','格','人称','原語','類','数','項目','位置','動詞','形容詞','時制','機能','意味','列','方言','単数','文','例','系列','比較','規則','種類','環境','綴り','ラテン','語頭','構造','標識','条件','形式','母音','子音','型','IPA','ローマ字','基準')


def trim(line):
    return line.strip()


def find_cells(line):
    return SEPS.split(line) if '｜' in line else PAD.split(line)


def table_width(row, first):
    if first in ALDIA_TABLE:
        return ALDIA_TABLE[first]
    return len(row)


def blocks(lines):
    """Turn blank-delimited source paragraphs into ordered, structured blocks."""
    out=[]
    pending=[]

    def inline_rows(rows):
        if not rows:return
        # Strongly delimited tables or whitespace tables with named columns.
        columns=[find_cells(line) for line in rows]
        first=rows[0]
        width=table_width(columns[0],first)
        if first in ALDIA_TABLE:
            columns=[line.split() for line in rows]
        if (len(rows)>=2 and width>=2 and len(columns[0])==width and
            ('｜' in first or first in ALDIA_TABLE or any(c.startswith(LABELS) for c in columns[0]))):
            n=next((i for i,col in enumerate(columns) if len(col)!=width or any(not c for c in col)),len(columns))
            if n>=2:
                out.append({'kind':'table','headers':columns[0],'rows':columns[1:n]})
                inline_rows(rows[n:])
                return
        # Preserve aligned examples as rows, without guessing column headings.
        if len(rows)>=2 and all(len(col)>=2 and all(col) for col in columns):
            out.append({'kind':'examples','rows':columns})
        elif len(rows)>1:
            out.append({'kind':'lines','lines':rows})
        else:
            out.append({'kind':'paragraph','text':first})

    def flush():
        if pending:
            inline_rows(pending[:])
            pending.clear()
    for line in lines:
        s=trim(line)
        if not s or RULE.fullmatch(s):
            flush()
        elif SUBHEAD.fullmatch(s):
            flush()
            out.append({'kind':'heading','text':s})
        else:
            pending.append(s)
    flush()
    return out


def parse(path, approval, old):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=approval['sha256']:
        raise ValueError(f'{path.name} does not match the reviewed source')
    lines=raw.decode('utf-8-sig').splitlines()
    prohibited=set()
    for a,b in approval.get('omit',[]):
        prohibited.update(range(a,b+1))
    edits={int(k):v for k,v in approval.get('replace',{}).items()}
    intro=[]
    for x in approval['intro']:
        line=edits.get(x,lines[x-1]).strip()
        if line:
            intro.append(line)
    part=None
    item=None
    sections=[]
    stash=[]
    def flush():
        nonlocal stash
        if item is not None:
            item['blocks']=blocks(stash)
        stash=[]
    start,end=approval['main']
    for i in range(start,end+1):
        if i in prohibited:
            continue
        line=edits.get(i,lines[i-1])
        if m:=PART.fullmatch(line):
            flush()
            part=m.group(1)
            sections.append({'id':'part-'+part,'title':line,'part':part,'sections':[]})
            item=sections[-1]
        elif m:=CHAPTER.fullmatch(line):
            flush()
            number=m.group(1)
            if part!=number[0]:raise ValueError(f'{path.stem}: chapter before its part ({number})')
            item={'id':'section-'+number.replace('.','-'),'title':line}
            sections[-1]['sections'].append(item)
        elif item is not None:
            stash.append(line)
    flush()
    if len(sections)!=4 or any(len(x['sections'])<3 for x in sections):raise ValueError(f'{path.stem}: incomplete grammar')
    ids=[s['id'] for part in sections for s in part['sections']]
    if len(set(ids))!=len(ids):raise ValueError(f'{path.stem}: duplicate chapter')
    return {'id':old['id'],'name':old['name'],'native':old['native'],'intro':intro,'parts':sections}


def main():
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path)
    p.add_argument('approval',type=Path)
    p.add_argument('destination',type=Path)
    args=p.parse_args()
    for slug,approval in json.loads(args.approval.read_text()).items():
        target=args.destination/(slug+'.json')
        data=parse(args.source/(slug+'.txt'),approval,json.loads(target.read_text()))
        target.write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
        kinds=Counter(b['kind'] for part in data['parts'] for chapter in [part,*part['sections']] for b in chapter['blocks'])
        print(slug,len(data['parts']),sum(len(part['sections']) for part in data['parts']),dict(kinds))
if __name__=='__main__':
    main()
