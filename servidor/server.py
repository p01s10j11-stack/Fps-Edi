import json,math,os,time,threading,socket,http.server as H
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','jogo'))
P={};L=threading.Lock();M={'t0':None,'id':0};OK={'/','/index.html','/css/estilo.css','/js/jogo.js','/js/config.js','/motor/engine.wasm','/modelos/mapa.glb','/js/armas.js','/manifest.json',*['/modelos/'+f for f in os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','jogo','modelos'))]}
def ips():
    r=[i for i in socket.gethostbyname_ex(socket.gethostname())[2] if not i.startswith('127.')]
    try:
        c=socket.socket(2,2);c.connect(('10.255.255.255',1));a=c.getsockname()[0];r=[a]+[i for i in r if i!=a]
    except OSError:pass
    return r
IPS=ips()
class S(H.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1';extensions_map={**H.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
    def send_head(s):
        if s.path.split('?')[0] not in OK:s.send_error(404);return None
        return super().send_head()
    def do_POST(s):
        try:
            n=int(s.headers.get('Content-Length',0));assert 0<n<2000;out=sync(json.loads(s.rfile.read(n)),s.client_address[0]);code=200
        except Exception:out={};code=400;s.close_connection=True
        b=json.dumps(out).encode();s.send_response(code);s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
def novo(p,now):p.update(hp=100,dead=0,free=now+8)
def sync(d,ip):
    with L:
        now=time.time()
        for k in [k for k,p in P.items() if now-p['seen']>4]:del P[k]
        i=str(d['id'])[:20]
        if i not in P:
            free=[x for x in range(8) if x not in [p['slot'] for p in P.values()]]
            if not free or sum(p['ip']==ip for p in P.values())>=3:return {'full':1}
            P[i]={'slot':free[0],'ip':ip,'kills':0,'deaths':0,'ready':False,'pos':None,'hist':[],'seen':now,'tok':3,'tt':now,'yaw':0,'fire':0};novo(P[i],now)
        p=P[i];dt=min(1,now-p['seen']);p['seen']=now
        v=[float(d.get(k,0)) for k in ('x','y','z','yaw','fire')];assert all(map(math.isfinite,v))
        ready=bool(d.get('ready'))
        if ready and not p['ready']:novo(p,now)
        p['ready']=ready;p['yaw'],p['fire']=v[3],v[4]
        if p['dead'] and now>=p['dead']:novo(p,now);p['free']=now+2
        # movimento: velocidade máxima; só salta ao renascer ou voltar a um ponto já visitado
        new,old,fix=v[:3],p['pos'],None
        jump=old and (math.dist((new[0],new[2]),(old[0],old[2]))>9*dt+1.5 or new[1]-old[1]>6*dt+1.2)
        if jump and now>p['free'] and not any(math.dist(new,h)<2 for h in p['hist']):fix=old
        else:
            if jump:p['free']=0
            p['pos']=new
            if not p['hist'] or math.dist(new,p['hist'][-1])>1:p['hist']=(p['hist']+[new])[-60:]
        # tiros: cadência, alcance, direção e vida decididos aqui
        p['tok']=min(3,p['tok']+(now-p['tt'])*9.5);p['tt']=now
        by={q['slot']:q for q in P.values() if q['ready']}
        for h in d.get('hits',[])[:5]:
            q=by.get(h[0])
            if not(q and q is not p and M['t0'] and 3<now-M['t0']<303 and p['tok']>=1 and p['ready'] and p['hp']>0 and q['hp']>0 and p['pos'] and q['pos']):continue
            p['tok']-=1;dx,dz=q['pos'][0]-p['pos'][0],q['pos'][2]-p['pos'][2];r=math.hypot(dx,dz)
            a=math.atan2(-dx,-dz)-p['yaw']
            if r>100 or (r>2 and abs(math.atan2(math.sin(a),math.cos(a)))>.9):continue
            q['hp']-=max(0,min(100,float(h[1])))
            if q['hp']<=0:q['hp']=0;q['dead']=now+3;q['deaths']+=1;p['kills']+=1
        rs=list(by.values())
        if not rs:M['t0']=None
        elif M['t0'] is None or now-M['t0']>=309:
            M['t0']=now;M['id']+=1
            for q in P.values():q['kills']=0;novo(q,now)
        t=now-M['t0'] if M['t0'] else 0
        ph,tm=(0,0) if not M['t0'] else (1,3-t) if t<3 else (2,303-t) if t<303 else (3,309-t)
        return {'slot':p['slot'],'n':len(P),'ips':IPS,'match':M['id'],'phase':ph,'timer':tm,'fix':fix,'me':{'hp':p['hp'],'deaths':p['deaths']},
          'players':[{'slot':q['slot'],'x':q['pos'][0],'y':q['pos'][1],'z':q['pos'][2],'yaw':q['yaw'],'fire':q['fire'],'hp':q['hp'],'kills':q['kills']} for q in rs if q['pos']]}
if __name__=='__main__':
    srv=H.ThreadingHTTPServer(('0.0.0.0',8000),S)
    print('Neste PC: http://localhost:8000\nNo celular (mesmo Wi-Fi), tente:')
    for i in IPS:print(f'   http://{i}:8000')
    print('Se o celular não abrir, marque o Wi-Fi como rede Privada no Windows. Feche a janela para encerrar.');srv.serve_forever()
