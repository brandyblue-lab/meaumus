"""Ajoute à xeets/posts.json les posts parus sur X depuis le dernier de la liste. Lancé par .github/workflows/xeets.yml, à la racine du dépôt.
Clé, dans les secrets du dépôt : X_BEARER, le « Bearer Token » de l'application X (lecture seule des posts publics ; ne marche que si le compte est public).
X facture chaque post rendu, pas chaque appel : on ne demande que ce qui suit le dernier post déjà lu, noté dans .github/dernier-lu.txt
(les réponses écartées comptent aussi : sans cette note, elles seraient payées de nouveau chaque jour).
Mêmes règles que posts.py : ni reposts, ni réponses à d'autres comptes."""
import html, pathlib, re, sys
from datetime import datetime, timedelta, timezone
from commun import appeler, cle, ecrire, lire, Refus
MOI = '1542571079436324864'   # identifiant du compte niki_junpei
if not cle: print('Pas encore de clé X : rien à faire.'); sys.exit()
cite = re.compile(r'https?://(?:www\.)?(?:x|twitter)\.com/\w+/status/(\d+)\S*')
def convertir(t, medias):
    note = t.get('note_tweet') or t
    x, p = html.unescape(note['text']), {'id': t['id']}
    images = [medias[k] for k in t.get('attachments', {}).get('media_keys', []) if k in medias]
    # Les adresses des photos ne sont que dans les entités du post, pas dans celles du texte long.
    for u in note.get('entities', {}).get('urls', []) + t.get('entities', {}).get('urls', []):
        long = u.get('expanded_url') or u['url']
        x = x.replace(u['url'], '' if u.get('media_key') or re.search(r'/(photo|video)/\d+$', long) else long)
    x = cite.sub('', x)
    c = next((r['id'] for r in t.get('referenced_tweets', []) if r['type'] == 'quoted'), None)
    if c: p['cite'] = c
    p |= {'date': t['created_at'][:19] + '+00:00', 'texte': '\n'.join(l.rstrip() for l in x.strip().split('\n'))}
    if t.get('lang') in ('fr', 'en', 'ja', 'de', 'it', 'es', 'la', 'pt'): p['langue'] = t['lang']
    images = [[m.get('url') or m.get('preview_image_url'), m.get('width', 0), m.get('height', 0)] for m in images]
    images = [i for i in images if i[0]]
    if images: p['images'] = images
    return p
liste, MARQUE = lire(), pathlib.Path('.github/dernier-lu.txt')
connus = {p['id'] for p in liste}
# Un post reste modifiable une heure : on attend sa version définitive.
depuis = max([int(MARQUE.read_text())] + [int(p['id']) for p in liste])
params = {'since_id': depuis, 'max_results': 100, 'exclude': 'retweets',
    'end_time': (datetime.now(timezone.utc) - timedelta(minutes=65)).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'tweet.fields': 'created_at,note_tweet,entities,attachments,referenced_tweets,in_reply_to_user_id,lang',
    'expansions': 'attachments.media_keys', 'media.fields': 'url,preview_image_url,width,height,type'}
nouveaux, lus = [], [depuis]
while True:
    try: r = appeler(f'/2/users/{MOI}/tweets', params)
    except Refus as e: sys.exit(str(e))
    if 'data' not in r and r.get('errors'): sys.exit(f'X signale une erreur : {str(r["errors"])[:500]}')
    medias = {m['media_key']: m for m in r.get('includes', {}).get('media', [])}
    for t in r.get('data', []):
        lus.append(int(t['id']))
        types = {x['type'] for x in t.get('referenced_tweets', [])}
        if t['id'] in connus or 'retweeted' in types or 'replied_to' in types and t.get('in_reply_to_user_id') != MOI: continue
        p = convertir(t, medias)
        if p['texte'] or p.get('images'): nouveaux.append(p)
    suite = r.get('meta', {}).get('next_token')
    if not suite: break
    params['pagination_token'] = suite
MARQUE.write_text(f'{max(lus)}\n')
if nouveaux: ecrire(nouveaux + liste)
print(len(nouveaux), 'nouveau(x) post(s).')
