# O terreno da Vó

Maquete 3D do terreno da família, com tour animado, medidas e um mapa de uso do solo.

**Abrir:** https://thomasak47.github.io/terreno-da-vo/

Funciona no celular, no tablet e no computador, sem instalar nada.

## Como usar

- **Tocar:** a câmera passeia sozinha pelas dez paradas.
- **Arrastar:** gira a maquete. Com dois dedos, aproxima e afasta.
- **Seta no canto do cartão:** recolhe o texto para ver a maquete em tela cheia.
- **Medir, luz e camadas:** esconder nomes e medidas, régua, fim de tarde, noite e uso do solo.
- **Mapa:** a planta com as áreas de cada tipo de uso.

## O que tem aqui

| Arquivo | O que é |
|---|---|
| `index.html` | A página |
| `app.js` | O programa pronto, gerado a partir da pasta `fonte` |
| `fonte/` | O código para editar: `cena.js` (casas e árvores), `principal.js` (tour e botões), `mapa.js` (mapa) |
| `dados.json`, `terreno.json` | Contornos, medidas e relevo |
| `*.jpg` | Texturas da maquete e imagem de capa |

Para mudar o código, edite a pasta `fonte` e gere o `app.js` de novo:

```
npm install
npm run montar
```

## Sobre os dados

As medidas vêm de um desenho no Civil 3D e o relevo, de um voo de drone sem pontos de controle. Serve para conhecer o terreno, não para escritura ou divisa. Endereço, coordenadas e fotos das casas ficaram de fora desta versão, porque a página é pública.
