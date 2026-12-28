"""Actualités chrétiennes : titres, dates et liens pris dans les flux publics de plusieurs médias.
Seuls le titre et le lien sont gardés ; l'article se lit chez son éditeur."""
import concurrent.futures, datetime, email.utils, html, json, re, sys, unicodedata, urllib.request
import xml.etree.ElementTree as ET

# (média, tradition ou origine, flux, langue, région)
FLUX = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else json.load(open('outils/flux.json'))
JOURS, PAR_MEDIA, TOTAL = 14, 4, 64


def lis(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; QuizBiblique-actualites/1.0)', 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'})
    with urllib.request.urlopen(r, timeout=25) as f:
        t = f.read(3_000_001)
    if len(t) > 3_000_000 or b'<!ENTITY' in t:
        raise ValueError('flux refusé')
    return ET.fromstring(t.lstrip())


def net(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', html.unescape(s or '')))
    s = ''.join(c for c in s if unicodedata.category(c)[0] != 'C' or c == ' ')
    return re.sub(r'\s+', ' ', s).strip()


def date(s):
    s = (s or '').strip()
    try:
        d = email.utils.parsedate_to_datetime(s)
    except (TypeError, ValueError, IndexError):
        d = datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))
    return d if d.tzinfo else d.replace(tzinfo=datetime.timezone.utc)


def media(f):
    nom, trad, url, langue, region = f
    ici = lambda e: e.tag.rsplit('}', 1)[-1]
    r = []
    for x in [e for e in lis(url).iter() if ici(e) in ('item', 'entry')]:
        c = {}
        for e in x:
            c.setdefault(ici(e), (e.text or '').strip() or e.get('href') or '')
        try:
            t, u, d = net(c.get('title')), c.get('link', '').strip(), date(c.get('pubDate') or c.get('published') or c.get('updated') or c.get('date'))
        except (TypeError, ValueError):
            continue
        u = re.sub(r'^http:', 'https:', u)
        if t and re.match(r'https://[\w.-]+/', u) and len(u) < 400:
            r.append({'t': t[:180], 'u': u, 'd': d.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'm': nom, 'o': trad, 'g': langue, 'r': region})
    return r


def main():
    sortie = sys.argv[1]
    maint = datetime.datetime.now(datetime.timezone.utc)
    bas, haut = [(maint + datetime.timedelta(**k)).strftime('%Y-%m-%dT%H:%MZ') for k in ({'days': -JOURS}, {'hours': 2})]
    L, vus = [], set()
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        for f, p in [(f, ex.submit(media, f)) for f in FLUX]:
            try:
                l = p.result()
            except Exception as e:
                print('ECHEC', f[0], f[2], type(e).__name__, str(e)[:90]); continue
            bons = sorted((x for x in l if bas <= x['d'] <= haut), key=lambda x: x['d'], reverse=True)
            print('OK', f[0], len(l), 'dont récents', len(bons), '|', bons[0]['t'][:90] if bons else '')
            for x in bons[:PAR_MEDIA * 2 if f[4] == 'Afrique' else PAR_MEDIA]:  # un seul média africain répond : il compte double
                if x['u'] not in vus and x['t'].lower() not in vus:
                    vus.update((x['u'], x['t'].lower())); L.append(x)
    if len(L) < 5:
        sys.exit('Trop peu d’articles : le fichier précédent est gardé.')
    L.sort(key=lambda x: x['d'], reverse=True)
    json.dump({'v': 1, 'le': maint.strftime('%Y-%m-%dT%H:%MZ'), 'l': L[:TOTAL]}, open(sortie, 'w'), ensure_ascii=False, indent=0)
    print(len(L), 'articles')


main()
