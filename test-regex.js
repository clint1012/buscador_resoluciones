// Test del regex generado para "plan estrategico institucional"

const palabras = ['plan', 'estrategico', 'institucional'];

const caracteresEspeciales = {
  'a': '[aáàäâAÁÀÄÂ]', 'e': '[eéèëêEÉÈËÊ]', 'i': '[iíìïîIÍÌÏÎ]', 
  'o': '[oóòöôOÓÒÖÔ]', 'u': '[uúùüûUÚÙÜÛ]', 'n': '[nñNÑ]'
};

const patternPalabras = palabras.map(palabra => {
  const pattern = palabra.split('').map(char => {
    const charLower = char.toLowerCase();
    if (caracteresEspeciales[charLower]) {
      return caracteresEspeciales[charLower];
    }
    if (/[a-z]/.test(charLower)) {
      return `[${charLower}${charLower.toUpperCase()}]`;
    }
    return char;
  }).join('');
  // Agregar límites de palabra
  return `\\b${pattern}\\b`;
});

const regexPattern = patternPalabras.join('\\s+');
console.log('Patrón generado:', regexPattern);

const regex = new RegExp(regexPattern, 'gi');

// Textos de prueba (incluye saltos de línea)
const tests = [
  'Plan Estratégico Institucional',
  'plan estrategico institucional',
  'PLAN ESTRATEGICO INSTITUCIONAL',
  'Aprobar el Plan Estratégico Institucional (PEI) 2026-2030',
  'Plan\nEstratégico\nInstitucional',  // Con saltos de línea
  'Plan \n Estratégico \n Institucional',  // Con espacios y saltos
  'Plan  Estratégico  Institucional',  // Con múltiples espacios
  'el Plan Estratégico Institucional (PEI)',
  'del Plan\nEstratégico Institucional',
  // Caso real del documento
  'define al Plan Estratégico Institucional como un instrumento',
  // Caso que NO debe coincidir (Planeamiento no es Plan)
  'Planeamiento Estratégico del SINAPLAN'
];

console.log('\n=== PRUEBAS ===\n');
tests.forEach(test => {
  const match = test.match(regex);
  console.log(`Texto: "${test}"`);
  console.log(`Match: ${match ? 'SÍ ✓' : 'NO ✗'}`);
  if (match) console.log(`Coincidencia: "${match[0]}"`);
  console.log('');
});
