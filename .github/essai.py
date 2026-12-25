import json,urllib.request,urllib.parse,urllib.error,time,collections,concurrent.futures as c
l=[p['id'] for p in json.load(open('xeets/posts.json'))]
def f(i,base='https://publish.x.com/oembed'):
    u=base+'?'+urllib.parse.urlencode({'url':f'https://x.com/niki_junpei/status/{i}','omit_script':1})
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20);return r.status,r.read()[:200].decode()
    except urllib.error.HTTPError as e:return e.code,(e.read()[:200].decode(errors='replace'),dict(e.headers).get('x-rate-limit-remaining'))
    except Exception as e:return 0,str(e)
for i in ['20',l[0],l[3],l[500],l[-1],'2067938783782220110','2132187403947237499','1857421614964420699']:print(i,*f(i))
print('twitter.com',f(l[3],'https://publish.twitter.com/oembed'))
t=time.time();ids=l[::9]
with c.ThreadPoolExecutor(4) as p:r=list(p.map(f,ids))
print(len(ids),collections.Counter(a for a,_ in r),round(time.time()-t,1),'s',[(i,a) for i,a in zip(ids,r) if a[0]!=200][:12])
