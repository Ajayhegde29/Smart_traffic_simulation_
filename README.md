# Smart Traffic Simulation

Multi-mode traffic flow simulator with a Flask backend and a React (Vite) frontend.

## Modes
- **Single-lane highway** — Nagel-Schreckenberg model with traffic signals.
- **2-lane bidirectional** — two opposing lanes sharing signals.
- **4-route city grid** — 8 traffic flows across a grid of signaled intersections.

## Features
- Live adjustable sliders for car speed, traffic density, and simulation speed — changes apply to the running simulation without a reset.
- Smooth car motion via frame interpolation.
- Genetic-algorithm signal timing optimizer (highway mode).

## Running

### Backend (Flask, port 5000)
```bash
cd backend
pip install flask flask-cors numpy
python app.py
```

### Frontend (Vite, port 5173)
```bash
cd frontend-react
npm install
npm run dev
```

Open http://localhost:5173.
