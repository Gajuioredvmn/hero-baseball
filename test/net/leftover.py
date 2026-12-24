# what is left over from earlier games when an online game begins? Two pages with different pasts start the same game; every lasting object is compared a few steps later
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import sys,subprocess,time,random,json
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 4; PARKS=['union','ryugu','meikai','kaen','tenku','yoichi']; port=8800+random.randint(0,150); srv=subprocess.Popen(['python3','-m','http.server',str(port),'--bind','127.0.0.1','--directory',ROOT+'/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1); bot=open(HERE+'/bot.js').read()
DUMP="""()=>{const H=__hb,out={},seen=new Set(),num=v=>typeof v==='number'?(Number.isInteger(v)?v:+v.toFixed(6)):v;
 const walk=(p,o,d)=>{if(!o||typeof o!=='object'||seen.has(o)||d>4||o instanceof Node||o===window||ArrayBuffer.isView(o)||o instanceof WebGLObject)return;seen.add(o);if(o instanceof Map||o instanceof Set){out[p]=o.constructor.name+o.size;return}if(Array.isArray(o)&&o.length>60){out[p]='array '+o.length;return}
  for(const k of Object.keys(o)){let v;try{v=o[k]}catch(e){continue}const q=p+'.'+k;if(v===null||['number','string','boolean','undefined'].includes(typeof v))out[q]=String(num(v)).slice(0,60);else if(typeof v==='object')walk(q,v,d+1)}};
 for(const k of ['G','FLD','W8','GAG','TRIX','ST','MOVE','TAC','AI','ABIL','CLASH','SHOW','SPX','GX','PARK','HERO','EMO','STAGE','CROWD','FCAM','LINEUPS','POST','R','MAIN'])walk(k,H[k],0);return out}"""
SHOWN=('EMO.','STAGE.','CROWD.','FCAM.','POST.','R.','MAIN.')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); ctx=b.new_context(viewport={"width":180,"height":330}); P=[]; er=[]
    for i in (0,1):
        pg=ctx.new_page(); pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.goto(f"http://127.0.0.1:{port}/index.html",wait_until='commit'); pg.wait_for_function("window.__hb&&!document.querySelector('#scrTitle').hidden",timeout=90000); pg.evaluate("()=>{__hb.MAIN.frozen=true}"); pg.evaluate(bot); pg.set_default_timeout(0); P.append(pg)
    D={}
    for g in range(N):
        park=PARKS[g%6]; seed=70+g; o={'seed':seed*7919,'innings':3,'teams':['E','W'],'ch':'l%d'%(port*100+g),'lag':6,'lines':None}
        for i in (0,1): P[i].evaluate("([n,q,w,c])=>{const h=__hb;h.MAIN.toTitle();h.PARK.load(q);h.MAIN.forceW8=w;h.CLASH.always=c;h.MAIN.auto=0;h.MAIN.startGame({team:n%2?'E':'W',innings:3,diff:'hard',first:n%3>0,cpuOnly:true});if(h.G)h.G.autoAll=false;for(let i=0;i<n;i++){try{h.G.update(1/30);h.FX.update(1/30)}catch(e){console.log('past',e.message)}}h.MAIN.toTitle();h.MAIN.forceW8=undefined;h.CLASH.always=false}",[random.randint(300,9000) if i else random.randint(0,40),random.choice(PARKS),random.choice(['snow','fish','storm','rain','fog','wind',None]),random.random()<.5]); P[i].evaluate("k=>__hb.PARK.load(k)",park)
        for i in (0,1): P[i].evaluate("([o,s])=>NB.start(o,s,false)",[dict(o,side=i,paint=0),seed*31+i])
        for i in (0,1): P[i].evaluate("()=>{for(let i=0;i<3;i++)if(__hb.NET.on)__hb.NET.one()}")
        a,c=[P[i].evaluate(DUMP) for i in (0,1)]; same=P[0].evaluate("__hb.RNG.get()")==P[1].evaluate("__hb.RNG.get()")
        for k in sorted(set(a)|set(c)):
            if a.get(k)!=c.get(k): D.setdefault(k,[]).append((a.get(k),c.get(k)))
        print('game',g,park,'dice the same',same,'things compared',len(a),flush=True)
        for i in (0,1): P[i].evaluate("()=>{__hb.NET.end();__hb.MAIN.toTitle()}")
    print('different:'); 
    for k,v in D.items():
        if not k.startswith(SHOWN) or len(sys.argv)>2: print('  ',k,len(v),v[0])
    print(er[:4]); b.close()
finally: srv.kill()
