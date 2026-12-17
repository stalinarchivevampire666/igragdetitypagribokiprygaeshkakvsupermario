"""Build a standalone ZIP; no competing entry points or service worker."""
import argparse
import base64
import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
game = root / 'Game'
cli = argparse.ArgumentParser(description=__doc__)
game_script = (game / 'game.js').read_text(encoding='utf-8')
source_version = re.search(r"^const RELEASE_VERSION='([^']+)'$", game_script, re.M)
if not source_version:
    source_version = re.search(r"^const SCORE_VERSION='([^']+)'$", game_script, re.M)
expected_version = source_version.group(1) if source_version else None
cli.add_argument('--version', default=expected_version or '0.4.2')
version = cli.parse_args().version
if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
    cli.error('version must be numeric major.minor.patch')
if expected_version and version != expected_version:
    cli.error(f'archive version {version} does not match game version {expected_version}')
out = root / 'dist' / f'GRIBOBAS-{version}.zip'
out.parent.mkdir(exist_ok=True)
html = (game / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>', '', html)
html = re.sub(r'<title>[^<]+</title>', f'<title>ГРИБОБАС {version}</title>', html)
font = base64.b64encode((game / 'bold.ttf').read_bytes()).decode('ascii')
html = html.replace('url(bold.ttf)', 'url(data:font/ttf;base64,' + font + ')')
for name in ('i18n.js', 'art.js', 'forest.js', 'game.js'):
    needle = f'<script src="{name}"></script>'
    assert html.count(needle) == 1, name
    source = (game / name).read_text(encoding='utf-8')
    assert '</script' not in source.lower(), name
    html = html.replace(needle, f'<script>\n{source}\n</script>')
html, count = re.subn(r'<script>\s*if \("serviceWorker" in navigator[\s\S]*?</script>', '', html)
assert count == 1
badge = f'''<span id="build-version" style="position:fixed;z-index:20;right:12px;bottom:calc(2px + env(safe-area-inset-bottom));padding:0 5px;border-radius:6px;background:#102137;color:#fff;font:11px/14px system-ui;pointer-events:none">v{version}</span>'''
html = html.replace('</body>', badge + '</body>')
assert not re.search(r'<script\b[^>]*\bsrc\s*=', html, re.I), 'external script in offline package'
assert 'serviceWorker' not in html and 'id="build-version"' in html
license_text = (game / 'OFL.txt').read_text(encoding='utf-8')
assert '-->' not in license_text
html = html.replace('</head>', f'<!-- Nunito\n{license_text}\n-->\n</head>')
save_note = ('Рекорды и прогресс сохраняются в том же хранилище при обновлении с 1.0.0.'
             if version == '1.0.1' else 'Сохранения доступны только в том же хранилище.')
readme = f'''ГРИБОБАС {version}
Импортируйте index.html в HTML Local Library. Откройте игру и нажмите «Играть».
{save_note}
'''
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for name, contents in (('index.html', html), ('README.txt', readme), ('OFL.txt', license_text)):
        info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        z.writestr(info, contents.encode('utf-8'), compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None
    assert [x for x in z.namelist() if x.endswith('.html')] == ['index.html']
print(out)
