import os,socket,functools,http.server as H
# servidor local opcional: só entrega os arquivos (o multiplayer é P2P, direto no navegador)
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','jogo')
class S(H.SimpleHTTPRequestHandler):
    extensions_map={**H.SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript'}
    def log_message(s,*a):pass
    def end_headers(s):
        s.send_header('Cache-Control','no-store')
        super().end_headers()
if __name__=='__main__':
    print('Jogo em http://localhost:8000  (feche a janela para encerrar)')
    H.ThreadingHTTPServer(('0.0.0.0',8000),functools.partial(S,directory=D)).serve_forever()
