'use strict';
// Espécies retiradas do Códex (redução para 50 famílias) e a espécie que as substitui nos dados salvos:
// mesmo elemento principal e mesmo estágio da linha evolutiva. Usado pela migração em services/migrate.js.
const REMOVED = {
  coralino: 'gotinho', mosquix: 'toxilho', polvix: 'pincal', bufador: 'pipiu', bonequim: 'brumelo', cristalito: 'ferrugo',
  pulim: 'roedin', saltareu: 'ventarol', lebrontes: 'roedaz', pontilho: 'brotinho', carapintada: 'ramagem', escudalia: 'engrenix',
  zumbelo: 'cogumelim', melzumba: 'fungaris', rainhamel: 'pecanhar', ronquinho: 'kitsu', chafurdo: 'ventarol', javarrudo: 'montaurus',
  lesmico: 'escamim', caracoleiro: 'couracal', conchalorde: 'tsunarca', nozinho: 'casulim', esquilucio: 'cactuspina', copaplana: 'tempestor',
  galhinho: 'cactinho', cervramo: 'rinobesouro', coroamusgo: 'silvarok', minhoco: 'pedrisco', cavermelho: 'rochedo', tunelorme: 'montaurus',
  focolete: 'cascudim', focalhao: 'marolha', morsardico: 'imperalto', gaivolim: 'morceguito', rajamar: 'cumulao', albatrovao: 'tempestalio',
  lontrico: 'tubarim', lontrova: 'leviatar', correntarca: 'mandibrava', ticaozinho: 'fagulho', caorvao: 'labareon', cerbrasa: 'pyrodraco',
  cabriscal: 'areio', escalabode: 'duneiro', montecorno: 'ilhaturga', escarabim: 'pedrisco', solarabeu: 'rochedo', kheprion: 'lumipteris',
  baiaquim: 'gotinho', infladeiro: 'tartarugao', espinhabaia: 'tecelugubre', tatui: 'areio', tatubrasa: 'duneiro', fornatatu: 'corcelume',
  nevulpi: 'gelinho', albivulpe: 'nevasko', auroravulpe: 'glaciurso', miaurelo: 'ovelim', felinorte: 'roedaz', latilho: 'pipiu',
  fidelcao: 'roedaz', mumuzinha: 'roedin', vacarrao: 'roedaz', patinhol: 'pincal', patomar: 'tsunarca', botaozinho: 'besourinho',
  girassolar: 'silvarok', pecora: 'teceli', dardorra: 'pecanhar', camalinho: 'brotinho', camufloris: 'fungaris', castorim: 'escamim',
  represor: 'couracal', preguinho: 'kitsu', preguicalma: 'roedaz', toquinho: 'casulim', troncombra: 'cactuspina', geodinho: 'pedrisco',
  drusalto: 'ilhaturga', lumisporo: 'florinha', fosfungo: 'petalis', lodinho: 'toxilho', lodoborra: 'tecelugubre', estrelamar: 'cascudim',
  astromar: 'leviatar', ermitao: 'pincal', conchaforte: 'couracal', lulinha: 'tubarim', lulumbra: 'barbatrom', golfim: 'gotinho',
  sonarfim: 'mandibrava', camarim: 'escamim', pistolao: 'mandibrava', fumarolo: 'potrasa', calderus: 'fenixgalo', rinocinza: 'pintasa',
  rinofornalha: 'pyrodraco', brasilheta: 'fagulho', mariposfera: 'corcelume', formigasa: 'potrasa', formigueira: 'fenixgalo', uivagelo: 'pinguinho',
  glaciuivo: 'nevasko', mamutinho: 'ursinevo', mamutundra: 'imperalto', bonevo: 'gelinho', nevassombro: 'glaciurso', falconevo: 'pinguinho',
  granizalcon: 'nevasko', mumiolo: 'lanternim', faraossario: 'lamentur', sfingato: 'sonhito', faraogato: 'oraculon', caveirim: 'brumelo',
  ossuario: 'kitsunar', gargulito: 'areio', gargulon: 'montaurus', balaozito: 'nimbelo', zepelino: 'noctivo', papagaito: 'grifinho',
  rabiolao: 'tempestalio', tagarelo: 'morceguito', araracanto: 'grifimperador', pirilampim: 'faiscol', vagalumen: 'voltarde', lunelho: 'astrelim',
  lunalebre: 'ametistor', carpinho: 'cascudim', koidraco: 'leviatar', pilhinha: 'enguilim', acumulator: 'carneirtrovao', guaxinim: 'sombrin',
  guaxibandido: 'umbrafel', cangurinho: 'punhito', saltamurro: 'colossomo', fadelume: 'lumen', druidico: 'cogumelim', pavonadio: 'penugem',
  flamingala: 'tubarim', atolador: 'pincal', altaneira: 'ovelim', listrovolt: 'saguinzinho', oasio: 'pedrisco', bambuzao: 'punhito',
  tigrasa: 'pintasa', jubareu: 'corniluz', alvicisne: 'gotinho', breuninja: 'lobisco', ovnilho: 'lingotim', mandragrito: 'cactinho',
  prismagelo: 'ursinevo', denteliao: 'nimbelo', glacirion: 'terranox', sylvanthra: 'ignivar', noctarion: 'abyssor', metallyth: 'aethelion',
  zephyrion: 'fulgurax', venomarca: 'terranox', lunaris: 'aethelion', cronolith: 'aethelion', gaiara: 'terranox', nevoarca: 'abyssor'
};

module.exports = { REMOVED };
