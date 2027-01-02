#!/usr/bin/env python3
"""Prepara un rilascio: versione, integrità dei file (SRI), elenco per il funzionamento offline.
Uso: python3 tools/release.py 2026.11.26-2"""
import sys,re,json,hashlib,base64,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(root)
V=sys.argv[1]
def sri(p):return 'sha384-'+base64.b64encode(hashlib.sha384(open(p,'rb').read()).digest()).decode()
# versione nel modulo che la dichiara, poi app.js rigenerato da src/ (app.js non si tocca a mano)
import glob,subprocess
for m in glob.glob('src/*.js'):
  a=open(m).read()
  if "const APP_V='" in a:open(m,'w').write(re.sub(r"const APP_V='[^']*'",f"const APP_V='{V}'",a))
subprocess.run([sys.executable,'tools/build.py'],check=True)
h=open('index.html').read()
for f in ['style.css','vendor/supabase.js','vault.js','config.js','growth.js','courses.js','listen.js','app.js']:
    pat=re.compile(r'(href|src)="'+re.escape(f)+r'(\?v=[^"]*)?"( integrity="[^"]*")?( crossorigin="[^"]*")?')
    h,n=pat.subn(lambda m:f'{m.group(1)}="{f}?v={V}" integrity="{sri(f)}"',h);assert n==1,(f,n)
open('index.html','w').write(h)
open('version.json','w').write(json.dumps({'v':V})+'\n')
assets=['./index.html',f'style.css?v={V}',f'vendor/supabase.js?v={V}',f'vault.js?v={V}',f'config.js?v={V}',f'growth.js?v={V}',f'courses.js?v={V}',f'listen.js?v={V}',f'app.js?v={V}','manifest.webmanifest','icon.svg','icon-192.png','apple-touch-icon.png']+['fonts/'+x for x in sorted(os.listdir('fonts'))]
s=open('sw.js').read();s=re.sub(r"const VERSION='[^']*';","const VERSION='"+V+"';",s);s=re.sub(r"const ASSETS=.*?;\n","const ASSETS="+json.dumps(assets)+";\n",s,flags=re.S);s=re.sub(r"const SCENA=.*?;\n","const SCENA="+json.dumps(['scena/'+x for x in sorted(os.listdir('scena'))])+";\n",s,flags=re.S);s=s.replace('__V__',V).replace('__ASSETS__',json.dumps(assets))
open('sw.js','w').write(s)
print('ok',V)
