package com.nissin.whiteboard

import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import android.os.Bundle
import android.view.View
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Barras do sistema escuras (ícones claros), combinando com o app.
    enableEdgeToEdge(SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT))
    super.onCreate(savedInstanceState)
    window.decorView.setBackgroundColor(Color.parseColor("#071324"))
    // O Android novo desenha o app por baixo da barra de status e dos botões de navegação.
    // A página fica dentro da área livre, para nada do quadro ficar escondido atrás deles.
    val conteudo = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(conteudo) { v, insets ->
      val b = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
      )
      v.setPadding(b.left, b.top, b.right, b.bottom)
      WindowInsetsCompat.CONSUMED
    }
    if (savedInstanceState == null) guardarPdfRecebido(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    guardarPdfRecebido(intent)
  }

  /** PDF vindo do "Abrir com" / "Compartilhar": copia para <dados>/compartilhados,
   *  de onde o app (pdfs_recebidos) cria um quadro com ele. */
  private fun guardarPdfRecebido(intent: Intent?) {
    if (intent == null) return
    val uri: Uri = when (intent.action) {
      Intent.ACTION_VIEW -> intent.data
      Intent.ACTION_SEND ->
        if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
        else @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM)
      else -> null
    } ?: return
    intent.action = null
    Thread {
      try {
        var nome = "PDF recebido.pdf"
        contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
          if (c.moveToFirst()) c.getString(0)?.let { nome = it }
        }
        nome = nome.replace(Regex("[\\\\/:*?\"<>|]"), "_").trimStart('.')
        if (!nome.lowercase().endsWith(".pdf")) nome += ".pdf"
        val pasta = File(dataDir, "compartilhados")
        pasta.mkdirs()
        val parcial = File(pasta, ".$nome.parcial")
        contentResolver.openInputStream(uri)?.use { i -> parcial.outputStream().use { o -> i.copyTo(o) } }
        parcial.renameTo(File(pasta, nome))
      } catch (e: Exception) {
        android.util.Log.w("Nissin", "PDF recebido: $e")
      }
    }.start()
  }
}
