"""Build the extension package using only the tracked runtime folders."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
base = Path(__file__).resolve().parent
runtime = base / 'extension'
manifest = json.loads((runtime / 'manifest.json').read_text(encoding='utf-8'))
locales = sorted((runtime / '_locales').glob('*/messages.json'))
assert manifest['default_locale'] in {p.parent.name for p in locales}
for path in locales:
    text = json.loads(path.read_text(encoding='utf-8'))
    for field, limit in [('name', 75), ('description', 132)]:
        key = manifest[field].removeprefix('__MSG_').removesuffix('__')
        assert 0 < len(text[key]['message']) <= limit, (path, field)
target = base.parent / ('Overtime-' + manifest['version'] + '.zip')
with ZipFile(target, 'w', compression=ZIP_DEFLATED) as z:
    for f in sorted(runtime.rglob('*')):
        if f.is_file() and f.suffix in ('.png','.woff2','.txt','.js','.css','.html','.svg','.json'):
            z.write(f,f.relative_to(runtime).as_posix())
with ZipFile(target) as z:
    assert z.testzip() is None
    files = set(z.namelist())
    assert {p.relative_to(runtime).as_posix() for p in locales} <= files
    for item in manifest['content_scripts']:
        assert set(item['js'] + item.get('css',[])) <= files
    assert set(manifest['icons'].values()) <= files
    assert set(manifest['web_accessible_resources'][0]['resources']) <= files
    print(target, len(files), target.stat().st_size)
