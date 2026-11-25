// optimizar-imagenes.mjs
// Se ejecuta con: node optimizar-imagenes.mjs
// Lee las imágenes de la carpeta "imagenes" y crea versiones optimizadas
// (varios tamaños y formatos) en la carpeta "imagenes-optimizadas".

import sharp from 'sharp';
import fs from 'fs';

const carpetaOriginal = 'imagenes';
const carpetaNueva = 'imagenes-optimizadas';

// Los anchos (en píxeles) que vamos a generar para cada imagen
const anchosNormales = [400, 800, 1200];
const anchosHero = [640, 1024, 1600];

// Crea la carpeta de salida si no existe
fs.mkdirSync(carpetaNueva, { recursive: true });

// Aquí vamos guardando las filas del informe (el CSV para la tabla)
let informe = 'imagen,formato_antiguo,formato_nuevo,peso_antiguo_bytes,peso_nuevo_bytes,mejora_porcentaje\n';

// Función que guarda una imagen en el formato que le pidamos
async function guardar(rutaOriginal, destino, formato, ancho, alto) {
  let imagen = sharp(rutaOriginal).resize(ancho, alto, {
    fit: 'cover',              // recorta para rellenar el tamaño pedido
    withoutEnlargement: true,  // no agranda imágenes pequeñas
  });

  if (formato === 'avif') imagen = imagen.avif({ quality: 50 });
  if (formato === 'webp') imagen = imagen.webp({ quality: 75 });
  if (formato === 'jpg') imagen = imagen.jpeg({ quality: 78 });
  if (formato === 'png') imagen = imagen.png({ compressionLevel: 9 });

  const resultado = await imagen.toFile(destino);
  return resultado.size; // peso del archivo nuevo en bytes
}

// Solo usamos archivos .jpg y .png (así se ignora el archivo oculto .DS_Store de Mac)
const archivos = fs.readdirSync(carpetaOriginal).filter((archivo) => archivo.endsWith('.jpg') || archivo.endsWith('.png'));

for (const archivo of archivos) {
  // Separamos el nombre de la extensión: "birria.jpg" -> "birria" y "jpg"
  const nombre = archivo.split('.')[0];
  const extension = archivo.split('.')[1];
  const rutaOriginal = carpetaOriginal + '/' + archivo;
  const pesoAntiguo = fs.statSync(rutaOriginal).size;

  // El logo es PNG con transparencia, así que su respaldo es PNG y no JPG
  const esLogo = nombre.startsWith('logo');
  const formatoRespaldo = esLogo ? 'png' : 'jpg';
  const formatos = ['avif', 'webp', formatoRespaldo];

  // El hero necesita tamaños más grandes
  const todosLosAnchos = nombre === 'hero-mexico' ? anchosHero : anchosNormales;

  // Solo usamos los anchos que no superen el ancho real de la foto original
  const anchoOriginal = (await sharp(rutaOriginal).metadata()).width;
  let anchos = todosLosAnchos.filter((ancho) => ancho <= anchoOriginal);
  if (anchos.length === 0) anchos = [anchoOriginal];

  let pesoReferencia = 0;

  for (const ancho of anchos) {
    for (const formato of formatos) {
      const destino = `${carpetaNueva}/${nombre}-${ancho}.${formato}`;
      const peso = await guardar(rutaOriginal, destino, formato);

      // Para la tabla comparamos con el WebP del tamaño más grande
      if (formato === 'webp') pesoReferencia = peso;
    }
  }

  // Dirección de arte: dos recortes distintos de la foto destacada del detalle
  if (nombre === 'birria-1') {
    for (const formato of formatos) {
      // Móvil: recorte vertical (800 x 1000)
      await guardar(rutaOriginal, `${carpetaNueva}/${nombre}-movil.${formato}`, formato, 800, 1000);
      // Escritorio: recorte panorámico (1600 x 640)
      await guardar(rutaOriginal, `${carpetaNueva}/${nombre}-escritorio.${formato}`, formato, 1600, 640);
    }
  }

  // Calculamos la mejora y añadimos la fila al informe
  const mejora = (((pesoAntiguo - pesoReferencia) / pesoAntiguo) * 100).toFixed(1);
  informe += `${archivo},${extension},webp,${pesoAntiguo},${pesoReferencia},${mejora}\n`;

  console.log(`${archivo} (original ${anchoOriginal}px) -> anchos: ${anchos.join(', ')} | ${pesoAntiguo} bytes -> ${pesoReferencia} bytes (${mejora}% menos)`);
}

// Guardamos el informe en un archivo CSV
fs.writeFileSync('informe-optimizacion.csv', informe);
console.log('Listo. Informe guardado en informe-optimizacion.csv');
