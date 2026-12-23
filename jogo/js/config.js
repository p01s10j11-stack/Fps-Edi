export const PRE=[{hd:0,res:70,aa:0,tex:4,dist:60,fps:60,auto:1,ref:0,flash:0},{hd:1,res:100,aa:0,tex:4,dist:120,fps:60,auto:1,ref:1,flash:1},{hd:1,res:125,aa:1,tex:8,dist:200,fps:0,auto:0,ref:1,flash:1}];
export const ITENS=[['hd','Texturas HD',[0,1]],['res','Resolução',[50,70,85,100,125,150],v=>v+'%'],['aa','Antialiasing',[0,1]],['tex','Filtro de textura',[1,2,4,8],v=>v+'x'],['dist','Distância de visão',[60,120,200],v=>v+' m'],['fps','Limite de FPS',[30,60,0],v=>v||'Sem limite'],['auto','Resolução automática',[0,1]],['ref','Reflexos',[0,1]],['flash','Clarão do tiro',[0,1]]];
export const MODOS=[
 {nome:'Mata-mata',desc:'5 minutos, todos contra todos.'},
 {nome:'Um tiro',desc:'Um acerto quebra o ovo.'},
 {nome:'Treino',desc:'Os bots não atiram. Sem pressa.'}];
