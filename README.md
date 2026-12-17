# Cardápio · Trindad's Coffee

Site do cardápio (`index.html`) em **trindads.com.br**, com o painel do dono em **trindads.com.br/painel.html**.

## Arquivos
- `index.html`: o cardápio. Funciona sozinho; o que o dono muda no painel chega pelo `cardapio-live.js`.
- `cardapio-live.js`: liga o site ao Firebase (itens alterados, novidade do topo, nota do Google, Natal, cupom e mural de fotos) e envia a foto do cliente gerando o cupom único de 10%.
- `painel.html`: painel do dono (cupons, cardápio, fotos dos clientes, destaque e avisos). Abra com `?demo` para ver com dados de exemplo.
- `cardapio-base.json`: cópia dos itens do `index.html` (sem fotos), usada pelo painel. Se mudar os itens direto no `index.html`, gere este arquivo de novo.
- `firebase-config.js`: mesmo projeto Firebase da Roda de Sabores (`roda-trindads`).
- `firestore.rules`: regras completas (Roda + Cardápio). Cole inteiras no Firebase > Firestore > Regras.
- `natal.css`: tema de Natal (ligado/desligado também pelo painel).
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
