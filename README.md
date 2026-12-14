# Brasa & Pão

Site demonstrativo de uma hamburgueria fictícia, por Or7. HTML, CSS e JavaScript puros, sem build.

## Rodar

```
python -m http.server 4173
```

Abra `http://localhost:4173`. O filme em scroll precisa de servidor (localhost ou HTTPS). Aberto direto do arquivo, o site mostra os três atos estáticos.
Para ver a versão estática de propósito, use `?estatico`.

## Onde mexer

- `js/config.js`: `WHATSAPP_NUMBER` vazio mantém o atendimento demonstrativo.
- `js/app.js`: catálogo, preços, adicionais, sacola, busca e atendimento.
- `js/filme.js` e `js/filme-worker.js`: linha do tempo do scroll e decodificação dos clipes.
- `css/estilo.css`: cores, tipografia e layout.

Ao publicar em um domínio, troque `og:image` em `index.html` pela URL completa e remova o `noindex` se deixar de ser conceito.

## Terceiros

Lenis 1.1.13 (MIT), mp4box.js 0.5.2 (BSD-3-Clause), fontes Castoro e Jost (SIL OFL 1.1). Todos servidos localmente.


## Publicar no GitHub Pages

Repositório sugerido: `brasa-e-pao`. O site é estático, portanto dispensa build.

1. Crie o repositório público `brasa-e-pao` sem README inicial.
2. Extraia este ZIP e execute os comandos do arquivo `COMANDOS-POWERSHELL.txt` na pasta extraída.
3. Em Settings > Pages, selecione **GitHub Actions**.
4. Site esperado: https://lorenzo-or7.github.io/brasa-e-pao/

O site mantém `noindex` por ser protótipo. Os clipes de scroll precisam de HTTPS e navegador compatível; há fallback estático. O WhatsApp permanece desativado sem número em `js/config.js`.
