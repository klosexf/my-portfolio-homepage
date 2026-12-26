#!/usr/bin/env python3
"""Sync the Atelier homepage and optionally assemble a public GitHub Pages directory."""

import argparse
import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ATELIER = 'portfolio-demos/atelier-preview'
LEGACY = 'portfolio-demos/demo-a-macos-desktop.html'


def homepage():
    page = (ROOT / ATELIER / 'index.html').read_text()
    title = re.search(r'<title>(.*?)</title>', page)[1]
    description = re.search(r'<meta name="description" content="([^"]+)">', page)[1]
    page = page.replace('<meta name="robots" content="noindex">', f'''<meta property="og:title" content="{title}">
  <meta property="og:description" content="{description}">
  <meta property="og:type" content="website">''')
    # The demo player and detail links already support an explicit source URL.
    # Keep SVG fragment references local, including on project Pages subpaths.
    page = page.replace('</head>', f'''  <script>document.documentElement.dataset.source = new URL('{ATELIER}/', document.baseURI).href</script>
</head>''')
    page = page.replace('href="../../', 'href="').replace('"art/', f'"{ATELIER}/art/')

    def version(match):
        asset = (ROOT / ATELIER / match[1]).resolve().relative_to(ROOT)
        digest = hashlib.sha256((ROOT / asset).read_bytes()).hexdigest()[:10]
        return f'"{asset.as_posix()}?v={digest}"'

    # The small directory runs as soon as its HTML is parsed, independently
    # of the deferred rendering bundle and the paintings.
    page = re.sub(r'  <script defer [^>]*src="(?:\.\./gallery/products|navigation)\.js[^"]*"></script>\n', '', page)
    page = re.sub(r'"(style\.css|atelier\.js)(?:\?v=[^"]*)?"', version, page)
    directory = (ROOT / 'portfolio-demos/gallery/products.js').read_text()
    directory += '\n;' + (ROOT / ATELIER / 'navigation.js').read_text()
    inline = '<script>' + directory.replace('</script', r'<\/script') + '</script>\n'
    return page.replace('</body>', inline + '</body>')


def redirect(base):
    return f'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <title>日常发明室 · Xiaofeng</title>
  <script>location.replace("{base}" + location.search + location.hash)</script>
  <noscript><meta http-equiv="refresh" content="0;url={base}"></noscript>
</head>
<body><a href="{base}">进入日常发明室</a></body>
</html>
'''


def publish(destination):
    # Only ship the public site. The archived galleries, source and local
    # experiments live alongside these files in the checkout.
    patterns = [
        'index.html', LEGACY, 'index mindmap.html', 'index-mindmap.html',
        'index-notion.html', 'index-readless.html', 'landing-repaste.html',
        'mindmap-demo.mp4', 'icon_512x512.png', 'readless-app-icon-*.png',
        'products/timeglow/*.*', 'products/timeglow/assets/*',
        'portfolio-demos/embed-*.html', 'portfolio-demos/*-icon.*',
        'portfolio-demos/homepage/assets/*', 'portfolio-demos/gallery/products.js',
        'portfolio-demos/gallery/assets/readless-mark.png',
        'portfolio-demos/mindmap-animation/*.css', 'portfolio-demos/mindmap-animation/*.js',
        'portfolio-demos/uipicks-animation/*.css', 'portfolio-demos/uipicks-animation/*.js',
        'portfolio-demos/uipicks-animation/assets/*',
        f'{ATELIER}/atelier.js', f'{ATELIER}/atelier.js.LEGAL.txt',
        f'{ATELIER}/style.css', f'{ATELIER}/art/*', f'{ATELIER}/timeglow-demo.html',
    ]
    destination.mkdir(parents=True, exist_ok=False)
    for pattern in patterns:
        for source in ROOT.glob(pattern):
            if (not source.is_file() or source.is_symlink() or
                    source.name.startswith('.') or source.suffix == '.md'):
                continue
            target = destination / source.relative_to(ROOT)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target)
    (destination / 'portfolio.html').write_text(redirect('./'))
    print(f'Public site prepared in {destination}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check generated entries without editing them.')
    parser.add_argument('--publish-dir', type=Path, help='Create a new directory with only public files.')
    args = parser.parse_args()
    entries = {'index.html': homepage(), LEGACY: redirect('../')}
    for name, expected in entries.items():
        path = ROOT / name
        if args.check:
            if not path.exists() or path.read_text() != expected:
                raise SystemExit(f'{name} is stale. Run python3 scripts/sync-homepage.py.')
        else:
            path.write_text(expected)
    print('Atelier homepage and legacy entry are in sync.')
    if args.publish_dir:
        publish(args.publish_dir)


if __name__ == '__main__':
    main()
