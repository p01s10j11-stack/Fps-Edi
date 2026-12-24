# gera jogo/arquivos.json: a versão de cada arquivo, para o aparelho baixar só o que mudou
import hashlib,json,pathlib
raiz=pathlib.Path(__file__).resolve().parent.parent/'jogo'
lista={p.relative_to(raiz).as_posix():hashlib.sha1(p.read_bytes()).hexdigest()[:12] for p in sorted(raiz.rglob('*')) if p.is_file() and p.name not in('arquivos.json','sw.js')}
(raiz/'arquivos.json').write_text(json.dumps(lista,separators=(',',':')))
