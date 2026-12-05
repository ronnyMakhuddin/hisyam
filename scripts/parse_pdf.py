import re, json, sys
txt = open(sys.argv[1], encoding='utf8').read()
pages = txt.split('\f')
NIKRE = re.compile(r'^\s{0,2}(\d+(?:\.\d+)*)\.*\s+(?=\S)')
def toks(line):
    out=[]
    for m in re.finditer(r'\S+(?: \S+)*', line):
        out.append((m.start(), m.group()))
    return out
def isupperish(s):
    w=[x for x in re.sub(r',.*','',s).replace('*','').split() if not x.endswith('.')]
    if not w: return False
    x=max(w,key=len)
    return len(x)>2 and x.isupper()
def norm(s):
    s=s.upper(); s=re.sub(r',.*','',s); s=re.sub(r'\b(HJ|H|KH|DRS|DRA|DR|DRG|APT|HM|M|MOH|MUH|A|AH|ACH)\.?\s','',s)
    return re.sub(r'[^A-Z]','',s)
def wafat(s):
    return '*' in s, s.replace('*','').strip().rstrip(',').strip()
people={}   # nik -> dict
order=[]
def get(nik): return people.get(nik)
def find_by_name(nm):
    n=norm(nm)
    for k in order:
        if norm(people[k]['nama'])==n: return k
    return None
def add_spouse(p, sp):
    if not sp: return
    w, nm = wafat(sp)
    if not nm: return
    for s in p['pasangan']:
        if norm(s['nama'])==norm(nm) or norm(nm) in norm(s['nama']) or norm(s['nama']) in norm(nm):
            s['wafat']=s['wafat'] or w
            if len(nm)>len(s['nama']): s['nama']=nm
            return
    p['pasangan'].append({'nama':nm,'wafat':w})
def add_addr(p, a):
    a=a.strip()
    if not a: return
    p['_addr'].append(a)
root={'nik':'0','nama':'KH. Hisyam bin H. Basri','tahun':1898,'wafat':True,'pasangan':[{'nama':'Hj. Asiyah','wafat':True},{'nama':'Hj. Mardliyah','wafat':True}],'_addr':['Catakgayam Selatan Mojowarno Jombang'],'parent':None,'ibu':None,'urut':0}
people['0']=root; order.append('0')
header=None
for pi,pg in enumerate(pages):
    lines=pg.split('\n')
    hdr=[l for l in lines if 'NIK' in l and 'Nama' in l]
    if not hdr or pi<9: continue
    if pi==9: continue  # ringkasan anak; dipakai dari halaman berikutnya + manual ibu
    h=hdr[0]
    cols={'nama':h.index('Nama')-8,'tahun':h.index('T. Lhr')-2,'pasangan':h.index('Suami')-3,'alamat':h.index('Alamat')-6}
    started=False
    for line in lines:
        if line is h: started=True; continue
        if not started or not line.strip(): continue
        if re.fullmatch(r'\s*\(\d+\)\s*',line): continue
        m=NIKRE.match(line)
        t=toks(line)
        f={'nama':'','tahun':'','pasangan':'','alamat':''}
        start_i=1 if m else 0
        for pos,s in t[start_i:]:
            if re.fullmatch(r'(18|19|20)\d\d',s) and not f['tahun']: f['tahun']=s; continue
            mm=re.match(r'^(.*?)\s+((?:18|19|20)\d\d)$',s)
            if mm and pos<cols['tahun']+4 and not f['tahun']:
                f['nama']=f['nama'] or mm.group(1); f['tahun']=mm.group(2); continue
            if pos>=cols['alamat']: f['alamat']+=(' '+s)
            elif pos>=cols['pasangan']-1: f['pasangan']+=(' '+s) if f['pasangan'] else s
            elif not f['nama']: f['nama']=s
            else: f['pasangan']+=(' '+s) if f['pasangan'] else s
        if m:
            nik=m.group(1)
            w,nm=wafat(f['nama'])
            if not nm: continue
            caps=isupperish(nm)
            if caps:
                # header keluarga
                k=nik if nik in people and norm(people[nik]['nama'])==norm(nm) else None
                if not k:
                    k=find_by_name(nm)
                if not k and nik in people:
                    import difflib
                    if difflib.SequenceMatcher(None,norm(people[nik]['nama']),norm(nm)).ratio()>0.6 or norm(nm)[:5]==norm(people[nik]['nama'])[:5]:
                        k=nik
                if not k and nik not in people:
                    par='.'.join(nik.split('.')[:-1]) or '0'
                    people[nik]={'nik':nik,'nama':nm.title(),'tahun':None,'wafat':w,'pasangan':[],'_addr':[],'parent':par,'ibu':None,'urut':int(nik.split('.')[-1])}
                    order.append(nik); k=nik
                if not k:
                    print('UNRESOLVED HEADER',nik,nm,file=sys.stderr); header=None; continue
                p=people[k]; header=p
                p['wafat']=p['wafat'] or w
                if f['tahun'] and not p['tahun']: p['tahun']=int(f['tahun'])
                add_spouse(p,f['pasangan'])
                if f['alamat'].strip(): p['_addr']=[f['alamat'].strip()]; p['_hdraddr']=True
                continue
            # anak
            if header is not None and nik.count('.')>header['nik'].count('.') :
                par=header['nik']
                nik2=par+'.'+nik.split('.')[-1]
            else:
                par='.'.join(nik.split('.')[:-1]) or '0'; nik2=nik
            if par not in people: print('NO PARENT',nik,nm,file=sys.stderr); continue
            if nik2 in people:
                ex=people[nik2]
                if norm(ex['nama'])!=norm(nm):
                    # NIK ganda di PDF: beri nomor berikutnya
                    sib=[k for k in people if people[k]['parent']==par]
                    n=max(people[k]['urut'] for k in sib)+1
                    print('DUP NIK',nik2,ex['nama'],'vs',nm,'->',par+'.'+str(n),file=sys.stderr)
                    nik2=par+'.'+str(n)
                else:
                    add_spouse(ex,f['pasangan']); continue
            p={'nik':nik2,'nama':nm,'tahun':int(f['tahun']) if f['tahun'] else None,'wafat':w,'pasangan':[],'_addr':[],'parent':par,'ibu':None,'urut':int(nik2.split('.')[-1])}
            add_spouse(p,f['pasangan'])
            if f['alamat'].strip():
                if f['pasangan'] or header is None or header['nik']!=par: add_addr(p,f['alamat'])
                else: add_addr(header,f['alamat'])
            people[nik2]=p; order.append(nik2)
            if header is None or header['nik']!=par:
                pass
        else:
            # baris lanjutan
            if f['nama'] and (f['pasangan']) :
                # pernikahan kedua: "Nama  Pasangan"
                k=find_by_name(wafat(f['nama'])[1])
                if k: add_spouse(people[k],f['pasangan'])
                else: print('CONT?',line.strip(),file=sys.stderr)
            elif f['alamat'].strip():
                tgt=header if header is not None else (people[order[-1]] if order else None)
                last=people[order[-1]]
                if last['_addr'] and last is not header: add_addr(last,f['alamat'])
                elif tgt: add_addr(tgt,f['alamat'])
            elif f['pasangan'] and order:
                # sambungan nama pasangan panjang
                last=people[order[-1]] if (header is None or people[order[-1]]['parent']!=header['nik'] or people[order[-1]]['pasangan']) else header
                if last['pasangan']: last['pasangan'][-1]['nama']+=' '+f['pasangan']
            elif f['nama'] and order:
                last=people[order[-1]]
                if header is not None and not last['pasangan'] and last['parent']==header['nik']: last=header
                txt_=f['nama'].strip()
                if last['pasangan'] and (',' in txt_ or txt_.startswith('S.')): last['pasangan'][-1]['nama']+=' '+txt_
                elif last['pasangan']: add_spouse(last,txt_)
                else: print('SKIP',line.strip(),file=sys.stderr)
            else:
                print('SKIP',line.strip(),file=sys.stderr)
# ibu untuk anak generasi 1
for i in range(1,10):
    if str(i) in people: people[str(i)]['ibu']='Hj. Asiyah' if i<=5 else 'Hj. Mardliyah'
tahun1={'6':1947,'7':1950,'8':1952,'9':1954}
for k,v in tahun1.items(): people[k]['tahun']=people[k]['tahun'] or v
out=[]
PH=re.compile(r'\(?(?:HP\.?:?|Telp\.?)?\s*((?:0\d[\d ]{6,16}\d|\(\d{3,4}\)[\d ]+))\)?(?:\s*/)?',re.I)
for k in order:
    p=people[k]
    a=' '.join(p['_addr']); a=re.sub(r'\s+',' ',a).replace('- ','-').strip()
    phones=[re.sub(r'\D','',x) for x in re.findall(r'(0\d[\d\- ]{6,16}\d)',a)]
    a=re.sub(r'(HP\.?|Telp\.?)?:?\s*\(?0\d[\d\- ]{6,16}\d\)?\s*/?','',a,flags=re.I).strip(' ,()–-')
    a=re.sub(r'\s+',' ',a)
    nm=p['nama']
    if isupperish(nm): nm=nm.title()
    out.append({'nik':p['nik'],'nama':nm,'tahun':p['tahun'],'wafat':p['wafat'],'pasangan':p['pasangan'],'alamat':a or None,'telepon':', '.join(phones) or None,'parent':p['parent'],'ibu':p['ibu'],'urut':p['urut']})
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
print(len(out),file=sys.stderr)
