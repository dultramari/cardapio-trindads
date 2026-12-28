# Cardápio · Trindad's Coffee

Site do cardápio (`index.html`) em **trindads.com.br**, com o painel do dono em **trindads.com.br/painel.html**.

## Arquivos
- `index.html`: o cardápio. Funciona sozinho; o que o dono muda no painel chega pelo `cardapio-live.js`.
- `estilo.css`, `app.js`, `dados.js` (itens e preços), `receitas.js`, `desenhos.js`, `extra-*.js`, `leite.js`, `copo3d.js`, `img/`, `fontes/`, `vendor/`: arquivos do `index.html` (versão 2.0, no ar desde 28/12/2026).
- `sw.js`: cópia para internet ruim. Só cuida dos arquivos do cardápio, nunca do painel. Ao mudar a lista de arquivos, troque o número em `C`.
- `site-antigo.html`: versão anterior do site, guardada. Usa `natal.css` e `fotos/`.
- `v2/`: só leva o link antigo da prévia para a página inicial.
- `cardapio-live.js`: liga o site ao Firebase (itens alterados, novidade do topo, nota do Google, Natal, cupom e mural de fotos) e envia a foto do cliente gerando o cupom único de 10%.
- `painel.html`: painel do dono (cupons, cardápio, fotos dos clientes, destaque e avisos). Abra com `?demo` para ver com dados de exemplo.
- `cardapio-base.json`: cópia dos itens do `dados.js` (sem fotos), usada pelo painel. Se mudar os itens direto no `dados.js`, gere este arquivo de novo.
- `firebase-config.js`: mesmo projeto Firebase da Roda de Sabores (`roda-trindads`).
- `firestore.rules`: regras completas (Roda + Cardápio). Cole inteiras no Firebase > Firestore > Regras.
- `natal.css`: tema de Natal (ligado/desligado também pelo painel).
- `storage.rules`: regras do Firebase Storage (vídeos). Cole inteiras no Firebase > Storage > Regras.
- `site-ao-vivo.js`: aplica no site o que o dono muda na aba **Configurações do site** e na aba **Status** do painel (fotos trocadas, ordem e visibilidade das seções, textos, tópicos novos, galeria da Roda de Sabores e o status em bolinhas no topo).
- `site-base.json`: textos originais de cada seção do `index.html`, usados pelo painel para mostrar e restaurar o original. Se mudar o texto direto no `index.html`, gere este arquivo de novo.
- `fotos/originais/`: miniaturas das fotos originais do site, mostradas no painel.

## Configurações do site e Status
Tudo fica na coleção `config` do Firestore, que o site já lia; **não precisa mudar as regras**.
- `config/site`: ordem e seções escondidas, textos, tópicos novos, galeria da Roda, quais fotos foram trocadas e a lista do status (com miniaturas).
- `config/site-foto-<lugar>`, `config/site-roda-<id>`, `config/site-topico-<id>`, `config/site-status-<id>`: uma foto por documento (comprimida no celular antes de enviar).
- O status some sozinho em 24 horas (ou fica até apagar, se o dono escolher). O painel apaga as fotos vencidas quando abre a aba Status.
- Os lugares de foto do site são marcados com `data-slot` no `index.html`; a lista está em `SLOTS`, e as seções em `SECOES`, no `site-ao-vivo.js`.

## Login do painel
Mesmo e-mail e senha do painel da Roda (Firebase Authentication, e-mail/senha). Os e-mails autorizados estão em `isOwner()` no `firestore.rules`.

## Vídeos
Onde o dono põe foto no painel (status, fotos do site, galeria da Roda, tópicos, pratos do cardápio e novidade), também pode pôr vídeo de até 1 minuto e 100 MB.
- O arquivo vai para o Firebase Storage, na pasta `site/videos/`. O documento guarda `video: {url, path, dur}`, e a capa do vídeo (tirada no celular) fica no lugar da foto. Sem o vídeo, o site mostra a capa.
- No site, os vídeos tocam sem som e em loop, só quando aparecem na tela. No status e na galeria da Roda, tocam em tela cheia com som. No prato, aparecem com controles no detalhe.
- O Firebase Storage exige o plano Blaze (pago por uso, com cota gratuita). Antes de ativar, o painel avisa que os vídeos ainda não foram ligados; as fotos continuam funcionando.
- Vídeo HEVC (padrão do iPhone) pode não abrir em alguns Android: o painel avisa antes de enviar.
- Mural "Momentos à mesa": o cliente também pode mandar vídeo de até 30 segundos (ganha o cupom igual). O arquivo vai para `clientes/<uid>/` no Storage e a dona aprova na aba Fotos. A dona também publica foto ou vídeo direto no mural (documento `mural/*` com `casa: true`), sem aprovação.
- Para o vídeo do cliente funcionar, as regras do Firestore (`fotos` aceita `video` e `hevc`) e do Storage (pasta `clientes/`) precisam estar publicadas.
