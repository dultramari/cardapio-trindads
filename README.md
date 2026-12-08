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

## Login do painel
Mesmo e-mail e senha do painel da Roda (Firebase Authentication, e-mail/senha). Os e-mails autorizados estão em `isOwner()` no `firestore.rules`.
