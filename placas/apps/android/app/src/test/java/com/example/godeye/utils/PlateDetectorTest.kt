package com.example.godeye.utils

import com.google.common.truth.Truth.assertThat
import org.junit.Test

/**
 * Tests del detector de placas (formatos colombianos).
 * Son los mismos casos que los tests de la API (services/api/test/plate-detector.spec.ts).
 */
class PlateDetectorTest {

 private fun detect(text: String) = PlateDetector.detectPlate(text)

 @Test
 fun `detecta placa de carro con o sin espacio o guion`() {
 assertThat(detect("ABC123")).isEqualTo("ABC123")
 assertThat(detect("abc 123")).isEqualTo("ABC123")
 assertThat(detect("ABC-123")).isEqualTo("ABC123")
 }

 @Test
 fun `ignora la ciudad y el pais de la placa`() {
 assertThat(detect("COLOMBIA\nABC 123\nBOGOTA D.C.")).isEqualTo("ABC123")
 assertThat(detect("MEDELLIN XYZ 987")).isEqualTo("XYZ987")
 }

 @Test
 fun `detecta placa de moto sin corregirla`() {
 assertThat(detect("ABC12D")).isEqualTo("ABC12D")
 assertThat(detect("ABC 12D")).isEqualTo("ABC12D")
 }

 @Test
 fun `corrige confusiones tipicas del OCR segun la posicion`() {
 assertThat(detect("AB0 I23")).isEqualTo("ABO123") // 0->O en letras, I->1 en números
 assertThat(detect("A8C 1Z3")).isEqualTo("ABC123") // 8->B, Z->2
 }

 @Test
 fun `no inventa placas con carteles ni palabras normales`() {
 assertThat(detect("HOTEL 2024")).isNull()
 assertThat(detect("SALIDA 24 HORAS")).isNull()
 assertThat(detect("ESTADO DE COLOMBIA")).isNull()
 assertThat(detect("AB 1234")).isNull() // antes daba la placa inventada ABI234
 assertThat(detect("No hay placa aquí 12345")).isNull()
 }

 @Test
 fun `devuelve null con texto vacio`() {
 assertThat(detect("")).isNull()
 assertThat(detect("   ")).isNull()
 }

 @Test
 fun `devuelve la primera placa valida`() {
 assertThat(detect("Placas ABC-123 y XYZ-789 detectadas")).isEqualTo("ABC123")
 }
}
