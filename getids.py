import urllib.request as u, urllib.parse as p, json, time
apps = ['My BMW','BimmerLink','MHD Flasher','SmartThings','eufy Security','Teladoc',
 'Rocket Money','Off the Record ticket','PSFCU','Sunoco','Aura identity','Bambu Handy',
 'My Leviton','My Tello','Aqara Home','Aetna Health','MetLife','Principal retirement',
 'HealthEquity','Doctegrity','Rythm Health','VensureONE','ParkNYC','TrainTime MTA',
 'Tolls NY','Miles drive','SideStore','Umber','Casto','TikTok Pro','GEICO','Zoho Mail']
for t in apps:
    try:
        q = p.urlencode({'term': t, 'entity': 'software', 'limit': 1, 'country': 'us'})
        d = json.load(u.urlopen('https://itunes.apple.com/search?' + q, timeout=20))
        r = (d.get('results') or [{}])[0]
        print(t + ' :: ' + str(r.get('bundleId')) + ' :: ' + str(r.get('trackName')))
    except Exception as e:
        print(t + ' :: ERR :: ' + str(e))
    time.sleep(0.3)
