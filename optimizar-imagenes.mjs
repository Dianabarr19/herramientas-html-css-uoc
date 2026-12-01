import sharp from 'sharp';
import fs from 'fs';

const carpetaOriginal = 'imagenes';
const carpetaNueva = 'imagenes-optimizadas';

const anchosNormales = [400, 800, 1200];
const anchosHero = [640, 1024, 1600];

fs.mkdirSync(carpetaNueva, { recursive: true });

let informe = 'imagen,formato_antiguo,formato_nuevo,peso_antiguo_bytes,peso_nuevo_bytes,mejora_porcentaje\n';

async function guardar(rutaOriginal, destino, formato, ancho, alto) {
  let imagen = sharp(rutaOriginal).resize(ancho, alto, {
    fit: 'cover',
    withoutEnlargement: true,
  });

  if (formato === 'avif') imagen = imagen.avif({ quality: 50 });
  if (formato === 'webp') imagen = imagen.webp({ quality: 75 });
  if (formato === 'jpg') imagen = imagen.jpeg({ quality: 78 });
  if (formato === 'png') imagen = imagen.png({ compressionLevel: 9 });

  const resultado = await imagen.toFile(destino);
  return resultado.size;
}

const archivos = fs.readdirSync(carpetaOriginal).filter((archivo) => archivo.endsWith('.jpg') || archivo.endsWith('.png'));

for (const archivo of archivos) {

  const nombre = archivo.split('.')[0];
  const extension = archivo.split('.')[1];
  const rutaOriginal = carpetaOriginal + '/' + archivo;
  const pesoAntiguo = fs.statSync(rutaOriginal).size;

  const esLogo = nombre.startsWith('logo');
  const formatoRespaldo = esLogo ? 'png' : 'jpg';
  const formatos = ['avif', 'webp', formatoRespaldo];

  const todosLosAnchos = nombre === 'hero-mexico' ? anchosHero : anchosNormales;

  const anchoOriginal = (await sharp(rutaOriginal).metadata()).width;
  let anchos = todosLosAnchos.filter((ancho) => ancho <= anchoOriginal);
  if (anchos.length === 0) anchos = [anchoOriginal];

  let pesoReferencia = 0;

  for (const ancho of anchos) {
    for (const formato of formatos) {
      const destino = `${carpetaNueva}/${nombre}-${ancho}.${formato}`;
      const peso = await guardar(rutaOriginal, destino, formato, ancho);

      if (formato === 'webp') pesoReferencia = peso;
    }
  }

  if (nombre === 'birria-1' || nombre === 'chilaquiles') {
    for (const formato of formatos) {
   
      await guardar(rutaOriginal, `${carpetaNueva}/${nombre}-movil.${formato}`, formato, 800, 1000);
   
      await guardar(rutaOriginal, `${carpetaNueva}/${nombre}-escritorio.${formato}`, formato, 1600, 640);
    }
  }


  const mejora = (((pesoAntiguo - pesoReferencia) / pesoAntiguo) * 100).toFixed(1);
  informe += `${archivo},${extension},webp,${pesoAntiguo},${pesoReferencia},${mejora}\n`;

  console.log(`${archivo} (original ${anchoOriginal}px) -> anchos: ${anchos.join(', ')} | ${pesoAntiguo} bytes -> ${pesoReferencia} bytes (${mejora}% menos)`);
}


fs.writeFileSync('informe-optimizacion.csv', informe);
console.log('Listo. Informe guardado en informe-optimizacion.csv');
