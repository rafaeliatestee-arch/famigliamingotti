# Famiglia Mingotti — Site + Dashboard operacional (conceito independente)

> Projeto demonstrativo e **não oficial**. O visual, a marca e o cardápio precisam de aprovação do estabelecimento antes do uso comercial. **Os 12 preços e alguns pratos são ilustrativos.** Não processe pedidos reais de clientes do restaurante sem autorização.

## Links

- Site público: https://famigliamingotti.onrender.com
- Login de funcionários: https://famigliamingotti.onrender.com/admin.html
- GitHub: https://github.com/rafaeliatestee-arch/famigliamingotti
- Supabase (projeto): https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf
- Render: https://dashboard.render.com/static/srv-dccrli3rjlhs73a249eg

## Banco de dados e integrações

O projeto está integrado ao Supabase `rdexwwhjzvldjxzssprf`. Foi criado com migrations: staff_profiles, dining_tables, dining_sessions, dining_guests, menu_categories, menu_items, orders, order_lines, payments, reservations e restaurant_settings. Todas as tabelas públicas usam RLS.

A interface usa apenas a chave **publishable** (chave pública e de baixo privilégio). A autorização interna é feita por Supabase Auth + linha em `staff_profiles`; as ações sensíveis verificam permissões no servidor.

## IMPORTANTE: ativar o primeiro administrador

Ainda **não existe usuário em Supabase Auth**. Portanto, o login está instalado, mas ninguém consegue entrar até completar o procedimento abaixo.

1. Abra [Supabase Auth → Users](https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf/auth/users).
2. Crie o usuário administrador com um e-mail seu e uma senha forte, pelo botão **Add user** (e marque confirmação de e-mail se a interface oferecer essa opção).
3. Abra [SQL Editor](https://supabase.com/dashboard/project/rdexwwhjzvldjxzssprf/sql/new). Execute o SQL abaixo, **substituindo o e-mail** pelo da conta criada:

```sql
insert into public.staff_profiles (user_id,full_name,role,active)
select id,'Administrador','admin',true
from auth.users where lower(email)=lower('COLOQUE_SEU_EMAIL_AQUI')
on conflict (user_id) do update
set role='admin',active=true;
```

4. Acesse `/admin.html` e entre com esse e-mail e senha.

Para cadastrar funcionários adicionais, adicione usuários no Supabase Auth e registre uma linha em `staff_profiles` com função `manager`, `waiter`, `kitchen` ou `reception`. Não crie senhas em código ou nas tabelas públicas.

## Como operar as mesas

1. O funcionário entra na dashboard e abre a seção **Mesas**.
2. Seleciona a mesa desejada e clica em **Abrir atendimento**.
3. O sistema abre uma sessão e gera um **PIN de seis dígitos**, trocado em cada novo atendimento.
4. O cliente escaneia o QR permanente da mesa, digita seu primeiro nome e o PIN.
5. O cliente seleciona itens, confere o carrinho e envia. Os valores são calculados no banco usando o preço vigente e a taxa configurada.
6. O pedido aparece em **Pedidos** e pode ser aceito, preparado, marcado como pronto e entregue. Alertas sonoros dependem das permissões do dispositivo e de interação com a página; o painel tem atualização de segurança periódica.
7. A dashboard agrupa consumo por pessoa, mostra total da mesa e permite **registrar** pagamentos efetuados fora do sistema (Pix, dinheiro ou maquininha).
8. Quando os clientes saem e a conta está resolvida, o funcionário clica em **Encerrar atendimento**. A mesa entra em **Limpeza**. Ao finalizar, é liberada para novos clientes. Exceções financeiras exigem gerente.

**O link QR de uma mesa não é uma credencial suficiente para pedir:** além dele, a pessoa precisa do PIN temporário do atendimento. Sessões antigas não aceitam novos pedidos.

## Reservas

O formulário do site registra solicitações na dashboard do **protótipo**, sem confirmar reservas oficiais. A equipe confirma ou altera o status no painel. Há um limite básico de solicitações repetidas por telefone; antes de uma operação pública real, integre controles antiabuso adicionais, LGPD e contato oficial.

## Tecnologia e arquivos

- `index.html`, `styles.css`, `src/main.js`: site público, cardápio, pedido e QR.
- `admin.html`, `admin.css`, `src/admin.js`: login e dashboard responsiva.
- `src/backend.js`, `src/config.js`: comunicação com Supabase Auth, PostgREST e Realtime.
- `sw.js`, `manifest.webmanifest`: estrutura PWA.
- `data-menu.json`: fallback ilustrativo se o catálogo remoto não carregar.

## Limites desta versão

- Primeiro administrador precisa ser criado manualmente (não há credenciais compartilhadas).
- **Não há cobrança online, emissão fiscal ou conciliação com PDV**; registrar pagamento significa que um funcionário confirmou o recebimento por outro meio.
- O rateio por pessoa é baseado no próprio consumo e na taxa de serviço aplicada aos pedidos; divisão personalizada/equivalente e estornos requerem uma próxima implementação segura.
- As imagens têm fontes externas e o fallback PWA não mantém fotos offline.
- QR Codes são gerados por um serviço público de imagem; para produção, vale substituí-lo por geração local.
- Antes de usar com clientes reais: testes de ponta a ponta com contas autorizadas, auditoria das funções SECURITY DEFINER, proteção antiabuso, LGPD e configuração do domínio e cardápio oficiais.

## Deploy

A branch `main` está conectada ao [Static Site no Render](https://dashboard.render.com/static/srv-dccrli3rjlhs73a249eg). A publicação pode ser acionada pelo Render em caso de webhook indisponível. Os arquivos são estáticos; não há build ou chave secreta no navegador.
