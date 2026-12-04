# Nissin Whiteboard

Quadro branco em páginas A4 para escrever com caneta (mesa digitalizadora no PC,
caneta ou dedo no tablet e no celular), com PDFs por baixo para anotar por cima.
Funciona no **Windows** e no **Android**.

É o quadro da aba Quadros do [Controle de Estudos](https://github.com/nissin1337/estudos-app),
como um app separado.

## Download

Na página de [Releases](../../releases):

- **Windows**: `NissinWhiteboard-X.zip` → extraia e rode `NissinWhiteboard.exe`.
- **Android**: `NissinWhiteboard-X.apk` → abra no celular/tablet e permita instalar de
  "fontes desconhecidas" quando o Android pedir.

## O que tem

- **Páginas A4 em pé**, com botões para adicionar uma página depois da atual ou apagar a
  página atual (Ctrl+Z desfaz).
- **PDF**: no PC, arraste o PDF para a lista (cria um quadro com ele) ou para dentro de um
  quadro; no Android, use o botão de inserir. Cada página do PDF vai numa página do quadro.
  Por padrão os PDFs entram com fundo preto (dá para mudar em Configurações e trocar página
  por página).
- **Caneta** com espessura fixa (ou variando com a pressão), em linha contínua, tracejada ou
  pontilhada; marca-texto; borracha; **caneta laser** que some sozinha.
- **Formas perfeitas**: desenhe à mão e segure a caneta parada no fim.
- Biblioteca de geometria (formas planas, sólidos, eixos), texto, notas adesivas,
  conectores, cenas, fundos (pontos, quadriculado, pautado) e exportação em PNG.
- **Ocultar as barras** para ficar só com a página.
- Tema claro ou escuro.
- **Importar do Controle de Estudos** (no PC): copia os quadros que você já tem lá, com os
  PDFs e imagens, sem mudar nada no Controle de Estudos.

No Android, dois dedos movem e dão zoom; o botão "voltar" do sistema fecha o quadro.
Imagens exportadas vão para **Imagens/Nissin Whiteboard**.

## Atalhos (PC)

As teclas de uma letra podem ser trocadas em Configurações.

| Tecla | Ação |
|---|---|
| V | Selecionar |
| P | Caneta |
| H | Marca-texto |
| E | Borracha |
| L | Laser |
| S | Formas |
| T | Texto |
| N | Nota |
| C | Conector |
| M ou Espaço | Mover a tela |
| D | Linha contínua → tracejada → pontilhada |
| I | Inserir PDF ou imagem |
| 1 – 9 | Cor |
| Tab | Ocultar / mostrar as barras |
| Ctrl+Z / Ctrl+Y | Desfazer / refazer |
| ? | Ver todos os atalhos |

## Dados

- Windows: `%APPDATA%\NissinWhiteboard` (banco `whiteboard.db` e a pasta `Quadros`).
- Android: pasta privada do app (some se o app for desinstalado).

## Como compilar

Precisa de Rust e Node.js.

```
npm install
cargo build --release                      # Windows: target/release/NissinWhiteboard.exe
```

Android (precisa de JDK 17, Android SDK e NDK; `JAVA_HOME`, `ANDROID_HOME` e `NDK_HOME` definidos):

```
npx tauri android build --apk --target aarch64
```

O APK de release é assinado com a chave indicada em
`%USERPROFILE%\NissinWhiteboard-assinatura\keystore.properties` (fora do repositório).

O PDF é convertido pelo leitor de PDF do próprio Windows no PC e pelo
[pdf.js](https://github.com/mozilla/pdf.js) (licença Apache 2.0, em `ui/pdfjs`) no Android.
