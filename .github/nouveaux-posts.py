"""Ajoute à xeets/posts.json les posts parus sur X depuis le dernier de la liste. Lancé par .github/workflows/xeets.yml, à la racine du dépôt.
Clés, dans les secrets du dépôt : X_CLE, X_CLE_SECRETE, X_JETON, X_JETON_SECRET (OAuth 1.0a, lecture seule, compte de Meaume).
X facture chaque post rendu, pas chaque appel : on ne demande que ce qui est plus récent que le dernier post connu.
Mêmes règles que posts.py : ni reposts, ni réponses à d'autres comptes."""
import base64, hashlib, hmac, html, json, os, pathlib, re, secrets, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
POSTS, PAGE = pathlib.Path('xeets/posts.json'), pathlib.Path('xeets/index.html')
API = os.environ.get('X_API', 'https://api.x.com')
cles = [os.environ.get(n, '').strip() for n in ('X_CLE', 'X_CLE_SECRETE', 'X_JETON', 'X_JETON_SECRET')]
if not any(cles): print('Pas encore de clés X : rien à faire.'); sys.exit()
if not all(cles): sys.exit('Il manque une clé X dans les secrets du dépôt.')
cle, cle_secrete, jeton, jeton_secret = cles
MOI = jeton.split('-')[0]   # un jeton d'accès commence par l'identifiant du compte
q = lambda s: urllib.parse.quote(str(s), safe='-._~')
def appeler(chemin, params):
    url = API + chemin
    o = {'oauth_consumer_key': cle, 'oauth_nonce': secrets.token_hex(16), 'oauth_signature_method': 'HMAC-SHA1',
         'oauth_timestamp': str(int(time.time())), 'oauth_token': jeton, 'oauth_version': '1.0'}
    base = '&'.join(q(k) + '=' + q(v) for k, v in sorted({**params, **o}.items()))
    base = '&'.join(('GET', q(url), q(base)))
    o['oauth_signature'] = base64.b64encode(hmac.new(f'{q(cle_secrete)}&{q(jeton_secret)}'.encode(), base.encode(), hashlib.sha1).digest()).decode()
    r = urllib.request.Request(url + '?' + '&'.join(q(k) + '=' + q(v) for k, v in params.items()),
        headers={'Authorization': 'OAuth ' + ', '.join(f'{q(k)}="{q(v)}"' for k, v in o.items())})
    try:
        with urllib.request.urlopen(r, timeout=30) as f: return json.load(f)
    except urllib.error.HTTPError as e: sys.exit(f'X a répondu {e.code} : {e.read().decode(errors="replace")[:500]}')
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
liste = json.loads(POSTS.read_text('utf-8'))
connus = {p['id'] for p in liste}
# Un post reste modifiable une heure : on attend sa version définitive.
params = {'since_id': liste[0]['id'], 'max_results': 100, 'exclude': 'retweets',
    'end_time': (datetime.now(timezone.utc) - timedelta(minutes=65)).strftime('%Y-%m-%dT%H:%M:%SZ'),
    'tweet.fields': 'created_at,note_tweet,entities,attachments,referenced_tweets,in_reply_to_user_id,lang',
    'expansions': 'attachments.media_keys', 'media.fields': 'url,preview_image_url,width,height,type'}
nouveaux = []
while True:
    r = appeler(f'/2/users/{MOI}/tweets', params)
    if 'data' not in r and r.get('errors'): sys.exit(f'X signale une erreur : {json.dumps(r["errors"])[:500]}')
    medias = {m['media_key']: m for m in r.get('includes', {}).get('media', [])}
    for t in r.get('data', []):
        types = {x['type'] for x in t.get('referenced_tweets', [])}
        if t['id'] in connus or 'retweeted' in types or 'replied_to' in types and t.get('in_reply_to_user_id') != MOI: continue
        p = convertir(t, medias)
        if p['texte'] or p.get('images'): nouveaux.append(p)
    suite = r.get('meta', {}).get('next_token')
    if not suite: break
    params['pagination_token'] = suite
if not nouveaux: print('Aucun nouveau post.'); sys.exit()
liste = sorted(nouveaux + liste, key=lambda p: int(p['id']), reverse=True)
connus = {p['id'] for p in liste}
for p in nouveaux:
    if p.get('cite') not in connus: p.pop('cite', None)
POSTS.write_text(json.dumps(liste, ensure_ascii=False, separators=(',', ':')), 'utf-8')
page, n = re.subn(r'posts\.json\?v=\w+', 'posts.json?v=' + hashlib.sha256(POSTS.read_bytes()).hexdigest()[:8], PAGE.read_text('utf-8'))
if not n: sys.exit('Adresse de posts.json introuvable dans la page.')
PAGE.write_text(page, 'utf-8')
print(len(nouveaux), 'nouveau(x) post(s).')
