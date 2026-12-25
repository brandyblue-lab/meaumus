"""Retire de xeets/posts.json les posts supprimés sur X. Lancé par .github/workflows/xeets.yml après nouveaux-posts.py.
Seuls les posts des trois derniers jours sont regardés : Meaume ne supprime que dans les heures qui suivent une publication.
Un post n'est retiré que si tout concorde ; au moindre doute (panne, refus, crédits épuisés, compte fermé ou privé), rien ne bouge :
  1. la page publique d'intégration de X (gratuite) répond 404, deux fois ;
  2. au même moment, elle répond bien pour un post qui existe, et 404 pour un post qui n'existe pas ;
  3. des posts plus anciens du compte répondent encore : le compte n'est ni fermé ni privé ;
  4. l'API de X confirme « introuvable » (elle ne facture que les posts rendus, donc rien pour un post supprimé)."""
import os, sys, time, datetime as dt, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from commun import appeler, cle, ecrire, lire, Refus
OEMBED = os.environ.get('X_OEMBED', 'https://publish.x.com/oembed')
def rien(raison): print(f'::warning::Suppressions non vérifiées : {raison}'); sys.exit()
def etat(i, compte='niki_junpei'):
    u = OEMBED + '?' + urllib.parse.urlencode({'url': f'https://x.com/{compte}/status/{i}', 'omit_script': 1})
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as r: return r.status
    except urllib.error.HTTPError as e: return e.code
    except OSError: return 0
def temoins():
    # Le tout premier post de X, et un identifiant qui n'existe pas.
    return etat('20', 'jack') == 200 and etat('2132187403947237499') == 404
def absents(ids):
    with ThreadPoolExecutor(4) as p: return [i for i, e in zip(ids, p.map(etat, ids)) if e == 404]
if not cle: print('Pas de clé X : rien à faire.'); sys.exit()
liste = lire(); ids = [p['id'] for p in liste]
limite = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3)).isoformat()
regardes = [p['id'] for p in liste if p['date'] >= limite]
anciens = [i for i in ids if i not in regardes][:5]
if not regardes: print('Aucun post récent à vérifier.'); sys.exit()
if not temoins(): rien('la page publique de X ne répond pas normalement.')
suspects = absents(regardes)
if not suspects: print(len(regardes), 'posts regardés, aucun supprimé.'); sys.exit()
if len(absents(anciens)) * 2 >= len(anciens): rien('les anciens posts ne répondent plus, le compte est peut-être fermé ou privé.')
time.sleep(float(os.environ.get('PAUSE', 20)))
suspects = absents(suspects)
if not temoins(): rien('la page publique de X ne répond plus normalement.')
if not suspects: print('Fausse alerte, aucun supprimé.'); sys.exit()
supprimes = set()
for k in range(0, len(suspects), 100):
    lot = suspects[k:k + 100]
    try: r = appeler('/2/tweets', {'ids': ','.join(lot)})
    except Refus as e: rien(str(e))
    supprimes |= {e.get('resource_id') or e.get('value') for e in r.get('errors', []) if e.get('type', '').endswith('/resource-not-found')} & set(lot)
if not supprimes: rien(f'X ne confirme pas la suppression de {", ".join(suspects)}.')
ecrire([p for p in liste if p['id'] not in supprimes])
print(len(supprimes), 'post(s) retiré(s) :', ', '.join(sorted(supprimes)))
