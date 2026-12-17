"""Run the offline geometry check with Python Playwright and a local WebKit."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
bundle = subprocess.check_output([
    'node_modules/.bin/esbuild', 'scripts/inspect-overture.js',
    '--bundle', '--loader:.bin=binary', '--loader:.glsl=text'
], cwd=root, text=True)
layouts = [[1440, 900], [390, 844], [1024, 768], [2560, 1080]]
steps = 160
with sync_playwright() as driver:
    browser = driver.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
    page = browser.new_page()
    page.set_content('<div class="front-frame"></div>')
    page.add_script_tag(content=bundle)
    report = page.evaluate('x=>window.checkMotion(...x)', [layouts, steps])
    browser.close()
print(json.dumps(report, ensure_ascii=False, indent=2))
if not (report['samples'] == len(layouts) * (steps + 1)
        and report['visibleInversions'] == report['edgeExposures'] == 0
        and max(report[k] for k in ['armDrift', 'offPaper', 'reverseDrift']) < 1e-6
        and report['padError'] < 1):
    raise SystemExit('序章动作检查失败。请核对相纸、关节与可见网格。')
