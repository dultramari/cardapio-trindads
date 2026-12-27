/* Receita de cada bebida: é ela que desenha o copo, no 3D e no cardápio.
   camadas: [nome, cor, parte do copo], de baixo para cima. As proporções são ilustrativas; o preparo da casa pode variar.
   forma: dose, caneca, redondo (o copo da casa) ou alto. nivel: quanto do copo fica cheio.
   extras: creme (chantilly), marsh (marshmallow tostado), bola (gelato), fruta (cor da rodela), gelo, bolha, po (cor do que vai por cima), quente. */
const COR = {esp:'#3a190c', crema:'#c08340', leite:'#ecd3ab', cafeleite:'#c08a54', espuma:'#fff6e6', choc:'#421d10'};
const RECEITAS = {
 1:{forma:'dose',nivel:.62,camadas:[['Espresso',COR.esp,.84],['Crema',COR.crema,.16]],quente:1,g:[9,1,0]},
 2:{forma:'dose',nivel:.42,camadas:[['Espresso concentrado','#2c1108',.82],['Crema',COR.crema,.18]],quente:1,g:[10,2,0]},
 3:{forma:'dose',nivel:.86,camadas:[['Espresso longo','#4a2210',.9],['Crema','#c9935a',.1]],quente:1,g:[7,1,0]},
 4:{forma:'dose',nivel:.8,camadas:[['Espresso e água quente','#5a2c14',.92],['Crema','#c9935a',.08]],quente:1,g:[5,1,0]},
 5:{forma:'dose',nivel:.62,camadas:[['Espresso',COR.esp,.84],['Crema',COR.crema,.16]],fruta:'#f2cf3a',quente:1,g:[8,1,0]},
 6:{forma:'dose',nivel:.6,camadas:[['Espresso',COR.esp,1]],creme:1,quente:1,g:[7,5,3]},
 7:{forma:'dose',nivel:.9,camadas:[['Espresso em dobro',COR.esp,.88],['Crema',COR.crema,.12]],quente:1,g:[10,1,0]},
 8:{forma:'dose',nivel:.78,camadas:[['Espresso',COR.esp,.72],['Espuma de leite',COR.espuma,.28]],quente:1,g:[8,1,2]},
 9:{forma:'caneca',nivel:.94,camadas:[['Espresso',COR.esp,.33],['Leite vaporizado',COR.cafeleite,.35],['Espuma cremosa',COR.espuma,.32]],quente:1,g:[5,3,7]},
 10:{forma:'caneca',nivel:.94,camadas:[['Espresso',COR.esp,.22],['Leite vaporizado',COR.cafeleite,.64],['Espuma fina',COR.espuma,.14]],quente:1,g:[4,2,9]},
 11:{forma:'alto',nivel:.94,camadas:[['Leite vaporizado',COR.leite,.46],['Espresso','#6b3216',.28],['Espuma',COR.espuma,.26]],quente:1,g:[3,3,9]},
 12:{forma:'caneca',nivel:.94,camadas:[['Espresso',COR.esp,.33],['Leite vaporizado',COR.cafeleite,.35],['Espuma e canela',COR.espuma,.32]],po:'#9a4f1e',quente:1,g:[5,6,7]},
 13:{forma:'caneca',nivel:.92,camadas:[['Chá preto e especiarias','#a9602b',.5],['Leite vaporizado','#dcb083',.35],['Espuma',COR.espuma,.15]],po:'#8a4a20',quente:1,g:[1,6,7]},
 14:{forma:'caneca',nivel:.94,camadas:[['Chocolate belga',COR.choc,.2],['Espresso','#6b3216',.24],['Leite vaporizado',COR.cafeleite,.28],['Espuma cremosa',COR.espuma,.28]],po:'#4a2413',quente:1,g:[5,7,6]},
 15:{forma:'caneca',nivel:.84,camadas:[['Chocolate',COR.choc,.24],['Espresso','#6b3216',.26],['Leite vaporizado','#b57d4c',.5]],creme:1,quente:1,g:[5,8,6]},
 16:{forma:'redondo',nivel:.36,camadas:[['Espresso quente',COR.esp,.84],['Crema',COR.crema,.16]],bola:'#f7e8c8',frio:1,g:[6,8,4]},
 18:{forma:'redondo',nivel:.84,camadas:[['Laranja','#f7a81b',.58],['Espresso','#7a2f12',.42]],fruta:'#f58a12',frio:1,g:[6,5,0]},
 19:{forma:'alto',nivel:.86,camadas:[['Tônica','#e9dcb4',.44],['Espresso','#9a4a18',.56]],gelo:1,bolha:1,frio:1,g:[7,3,0]},
 20:{forma:'redondo',nivel:.84,camadas:[['Caldo de cana','#c9bb55',.58],['Café','#5a2a12',.42]],fruta:'#a9c83a',frio:1,g:[5,8,0]},
 21:{forma:'alto',nivel:.94,camadas:[['Café batido com gelo','#c49363',1]],gelo:1,frio:1,g:[4,7,6]},
 22:{forma:'redondo',nivel:.84,camadas:[['Café com limão siciliano','#8a4418',1]],fruta:'#f2cf3a',g:[5,4,0]},
 23:{forma:'alto',nivel:.88,camadas:[['Energético','#d8c94a',.56],['Espresso','#6a2c12',.44]],bolha:1,frio:1,g:[9,6,0]},
 24:{forma:'redondo',nivel:.86,camadas:[['Chocolate belga',COR.choc,.26],['Espresso','#a4531f',.74]],marsh:1,g:[5,9,5]},
 25:{forma:'redondo',nivel:.88,camadas:[['Creme de pistache','#9db04a',.32],['Leite vaporizado','#f0e2c0',.36],['Espresso duplo','#4a2210',.32]],po:'#7f9a35',quente:1,g:[6,8,6]},
 26:{forma:'caneca',nivel:.92,camadas:[['Caramelo salgado','#c87a22',.2],['Baunilha','#efd7a8',.46],['Café','#7a3f1c',.34]],quente:1,g:[4,9,6]},
 27:{forma:'caneca',nivel:.9,camadas:[['Chocolate belga derretido','#4d2412',1]],quente:1,g:[0,9,6]}
};
/* bebidas de copo: uma cor só */
const LISA = (cor, x = {}) => ({forma:'alto', nivel:.88, camadas:[[x.n || '', cor, 1]], frio:1, ...x});
Object.assign(RECEITAS, {
 197:LISA('#7a4a2c',{creme:1,nivel:.86}), 198:LISA('#f0a0ae',{creme:1,nivel:.86}), 189:LISA('#4a1f4f'), 190:LISA('#8d5a96'),
 175:LISA('#f9a51f',{fruta:'#f58a12'}), 176:LISA('#e3e6a0',{fruta:'#a9c83a'}), 177:LISA('#d8344a'), 178:LISA('#f2b01e'), 179:LISA('#f3d765'), 180:LISA('#b9cf6a'), 181:LISA('#d93b22'),
 167:LISA('#2b0f08',{gelo:1,bolha:1}), 168:LISA('#200b07',{gelo:1,bolha:1}), 169:LISA('#b8661c',{gelo:1,bolha:1}), 170:LISA('#a95c1b',{gelo:1,bolha:1}), 171:LISA('#dfe8d8',{gelo:1,bolha:1}), 172:LISA('#f28a16',{gelo:1,bolha:1}), 173:LISA('#ece9a8',{gelo:1,bolha:1}), 174:LISA('#e2ead0',{gelo:1,bolha:1}), 165:LISA('#d3e2e4'), 166:LISA('#d3e2e4',{bolha:1}),
 200:LISA('#f2dfa6'), 201:LISA('#f0a266'), 202:LISA('#b9c98a'), 203:LISA('#e8c98c')
});
