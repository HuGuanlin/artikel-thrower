"""Rebuild the two OFL web fonts used by the game. No network or game build.

Install fonttools==4.69.1 and brotli==1.2.1, then run this script from any
directory. See README.md for the two upstream font files.
"""
from __future__ import annotations

import argparse
import hashlib
import html
import re
import unicodedata
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ORIGINALS = {
    'NotoSansSC': ('Noto Sans SC', 'OFL.txt'),
    'NotoSansLatin': ('Noto Sans', 'OFL-Latin.txt'),
}
EXTENSIONS = {'.js', '.cjs', '.mjs', '.json', '.html', '.css'}
ESCAPES = re.compile(r'\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))')
GERMAN = 'ÄäÖöÜüßẞ€„“”‚‘’–—…'
# All supported characters in Latin blocks, accents, punctuation, currency,
# arrows, math, enclosed numbers, common symbols and full-width punctuation.
BLOCKS = [
    (0x0020, 0x007E), (0x00A0, 0x036F), (0x1E00, 0x1EFF),
    (0x2000, 0x206F), (0x20A0, 0x20CF), (0x2190, 0x22FF),
    (0x2460, 0x27BF), (0x2C60, 0x2C7F), (0x3000, 0x303F),
    (0xA720, 0xA7FF), (0xAB30, 0xAB6F), (0xFF00, 0xFFEF),
    (0x10780, 0x107BF), (0x1DF00, 0x1DFFF),
]


def source_characters():
    chars = set(GERMAN)
    for folder in (ROOT / 'src', ROOT / 'data', ROOT / 'tools/preview'):
        for path in folder.rglob('*'):
            if not path.is_file() or path.suffix.lower() not in EXTENSIONS:
                continue
            text = path.read_text(encoding='utf-8-sig')
            chars.update(html.unescape(text) if path.suffix == '.html' else text)
            # Regex ranges such as [\u4e00-\u9fff] are not visible copy.
            literals = re.sub(r'\\u[0-9A-Fa-f]{4}-\\u[0-9A-Fa-f]{4}', '', text)
            for match in ESCAPES.finditer(literals):
                cp = int(match[1] or match[2], 16)
                if 0 <= cp <= 0x10FFFF:
                    chars.add(chr(cp))
    # Ignore control characters and variation selectors.
    return {ord(c) for c in chars if
            not unicodedata.category(c).startswith('C')
            and not 0xFE00 <= ord(c) <= 0xFE0F}


def open_font(key, path):
    family, license_file = ORIGINALS[key]
    if not (HERE / license_file).is_file():
        raise ValueError(f'Missing license file: {license_file}')
    font = TTFont(path, recalcTimestamp=False)
    names = font['name']
    if (family not in {names.getDebugName(1), names.getDebugName(16)} or
            'SIL Open Font License, Version 1.1' not in (names.getDebugName(13) or '')):
        raise ValueError(f'Expected an OFL 1.1 copy of {family}')
    axes = {a.axisTag: a for a in font['fvar'].axes} if 'fvar' in font else {}
    if ('wght' not in axes or axes['wght'].minValue > 400 or
            axes['wght'].maxValue < 900 or 'gvar' not in font):
        raise ValueError(f'Expected a variable TrueType {family} covering weights 400 to 900')
    return font


def generate(key, font, points):
    # Subset before instancing so recalculation is limited to shipped glyphs.
    options = subset.Options()
    options.name_IDs = ['*']
    options.name_languages = ['*']
    options.name_legacy = True
    options.recalc_timestamp = False
    options.notdef_outline = True
    options.drop_tables += ['vhea', 'vmtx', 'VORG', 'BASE']
    shrunk = subset.Subsetter(options=options)
    shrunk.populate(unicodes=points)
    shrunk.subset(font)
    limits = {'wght': (400, 400, 900)}
    if any(a.axisTag == 'wdth' for a in font['fvar'].axes):
        limits['wdth'] = 100
    instantiateVariableFont(font, limits, inplace=True, updateFontNames=True)
    font.flavor = 'woff2'
    output = BytesIO()
    font.save(output)
    data = output.getvalue()
    with TTFont(BytesIO(data)) as reopened:
        actual = set(reopened.getBestCmap())
        axes = [(a.axisTag, a.minValue, a.defaultValue, a.maxValue)
                for a in reopened['fvar'].axes]
        if axes != [('wght', 400, 400, 900)] or 'gvar' not in reopened:
            raise ValueError(f'Unexpected axes for {key}: {axes}')
        if not points <= actual:
            raise ValueError(f'Output lost {len(points-actual)} characters in {key}')
        if not all(reopened['name'].getDebugName(i) for i in (0, 13, 14)):
            raise ValueError(f'License information missing from {key}')
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sc', type=Path, required=True, help='Noto Sans SC variable TTF')
    parser.add_argument('--latin', type=Path, required=True, help='Noto Sans variable TTF')
    args = parser.parse_args()
    sc = open_font('NotoSansSC', args.sc)
    latin = open_font('NotoSansLatin', args.latin)
    required = source_characters()
    extra = {i for start, end in BLOCKS for i in range(start, end+1)}
    wanted = required | extra
    primary = wanted & set(sc.getBestCmap())
    supplement = (wanted-primary) & set(latin.getBestCmap())
    missing = required-primary-supplement
    if missing:
        raise ValueError('Missing source characters: ' + ', '.join(f'U+{i:04X} {chr(i)}' for i in sorted(missing)))
    # Finish and verify both fonts before replacing either shipped file.
    outputs = {
        'NotoSansSC': generate('NotoSansSC', sc, primary),
        'NotoSansLatin': generate('NotoSansLatin', latin, supplement),
    }
    for key, data in outputs.items():
        path = HERE / (key + '.woff2')
        path.write_bytes(data)
        print(path.name, len(data), 'bytes, SHA-256', hashlib.sha256(data).hexdigest())
    print('Covered', len(required), 'source characters,',
          sum(0x3400 <= i <= 0x9FFF for i in required), 'CJK')


if __name__ == '__main__':
    main()
