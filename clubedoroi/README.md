# Clube do RØI Network

Rede privada dos membros do Clube do RØI. É um web app instalável (PWA): no celular, use "Adicionar à tela inicial", sem loja de aplicativos.

Endereço: https://eventos.v8.ia.br/clubedoroi/

## Como publicar
Este repositório é a fonte do app. Basta enviar (push) para a branch `main`.
O repositório `contatovrocha/v8-eventos` copia este conteúdo sozinho para a pasta `clubedoroi/` a cada 5 minutos (workflow "Sincronizar Clube do RØI"), e o GitHub Pages publica no endereço acima. Entre o push e o app no ar costumam passar de 5 a 15 minutos.

Ao mudar `app.js`, `app.css`, `live.js`, `ptr.js` ou `publish.js`, suba o número `?v=` no `index.html` e o nome do cache (`cdr-net-vN`) no `sw.js`. Assim o celular dos membros baixa a versão nova sozinho.

Não altere a pasta `clubedoroi/` direto no v8-eventos: a sincronização sobrescreve tudo com o conteúdo daqui.

## O que tem
- Feed com publicações (conquistas, cases, oportunidades), curtidas, comentários e compartilhamento.
- Diretório de membros, perfis com empresa, serviços, contatos e indicadores de negócios.
- Conexões, seguidores, interesse em fazer negócio e registro de negócios com confirmação da outra parte.
- Eventos com calendário, destaques e interessados.
- Notificações em tempo real, configurações de privacidade e exportação de dados (LGPD).
- Painel administrativo com papéis e permissões, banners, moderação, negócios, eventos e auditoria.

## Identidade visual
Fundo preto, superfícies de vidro fosco, títulos grandes em caixa alta (Inter Tight), pílulas com borda fina, botão principal branco e barra de navegação flutuante. Nas páginas de perfil e de evento, a imagem da capa tinge o fundo.

## Arquivos
- `index.html`: casca do app, metatags de PWA e fontes.
- `app.css`: identidade visual.
- `app.js`: o app inteiro (rotas, telas e chamadas ao Supabase).
- `live.js`: Live do ROI e Encontro online (sala de vídeo Daily).
- `publish.js`: publicação de posts e stories.
- `ptr.js`: puxar para baixo para atualizar.
- `vendor/supabase-2.65.0.js`: cliente oficial do Supabase.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalação no celular.

## Backend
Supabase do projeto `fazwyyjgnpcicoicwagn`. A URL e a chave publicável ficam no topo do `app.js`.
Para os links de convite e de redefinição de senha voltarem para o app, inclua `https://eventos.v8.ia.br/clubedoroi/` em Authentication › URL Configuration (Site URL ou Redirect URLs) desse projeto.
