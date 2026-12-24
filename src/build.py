import re,json,sys
topics=[];cur=None;err=[]
for f in ['k1','k2','k3','k4']:
  for n,l in enumerate(open(f'{f}.txt',encoding='utf8'),1):
    l=l.rstrip('\n')
    if not l.strip(): continue
    if l[0]=='#': cur={'id':l[2:].strip(),'p':[],'l':[]};topics.append(cur)
    elif l[0]=='!':
      a=[x.strip() for x in l[1:].split(' | ')]
      lv,q=a[0].split(' ',1)
      if len(a)!=5: err.append((f,n,'place',len(a)))
      cur['p'].append([int(lv),q,a[1:]])
    elif l[0]=='@': cur['l'].append({'v':int(l[1]),'t':l[3:],'b':'','k':'','q':[]})
    elif l[0]=='>': cur['l'][-1]['k']=l[2:]
    elif l[0]=='?':
      a=[x.strip() for x in l[1:].split(' | ')]
      if len(a)!=6: err.append((f,n,'q',len(a)))
      if len(set(a[1:5]))!=4: err.append((f,n,'dup'))
      cur['l'][-1]['q'].append([a[0],a[1:5],a[5]])
    else: cur['l'][-1]['b']+=l
words=[]
for n,l in enumerate(open('w.txt',encoding='utf8'),1):
  l=l.strip(); g=''
  m=re.search(r' #(\w)$',l)
  if m: g=m[1]; l=l[:m.start()]
  a=l.split(' | ');v,w=a[0].split(' ',1)
  if len(a)!=3 or not re.search(r'\{.+\}',a[2]): err.append(('w',n))
  words.append([int(v),w,a[1],a[2],g])
for t in topics:
  if len(t['l'])!=10 or len(t['p'])!=5: err.append((t['id'],len(t['l']),len(t['p'])))
  for l in t['l']:
    if len(l['q'])!=3 or not l['k']: err.append((t['id'],l['t']))
from collections import Counter
d=[w for w,c in Counter(w[1] for w in words).items() if c>1]
longest=sum(len(q[1][0])==max(map(len,q[1])) and len(q[1][0])>1.4*sorted(map(len,q[1]))[-2] for t in topics for l in t['l'] for q in l['q'])
print(err,d,len(topics),len(words),'uzun-dogru',longest, 'kelime/ders',sum(len(l['b'].split()) for t in topics for l in t['l'])/120, Counter(w[0] for w in words))
j=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
out='// Üretilen dosya: içerik src/*.txt içinden gelir\nwindow.ICERIK={topics:[\n'+',\n'.join('{id:%s,p:%s,l:[\n%s\n]}'%(j(t['id']),j(t['p']),',\n'.join(j(l) for l in t['l'])) for t in topics)+'],\nwords:[\n'+',\n'.join(j(w) for w in words)+'\n]};\n'
open(sys.argv[1],'w',encoding='utf8').write(out)
