#!/usr/bin/env python3
"""Gera a prévia do app em modo demonstração (um único HTML) a partir do banco real.

O que faz:
  1. Lê blocos, startups e jurados do Supabase com a chave pública (.env.production),
     do mesmo jeito que o app do público.
  2. Com --update-seed, reescreve SEED_CATEGORIES e SEED_STARTUPS em src/lib/api/seed.ts.
  3. Baixa logos e fotos de founders, reduz e embute como data URLs (a prévia publicada no
     claude.ai não carrega imagens de outros endereços). Fotos dos jurados vêm de public/.
  4. Faz o build em modo demonstração e junta tudo num HTML só.

Uso:  python3 scripts/preview.py --out /tmp/preview [--update-seed] [--attendees a@x.com,b@y.com]
Precisa de Pillow (pip install pillow) e das dependências do projeto (npm ci).
"""
import argparse, base64, glob, io, json, os, re, ssl, subprocess, sys, tempfile, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env():
    vals = {}
    for line in open(os.path.join(ROOT, '.env.production'), encoding='utf-8'):
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.strip().split('=', 1)
            vals[k] = v
    return vals['VITE_SUPABASE_URL'], vals['VITE_SUPABASE_ANON_KEY']


def ssl_ctx():
    for f in (os.environ.get('SSL_CERT_FILE'), '/root/.ccr/ca-bundle.crt'):
        if f and os.path.exists(f):
            return ssl.create_default_context(cafile=f)
    return ssl.create_default_context()


CTX = ssl_ctx()


def get(url, headers=None):
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, context=CTX, timeout=30) as r:
        return r.read()


def rest(base, key, path):
    return json.loads(get(f'{base}/rest/v1/{path}', {'apikey': key, 'Authorization': f'Bearer {key}'}))


def slug(n):
    n = unicodedata.normalize('NFD', n).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', n).strip('-')


def q(x):
    return 'null' if x is None else "'" + x.replace('\\', '\\\\').replace("'", "\\'") + "'"


def update_seed(blocks, startups):
    p = os.path.join(ROOT, 'src/lib/api/seed.ts')
    s = open(p, encoding='utf-8').read()
    a, b = s.index('export const SEED_CATEGORIES'), s.index('// Banca do Investment Round')
    out = 'export const SEED_CATEGORIES: Category[] = [\n'
    for c in blocks:
        out += f"  {{ id: {q(c['id'])}, name: {q(c['name'])}, position: {c['position']}, slots: {c['slots']} }},\n"
    out += ('];\n\n// Espelha o banco (dados puxados do portfolio; gerado por scripts/preview.py). Fotos e logos\n'
            '// ficam de fora: a prévia publicada recebe as imagens por window.__DD_DEMO_IMAGES__; sem elas, iniciais.\n'
            'export const SEED_STARTUPS: Startup[] = [\n')
    for x in startups:
        out += (f"  {{\n    id: {q(slug(x['name']))}, category_id: {q(x['block_id'])}, position: {x['position']}, name: {q(x['name'])}, logo_url: null, stand: {x.get('stand') if x.get('stand') is not None else 'null'},\n"
                f"    website_url: {q(x.get('website_url'))}, instagram_url: {q(x.get('instagram_url'))},\n"
                f"    tagline: {q(x.get('tagline') or '')},\n    summary: {q(x.get('summary') or '')},\n    founders: [\n")
        for f in x['founders']:
            out += f"      {{ name: {q(f['name'])}, role: {q(f['role'])} }},\n"
        out += '    ],\n  },\n'
    out += '];\n\n'
    open(p, 'w', encoding='utf-8').write(s[:a] + out + s[b:])


def data_url(raw, size, pad):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
    im = ImageOps.pad(im, (size, size), Image.LANCZOS, color=(255, 255, 255)) if pad else ImageOps.fit(im, (size, size), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=80)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


def images(startups, jurors):
    imgs, failed = {}, []
    for x in startups:
        entry = {'logo': None, 'photos': {}}
        try:
            if x.get('logo_url'):
                entry['logo'] = data_url(get(x['logo_url']), 160, True)
        except Exception as e:  # logo apagado no portfolio etc.
            failed.append(f"logo {x['name']}: {e}")
        for f in x['founders']:
            if f.get('photo_url'):
                try:
                    entry['photos'][f['name']] = data_url(get(f['photo_url']), 128, False)
                except Exception as e:
                    failed.append(f"foto {f['name']}: {e}")
        imgs[x['name']] = entry
    jur = {}
    for j in jurors:
        path = os.path.join(ROOT, 'public', (j.get('photo_url') or '').lstrip('/'))
        if j.get('photo_url', '').startswith('/') and os.path.exists(path):
            jur[j['name']] = data_url(open(path, 'rb').read(), 160, False)
    return imgs, jur, failed


def build(attendees):
    out = tempfile.mkdtemp(prefix='dd-demo-')
    env_ = dict(os.environ, VITE_DEMO_ATTENDEES=attendees)
    subprocess.run(['npx', 'vite', 'build', '--mode', 'demo', '--outDir', out, '--emptyOutDir'], cwd=ROOT, env=env_, check=True, capture_output=True)
    css = open(glob.glob(out + '/assets/*.css')[0], encoding='utf-8').read()
    js = open(glob.glob(out + '/assets/*.js')[0], encoding='utf-8').read().replace('</script', '<\\/script')
    return css, js


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True, help='pasta onde salvar demo-day-preview.html')
    ap.add_argument('--update-seed', action='store_true', help='reescreve blocos e startups em src/lib/api/seed.ts')
    ap.add_argument('--attendees', default='', help='e-mails extras liberados na prévia (separados por vírgula)')
    a = ap.parse_args()

    base, key = env()
    blocks = rest(base, key, 'demoday_app_blocks?select=id,name,position,slots&order=position')
    order = {b['id']: b['position'] for b in blocks}
    startups = sorted(rest(base, key, 'demoday_app_startups?select=*'), key=lambda x: (order.get(x['block_id'], 99), x['position']))
    jurors = rest(base, key, 'demoday_app_jurors?select=*&order=position')
    print(f'{len(blocks)} blocos, {len(startups)} startups, {len(jurors)} jurados')

    if a.update_seed:
        update_seed(blocks, startups)
        print('src/lib/api/seed.ts atualizado')

    imgs, jur, failed = images(startups, jurors)
    n_logos = sum(1 for v in imgs.values() if v['logo'])
    n_photos = sum(len(v['photos']) for v in imgs.values())
    print(f'imagens: {n_logos} logos, {n_photos} fotos de founders, {len(jur)} fotos de jurados')
    for f in failed:
        print('  não baixou:', f)

    css, js = build(a.attendees)
    enc = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')
    page = ('<title>Demo Day Link</title>\n<meta name="theme-color" content="#10284E">\n'
            '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">\n'
            '<style>\n/* Prévia: identidade única do protótipo (azul-marinho e branco), sem tema escuro. */\n'
            ':root { color-scheme: light; }\nhtml, body { height: 100%; background: #ffffff; color: #10284e; }\n' + css + '\n</style>\n'
            '<div id="root"></div>\n<script>\n// Logos e fotos do portfolio, reduzidos e embutidos (a prévia não carrega imagens de outros endereços).\n'
            f'window.__DD_DEMO_IMAGES__ = {enc(imgs)};\nwindow.__DD_DEMO_JUROR_PHOTOS__ = {enc(jur)};\n</script>\n'
            '<script type="module">\n' + js + '\n</script>\n')
    os.makedirs(a.out, exist_ok=True)
    dest = os.path.join(a.out, 'demo-day-preview.html')
    open(dest, 'w', encoding='utf-8').write(page)
    print(f'{dest} ({len(page) // 1024} KB)')


if __name__ == '__main__':
    sys.exit(main())
