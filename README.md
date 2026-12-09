# Famiglia Mingotti — Experiência digital (conceito)

**Projeto independente, não oficial.** Uma proposta de site editorial responsivo e PWA para um ristorante italiano em Marabá, com cardápio interativo e uma experiência demonstrativa por mesa.

## Executar

Não exige build nem dependências. Sirva a raiz via HTTP, por exemplo:

```bash
python -m http.server 8080
```

Acesse http://localhost:8080. Para testar o QR Code: http://localhost:8080/?mesa=07&token=demo-m07.

## Nesta primeira versão

- Página inicial com identidade editorial, transições e navegação mobile.
- Catálogo pesquisável, filtros, fotos e preços **fictícios**.
- Seleção de itens, observações e carrinho no navegador.
- Onboarding por primeiro nome e mesa identificada em modo **demonstração**.
- Cálculo ilustrativo de taxa de serviço de 10%.
- Formulário que prepara dados de reserva para contato via canal oficial.
- PWA e cache de recursos locais, com imagens externas dependentes de conexão.

**Não há pedidos reais, pagamentos, confirmação de reservas, cozinha conectada ou backend de mesas nesta fase.** Não use o protótipo para operar o restaurante.

## Arquitetura

`data-menu.json`: catálogo versionado (preços em centavos).

`src/api.js`: interface de dados para substituição posterior.

`src/main.js`: navegação, busca, carrinho, identificação demonstrativa e reserva.

`styles.css`: design responsivo e animações.

`sw.js` e `manifest.webmanifest`: estrutura para instalação PWA.

## Próxima etapa

Painel administrativo com autenticação e permissões, catálogo gerenciável, reservas, sessões individuais por mesa, tokens QR validados no servidor, pedidos em tempo real para cozinha e atendimento, fechamento manual, rateio e conciliação de pagamentos.

Os pratos e valores exibidos são **ilustrativos**; substitua dados e fotos por itens oficiais autorizados. O endereço informado é Av. Itacaiúnas, 1277, Novo Horizonte, Marabá (PA); valide horário e contatos com o estabelecimento antes da publicação comercial.
