// Conteúdo do jogo: status, músculos, exercícios, classes, estados, fases e equipamentos.
// Para ajustar o jogo, mexa aqui. As regras ficam em engine.js.

// perks: nível do status (só treino) e o bônus liberado
const ATTRS = {
  hp: { n: 'HP', d: 'Aumenta a vida e a defesa das armaduras. Cresce com séries de 9 ou mais repetições, core e isometria.', perks: [[10, 'hp', 6], [15, 'def', 4], [20, 'hp', 10], [28, 'def', 6], [38, 'hp', 15]] },
  forca: { n: 'Força', d: 'Aumenta o dano das armas e dos golpes. Cresce com carga alta, até 8 repetições.', perks: [[10, 'dmg', 5], [15, 'crit', 5], [20, 'dmg', 10], [28, 'spec', 15], [38, 'dmg', 15]] },
  agilidade: { n: 'Agilidade', d: 'Dá esquiva e golpe duplo. Cresce com saltos, movimentos explosivos, treinos com descanso de até 90 s e um pouco com cardio. Equipamento pesado diminui.', perks: [[10, 'dodge', 3], [15, 'crit', 4], [20, 'dodge', 5], [28, 'dmg', 10], [38, 'crit', 8]] },
  energia: { n: 'Energia', d: 'Paga os golpes especiais. Quanto maior, mais energia você tem na luta e mais rápido ela volta. Cresce com cardio e quando você pula o descanso.', perks: [[10, 'regen', 2], [15, 'en', 15], [20, 'spec', 12], [28, 'regen', 4], [38, 'en', 30]] },
};
const BONUS = {
  dmg: v => `+${v}% de dano`, hp: v => `+${v}% de vida`, def: v => `${v}% menos dano recebido`, crit: v => `+${v}% de crítico`, dodge: v => `+${v}% de esquiva`,
  spec: v => `+${v}% de força das habilidades`, regen: v => `+${v} de cura por turno`, dbl: v => `+${v}% de golpe duplo`, en: v => `+${v} de energia na luta`,
};

const MUSCLES = {
  peito: 'Peito', ombro: 'Ombros', trapezio: 'Trapézio', dorsal: 'Costas (dorsal)', lombar: 'Lombar', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço',
  abdomen: 'Abdômen', obliquos: 'Oblíquos', quadriceps: 'Quadríceps', posterior: 'Posterior de coxa', gluteo: 'Glúteos', adutores: 'Adutores', panturrilha: 'Panturrilha',
};
// ---------- Volume e nível de músculo ----------
// Volume = repetições x peso. VOL_PCT dele vira pontos, divididos entre os músculos do exercício: principal pesa 1, apoio pesa SUP.
// Sem carga, o peso é uma parte do peso do corpo (BW_PART). Tempo não entra no volume em kg, mas treina o músculo: 3 s parado valem 1 repetição, 1 min de cardio vale CARDIO_KG
const VOL_PCT = .01, SUP = .4, BW_DEFAULT = 70, CARDIO_KG = 40;
const BW_PART = { agachamento: .7, legpress: .6, posterior: .5, gluteo: .5, flexao: .65, desenvolvimento: .7, barrafixa: 1, remada: .6, lombar: .4, paralelas: .9, antebraco: .6, prancha: .4, abdominal: .35, burpee: .6, 'barra-assistida': .6, 'triceps-banco': .5, pistol: .85 };
// need = pontos por degrau. Pernas movem muito mais carga que braços, por isso cada músculo tem a sua régua
const NEED = { peito: .17, ombro: .29, trapezio: .25, dorsal: .31, lombar: .21, biceps: .23, triceps: .32, antebraco: .15, abdomen: .28, obliquos: .2, quadriceps: .65, posterior: .25, gluteo: .65, adutores: .23, panturrilha: .4 };
// O nível do grupo é a média dos músculos dele. É o que libera equipamento
const MGROUPS = {
  ombros: { n: 'Ombros', m: ['ombro', 'trapezio'] },
  tronco: { n: 'Tronco', m: ['peito', 'dorsal', 'abdomen', 'lombar'] },
  bracos: { n: 'Braços', m: ['biceps', 'triceps', 'antebraco'] },
  core: { n: 'Core', m: ['abdomen', 'obliquos', 'lombar'] },
  pernas: { n: 'Pernas', m: ['quadriceps', 'posterior', 'gluteo', 'adutores', 'panturrilha'] },
};
const SLOT_GROUP = { cabeca: 'ombros', armadura: 'tronco', bracos: 'bracos', pernas: 'pernas', arma: 'bracos', escudo: 'ombros', cinturao: 'core' };

const BACK_SIDE = ['trapezio', 'dorsal', 'lombar', 'triceps', 'posterior', 'gluteo'];

// Padrões de movimento: g grupo, a status principal, b status secundário (sem b, depende das repetições),
// p músculos principais, s músculos de apoio, r benefício na vida real
const PAT = {
  agachamento: { n: 'Agachar', g: 'Pernas', a: 'forca', p: 'quadriceps gluteo', s: 'adutores posterior lombar abdomen', r: 'Fortalece o movimento de sentar, levantar e subir escadas, e dá estabilidade a joelhos e quadril.' },
  terra: { n: 'Puxar do chão', g: 'Pernas', a: 'forca', p: 'posterior gluteo lombar', s: 'trapezio dorsal antebraco quadriceps', r: 'Ensina a levantar peso do chão usando o quadril, o que protege a coluna no dia a dia.' },
  legpress: { n: 'Empurrar com as pernas', g: 'Pernas', a: 'hp', p: 'quadriceps', s: 'gluteo adutores', r: 'Desenvolve as coxas com pouca exigência de equilíbrio. Bom para somar volume com segurança.' },
  posterior: { n: 'Flexionar o joelho', g: 'Pernas', a: 'hp', p: 'posterior', s: 'panturrilha gluteo', r: 'Equilibra a força entre frente e trás da coxa, o que ajuda a prevenir lesões em corridas e saltos.' },
  gluteo: { n: 'Estender o quadril', g: 'Glúteos', a: 'forca', p: 'gluteo', s: 'posterior adutores', r: 'Dá potência para correr, saltar e subir ladeiras, e estabiliza a pelve.' },
  panturrilha: { n: 'Panturrilha', g: 'Pernas', a: 'agilidade', p: 'panturrilha', s: '', r: 'Melhora o impulso ao caminhar, correr e saltar, e a estabilidade do tornozelo.' },
  supino: { n: 'Empurrar na horizontal', g: 'Peito', a: 'forca', p: 'peito', s: 'triceps ombro', r: 'Aumenta a força para empurrar objetos e desenvolve o peitoral.' },
  crucifixo: { n: 'Abrir e fechar os braços', g: 'Peito', a: 'hp', p: 'peito', s: 'ombro', r: 'Isola o peitoral em grande amplitude, com menos participação do tríceps.' },
  flexao: { n: 'Flexão', g: 'Peito', a: 'hp', p: 'peito triceps', s: 'ombro abdomen', r: 'Treina peito, braço e core ao mesmo tempo, em qualquer lugar e sem equipamento.' },
  desenvolvimento: { n: 'Empurrar acima da cabeça', g: 'Ombros', a: 'forca', p: 'ombro', s: 'triceps trapezio abdomen', r: 'Ajuda a guardar peso em lugares altos e fortalece os ombros.' },
  lateral: { n: 'Elevação de ombro', g: 'Ombros', a: 'hp', p: 'ombro', s: 'trapezio', r: 'Dá largura e resistência aos ombros com carga leve.' },
  trapezio: { n: 'Encolhimento', g: 'Costas', a: 'forca', p: 'trapezio', s: 'antebraco', r: 'Fortalece pescoço e parte alta das costas para carregar bolsas e sacolas.' },
  barrafixa: { n: 'Puxar na vertical', g: 'Costas', a: 'forca', p: 'dorsal', s: 'biceps antebraco trapezio', r: 'Desenvolve a largura das costas e a força para se pendurar e escalar.' },
  remada: { n: 'Puxar na horizontal', g: 'Costas', a: 'hp', p: 'dorsal trapezio', s: 'biceps ombro lombar', r: 'Fortalece os músculos que sustentam a postura e compensa horas sentado.' },
  lombar: { n: 'Estender a coluna', g: 'Costas', a: 'hp', b: 'forca', p: 'lombar', s: 'gluteo posterior', r: 'Aumenta a resistência da lombar, importante para postura e para carregar peso.' },
  rosca: { n: 'Flexionar o cotovelo', g: 'Braços', a: 'forca', p: 'biceps', s: 'antebraco', r: 'Aumenta a força para puxar e carregar com os braços dobrados.' },
  paralelas: { n: 'Estender o cotovelo', g: 'Braços', a: 'hp', p: 'triceps', s: 'ombro', r: 'Desenvolve a maior parte do volume do braço e ajuda em todo movimento de empurrar.' },
  antebraco: { n: 'Pegada', g: 'Braços', a: 'forca', p: 'antebraco', s: 'biceps', r: 'Melhora a pegada para abrir potes, segurar sacolas e puxar cargas maiores.' },
  prancha: { n: 'Core em isometria', g: 'Core', a: 'hp', b: 'hp', p: 'abdomen obliquos', s: 'lombar ombro', r: 'Ensina o tronco a ficar firme, o que protege a coluna em outros exercícios.' },
  abdominal: { n: 'Flexionar o tronco', g: 'Core', a: 'hp', b: 'hp', p: 'abdomen', s: 'obliquos', r: 'Fortalece o abdômen, que transfere força entre pernas e braços.' },
  carregar: { n: 'Carregar peso', g: 'Core', a: 'forca', b: 'hp', p: 'antebraco trapezio', s: 'abdomen obliquos gluteo', r: 'Treina pegada, postura e fôlego ao mesmo tempo, como levar compras pesadas.' },
  corrida: { n: 'Correr e caminhar', g: 'Cardio', a: 'energia', b: 'agilidade', p: 'quadriceps panturrilha', s: 'posterior gluteo', r: 'Melhora a saúde do coração, o fôlego e o gasto de energia.' },
  corda: { n: 'Cardio contínuo', g: 'Cardio', a: 'energia', b: 'agilidade', p: 'quadriceps panturrilha', s: 'gluteo', r: 'Melhora o condicionamento e a recuperação entre as séries.' },
  burpee: { n: 'Saltos e explosão', g: 'Explosão', a: 'agilidade', b: 'hp', p: 'quadriceps gluteo', s: 'panturrilha abdomen', r: 'Treina reação e potência, úteis em esportes e para não cair ao tropeçar.' },
  olimpico: { n: 'Levantamento explosivo', g: 'Explosão', a: 'agilidade', b: 'forca', p: 'gluteo posterior trapezio', s: 'quadriceps ombro lombar', r: 'Une força e velocidade no corpo inteiro. Vale aprender a técnica com alguém experiente.' },
  mobilidade: { n: 'Mobilidade', g: 'Mobilidade', a: 'agilidade', b: 'agilidade', p: '', s: '', r: 'Mantém a amplitude das articulações e ajuda a relaxar.' },
};
for (const k in PAT) for (const f of ['p', 's']) PAT[k][f] = PAT[k][f].split(' ').filter(Boolean);
const GROUPS = ['Pernas', 'Glúteos', 'Peito', 'Costas', 'Ombros', 'Braços', 'Core', 'Cardio', 'Explosão', 'Mobilidade'];

// id | nome | padrão | medida | músculos principais | de apoio | benefício próprio | outros nomes para a busca
// medida: load = carga e repetições, reps = repetições (carga opcional), sec = segundos, min = minutos, run = km e minutos
const EXERCISES = Object.fromEntries(`
agachamento|Agachamento livre|agachamento|load
agacho-zercher|Agachamento Zercher|agachamento|load|quadriceps gluteo abdomen|lombar trapezio biceps adutores|A barra fica na dobra dos cotovelos. O tronco vai mais ereto e o core trabalha muito, como ao carregar uma caixa pesada junto ao corpo.|zerker zercher
agacho-frontal|Agachamento frontal|agachamento|load|quadriceps|gluteo abdomen lombar trapezio|A barra na frente deixa o tronco mais ereto e puxa o esforço para o quadríceps.
agacho-hack|Agachamento hack|agachamento|load|quadriceps|gluteo adutores
agacho-smith|Agachamento no Smith|agachamento|load|quadriceps gluteo|adutores
agacho-goblet|Agachamento goblet|agachamento|load|quadriceps gluteo|abdomen adutores|Com o peso junto ao peito, é o jeito mais simples de aprender a agachar bem.
agacho-sumo|Agachamento sumô|agachamento|load|adutores gluteo|quadriceps posterior
agacho-corpo|Agachamento sem peso|agachamento|reps|quadriceps gluteo|adutores
pistol|Agachamento pistol|agachamento|reps|quadriceps gluteo|abdomen panturrilha|Exige força, equilíbrio e mobilidade em uma perna só.
afundo|Afundo ou passada|agachamento|load|quadriceps gluteo|adutores posterior|Trabalha uma perna por vez e corrige diferenças entre os lados.
bulgaro|Agachamento búlgaro|agachamento|load|quadriceps gluteo|adutores posterior|Trabalha uma perna por vez com muita carga na coxa e pouca na coluna.
step-up|Subida no banco|agachamento|load|quadriceps gluteo|panturrilha
terra|Levantamento terra|terra|load
terra-sumo|Terra sumô|terra|load|gluteo adutores|quadriceps posterior lombar trapezio
terra-romeno|Terra romeno|terra|load|posterior gluteo|lombar antebraco
stiff|Stiff|terra|load|posterior|gluteo lombar
terra-trap|Terra com barra hexagonal|terra|load|quadriceps gluteo|posterior trapezio lombar||trap bar
good-morning|Bom dia|terra|load|posterior lombar|gluteo||good morning
leg-press|Leg press|legpress|load|quadriceps gluteo|adutores
leg-horizontal|Leg press horizontal|legpress|load|quadriceps gluteo|adutores
extensora|Cadeira extensora|legpress|load|quadriceps|
adutora|Cadeira adutora|legpress|load|adutores||Fortalece a parte interna da coxa, que estabiliza o quadril em mudanças de direção.
sissy|Sissy squat|legpress|reps|quadriceps|abdomen
flexora|Mesa ou cadeira flexora|posterior|load
flexora-pe|Flexora em pé|posterior|load
nordica|Flexão nórdica|posterior|reps|posterior|gluteo lombar|Fortalece o posterior enquanto ele alonga. É muito usada para prevenir distensões.
hip-thrust|Elevação pélvica|gluteo|load||||hip thrust
gluteo-cabo|Glúteo na polia|gluteo|load|gluteo|posterior||coice
abdutora|Cadeira abdutora|gluteo|load|gluteo|
ponte|Ponte de glúteo|gluteo|reps
panturrilha|Panturrilha em pé|panturrilha|load
panturrilha-sentado|Panturrilha sentado|panturrilha|load
panturrilha-leg|Panturrilha no leg press|panturrilha|load
supino|Supino reto|supino|load
supino-inclinado|Supino inclinado|supino|load|peito ombro|triceps
supino-declinado|Supino declinado|supino|load|peito|triceps
supino-halter|Supino com halteres|supino|load
supino-inclinado-halter|Supino inclinado com halteres|supino|load|peito ombro|triceps
supino-maquina|Supino na máquina|supino|load||||chest press
supino-fechado|Supino fechado|supino|load|triceps peito|ombro
crucifixo|Crucifixo ou crossover|crucifixo|load
crucifixo-maquina|Voador ou peck deck|crucifixo|load
crossover-baixo|Crossover de baixo para cima|crucifixo|load
pullover|Pullover|crucifixo|load|peito dorsal|triceps
flexao|Flexão de braço|flexao|reps
flexao-diamante|Flexão diamante|flexao|reps|triceps|peito ombro
flexao-inclinada|Flexão com mãos elevadas|flexao|reps
flexao-declinada|Flexão com pés elevados|flexao|reps|peito ombro|triceps abdomen
flexao-pike|Flexão pike|flexao|reps|ombro|triceps trapezio
desenvolvimento|Desenvolvimento|desenvolvimento|load
militar|Desenvolvimento militar em pé|desenvolvimento|load|ombro|triceps abdomen trapezio
desenvolvimento-halter|Desenvolvimento com halteres|desenvolvimento|load
desenvolvimento-maquina|Desenvolvimento na máquina|desenvolvimento|load
arnold|Desenvolvimento Arnold|desenvolvimento|load
parada-mao|Parada de mão|desenvolvimento|sec|ombro|triceps abdomen trapezio
elevacao-lateral|Elevação lateral|lateral|load
elevacao-lateral-cabo|Elevação lateral na polia|lateral|load
elevacao-frontal|Elevação frontal|lateral|load|ombro|peito
crucifixo-inverso|Crucifixo inverso|lateral|load|ombro trapezio||Fortalece a parte de trás do ombro e ajuda a abrir a postura.
face-pull|Face pull|lateral|load|ombro trapezio|biceps|Fortalece a parte de trás do ombro e ajuda a abrir a postura.
remada-alta|Remada alta|lateral|load|ombro trapezio|biceps
encolhimento|Encolhimento|trapezio|load
barra-fixa|Barra fixa|barrafixa|reps||||pull up
barra-supinada|Barra fixa supinada|barrafixa|reps|dorsal biceps|antebraco||chin up
puxada|Puxada na polia|barrafixa|load
puxada-triangulo|Puxada com triângulo|barrafixa|load|dorsal|biceps trapezio
barra-assistida|Barra fixa assistida|barrafixa|reps
pulldown|Pulldown braço reto|barrafixa|load|dorsal|triceps abdomen
remada-curvada|Remada curvada|remada|load
remada-baixa|Remada baixa|remada|load|dorsal trapezio|biceps
remada-serrote|Remada serrote|remada|load|dorsal|biceps trapezio
remada-cavalinho|Remada cavalinho|remada|load
remada-maquina|Remada na máquina|remada|load|dorsal trapezio|biceps
remada-invertida|Remada invertida|remada|reps|dorsal trapezio|biceps abdomen
hiperextensao|Extensão lombar|lombar|reps
superman|Superman|lombar|sec
rosca-direta|Rosca direta|rosca|load
rosca-alternada|Rosca alternada|rosca|load
rosca-martelo|Rosca martelo|rosca|load|biceps antebraco|
rosca-scott|Rosca Scott|rosca|load
rosca-concentrada|Rosca concentrada|rosca|load
rosca-inclinada|Rosca inclinada|rosca|load
rosca-cabo|Rosca na polia|rosca|load
paralelas|Mergulho nas paralelas|paralelas|reps|triceps peito|ombro
triceps-corda|Tríceps na polia|paralelas|load|triceps|
triceps-testa|Tríceps testa|paralelas|load|triceps|
triceps-frances|Tríceps francês|paralelas|load|triceps|
triceps-coice|Tríceps coice|paralelas|load|triceps|
triceps-banco|Mergulho no banco|paralelas|reps
rosca-punho|Rosca de punho|antebraco|load|antebraco|
rosca-inversa|Rosca inversa|antebraco|load
dead-hang|Pendurar na barra|antebraco|sec|antebraco|dorsal ombro||dead hang
prancha|Prancha|prancha|sec
prancha-lateral|Prancha lateral|prancha|sec|obliquos|abdomen ombro
hollow|Hollow hold|prancha|sec|abdomen|quadriceps
l-sit|L-sit|prancha|sec|abdomen|triceps quadriceps ombro
pallof|Pallof press|prancha|load|obliquos abdomen|ombro
abdominal|Abdominal|abdominal|reps
abdominal-cabo|Abdominal na polia|abdominal|load
abdominal-bicicleta|Abdominal bicicleta|abdominal|reps|abdomen obliquos|
elevacao-pernas|Elevação de pernas|abdominal|reps
roda-abdominal|Roda abdominal|abdominal|reps|abdomen|dorsal ombro lombar
giro-russo|Giro russo|abdominal|reps|obliquos|abdomen
farmer|Caminhada do fazendeiro|carregar|load||||farmer walk
corrida|Corrida|corrida|run
caminhada|Caminhada|corrida|run
tiro|Tiros de corrida|corrida|run|quadriceps posterior|gluteo panturrilha||sprint hiit
corda|Pular corda|corda|min|panturrilha|quadriceps ombro antebraco
bike|Bicicleta|corda|min|quadriceps|gluteo panturrilha posterior
eliptico|Elíptico|corda|min
escada|Escada ergométrica|corda|min|quadriceps gluteo|panturrilha
remo|Remo ergométrico|corda|min|dorsal quadriceps|posterior biceps lombar
natacao|Natação|corda|min|dorsal ombro|peito triceps abdomen
luta|Boxe ou luta|corda|min|ombro obliquos|triceps panturrilha abdomen
burpee|Burpee|burpee|reps|quadriceps peito|triceps abdomen ombro
salto-caixa|Salto na caixa|burpee|reps|quadriceps gluteo|panturrilha
salto-agachado|Agachamento com salto|burpee|reps
escalador|Escalador|burpee|reps|abdomen quadriceps|ombro obliquos||mountain climber
kettlebell|Kettlebell swing|olimpico|load|gluteo posterior|lombar ombro
clean|Clean|olimpico|load||||arremesso levantamento olimpico
clean-press|Clean e press|olimpico|load|gluteo ombro|posterior trapezio triceps quadriceps
snatch|Arranco|olimpico|load|gluteo ombro|posterior trapezio quadriceps||snatch
thruster|Thruster|olimpico|load|quadriceps ombro|gluteo triceps abdomen
medicine|Arremesso de medicine ball|olimpico|reps|abdomen ombro|dorsal gluteo
alongamento|Alongamento|mobilidade|min
yoga|Ioga|mobilidade|min|abdomen|lombar ombro gluteo
mobilidade-quadril|Mobilidade de quadril|mobilidade|min|gluteo adutores|posterior
mobilidade-ombro|Mobilidade de ombro|mobilidade|min|ombro|trapezio dorsal
`.trim().split('\n').map(l => {
  const [id, n, branch, kind, p, s, r, alias] = l.split('|'), P = PAT[branch], sp = x => x.split(' ').filter(Boolean);
  return [id, { id, n, branch, kind, p: p ? sp(p) : P.p, s: p ? sp(s || '') : P.s, r: r || P.r, alias: alias || '' }];
}));

// Rankings de força. Fonte: Strength Level (strengthlevel.com), padrões da comunidade consultados em 2026-12-27.
// id | tabela masculina | tabela feminina: iniciante, novato, intermediário, avançado e elite, que passam 5, 20, 50, 80 e 95% de quem registra lá.
// Valores em kg de 1RM estimado; nos exercícios de peso corporal, em repetições. Exercício com halter usa o peso de um halter
const RANK_TABLE = Object.fromEntries(`
agachamento|66 95 131 173 219|32 51 76 105 137
agacho-zercher|54 81 116 157 201|26 42 63 87 114
agacho-frontal|54 77 105 137 172|31 45 63 83 104
agacho-hack|58 99 152 217 289|26 53 92 142 200
agacho-smith|48 76 112 154 202|22 39 62 90 122
agacho-goblet|14 25 40 58 79|10 17 26 37 50
bulgaro|11 20 31 46 62|7 13 20 30 41
terra|80 113 154 202 253|41 63 91 124 160
terra-sumo|90 125 168 217 269|48 69 95 125 158
terra-romeno|59 87 122 164 210|31 48 68 93 120
terra-trap|91 125 166 214 264|50 71 98 129 163
leg-press|96 153 227 316 414|52 94 151 222 302
leg-horizontal|66 110 168 238 316|41 71 112 162 219
extensora|43 68 99 137 179|23 39 61 88 119
adutora|38 64 99 142 190|23 42 67 98 133
abdutora|34 59 92 132 178|27 46 71 102 136
flexora|26 43 63 89 116|15 25 37 53 70
hip-thrust|45 85 140 208 286|35 64 102 149 203
panturrilha|43 82 137 205 284|22 49 88 140 200
panturrilha-sentado|28 54 91 137 190|15 35 66 106 154
supino|49 70 96 127 160|19 33 51 72 97
supino-inclinado|43 63 86 114 144|15 27 43 63 85
supino-declinado|52 76 105 140 178|20 35 54 79 106
supino-halter|17 26 39 53 69|7 13 20 29 40
supino-inclinado-halter|19 27 38 50 64|8 13 20 28 38
supino-maquina|34 56 86 121 161|11 22 37 57 79
supino-fechado|49 69 93 122 152|21 34 50 70 92
crucifixo|7 14 23 34 48|4 7 12 18 24
crucifixo-maquina|37 58 85 118 154|13 24 40 59 80
desenvolvimento|29 44 62 84 107|13 21 33 46 61
militar|32 45 63 83 105|15 23 33 45 59
desenvolvimento-halter|13 21 30 42 55|6 10 15 21 28
desenvolvimento-maquina|25 45 73 108 148|8 18 31 49 70
elevacao-lateral|4 9 16 24 34|3 6 9 13 18
face-pull|14 27 45 68 95|11 20 33 49 68
encolhimento|47 81 126 182 244|18 38 67 105 148
puxada|42 60 82 107 134|24 34 48 63 80
remada-curvada|43 62 87 116 147|19 30 44 62 82
remada-baixa|41 60 84 112 142|22 33 48 65 84
remada-serrote|17 27 42 59 78|9 14 22 30 40
remada-cavalinho|33 54 81 113 148|15 28 44 65 88
remada-maquina|41 67 100 141 186|21 35 53 75 100
rosca-direta|19 30 45 63 82|8 15 24 36 50
rosca-alternada|7 13 21 31 42|4 7 12 19 25
rosca-martelo|9 15 23 32 43|5 8 12 18 23
rosca-scott|18 29 43 60 79|9 16 25 37 50
triceps-corda|19 34 54 79 107|9 18 30 45 62
triceps-testa|17 28 42 59 78|7 13 21 31 42
abdominal-cabo|23 41 65 95 128|16 29 48 72 98
clean|50 69 92 118 145|32 43 57 72 88
flexao|5 19 39 62 87|1 7 18 31 47
barra-fixa|1 7 13 21 30|1 1 6 12 19
barra-supinada|1 7 13 21 30|1 1 6 11 17
paralelas|3 10 20 31 43|1 1 9 18 29
`.trim().split('\n').map(l => { const [id, m, f] = l.split('|'); return [id, { m: m.split(' ').map(Number), f: f.split(' ').map(Number) }]; }));
RANK_TABLE.stiff = RANK_TABLE['terra-romeno']; RANK_TABLE['puxada-triangulo'] = RANK_TABLE.puxada;
const ONE_BELL = ['supino-halter', 'supino-inclinado-halter', 'crucifixo', 'desenvolvimento-halter', 'elevacao-lateral', 'remada-serrote', 'rosca-alternada', 'rosca-martelo', 'bulgaro'];
const RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
const RANK_INFO = ['Começo da jornada', 'Passa cerca de 5% das pessoas', 'Passa cerca de 20% das pessoas', 'Passa cerca de metade das pessoas', 'Entre a metade e os 20% mais fortes', 'Entre os 20% mais fortes', 'Entre os 5% mais fortes'];
const RANK_COLOR = ['#b3a2a7', '#d9a27a', '#8fd07a', '#4fd8c4', '#8fd0ff', '#ffc94d', '#ff7a5c'];
// Ajuste pelo peso corporal, tirado das tabelas de supino por peso: peso de referência e expoente em cada nível
const RANK_BODY = { m: { ref: 78, exp: [1.25, 1.08, .95, .85, .77] }, f: { ref: 66, exp: [1.3, 1, .8, .67, .58] } };

// Maestria de cada exercício: séries válidas e melhora mínima sobre o primeiro treino
const MASTERY = [{ sets: 3, imp: 0 }, { sets: 12, imp: 0 }, { sets: 30, imp: 5 }, { sets: 60, imp: 10 }, { sets: 120, imp: 15 }];
const MASTERY_N = ['Novo', 'Iniciado', 'Praticante', 'Veterano', 'Mestre', 'Lenda'];

// req: nível de status conquistado no treino. spec: m multiplicador, hits golpes, heal % da vida,
// wall turnos de bloqueio, sure esquiva garantida, stun o inimigo perde o turno
const CLASSES = {
  guerreiro: { n: 'Guerreiro', d: 'O começo de toda jornada.', req: { forca: 8 }, pas: ['dmg', 5], spec: { n: 'Corte duplo', d: '2 golpes com 1,1x o dano.', m: 1.1, hits: 2 } },
  monge: { n: 'Monge', d: 'Corpo e mente firmes.', req: { energia: 8 }, pas: ['regen', 3], spec: { n: 'Ki interior', d: '1,3x o dano e cura 35% da vida.', m: 1.3, heal: 35 } },
  ladino: { n: 'Ladino', d: 'Rápido e difícil de acertar.', req: { agilidade: 9 }, pas: ['dodge', 5], spec: { n: 'Golpe sombrio', d: '1,8x o dano e esquiva garantida no próximo ataque.', m: 1.8, sure: 1 } },
  cavaleiro: { n: 'Cavaleiro', d: 'Aguenta e devolve.', req: { hp: 13 }, pas: ['def', 6], spec: { n: 'Muralha', d: '1,5x o dano e bloqueia quase tudo por 2 turnos.', m: 1.5, wall: 2 } },
  barbaro: { n: 'Bárbaro', d: 'Pura potência.', req: { forca: 15, hp: 13 }, pas: ['dmg', 10], spec: { n: 'Fúria', d: 'Um golpe com 2,6x o dano.', m: 2.6 } },
  arqueiro: { n: 'Arqueiro', d: 'Costas fortes e mira calma.', req: { forca: 14, energia: 9 }, pas: ['crit', 10], spec: { n: 'Chuva de flechas', d: '4 flechas com 0,65x o dano, cada uma pode ser crítica.', m: .65, hits: 4 } },
  mago: { n: 'Mago', d: 'Transforma energia em poder.', req: { energia: 17 }, pas: ['spec', 25], spec: { n: 'Explosão arcana', d: '2,2x o dano e atordoa o inimigo por 1 turno.', m: 2.2, stun: 1 } },
  paladino: { n: 'Paladino', d: 'Protege e se cura.', req: { hp: 20, energia: 19 }, pas: ['hp', 15], spec: { n: 'Luz sagrada', d: '1,6x o dano, cura 25% da vida e bloqueia por 1 turno.', m: 1.6, heal: 25, wall: 1 } },
  samurai: { n: 'Samurai', d: 'Disciplina e um corte perfeito.', req: { forca: 20, agilidade: 13 }, pas: ['crit', 12], spec: { n: 'Corte do vento', d: '2,4x o dano e esquiva garantida no próximo ataque.', m: 2.4, sure: 1 } },
  berserker: { n: 'Berserker', d: 'Vive de quebrar recordes.', req: { forca: 22 }, prs: 20, pas: ['dmg', 18], spec: { n: 'Frenesi', d: '3 golpes com 1,05x o dano.', m: 1.05, hits: 3 } },
  assassino: { n: 'Assassino', d: 'Termina a luta antes do inimigo.', req: { agilidade: 20, forca: 18 }, pas: ['dodge', 9], spec: { n: 'Mil cortes', d: '5 golpes com 0,6x o dano.', m: .6, hits: 5 } },
  druida: { n: 'Druida', d: 'Constância que cura.', req: { hp: 24, energia: 26 }, pas: ['regen', 8], spec: { n: 'Raízes', d: '1,5x o dano, cura 20% da vida e prende o inimigo por 1 turno.', m: 1.5, heal: 20, stun: 1 } },
  valquiria: { n: 'Valquíria', d: 'Não falta a nenhuma batalha.', req: { agilidade: 18, energia: 26 }, pas: ['hp', 18], spec: { n: 'Lança celeste', d: '2,5x o dano e bloqueia por 1 turno.', m: 2.5, wall: 1 } },
  tita: { n: 'Titã', d: 'O corpo levado ao limite.', req: { forca: 38, hp: 38 }, pas: ['dmg', 25], spec: { n: 'Punho do mundo', d: '3x o dano e atordoa o inimigo por 1 turno.', m: 3, stun: 1 } },
};
const START_SPEC = { n: 'Investida', d: '1,8x o dano.', m: 1.8 };

// Estados: ganhos conforme você treina, valem nas lutas por alguns dias
const STATES = {
  ritmo: { n: 'Ritmo acelerado', how: 'Descansar até 90 s entre as séries', eff: ['dbl', 10], days: 2, i: 'agilidade' },
  pesado: { n: 'Força total', how: 'Descansar 2 min 30 s ou mais em treino pesado, até 8 repetições', eff: ['spec', 15], days: 2, i: 'forca' },
  recorde: { n: 'Fúria do recorde', how: 'Superar um recorde pessoal', eff: ['dmg', 8], days: 3, i: 'arma', x: 'Soma a cada recorde do treino, até +24%.' },
  falha: { n: 'Sangue quente', how: 'Fazer 3 ou mais séries até a falha', eff: ['crit', 8], days: 2, i: 'energia' },
  cardio: { n: 'Pulmão de aço', how: 'Fazer 20 minutos ou mais de cardio', eff: ['en', 20], days: 2, i: 'energia' },
  volume: { n: 'Corpo inchado', how: 'Fazer 18 ou mais séries de trabalho', eff: ['hp', 10], days: 2, i: 'hp' },
  preparo: { n: 'Articulação pronta', how: 'Fazer aquecimento ou preparação em 2 ou mais exercícios', eff: ['def', 5], days: 2, i: 'armadura' },
  ficha: { n: 'Missão cumprida', how: 'Completar uma ficha inteira', eff: ['regen', 3], days: 2, i: 'energia' },
  chama: { n: 'Chama acesa', how: 'Ficar 3 semanas seguidas na meta', eff: ['hp', 8], days: 0, i: 'energia' },
};

// Referências de treino (ACSM 2026 e diretriz de atividade física para adultos)
const WEEK_SETS = 10;    // séries por músculo na semana
const WEEK_CARDIO = 150; // minutos de cardio moderado na semana
const BIG_MUSCLES = ['peito', 'dorsal', 'ombro', 'biceps', 'triceps', 'abdomen', 'quadriceps', 'posterior', 'gluteo', 'panturrilha'];
// Missões da semana: goal(meta de treinos) e now(resumo da semana)
const MISSIONS = {
  meta: { n: 'Cumprir a meta de treinos', i: 'forca', gold: 25, goal: g => g, now: w => w.days },
  musculos: { n: `Chegar a ${WEEK_SETS} séries em 4 músculos`, i: 'hp', gold: 25, goal: () => 4, now: w => BIG_MUSCLES.filter(m => w.sets[m] >= WEEK_SETS).length },
  cardio: { n: 'Fazer 60 minutos de cardio', i: 'energia', gold: 25, goal: () => 60, now: w => Math.round(w.cardio) },
  recorde: { n: 'Bater um recorde', i: 'arma', gold: 25, goal: () => 1, now: w => w.prs },
};

// Modelos de ficha: exercício, séries, repetições, descanso em segundos
const MODELS = {
  ab: { n: 'A e B, corpo inteiro', d: '2 a 4 dias por semana. Cada músculo treina 2 vezes ou mais, o recomendado', plans: [
    ['Corpo inteiro 1', 'agachamento 3 8 120, supino 3 8 120, remada-curvada 3 10 90, elevacao-lateral 3 12 60, prancha 3 40 60'],
    ['Corpo inteiro 2', 'terra-romeno 3 8 120, desenvolvimento 3 8 120, puxada 3 10 90, leg-press 3 12 90, abdominal 3 15 60']] },
  abc: { n: 'A, B e C', d: '3 a 6 dias por semana. Com 6 dias, cada músculo treina 2 vezes, o recomendado', plans: [
    ['Peito, ombro e tríceps', 'supino 4 8 120, supino-inclinado-halter 3 10 90, desenvolvimento 3 10 90, elevacao-lateral 3 12 60, triceps-corda 3 12 60'],
    ['Costas e bíceps', 'puxada 4 10 90, remada-curvada 4 8 120, face-pull 3 15 60, rosca-direta 3 10 60, rosca-martelo 3 12 60'],
    ['Pernas e core', 'agachamento 4 8 150, leg-press 3 12 90, terra-romeno 3 10 120, flexora 3 12 60, panturrilha 4 15 60, prancha 3 45 60']] },
  abcd: { n: 'A a D', d: '4 dias por semana. Cada músculo treina 1 vez, com mais séries no dia', plans: [
    ['Peito e tríceps', 'supino 4 8 120, supino-inclinado 3 10 90, crucifixo 3 12 60, triceps-testa 3 10 60, triceps-corda 3 12 60'],
    ['Costas e bíceps', 'barra-fixa 3 8 120, remada-curvada 4 8 120, remada-baixa 3 12 90, rosca-direta 3 10 60, rosca-scott 3 12 60'],
    ['Pernas', 'agachamento 4 8 150, leg-press 3 12 90, extensora 3 12 60, terra-romeno 3 10 120, panturrilha 4 15 60'],
    ['Ombro e core', 'militar 4 8 120, elevacao-lateral 4 12 60, crucifixo-inverso 3 15 60, encolhimento 3 12 60, prancha 3 45 60, giro-russo 3 20 45']] },
  abcde: { n: 'A a E', d: '5 dias por semana. Cada músculo treina 1 vez, com mais séries no dia', plans: [
    ['Peito', 'supino 4 8 120, supino-inclinado-halter 3 10 90, crucifixo-maquina 3 12 60, flexao 3 15 60'],
    ['Costas', 'terra 3 6 180, puxada 4 10 90, remada-curvada 3 10 90, remada-serrote 3 10 60'],
    ['Pernas', 'agachamento 4 8 150, agacho-zercher 3 8 120, leg-press 3 12 90, flexora 3 12 60, panturrilha 4 15 60'],
    ['Ombro e core', 'desenvolvimento 4 8 120, elevacao-lateral 4 12 60, face-pull 3 15 60, prancha 3 45 60, elevacao-pernas 3 12 60'],
    ['Braços e cardio', 'rosca-direta 3 10 60, triceps-testa 3 10 60, rosca-martelo 3 12 60, triceps-corda 3 12 60, corda 1 15 60']] },
};

const SET_TYPES = { a: 'Aquecimento', p: 'Preparação', t: 'Trabalho', f: 'Falha' };
const SET_SHORT = { a: 'Aquec.', p: 'Prep.', t: 'Trabalho', f: 'Falha' };
const SET_COLOR = { a: '#c79aa0', p: '#ffc94d', t: '#4fd8c4', f: '#ff6b4a' };
const SET_HELP = {
  a: ['Carga leve, só para esquentar o músculo e a articulação.', 'Vale 25% dos pontos de uma série de trabalho.'],
  p: ['Carga perto da de trabalho e poucas repetições, para acostumar o corpo sem cansar.', 'Vale 50% dos pontos.'],
  t: ['A série principal, com a carga planejada e boa técnica.', 'Vale 100% e conta para recordes, maestria e ficha.'],
  f: ['Você só para quando não consegue mais uma repetição limpa. Deixe para a última série; parar 1 a 3 repetições antes também dá resultado.', 'Vale 125% nas 3 primeiras de cada exercício no dia e conta como trabalho.'],
};
// Séries leves: fração dos pontos que valem. Não contam para recorde, maestria nem ficha completa
const LIGHT = { a: 0.25, p: 0.5 };
const isWork = s => !LIGHT[s.t];

const REGIONS = [
  { n: 'Floresta do Poente', scene: 'forest', gate: null },
  { n: 'Minas de Cristal', scene: 'mine', gate: { prs: 5, weeks: 2 } },
  { n: 'Coroa de Fogo', scene: 'volcano', gate: { prs: 20, weeks: 6 } },
  { n: 'Laboratório Mutante', scene: 'lab', gate: { prs: 35, weeks: 10 } },
  { n: 'Terra das Lendas', scene: 'legend', gate: { prs: 55, weeks: 16 } },
];

const TEST_OPEN = false; // true = modo de teste: todas as regiões, monstros e chefes ficam liberados. Com false, o mapa só mostra quem já foi desbloqueado
const STAGES = [
  { r: 0, n: 'Gosma', art: 'slime', pal: ['#7ccf5a', '#3f8a3c', '#c8f08a'], hp: 65, atk: 6, gold: 20, drop: 'espada-madeira' },
  { r: 0, n: 'Morcego', art: 'bat', pal: ['#9a6bc2', '#5c3a80', '#d1a8ee'], hp: 80, atk: 7, gold: 25, drop: 'colete' },
  { r: 0, n: 'Goblin', art: 'goblin', pal: ['#86b84a', '#4b7a2c', '#b9e070'], hp: 110, atk: 9, gold: 40, drop: 'dente' },
  { r: 0, n: 'Troll do Poente', art: 'goblin', boss: 1, pal: ['#5a93a8', '#2f5a70', '#93cdd9'], hp: 230, atk: 17, gold: 70, drop: 'machado' },
  { r: 1, n: 'Aranha das minas', art: 'spider', pal: ['#c2506a', '#7a2440', '#f08a98'], hp: 945, atk: 50, gold: 80, drop: 'malha' },
  { r: 1, n: 'Esqueleto', art: 'skull', pal: ['#e8dcc4', '#a08f7c', '#fffaf0'], hp: 1500, atk: 60, gold: 90, drop: 'anel' },
  { r: 1, n: 'Golem de cristal', art: 'golem', pal: ['#58b8b8', '#2b6d78', '#a8f0e4'], hp: 2000, atk: 65, gold: 110, drop: 'martelo' },
  { r: 1, n: 'Rei dos Ossos', art: 'skull', boss: 1, crown: 1, pal: ['#f0d8b0', '#a87850', '#fff6dc'], hp: 2500, atk: 70, gold: 220, drop: 'coroa' },
  { r: 2, n: 'Gosma de lava', art: 'slime', crownFire: 1, pal: ['#ff7a3c', '#b83218', '#ffd070'], hp: 5000, atk: 149, gold: 160, drop: 'placa' },
  { r: 2, n: 'Cavaleiro sombrio', art: 'knight', pal: ['#6a5a78', '#3a2c48', '#a898b8'], hp: 6000, atk: 160, gold: 180, drop: 'lamina-sombria' },
  { r: 2, n: 'Demônio', art: 'demon', pal: ['#d83c3c', '#881c2c', '#ff8a70'], hp: 7000, atk: 180, gold: 220, drop: 'chama' },
  { r: 2, n: 'Dragão da Coroa', art: 'dragon', boss: 1, pal: ['#e0503c', '#8c2030', '#ffb060'], hp: 10000, atk: 225, gold: 600, drop: 'excalibur' },
  // A posição na lista é o número salvo no progresso, por isso ninguém muda de lugar aqui. A ordem do caminho está em PATHS
  { r: 0, n: 'Harpia de Fogo', sub: 1, hp: 365, atk: 25, gold: 90, drop: 'anel-harpia' },
  { r: 1, n: 'Lorde Rato', chief: 1, hp: 4750, atk: 143, gold: 320, drop: 'colar-rato' },
  { r: 2, n: 'Gigante de Cinzas', chief: 1, hp: 15000, atk: 300, gold: 1000, drop: 'anel-gigante' },
  // Chegaram depois. loot = monstro cujas peças de set este também dá
  { r: 0, n: 'Ladrão Encapuzado', loot: 1, hp: 50, atk: 5, gold: 15, drop: 'anel-ladrao' },
  { r: 0, n: 'Hobgoblin', loot: 2, hp: 185, atk: 14, gold: 60, drop: 'anel-hobgoblin' },
  { r: 0, n: 'Goblin Guerreiro', loot: 2, hp: 140, atk: 11, gold: 50, drop: 'colar-guerreiro' },
  { r: 0, n: 'Rei Goblin', loot: 3, hp: 275, atk: 20, gold: 80, drop: 'anel-rei-goblin' },
  { r: 0, n: 'Frango', chief: 1, hp: 545, atk: 40, gold: 100, drop: 'anel-galo' },
  { r: 1, n: 'Fordo', loot: 7, hp: 3250, atk: 85, gold: 240, drop: 'anel-ogro' },
  { r: 1, n: 'Escorpião', loot: 4, hp: 1350, atk: 55, gold: 85, drop: 'anel-escorpiao' },
  { r: 1, n: 'Rato Treinado', sub: 1, hp: 4000, atk: 100, gold: 270, drop: 'colar-rato-treinado' },
  { r: 3, n: 'Mutante Esmeralda', loot: 10, hp: 20000, atk: 350, gold: 400, drop: 'anel-carmesim' },
  { r: 3, n: 'Colosso Tóxico', sub: 1, loot: 11, hp: 30000, atk: 400, gold: 900, drop: 'colar-ampola' },
  { r: 3, n: 'Mentzer', chief: 1, loot: 11, hp: 45000, atk: 450, gold: 1500, drop: 'anel-mentzer' },
  // tag = título próprio no lugar de Subchefe ou Chefe. def segura parte do dano, na mesma conta da armadura do herói; dodge = % de chance de esquivar de cada golpe
  { r: 4, n: 'Sergius', sub: 1, tag: '1ª lenda', loot: 10, hp: 50000, atk: 485, def: 10, dodge: 10, gold: 1800, drop: 'anel-sergius' },
  { r: 4, n: 'Engelbrecht', sub: 1, tag: '2ª lenda', loot: 11, hp: 70000, atk: 485, def: 10, dodge: 12, gold: 2200, drop: 'colar-engelbrecht' },
  { r: 4, n: 'Ronnie', sub: 1, tag: '3ª lenda', loot: 10, hp: 85000, atk: 550, def: 20, dodge: 5, gold: 2800, drop: 'anel-ronnie' },
  { r: 4, n: 'A.R.N.O.L.D', chief: 1, tag: '4ª lenda', loot: 11, hp: 100000, atk: 650, def: 20, dodge: 8, gold: 4000, drop: 'colar-arnold' },
  { r: 3, n: 'Frango Mutante', loot: 8, hp: 16000, atk: 310, gold: 320, drop: 'anel-frango-mutante' },
  { r: 3, n: 'Fordo Mutante', loot: 9, hp: 17000, atk: 325, gold: 340, drop: 'colar-fordo-mutante' },
  { r: 3, n: 'Rato Mutante', loot: 9, hp: 18500, atk: 335, gold: 370, drop: 'anel-rato-mutante' },
];
// Conquistas de chefe: vencer uma vez soma v em todos os status, para sempre. As conquistas se acumulam
const TROPHIES = [{ stage: 19, n: 'Shape: Frango', v: 5 }, { stage: 13, n: 'Rato de Academia', v: 10 }, { stage: 14, n: 'Giga', v: 15 }];
// Caminho de cada região. O último é o chefe, que abre a próxima região
const PATHS = [[15, 0, 1, 2, 17, 16, 3, 18, 12, 19], [4, 21, 5, 6, 7, 20, 22, 13], [8, 9, 10, 11, 14], [30, 31, 32, 23, 24, 25], [26, 27, 28, 29]];

const SLOTS = { cabeca: 'Cabeça', armadura: 'Peito', bracos: 'Braços', pernas: 'Pernas', arma: 'Arma', escudo: 'Escudo', cinturao: 'Cinturão', amuleto: 'Colar', anel1: 'Anel 1', anel2: 'Anel 2', anel3: 'Anel 3' };
// Ouro por dia de treino, e a chance, em %, de um monstro já vencido dar uma peça de set (é o único prêmio de repetir a luta)
const TRAIN_GOLD = 100, REDROP = 15;
// Melhoria com ouro. UP_FAIL[n] = chance de falha, em %, ao tentar passar de +n para +n+1. Falhar gasta o ouro e mantém o nível.
// Cada nível dá UP_PCT% a mais de dano ou defesa (no mínimo 1). Anel e colar dão UP_JEWEL% de dano e de vida
const UP_FAIL = [1, 3, 9, 20, 35, 40, 55, 70, 80, 95], UP_MAX = UP_FAIL.length, UP_PCT = 8, UP_JEWEL = 1, UP_JEWEL_BASE = 80;
const RINGS = ['anel1', 'anel2', 'anel3']; // item de anel tem slot 'anel' e serve em qualquer um dos três espaços
// Equipamento. Quanto mais pesado, mais dano ou defesa, mais nível de músculo (lv) e mais Agilidade perdida (peso).
// Arma: dmg = [base, % do status "by"]. Armadura: def = [base, % do HP]. A espada mais simples dá 3 + 10% da Força; o peitoral mais simples, 10 + 10% do HP.
// Anel e colar somam status (st). src: stage = cai de monstro; gold = loja; feat = só se conquista treinando
const ARMOR_BY = 'hp'; // status que aumenta a defesa das armaduras
const mkWeapon = (dmg, pct, by, peso, lv) => ({ dmg: [dmg, pct], by, peso, lv });
const mkArmor = (def, pct, peso, lv) => ({ def: [def, pct], peso, lv });
// lv = nível pedido do grupo muscular que carrega a peça (SLOT_GROUP). Anel e colar não pedem nada
const needOf = (slot, { lv, ...p }) => ({ ...p, req: lv ? { [SLOT_GROUP[slot]]: lv } : {} });
const ITEMS = Object.fromEntries([
  ['espada-madeira', 'Espada de madeira', 'arma', '#b88050', mkWeapon(3, 10, 'forca', 0, 0), { stage: 0 }],
  ['clava', 'Clava de treino', 'arma', '#a87860', mkWeapon(5, 14, 'forca', 1, 8), { gold: 60 }],
  ['sabre', 'Sabre leve', 'arma', '#e8e0f0', mkWeapon(6, 30, 'agilidade', 0, 9), { gold: 260 }],
  ['machado', 'Machado do Troll', 'arma', '#8fc4d0', mkWeapon(12, 25, 'forca', 2, 15), { stage: 3 }],
  ['lamina-recorde', 'Lâmina dos Recordes', 'arma', '#ff5c7a', mkWeapon(14, 28, 'forca', 1, 18), { feat: 'prs', v: 30 }],
  ['martelo', 'Martelo de cristal', 'arma', '#6fe0d4', mkWeapon(18, 36, 'forca', 4, 20), { stage: 6 }],
  ['lamina-sombria', 'Lâmina sombria', 'arma', '#b090e0', mkWeapon(20, 35, 'forca', 1, 22), { stage: 9 }],
  ['excalibur', 'Presa do Dragão', 'arma', '#ffd060', mkWeapon(34, 55, 'forca', 4, 32), { stage: 11 }],
  ['colete', 'Colete de couro', 'armadura', '#a8643c', mkArmor(10, 10, 0, 0), { stage: 1 }],
  ['malha', 'Malha das minas', 'armadura', '#90a0b0', mkArmor(18, 20, 2, 12), { stage: 4 }],
  ['manto', 'Manto do Constante', 'armadura', '#3fae9c', mkArmor(15, 12, 0, 12), { feat: 'weeks', v: 4 }],
  ['placa', 'Placa vulcânica', 'armadura', '#d86040', mkArmor(34, 35, 4, 24), { stage: 8 }],
  ['armadura-tita', 'Armadura do Titã', 'armadura', '#f0c860', mkArmor(42, 42, 5, 27), { feat: 'weeks', v: 12 }],
  ['coroa', 'Coroa rachada', 'cabeca', '#f0c050', mkArmor(8, 8, 0, 14), { stage: 7 }],
  ['botas', 'Botas do Vento', 'pernas', '#5fd8d0', { ...mkArmor(6, 5, 0, 11), st: { agilidade: 2 } }, { gold: 700 }],
  ['escudo-madeira', 'Escudo de tábuas', 'escudo', '#b88050', mkArmor(4, 4, 0, 5), { gold: 90 }],
  ['escudo-goblin', 'Broquel goblin', 'escudo', '#86b84a', mkArmor(7, 6, 0, 9), { stage: 17 }],
  ['escudo-osso', 'Escudo do esqueleto', 'escudo', '#e8dcc4', mkArmor(11, 10, 1, 16), { stage: 5 }],
  ['escudo-cristal', 'Escudo de cristal', 'escudo', '#6fe0d4', mkArmor(15, 14, 2, 20), { stage: 6 }],
  ['escudo-sombrio', 'Escudo sombrio', 'escudo', '#7a5ca8', mkArmor(20, 18, 2, 25), { stage: 9 }],
  ['escudo-dragao', 'Escudo de escamas', 'escudo', '#e0503c', mkArmor(26, 24, 3, 31), { stage: 11 }],
  ['escudo-mutante', 'Escudo do reator', 'escudo', '#8fe03c', mkArmor(32, 28, 3, 38), { stage: 24 }],
  ['escudo-lenda', 'Escudo das lendas', 'escudo', '#ffe08a', mkArmor(42, 38, 4, 46), { stage: 26 }],
  ['cinto-couro', 'Cinturão de couro', 'cinturao', '#a8643c', mkArmor(2, 3, 0, 4), { gold: 50 }],
  ['cinto-treino', 'Cinturão de levantamento', 'cinturao', '#c0303c', { ...mkArmor(3, 3, 0, 8), st: { forca: 1 } }, { feat: 'days', v: 15 }],
  ['cinto-goblin', 'Cinturão do Rei Goblin', 'cinturao', '#ffc94d', { ...mkArmor(4, 4, 0, 12), st: { hp: 1 } }, { stage: 18 }],
  ['cinto-fordo', 'Cinturão do Fordo', 'cinturao', '#90a0b0', { ...mkArmor(6, 6, 0, 19), st: { hp: 1, forca: 1 } }, { stage: 20 }],
  ['cinto-brasa', 'Cinturão de brasa', 'cinturao', '#ff7a3c', { ...mkArmor(8, 7, 0, 25), st: { forca: 2 } }, { stage: 10 }],
  ['cinto-gigante', 'Cinturão do Gigante', 'cinturao', '#e8d0c0', { ...mkArmor(10, 9, 1, 30), st: { hp: 3 } }, { stage: 14 }],
  ['cinto-mentzer', 'Cinturão do Mentzer', 'cinturao', '#8fe03c', { ...mkArmor(12, 10, 1, 38), st: { forca: 3 } }, { stage: 25 }],
  ['cinto-leao', 'Cinturão do leão', 'cinturao', '#ffd060', { ...mkArmor(14, 12, 1, 44), st: { forca: 3, hp: 3 } }, { stage: 27 }],
  ['cinto-dragao', 'Cinturão do dragão negro', 'cinturao', '#5a4a58', { ...mkArmor(16, 14, 1, 48), st: { forca: 4, hp: 3 } }, { stage: 28 }],
  ['cinto-campeao', 'Cinturão de campeão', 'cinturao', '#ffeaa0', { ...mkArmor(20, 16, 1, 52), st: { forca: 5, hp: 5 } }, { stage: 29 }],
  ['fita', 'Cordão do Aprendiz', 'amuleto', '#ff6b4a', { energia: 1 }, { feat: 'days', v: 1 }],
  ['dente', 'Colar de dente de goblin', 'amuleto', '#f0e8c8', { agilidade: 1 }, { stage: 2 }],
  ['anel', 'Anel de osso', 'anel', '#e8dcc4', { agilidade: 1, energia: 1 }, { stage: 5 }],
  ['chama', 'Chama eterna', 'amuleto', '#ff8a3c', { forca: 1, agilidade: 1, energia: 1 }, { stage: 10 }],
  ['anel-gosma', 'Anel gelatinoso', 'anel', '#7ccf5a', { hp: 1 }, { stage: 0 }],
  ['anel-brisa', 'Anel da brisa', 'anel', '#9fe8ff', { agilidade: 1 }, { gold: 180 }],
  ['anel-recorde', 'Anel dos recordes', 'anel', '#ff5c7a', { forca: 1 }, { feat: 'prs', v: 10 }],
  ['anel-teia', 'Anel de teia', 'anel', '#c2506a', { agilidade: 1 }, { stage: 4 }],
  ['anel-constante', 'Anel da constância', 'anel', '#ff8fc0', { energia: 1 }, { feat: 'weeks', v: 8 }],
  ['anel-cristal', 'Anel de cristal', 'anel', '#6fe0d4', { energia: 1 }, { stage: 6 }],
  ['anel-ouro', 'Anel de ouro maciço', 'anel', '#ffd060', { hp: 1 }, { gold: 400 }],
  ['anel-brasa', 'Anel de brasa', 'anel', '#ff7a3c', { forca: 1 }, { stage: 8 }],
  ['anel-sombrio', 'Anel sombrio', 'anel', '#a07ce0', { agilidade: 1, energia: 1 }, { stage: 9 }],
  ['anel-dragao', 'Anel do dragão', 'anel', '#e0503c', { forca: 1, hp: 1 }, { stage: 11 }],
  ['anel-harpia', 'Anel da harpia', 'anel', '#ff9a3c', { agilidade: 2 }, { stage: 12 }],
  ['anel-galo', 'Anel da crista', 'anel', '#e8453c', { energia: 1 }, { stage: 19 }],
  ['anel-ladrao', 'Anel do ladrão', 'anel', '#8d8794', { agilidade: 1 }, { stage: 15 }],
  ['colar-guerreiro', 'Colar de presas goblin', 'amuleto', '#e6d9b8', { forca: 1 }, { stage: 17 }],
  ['anel-hobgoblin', 'Anel de ferro bruto', 'anel', '#a08c98', { hp: 1 }, { stage: 16 }],
  ['anel-rei-goblin', 'Anel do Rei Goblin', 'anel', '#ffc94d', { forca: 1, energia: 1 }, { stage: 18 }],
  ['anel-escorpiao', 'Anel de cristal verde', 'anel', '#4fc46a', { agilidade: 1, energia: 1 }, { stage: 21 }],
  ['anel-ogro', 'Anel do Fordo', 'anel', '#d8b898', { hp: 2 }, { stage: 20 }],
  ['colar-rato-treinado', 'Medalhão do rato treinado', 'amuleto', '#e0b040', { forca: 2 }, { stage: 22 }],
  ['colar-rato', 'Presa do Lorde Rato', 'amuleto', '#b8b4d0', { forca: 1, hp: 2 }, { stage: 13 }],
  ['anel-frango-mutante', 'Anel da garra mutante', 'anel', '#e0b050', { agilidade: 2, energia: 1 }, { stage: 30 }],
  ['colar-fordo-mutante', 'Fivela do Fordo Mutante', 'amuleto', '#d0a050', { hp: 3, forca: 1 }, { stage: 31 }],
  ['anel-rato-mutante', 'Anel do soro verde', 'anel', '#a8f03c', { energia: 3, agilidade: 1 }, { stage: 32 }],
  ['anel-carmesim', 'Anel esmeralda', 'anel', '#2fb85a', { forca: 2, agilidade: 2 }, { stage: 23 }],
  ['colar-ampola', 'Ampola mutante', 'amuleto', '#8fe03c', { forca: 3, hp: 2 }, { stage: 24 }],
  ['anel-mentzer', 'Anel do Mentzer', 'anel', '#ffc94d', { forca: 3, hp: 3 }, { stage: 25 }],
  ['anel-sergius', 'Anel da lança de luz', 'anel', '#ffe08a', { forca: 3, agilidade: 3 }, { stage: 26 }],
  ['colar-engelbrecht', 'Colar do trovão', 'amuleto', '#6fb8ff', { forca: 3, energia: 4 }, { stage: 27 }],
  ['anel-ronnie', 'Anel do dragão negro', 'anel', '#5a4a58', { forca: 5, hp: 3 }, { stage: 28 }],
  ['colar-arnold', 'Medalha da lenda', 'amuleto', '#ffc94d', { forca: 5, hp: 5, agilidade: 2 }, { stage: 29 }],
  ['anel-gigante', 'Anel do gigante', 'anel', '#e8d0c0', { forca: 2, hp: 2 }, { stage: 14 }],
  ['colar-asa', 'Colar de asa', 'amuleto', '#9a6bc2', { agilidade: 1 }, { stage: 1 }],
  ['colar-troll', 'Colar do Troll', 'amuleto', '#5a93a8', { forca: 1 }, { stage: 3 }],
  ['colar-jade', 'Pingente de jade', 'amuleto', '#5fc98a', { energia: 2 }, { gold: 320 }],
  ['colar-rei', 'Colar do Rei dos Ossos', 'amuleto', '#f0d8b0', { hp: 1, energia: 1 }, { stage: 7 }],
  ['colar-rubi', 'Rubi do Demônio', 'amuleto', '#ff3c50', { forca: 2 }, { stage: 10 }],
  ['colar-medalha', 'Medalha dos 30 treinos', 'amuleto', '#ffc94d', { energia: 2 }, { feat: 'days', v: 30 }],
].map(([id, n, slot, color, p, src]) => [id, { id, n, slot, color, src, ...(slot === 'anel' || slot === 'amuleto' ? { st: p } : needOf(slot, p)) }]));

// Um set de 5 peças por classe: monstro que deixa cair, cor, nomes, arma e peitoral. Elmo, braços e pernas valem 40% do peitoral.
// Qualquer classe pode usar qualquer peça, se tiver o nível de músculo pedido. O desenho de cada uma está em figuras.js, com o mesmo id.
const SET_SLOTS = ['cabeca', 'armadura', 'bracos', 'pernas', 'arma'];
const SETS = {
  guerreiro: { stage: 0, color: '#a9b6c9', names: 'Elmo de crista vermelha|Peitoral de aço|Braçadeiras de aço|Grevas de aço|Espada longa',
    arma: mkWeapon(6, 15, 'forca', 1, 9), peito: mkArmor(14, 15, 1, 8) },
  ladino: { stage: 1, color: '#8058b0', names: 'Capuz violeta|Gibão das sombras|Luvas de couro|Botas silenciosas|Par de adagas',
    arma: mkWeapon(5, 35, 'agilidade', 0, 10), peito: mkArmor(11, 10, 0, 8) },
  monge: { stage: 1, color: '#e8842c', names: 'Faixa do mestre|Túnica do templo|Bandagens de treino|Calça do templo|Bastão do templo',
    arma: mkWeapon(6, 20, 'energia', 0, 10), peito: mkArmor(11, 10, 0, 8) },
  arqueiro: { stage: 2, color: '#5c9a50', names: 'Capuz com penas|Túnica da floresta|Braçais de arqueiro|Botas de caça|Arco longo',
    arma: mkWeapon(8, 40, 'agilidade', 0, 12), peito: mkArmor(14, 12, 0, 10) },
  barbaro: { stage: 3, color: '#a87848', names: 'Elmo de chifres|Ombreiras de pele|Braçais de couro|Saiote de pele|Machado duplo',
    arma: mkWeapon(16, 35, 'forca', 3, 18), peito: mkArmor(18, 18, 1, 15) },
  assassino: { stage: 4, color: '#c0303c', names: 'Capuz do vulto|Couraça negra|Braçais negros|Calça do vulto|Garras de prata',
    arma: mkWeapon(10, 60, 'agilidade', 0, 15), peito: mkArmor(18, 15, 0, 13) },
  mago: { stage: 5, color: '#6848c0', names: 'Chapéu estrelado|Manto arcano|Punhos arcanos|Saia arcana|Cajado de cristal',
    arma: mkWeapon(12, 35, 'energia', 0, 17), peito: mkArmor(16, 15, 0, 16) },
  cavaleiro: { stage: 6, color: '#3f73c0', names: 'Elmo fechado|Armadura do brasão|Manoplas de prata|Grevas de prata|Espada e escudo',
    arma: mkWeapon(12, 22, 'forca', 2, 20), peito: mkArmor(30, 30, 4, 19) },
  druida: { stage: 6, color: '#88b844', names: 'Coroa de galhos|Couraça de casca|Braçais de cipó|Saiote de folhas|Cajado vivo',
    arma: mkWeapon(16, 40, 'energia', 0, 21), peito: mkArmor(22, 22, 1, 20) },
  paladino: { stage: 7, color: '#e6e0d4', names: 'Elmo da luz|Armadura sagrada|Manoplas da luz|Grevas da luz|Martelo sagrado',
    arma: mkWeapon(22, 40, 'forca', 4, 22), peito: mkArmor(36, 35, 4, 22) },
  berserker: { stage: 8, color: '#76584c', names: 'Cabeça de lobo|Correias de fúria|Braçais de espinhos|Calça de lobo|Machados gêmeos',
    arma: mkWeapon(24, 40, 'forca', 3, 25), peito: mkArmor(28, 25, 2, 24) },
  samurai: { stage: 9, color: '#c0303c', names: 'Kabuto dourado|Dō escarlate|Kote escarlate|Hakama de batalha|Katana',
    arma: mkWeapon(22, 40, 'forca', 1, 24), peito: mkArmor(32, 28, 2, 23) },
  valquiria: { stage: 10, color: '#ccd8ea', names: 'Elmo alado|Couraça alada|Braçais celestes|Saia celeste|Lança celeste',
    arma: mkWeapon(26, 45, 'forca', 2, 26), peito: mkArmor(36, 30, 2, 24) },
  tita: { stage: 11, color: '#f0c04e', names: 'Coroa do titã|Ombreiras do titã|Braçais do titã|Grevas do titã|Punhos do mundo',
    arma: mkWeapon(40, 70, 'forca', 7, 38), peito: mkArmor(60, 55, 6, 36) },
};
for (const c in SETS) {
  const { stage, color, names, arma, peito } = SETS[c], [b, p] = peito.def;
  const parte = mkArmor(Math.max(4, Math.round(b * .4)), Math.max(4, Math.round(p * .4)), Math.round(peito.peso * .35), Math.max(6, peito.lv - 2));
  names.split('|').forEach((n, i) => { const slot = SET_SLOTS[i], id = `${c}-${slot}`; ITEMS[id] = { id, n, slot, color, src: { stage }, set: c, ...needOf(slot, slot === 'arma' ? arma : slot === 'armadura' ? peito : parte) }; });
}
ITEMS['cavaleiro-arma'].def = [10, 12]; // o escudo também defende

// ---------- Árvore de habilidades ----------
// 1 ponto por nível do herói. Cada ramo segue um status: para aprender conta o status do treino; para usar na luta conta o status com o equipamento,
// então armadura pesada pode impedir golpes rápidos. en = energia gasta, m = vezes o dano, hits = golpes, vul = turnos em que o inimigo recebe +25%
const TREE = {
  forca: { n: 'Golpes pesados', nodes: [
    { id: 'golpe-pesado', n: 'Golpe pesado', d: 'Um golpe com 1,7x o dano.', lv: 7, en: 14, m: 1.7 },
    { id: 'mao-firme', n: 'Mão firme', lv: 12, pas: ['dmg', 8] },
    { id: 'quebra-armadura', n: 'Quebra-armadura', d: '1,6x o dano, e o inimigo recebe 25% a mais por 3 turnos.', lv: 18, en: 22, m: 1.6, vul: 3 },
    { id: 'olho-de-ferro', n: 'Olho de ferro', lv: 24, pas: ['crit', 8] },
    { id: 'terremoto', n: 'Terremoto', d: '3,2x o dano e atordoa o inimigo por 1 turno.', lv: 32, en: 42, m: 3.2, stun: 1, cost: 2 }] },
  agilidade: { n: 'Golpes rápidos', nodes: [
    { id: 'golpes-rapidos', n: 'Golpes rápidos', d: '3 golpes com 0,6x o dano, cada um pode ser crítico.', lv: 6, en: 14, m: .6, hits: 3 },
    { id: 'pes-leves', n: 'Pés leves', lv: 9, pas: ['dodge', 5] },
    { id: 'passo-de-sombra', n: 'Passo de sombra', d: '1,4x o dano e esquiva garantida no próximo ataque.', lv: 12, en: 18, m: 1.4, sure: 1 },
    { id: 'maos-velozes', n: 'Mãos velozes', lv: 16, pas: ['dbl', 10] },
    { id: 'tempestade', n: 'Tempestade de lâminas', d: '7 golpes com 0,5x o dano.', lv: 20, en: 38, m: .5, hits: 7, cost: 2 }] },
  hp: { n: 'Proteção', nodes: [
    { id: 'postura-firme', n: 'Postura firme', d: '1x o dano e bloqueia quase tudo neste turno.', lv: 7, en: 12, m: 1, wall: 1 },
    { id: 'pele-grossa', n: 'Pele grossa', lv: 12, pas: ['hp', 8] },
    { id: 'contra-ataque', n: 'Contra-ataque', d: '1,4x o dano e bloqueia quase tudo por 2 turnos.', lv: 18, en: 24, m: 1.4, wall: 2 },
    { id: 'corpo-de-pedra', n: 'Corpo de pedra', lv: 24, pas: ['def', 6] },
    { id: 'ultimo-esforco', n: 'Último esforço', d: '2,2x o dano e cura 25% da vida.', lv: 32, en: 40, m: 2.2, heal: 25, cost: 2 }] },
  energia: { n: 'Magia e cura', nodes: [
    { id: 'respirar', n: 'Respirar fundo', d: 'Cura 20% da vida.', lv: 6, en: 14, heal: 20 },
    { id: 'folego-longo', n: 'Fôlego longo', lv: 12, pas: ['en', 15] },
    { id: 'raio', n: 'Raio de energia', d: '2x o dano.', lv: 17, en: 22, m: 2 },
    { id: 'mente-calma', n: 'Mente calma', lv: 22, pas: ['spec', 12] },
    { id: 'explosao-estelar', n: 'Explosão estelar', d: '2,7x o dano e cura 15% da vida.', lv: 30, en: 42, m: 2.7, heal: 15, cost: 2 }] },
};
const SKILLS = {};
for (const a in TREE) TREE[a].nodes.forEach((s, i, l) => SKILLS[s.id] = Object.assign(s, { a, cost: s.cost || 1, prev: l[i - 1]?.id }));
const BAR = 3, CLASS_EN = 28; // habilidades levadas para a luta, além da habilidade da classe, e o custo dela

const FEATS = {
  prs: v => `${v} recordes pessoais`,
  weeks: v => `${v} ${v > 1 ? 'semanas' : 'semana'} com a meta cumprida`,
  days: v => v > 1 ? `${v} dias de treino` : 'registre seu primeiro treino',
};
