"""Commun à nouveaux-posts.py et posts-supprimes.py : la liste des posts, son adresse dans la page, et l'API de X. À lancer à la racine du dépôt."""
import hashlib, json, os, pathlib, re, sys, urllib.error, urllib.parse, urllib.request
POSTS, PAGE = pathlib.Path('xeets/posts.json'), pathlib.Path('xeets/index.html')
API = os.environ.get('X_API', 'https://api.x.com')
cle = os.environ.get('X_BEARER', '').strip()
class Refus(Exception): pass
def appeler(chemin, params):
    r = urllib.request.Request(API + chemin + '?' + urllib.parse.urlencode(params), headers={'Authorization': 'Bearer ' + cle})
    try:
        with urllib.request.urlopen(r, timeout=30) as f: return json.load(f)
    except urllib.error.HTTPError as e: raise Refus(f'X a répondu {e.code} : {e.read().decode(errors="replace")[:500]}')
    except (OSError, ValueError) as e: raise Refus(f'X ne répond pas : {e}')
def lire(): return json.loads(POSTS.read_text('utf-8'))
def ecrire(liste):
    liste = sorted(liste, key=lambda p: int(p['id']), reverse=True)
    connus = {p['id'] for p in liste}
    for p in liste:
        if p.get('cite') not in connus: p.pop('cite', None)
    brut = json.dumps(liste, ensure_ascii=False, separators=(',', ':')).encode()
    # La page porte l'empreinte de la liste dans son adresse, pour que les navigateurs prennent la nouvelle.
    page, n = re.subn(r'posts\.json\?v=\w+', 'posts.json?v=' + hashlib.sha256(brut).hexdigest()[:8], PAGE.read_text('utf-8'))
    if not n: sys.exit('Adresse de posts.json introuvable dans la page.')
    POSTS.write_bytes(brut); PAGE.write_text(page, 'utf-8')
