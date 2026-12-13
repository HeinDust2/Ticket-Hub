# Ticket-Hub

Sistema desktop para gerenciar chamados de suporte técnico e inventário de equipamentos de TI de forma simples, local e centralizada. Reúne em um só lugar a abertura e o acompanhamento de chamados, o controle de ativos (notebooks, desktops, monitores, impressoras e equipamentos de rede) e o cadastro de usuários e operadores com controle de acesso por perfil, eliminando planilhas espalhadas ou controles manuais.

O projeto está em constante evolução e já nasce preparado para crescer, com planos de incluir histórico completo de interações nos chamados, relatórios gerenciais e alertas preventivos de manutenção, além da possibilidade de integração com outros sistemas.

## Funcionalidades atuais

- Autenticação local com controle de acesso por perfil (**Operador** e **Usuário Comum**), restringindo funcionalidades administrativas conforme o nível do usuário.
- Dashboard com visão geral em tempo real: chamados em aberto, chamados críticos, total de equipamentos e ativos em manutenção.
- Gestão completa de chamados de suporte: abertura, classificação por prioridade, vinculação a solicitante, operador responsável e equipamento, atendimento e encerramento com registro de solução.
- Controle de inventário de equipamentos: cadastro por patrimônio, tipo, marca/modelo, número de série, responsável e setor, além de alternância rápida de status (`Ativo`, `Em Manutenção`, `Estoque`).
- Cadastro e consulta detalhada de usuários e operadores, exibindo equipamentos vinculados e histórico de chamados abertos ou atendidos.
- Busca rápida e filtros por status, prioridade e perfil em todas as listagens.

## Próximas implementações

- Linha do tempo de interações e comentários dentro de cada chamado
- Exportação de relatórios de chamados e inventário (CSV/PDF)
- Alertas e controle preventivo de manutenções por equipamento
- Controle de SLA por nível de prioridade

## Vantagens

A flexibilidade deste programa traz como principais benefícios um custo de manutenção baixo, funcionamento local sem dependência de servidores externos e pouca dificuldade para realizar ajustes e evoluções. Dessa forma, a empresa consegue adaptar o sistema às suas necessidades internas sem depender de grandes investimentos ou de processos demorados.

Muitas empresas gastam valores elevados com licenças recorrentes de ferramentas de Service Desk e gestão de ativos, mantendo uma forte dependência de fornecedores terceirizados. Com uma solução desktop simples, personalizável e de fácil manutenção, é possível reduzir esses custos, ganhar autonomia sobre os próprios dados e ter mais agilidade para implementar melhorias, mantendo o controle total sobre a ferramenta.

## Integrações

Por ter uma arquitetura modular baseada em Electron, React e SQLite, o Ticket-Hub pode ser evoluído e integrado a outros sistemas e ecossistemas internos, crescendo conforme as necessidades da empresa.

## Como executar

Pré-requisito: ter o [Node.js](https://nodejs.org/) instalado.

```bash
npm install
npm run dev
```

Para gerar o executável para Linux (AppImage / `.deb`):

```bash
npm run build:linux
```

## Aviso

Este projeto foi desenvolvido **apenas para fins educacionais e demonstrativos**, como parte do meu portfólio e para apresentação em entrevistas. Não é um produto comercial e precisa de ajustes para funcionamento em ambiente de produção.

Todos os dados exibidos no sistema (nomes, e-mails, matrículas, patrimônios etc.) são **fictícios**.

Caso tenha interesse em uma versão do sistema, entre em contato com o desenvolvedor.

## Licença

Todos os direitos reservados.