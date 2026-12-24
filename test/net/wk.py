# a page in WebKit (the engine of every browser on an iPhone), driven over WebDriver
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); CHROME=os.environ.get('CHROME','/opt/google/chrome/chrome')
import subprocess,time,json,urllib.request,os,random
class WK:
    def __init__(s,w=400,h=800):
        n=random.randint(60,190); s.port=4400+n; s.x=subprocess.Popen(['Xvfb',f':{n}','-screen','0','1000x1000x24','+extension','GLX'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
        env=dict(os.environ,DISPLAY=f':{n}',LIBGL_ALWAYS_SOFTWARE='1',WEBKIT_DISABLE_COMPOSITING_MODE='0',GDK_BACKEND='x11',NO_AT_BRIDGE='1',WEBKIT_DISABLE_DMABUF_RENDERER='1',HOME='/tmp/wkhome',XDG_RUNTIME_DIR='/tmp/wkrun'); os.makedirs('/tmp/wkhome',exist_ok=True); os.makedirs('/tmp/wkrun',mode=0o700,exist_ok=True)
        for k in ('http_proxy','https_proxy','HTTP_PROXY','HTTPS_PROXY','all_proxy','ALL_PROXY'): env.pop(k,None)
        s.d=subprocess.Popen(['WebKitWebDriver',f'--port={s.port}'],env=env,stdout=open('/tmp/wkd.txt','w'),stderr=subprocess.STDOUT); time.sleep(1)
        r=s.rq('POST','/session',{"capabilities":{"alwaysMatch":{"webkitgtk:browserOptions":{"binary":"/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser","args":["--automation",f"--geometry={w}x{h}"]}}}}); s.id=r['sessionId']; s.caps=r['capabilities']; s.rq('POST',f'/session/{s.id}/timeouts',{"script":120000,"pageLoad":120000})
    def rq(s,m,p,b=None):
        q=urllib.request.Request(f'http://127.0.0.1:{s.port}{p}',method=m,data=None if b is None else json.dumps(b).encode(),headers={'Content-Type':'application/json'}); op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        try: return json.loads(op.open(q,timeout=150).read())['value']
        except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:600])
    def goto(s,u): s.rq('POST',f'/session/{s.id}/url',{'url':u})
    def evaluate(s,js,arg=None): return s.rq('POST',f'/session/{s.id}/execute/sync',{'script':f'const f=({js});return typeof f==="function"?f(...arguments):f','args':[] if arg is None else [arg]})
    def wait(s,js,sec=60):
        t=time.time()
        while time.time()-t<sec:
            if s.evaluate(js): return True
            time.sleep(.2)
        raise RuntimeError('timeout: '+js)
    def shot(s,p):
        import base64; open(p,'wb').write(base64.b64decode(s.rq('GET',f'/session/{s.id}/screenshot')))
    def close(s):
        try: s.rq('DELETE',f'/session/{s.id}')
        except Exception: pass
        s.d.kill(); s.x.kill()
