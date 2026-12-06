import json,glob,re,collections,sys
G='/tmp/wfdata/gh/'; W='/tmp/wfdata/wiki/'
files=['Warframes','Primary','Secondary','Melee','Archwing','Arch-Gun','Arch-Melee','Sentinels','SentinelWeapons','Pets','Railjack','Gear','Misc','Resources']
allitems=[]
for f in files:
    for x in json.load(open(G+f+'.json')): x['_f']=f; allitems.append(x)
comps=json.load(open(G+'Components.json'))
byU={}
for x in allitems+comps: byU.setdefault(x['uniqueName'],x)
wres=json.load(open(W+'Module-Resources-data.json'))['Resources']
wbp=json.load(open(W+'Module-Blueprints-data.json'))
suits=wbp['Suits']
drops=json.load(open('/tmp/wfdata/drops.json'))
def clean(s): return re.sub(r'<[^>]+>','',s)
# resource names set
resnames=set()
for x in allitems:
    if x['_f'] in('Misc','Resources') and x.get('type') in (None,'Resource','Misc') : pass
CATMAP={'Warframes':'Warframe','Primary':'Primary','Secondary':'Secondary','Melee':'Melee','Archwing':'Archwing','Arch-Gun':'Arch-gun','Arch-Melee':'Arch-melee','Sentinels':'Companion','SentinelWeapons':'Companion weapon','Pets':'Companion','Railjack':'Railjack','Gear':'Gear','Misc':'Misc','Resources':'Resource'}
items={}   # name -> dict
def add(name,d):
    if name in items: return
    items[name]=d
def compname(parent,c):
    u=byU.get(c['uniqueName']); n=u['name'] if u else c['uniqueName'].split('/')[-1]
    isres = u and (u.get('category') in ('Misc','Resources') or '/MiscItems/' in c['uniqueName'] or '/Gems/' in c['uniqueName'] or '/Fish/' in c['uniqueName'])
    if n=='Blueprint': return parent+' Blueprint','bp',u
    if u and u.get('category')=='Components' and not isres:
        if n.startswith('Prime '): n=n[6:]
        full = n if n.startswith(parent.split(' Prime')[0]) else parent+' '+n
        return full,'part',u
    return n,'res' if isres else 'item',u
def dropl(u,limit=14):
    out=[]
    for d in (u or {}).get('drops',[]) or []:
        out.append([clean(d['location']),round(d.get('chance') or 0,2),d.get('rarity','')])
    out.sort(key=lambda r:-r[1]); 
    seen=set(); res=[]
    for r in out:
        if r[0] in seen: continue
        seen.add(r[0]); res.append(r)
    return res[:limit]
parts_needed={}
for x in allitems:
    if not x.get('components'): continue
    if x['_f'] in ('Misc','Resources') and x.get('category') not in ('Misc','Resources'): pass
    name=x['name']
    p=[];
    for c in x['components']:
        n,kind,u=compname(name,c)
        p.append([n,c['itemCount'],kind])
        if kind in('part','bp'):
            parts_needed.setdefault(n,{'u':u,'parent':name,'kind':kind})
    add(name,{'c':CATMAP.get(x['_f'],x['_f']),'q':x.get('buildQuantity',1),'cr':x.get('buildPrice',0),'t':x.get('buildTime',0),'p':p,'src':'wfcd'})
# parts: recipe from wiki Suits if available
for n,info in parts_needed.items():
    u=info['u']; d={'c':'Component' if info['kind']=='part' else 'Blueprint','of':info['parent'],'dr':dropl(u)}
    s=suits.get(n)
    if s and info['kind']=='part':
        d.update(q=1,cr=s.get('Credits',0),t=s.get('Time',0),p=[[pp['Name'],pp['Count'],'res' if pp['Type']=='Resource' else 'item'] for pp in s['Parts']],src='wiki')
    items[n]=d if n not in items or 'p' not in items[n] else items[n]
# resources
reg={'Mercury':["Ferrite","Polymer Bundle","Morphics","Detonite Ampule"],'Venus':["Alloy Plate","Polymer Bundle","Circuits","Fieldron Sample"],'Earth':["Ferrite","Rubedo","Neurodes","Detonite Ampule"],'Mars':["Gallium","Morphics","Salvage","Fieldron Sample"],'Phobos':["Rubedo","Morphics","Plastids","Alloy Plate"],'Deimos':["Nano Spores","Mutagen Sample","Orokin Cell","Neurodes"],'Ceres':["Alloy Plate","Circuits","Orokin Cell","Detonite Ampule"],'Jupiter':["Salvage","Hexenon","Neural Sensors","Alloy Plate"],'Europa':["Morphics","Rubedo","Fieldron Sample","Control Module"],'Saturn':["Nano Spores","Plastids","Orokin Cell","Detonite Ampule"],'Uranus':["Gallium","Plastids","Polymer Bundle","Detonite Ampule"],'Neptune':["Nano Spores","Ferrite","Control Module","Fieldron Sample"],'Pluto':["Rubedo","Morphics","Plastids","Alloy Plate","Fieldron Sample"],'Sedna':["Alloy Plate","Rubedo","Salvage","Detonite Ampule"],'Eris':["Nano Spores","Plastids","Neurodes","Mutagen Sample"],'Void':["Ferrite","Rubedo","Argon Crystal","Control Module"],'Lua':["Ferrite","Rubedo","Neurodes","Detonite Ampule"],'Kuva Fortress':["Salvage","Circuits","Neural Sensors","Detonite Ampule"],'Zariman Ten Zero':["Ferrite","Alloy Plate","Voidgel Orb","Entrati Lanthorn"]}
alias={'Fieldron':'Fieldron Sample','Detonite Injector':None}
# drop table index by item name
qty_re=re.compile(r'^([\d,]+)X? ?(.*)$')
dt=collections.defaultdict(list)
for d in drops:
    it=d['item']; m=re.match(r'^([\d,]+)X (.+)$',it) or re.match(r'^([\d,]+) (.+)$',it)
    q=1; nm=it
    if m: q=int(m.group(1).replace(',','')); nm=m.group(2)
    dt[nm].append([clean(d['place']),round(float(d['chance'] or 0),2),d['rarity'],q])
resset=set()
for it in items.values():
    for pp in it.get('p',[]):
        if pp[2]=='res': resset.add(pp[0])
res={}
for n in sorted(resset):
    wn=alias.get(n) or n
    w=wres.get(n) or wres.get(wn) or {}
    u=next((x for x in allitems if x['name']==n and x['_f'] in('Misc','Resources')),None)
    desc=(w.get('Description') or (u or {}).get('description') or '').replace('\r','')
    planets=[p for p,l in reg.items() if wn in l or n in l]
    rows=[r for r in dt.get(n,[])+([] if wn==n else dt.get(wn,[])) if 'Conclave' not in r[0]]
    # dedupe by place keep best
    best={}
    for r in rows:
        k=r[0]; v=r[1]*r[3]
        if k not in best or v>best[k][1]*best[k][3]: best[k]=r
    rows=sorted(best.values(),key=lambda r:-(r[1]))[:25]
    res[n]={'r':w.get('Rarity',''),'d':desc,'pl':planets,'dt':rows,'cr':(w.get('Components') and [[c['Name'],c['ItemCount']] for c in w['Components']]) or None}
nodes=[l.split('|') for l in open('/tmp/build/nodes.txt').read().strip().split('\n')]
out={'items':items,'res':res,'nodes':nodes,'meta':{'drops':'warframe-drop-data (official PC drop tables mirror), updated 2026-10-21','wfcd':'@wfcd/items 1.1276.53','wiki':'wiki.warframe.com Module:Blueprints/data, Module:Resources/data, Module:Missions/data (retrieved 2026-12-06)'}}
s=json.dumps(out,separators=(',',':'),ensure_ascii=False)
open('/tmp/build/data.json','w').write(s)
print(len(items),len(res),len(s))
print(json.dumps(items['Air Support Charges'])); print(json.dumps(items.get('Ash Chassis'))); print(json.dumps(items.get('Ash')))
print(json.dumps(res['Morphics'])[:900])
print([n for n in res if not res[n]['d']][:40])
# ---- relics
rel=json.load(open('/tmp/wfdata/npm/package/data/json/Relics.json'))
relfarm=collections.defaultdict(list)
for d in drops:
    m=re.match(r'^(Lith|Meso|Neo|Axi|Requiem) (\S+) Relic$',d['item'])
    if m: relfarm[m.group(1)+' '+m.group(2)].append([clean(d['place']),round(float(d['chance'] or 0),2)])
relics={}
for r in rel:
    if not r['name'].endswith(' Intact'): continue
    k=r['name'][:-7]
    rw=[[x['item']['name'],x['rarity']] for x in r.get('rewards',[])]
    order={'Common':0,'Uncommon':1,'Rare':2}
    rw.sort(key=lambda x:order.get(x[1],3))
    f=relfarm.get(k,[]); best={}
    for p,c in f:
        if p not in best or c>best[p]: best[p]=c
    f=sorted(best.items(),key=lambda x:(not re.search(r'\((Survival|Defense)\)',x[0]),-x[1]))
    relics[k]={'v':0 if f else 1,'wv':1 if r.get('vaulted') else 0,'r':rw,'f':[list(x) for x in f[:40]]}
out['relics']=relics
s=json.dumps(out,separators=(',',':'),ensure_ascii=False)
open('/home/user/farmfinder/data.json','w').write(s)
print('relics',len(relics),sum(1 for v in relics.values() if not v['v']),len(s))
print(relics.get('Axi A1')['v'], [k for k,v in relics.items() if not v['v']][:15])
print(sum(1 for v in relics.values() if v['v']!=v['wv']))
