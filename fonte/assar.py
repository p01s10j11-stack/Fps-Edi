# Gera jogo/luz/mapa.bake (rode de novo se mudar o mapa): pip install playwright && playwright install chromium
# Pode fechar no meio: ao rodar de novo, continua de onde parou.
import base64,functools,http.server as H,os,threading,time
from playwright.sync_api import sync_playwright
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','jogo')
class Q(H.SimpleHTTPRequestHandler):
    extensions_map={**H.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
    def log_message(s,*a):pass
def assar(rota=None,limite=1e9,args=()):
    srv=H.ThreadingHTTPServer(('127.0.0.1',8011),functools.partial(Q,directory=D));threading.Thread(target=srv.serve_forever,daemon=True).start()
    fim=time.time()+limite
    with sync_playwright() as p:
        c=p.chromium.launch_persistent_context(os.path.join(os.path.expanduser('~'),'.assar-arena'),args=list(args),service_workers='block')
        pg=c.new_page()
        if rota: pg.route('https://cdn.jsdelivr.net/**',rota)
        pg.goto('http://127.0.0.1:8011/?webgl&assar=2048')
        while time.time()<fim or 'Suaviz' in (pg.evaluate("document.getElementById('ct')?.textContent") or ''):
            if pg.evaluate('!!window.bakeFeito'):
                b=pg.evaluate("()=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(new Blob([window.bakeFeito]))})")
                open(os.path.join(D,'luz','mapa.bake'),'wb').write(base64.b64decode(b));print('pronto: luz/mapa.bake');c.close();return True
            print(pg.evaluate("document.getElementById('ct')?.textContent"),flush=True);time.sleep(5)
        c.close();return False
if __name__=='__main__': assar()
