# Marginalia

Caderno digital de poesia para escrever, organizar um acervo e preparar versos para leitura, ensaio ou publicação visual.

[Abrir Marginalia](https://lucianofvital.github.io/marginalia/)

## Recursos

- Editor com salvamento local, histórico, fragmentos e busca no acervo.
- Leitura, ensaio por versos e repertórios.
- Estúdio para transformar poemas em peças e carrosséis.
- Uso como visitante ou com conta. O acervo de poemas sincroniza entre dispositivos com login e conexão.

## Desenvolvimento

A aplicação usa HTML, CSS e módulos JavaScript. Requer Python 3 para o servidor local e Node.js 22 ou superior para os testes.

```sh
python3 -m http.server 8000
```

Abra <http://localhost:8000>.

```sh
npm ci
npm test
```

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Configuração do Supabase](docs/SUPABASE.md)
