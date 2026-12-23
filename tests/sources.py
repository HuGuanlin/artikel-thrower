"""Optional offline check of dictionary locations against user-supplied files.

Run with Python 3.10+ and Node from the repository root:
    python tests/sources.py <directory>
For PDFs install pypdfium2. A directory containing only nouns.csv also works.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / 'src'
REPORT = ROOT / 'build' / 'qa' / 'sources.json'
ARTICLES = {'m': 'der', 'n': 'das', 'f': 'die'}
# Reviewed headword senses, independent of the IDs or current lesson position.
# An alternative gender in the CSV can be a different meaning, a proper name,
# or a regional variant. This is the taught article for the *given* meaning.
SENSES = {
    'Bus': ('der', '公交车'), 'Taxi': ('das', '出租车'),
    'Kaffee': ('der', '咖啡'), 'Foto': ('das', '照片'),
    'Reis': ('der', '大米'), 'Orange': ('die', '橙子'),
    'Laden': ('der', '店铺'), 'Mode': ('die', '时尚'),
    'Lauch': ('der', '韭葱'), 'Butter': ('die', '黄油'),
    'Schild': ('das', '指示牌'), 'Post': ('die', '邮局'),
    'Gang': ('der', '过道'), 'Luft': ('die', '空气'),
    'Teller': ('der', '盘子'), 'Schnitzel': ('das', '炸肉排'),
    'Braten': ('der', '烤肉'), 'Koch': ('der', '厨师'),
    'Messer': ('das', '刀'), 'Tee': ('der', '茶'),
    'Keks': ('der', '饼干'), 'Mund': ('der', '嘴'),
    'Husten': ('der', '咳嗽'), 'Alter': ('das', '年龄'),
    'Trikot': ('das', '球衣'), 'Sieg': ('der', '胜利'),
    'Hut': ('der', '礼帽'), 'Tor': ('das', '大门'),
    'Rasen': ('der', '草坪'), 'Nebel': ('der', '雾'),
    'Tempo': ('das', '速度'), 'Bar': ('die', '酒吧'),
    'Lift': ('der', '电梯'), 'Kiste': ('die', '箱子'),
    'Laster': ('der', '卡车'),
}


def read_course():
    # Keep the JS route the single source of truth for levels and lesson numbers.
    script = "process.stdout.write(JSON.stringify(require('./course.cjs').lessons))"
    return json.loads(subprocess.check_output(['node', '-e', script], cwd=GAME))


def normalize(s):
    return unicodedata.normalize('NFC', s).strip()


def pdf_pages(directory, key):
    import pypdfium2 as pdfium
    with pdfium.PdfDocument(directory / (key + '.pdf')) as book:
        for index in range(len(book)):
            page = book[index]
            textpage = page.get_textpage()
            try:
                raw = textpage.get_text_range()
                text = normalize(raw.replace('\r', '').replace('\ufffe', '').replace('\xad', ''))
                # In these two Goethe B1 columns PDFium loses the line break
                # separating adjacent dictionary entries. Keep the fix local.
                if key == 'goethe-b1':
                    text = text.replace('Feriendie Fernbedienung', 'Ferien\ndie Fernbedienung')
                    text = text.replace('zusammen/zusammendie Zusammenarbeit',
                                        'zusammen/zusammen\ndie Zusammenarbeit')
                yield index + 1, re.sub(r'[ \t]+', ' ', text)
            finally:
                textpage.close()
                page.close()


def source_match(page, article, noun):
    # Goethe lists break long lemma headers across lines, often inserting the
    # right-column example after a hyphen. Only join an exact prefix/suffix.
    head = r'(?m)^\s*(?:\d+\s+)?' + article + r'[ \t]+'
    tail = r'(?![\w-])'
    if re.search(head + re.escape(noun) + tail, page):
        return True
    for i in range(3, len(noun)-1):
        split = re.escape(noun[:i]) + r'-[^\n]*\n\s*' + re.escape(noun[i:])
        if re.search(head + split + tail, page):
            return True
    return False


def csv_rows(directory, names):
    by_name = defaultdict(list)
    by_line = {}
    with (directory / 'nouns.csv').open('r', encoding='utf-8-sig', newline='') as stream:
        rows = csv.DictReader(stream)
        for row in rows:
            noun = normalize(row['lemma'])
            if noun not in names:
                continue
            genders = {
                ARTICLES[k] for col, k in row.items()
                if col.startswith('genus') and k in ARTICLES
            }
            singular = {form.strip() for col, form in row.items()
                        if col.startswith('nominativ singular') and form}
            genitives = {form.strip() for col, form in row.items()
                         if col.startswith('genitiv singular') and form}
            info = {'line': rows.line_num, 'word': noun, 'pos': row['pos'],
                    'articles': sorted(genders), 'singular': sorted(singular),
                    'genitives': sorted(genitives)}
            by_name[noun].append(info)
            by_line[rows.line_num] = info
    return by_name, by_line


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='Directory holding nouns.csv or source PDFs')
    directory = parser.parse_args().directory
    refs = json.loads((ROOT / 'data' / 'sources.json').read_text(encoding='utf8'))
    pdfs = [k for k in refs if k != 'gn' and (directory / (k + '.pdf')).is_file()]
    use_csv = (directory / 'nouns.csv').is_file()
    if not (use_csv or pdfs):
        parser.error('No recognized source files. See tests/README.md for the filenames.')
    words = [w for lesson in read_course() for w in lesson['words']]
    try:
        pages = {k: dict(pdf_pages(directory, k)) for k in pdfs}
    except ModuleNotFoundError as e:
        if e.name != 'pypdfium2':
            raise
        parser.error('PDF checks require pypdfium2.')
    by_name, by_line = csv_rows(directory, {w['word'] for w in words}) if use_csv else ({}, {})
    checked, skipped, errors = Counter(), Counter(), []
    for item in words:
        uid, word, article, source, page = (item[k] for k in ('id', 'word', 'article', 'source', 'page'))
        if source == 'gn' and use_csv:
            row = by_line.get(page)
            if (not row or row['word'] != word or article not in row['articles']
                    or word not in row['singular'] or 'Substantiv' not in row['pos']
                    or {'Eigenname', 'Nachname', 'Toponym'} & set(row['pos'].split(','))):
                errors.append([uid, source, page, 'CSV location, noun, singular or gender mismatch'])
            genders = {a for variant in by_name.get(word, []) for a in variant['articles']}
            if len(genders) > 1 and SENSES.get(word) != (article, item['zh']):
                errors.append([uid, source, page, 'Review multiple genders for this meaning'])
        elif source in pages:
            if not source_match(pages[source].get(page, ''), article, word):
                errors.append([uid, source, page, 'PDF headword mismatch'])
        else:
            skipped[source] += 1
            continue
        checked[source] += 1

    report = {'checked': checked, 'skipped': skipped, 'errors': errors}
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f'Checked {sum(checked.values())}, skipped {sum(skipped.values())}, errors {len(errors)}')
    print('Details in build/qa/sources.json')
    return int(bool(errors) or not checked)


if __name__ == '__main__':
    sys.exit(main())
