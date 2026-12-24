# junta jogo/modelos e jogo/sons em jogo/assets.zip (para editar: descompacte dentro de jogo/, altere e rode de novo)
import pathlib,zipfile,subprocess,sys
raiz=pathlib.Path(__file__).resolve().parent.parent/'jogo'
arqs=sorted(p for d in('modelos','sons') for p in (raiz/d).glob('*') if p.is_file())
if not arqs:sys.exit('nada para empacotar: descompacte o assets.zip primeiro')
with zipfile.ZipFile(raiz/'assets.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in arqs:z.write(p,p.relative_to(raiz).as_posix())
subprocess.run([sys.executable,str(pathlib.Path(__file__).with_name('versao.py'))],check=True)
