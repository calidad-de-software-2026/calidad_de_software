package com.example.godeye.utils

import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Log
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.tasks.await
import java.io.File

object PlateDetector {

 // lazy: se crea al primer uso, así los tests unitarios de detectPlate no necesitan Android
 private val textRecognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

 // ------------------------------------------------------------------------------------------
 // Detección ESTRICTA de placas (misma lógica que la API: services/api/src/modules/scan/plate-detector.ts)
 // Antes se aceptaba cualquier palabra con 2 letras y 2 números: de ahí las placas inventadas.
 // ------------------------------------------------------------------------------------------

 /** Formatos aceptados (L = letra, N = número). Colombia: carro ABC123, moto ABC12D */
 val plateFormats = listOf("LLLNNN", "LLLNNL")

 /** Confusiones típicas del OCR, corregidas según la posición (letra o número) */
 private val toLetter = mapOf('0' to 'O', '1' to 'I', '2' to 'Z', '5' to 'S', '6' to 'G', '8' to 'B', '4' to 'A')
 private val toDigit = mapOf(
 'O' to '0', 'Q' to '0', 'D' to '0', 'I' to '1', 'L' to '1', 'Z' to '2',
 'S' to '5', 'G' to '6', 'B' to '8', 'T' to '7', 'A' to '4'
 )

 /** Palabras que aparecen en las placas y no son la matrícula */
 private val ignoredWords = setOf(
 "COLOMBIA", "BOGOTA", "MEDELLIN", "CALI", "BARRANQUILLA", "CARTAGENA", "BUCARAMANGA",
 "PUBLICO", "PARTICULAR", "OFICIAL", "DIPLOMATICO", "TRANSITO", "MOVILIDAD", "PLACA", "DC", "DE"
 )

 /** Candidato: texto + posiciones donde se unieron palabras separadas */
 private data class Candidate(val raw: String, val cuts: List<Int>)

 private fun candidates(text: String): List<Candidate> {
 val words = text.uppercase()
 .split(Regex("[^A-Z0-9]+"))
 .filter { it.isNotEmpty() && it !in ignoredWords }
 val out = mutableListOf<Candidate>()
 for (i in words.indices) {
 out += Candidate(words[i], emptyList())
 if (i + 1 < words.size) out += Candidate(words[i] + words[i + 1], listOf(words[i].length))
 if (i + 2 < words.size) {
 val a = words[i].length
 out += Candidate(words[i] + words[i + 1] + words[i + 2], listOf(a, a + words[i + 1].length))
 }
 }
 return out
 }

 /** Posiciones donde el formato cambia de letra a número o al revés (LLLNNN -> [3]) */
 private fun switches(layout: String): List<Int> = (1 until layout.length).filter { layout[it] != layout[it - 1] }

 private fun fitLayout(raw: String, layout: String, correct: Boolean): String? {
 if (raw.length != layout.length) return null
 // Al menos 2 letras y 2 números reales: evita convertir palabras normales ("ESTADO" -> "EST400")
 if (raw.count { it in 'A'..'Z' } < 2 || raw.count { it in '0'..'9' } < 2) return null
 val sb = StringBuilder()
 for (i in layout.indices) {
 val c = raw[i]
 val fixed = when {
 !correct -> c
 layout[i] == 'L' -> toLetter[c] ?: c
 else -> toDigit[c] ?: c
 }
 val ok = if (layout[i] == 'L') fixed in 'A'..'Z' else fixed in '0'..'9'
 if (!ok) return null
 sb.append(fixed)
 }
 return sb.toString()
 }

 /**
 * Procesa una imagen y extrae texto usando ML Kit OCR
 * @param imageUri URI de la imagen a procesar
 * @return Texto extraído de la imagen
 */
 suspend fun extractTextFromImage(imageUri: String): String {
 return try {
 val file = File(Uri.parse(imageUri).path ?: return "")
 if (!file.exists()) {
 Log.e("PlateDetector", "Archivo no existe: ${file.absolutePath}")
 return ""
 }

 // 1) Leer solo el tamaño y reducir la imagen (~1600 px): una foto de 12 MP
 //    cada 5 s agota la memoria y ML Kit no necesita tanta resolución.
 val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
 BitmapFactory.decodeFile(file.absolutePath, bounds)
 var sample = 1
 while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 1600) sample *= 2
 val bitmap = BitmapFactory.decodeFile(
 file.absolutePath,
 BitmapFactory.Options().apply { inSampleSize = sample }
 )
 if (bitmap == null) {
 Log.e("PlateDetector", "No se pudo decodificar el bitmap")
 return ""
 }

 // 2) Respetar la orientación EXIF: CameraX guarda la foto "acostada" con una
 //    marca de rotación; sin esto el texto llega girado y el OCR no lo lee.
 val rotation = when (
 androidx.exifinterface.media.ExifInterface(file.absolutePath).getAttributeInt(
 androidx.exifinterface.media.ExifInterface.TAG_ORIENTATION,
 androidx.exifinterface.media.ExifInterface.ORIENTATION_NORMAL
 )
 ) {
 androidx.exifinterface.media.ExifInterface.ORIENTATION_ROTATE_90 -> 90
 androidx.exifinterface.media.ExifInterface.ORIENTATION_ROTATE_180 -> 180
 androidx.exifinterface.media.ExifInterface.ORIENTATION_ROTATE_270 -> 270
 else -> 0
 }

 val image = InputImage.fromBitmap(bitmap, rotation)
 val result = textRecognizer.process(image).await()
 bitmap.recycle()
 result.text
 } catch (e: Exception) {
 Log.e("PlateDetector", "Error al extraer texto: ${e.message}", e)
 ""
 }
 }

/**
 * Detecta una placa en el texto del OCR. Devuelve la placa normalizada ("ABC123") o null.
 * Primero busca coincidencias exactas en todos los formatos (si no, la moto "ABC12D" se
 * "corregiría" a ABC120) y después con corrección de confusiones (0/O, 1/I, 8/B...).
 */
 fun detectPlate(text: String): String? {
 if (text.isBlank()) return null
 val cands = candidates(text)
 for (correct in listOf(false, true)) {
 for (layout in plateFormats) {
 val allowed = switches(layout)
 for (c in cands) {
 // Si se unieron palabras, el corte debe caer donde cambian letras/números:
 // "ABC 123" sí; "AB 1234" no (de ahí salían placas inventadas como ABI234)
 if (!c.cuts.all { it in allowed }) continue
 fitLayout(c.raw, layout, correct)?.let { return it }
 }
 }
 }
 return null
 }

 /**
 * Valida si una captura debe guardarse según el texto extraído
 * @param text Texto extraído de la imagen
 * @return true si debe guardarse, false si debe ignorarse
 */
 fun shouldSaveCapture(text: String): Boolean {
 // El detector ya es estricto: basta con que haya una placa con formato válido
 // (antes se descartaban fotos con más de 300 caracteres, aunque tuvieran placa)
 return detectPlate(text) != null
 }

 /**
 * Procesa una imagen completa: extrae texto y detecta placa
 * @param imageUri URI de la imagen
 * @return Pair<texto extraído, placa detectada o null>
 */
 suspend fun processImage(imageUri: String): Pair<String, String?> {
 val text = extractTextFromImage(imageUri)
 val plate = detectPlate(text)
 return Pair(text, plate)
 }

 /**
 * Limpia recursos del detector de texto
 */
 fun cleanup() {
 textRecognizer.close()
 }
}

