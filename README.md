# Sistema Inteligente de Roteirização de Entregas (Logzy)

## Descrição
Sistema web de logística responsável por otimizar rotas de entrega para funcionários espalhados pela cidade.

As entregas sempre saem de um centro de distribuição fixo, porém os pontos de entrega variam diariamente. O usuário seleciona quais funcionários receberão mercadorias e o sistema calcula automaticamente a melhor rota.

---

# Objetivo
Reduzir:
- distância percorrida
- tempo de entrega
- custo operacional

Utilizando:
- Algoritmo de Dijkstra
- Heurística do Problema do Caixeiro Viajante (TSP)

---

# Funcionalidades

- Cadastro de funcionários
- Cadastro do centro de distribuição
- Seleção das entregas do dia
- Geração automática da melhor rota
- Visualização da rota no mapa
- Estimativa de distância e tempo

---

# Tecnologias Utilizadas

## Frontend
- React
- Tailwind CSS
- Leaflet
- React Leaflet

## Backend
- FastAPI
- Python

## Banco de Dados
- Arquivos JSON

---

# Funcionamento

1. O usuário seleciona os funcionários que receberão entregas.
2. O sistema calcula as menores distâncias usando Dijkstra.
3. Uma heurística do Caixeiro Viajante define a melhor ordem de visitas.
4. A rota é exibida no mapa.

---

# Estrutura do Grafo

## Nós
- Centro de distribuição
- Casas dos funcionários

## Arestas
- Conexões entre pontos (grafo esparso ligando cada ponto aos vizinhos mais próximos)

## Pesos
- Distância (aproximada por Haversine)
- Tempo (estimado no modo aproximado ou obtido via OSRM quando disponível)

---

# Resultado Esperado

O sistema deverá:
- otimizar rotas de entrega
- reduzir deslocamentos desnecessários
- melhorar eficiência logística
- facilitar o planejamento operacional

---

# Base de implementação (já criada)

Este repositório já contém uma base funcional para começar o desenvolvimento:

- **Backend**: FastAPI (Python) com persistência simples em **JSON (arquivos)**.
- **Frontend**: React (Vite + TypeScript) + Tailwind + Leaflet (React-Leaflet).
- **Orquestração**: `docker-compose.yml` para subir tudo.

## Como rodar (Docker Compose)

Pré-requisitos: Docker + Docker Compose.

```bash
docker compose up --build
```

Depois acesse:

- Frontend: http://localhost:5173
- Backend (health): http://localhost:8000/health
- Docs (Swagger): http://localhost:8000/docs

Persistência:

- Os dados ficam em `backend/data/` (montado no container como `/data`).

## Como rodar (sem Docker)

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Páginas iniciais

- `/` Início (teste de conexão com API)
- `/funcionarios` Cadastro/listagem/edição/remoção de funcionários
- `/centro` Cadastro do centro de distribuição
- `/entregas` Seleção das entregas do dia
- `/rota` Geração e visualização da rota no mapa

## Endpoints do backend

Base URL: `http://localhost:8000`

- `GET /health`
- `GET /api/employees`
- `POST /api/employees`
- `PUT /api/employees/{employee_id}`
- `DELETE /api/employees/{employee_id}`
- `GET /api/center`
- `PUT /api/center`
- `GET /api/deliveries/today`
- `PUT /api/deliveries/today`
- `POST /api/route/compute`

## Algoritmos (estado atual)

- **Dijkstra**: calcula menores distâncias em um grafo esparso gerado a partir dos pontos (conectando cada ponto aos vizinhos mais próximos).
- **Heurística TSP**: vizinho mais próximo para definir a ordem de visitas.

## Rota pelas ruas (distância real)

Por padrão, o backend tenta usar o **OSRM** para gerar a rota **pelas ruas** (polyline com caminho real), além de **distância** e **tempo** mais próximos do real.

- Padrão: usa o servidor público do OSRM (`https://router.project-osrm.org`).
- Se o OSRM não estiver acessível (sem internet/indisponível), o sistema faz fallback para a aproximação (linha reta) para não quebrar.

Para apontar para um OSRM próprio, defina a variável de ambiente:

```bash
export LOGZY_OSRM_URL="http://seu-osrm:5000"
```

Observação: a **ordem** de visitas ainda usa a heurística atual, mas a **rota no mapa** pode ser gerada pelas ruas via OSRM (quando disponível), refletindo melhor a distância/tempo reais.