import urllib.request as u, urllib.parse as p, json, time
apps = ['Miles rewards','Miles be rewarded','SideInstaller','Umber','Claude Duet','TikTok Pro events']
for t in apps:
    try:
        q = p.urlencode({'term': t, 'entity': 'software', 'limit': 3, 'country': 'us'})
        d = json.load(u.urlopen('https://itunes.apple.com/search?' + q, timeout=20))
        for r in (d.get('results') or [{}]):
            print(t + ' :: ' + str(r.get('bundleId')) + ' :: ' + str(r.get('trackName')))
    except Exception as e:
        print(t + ' :: ERR :: ' + str(e))
    print('---')
    time.sleep(0.3)
