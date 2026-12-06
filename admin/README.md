# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Admin panel features

- Routes: `/` dashboard, `/list` products (edit modal, `?edit=<id>` opens it), `/add`, `/orders`, `/users`.
- Light and dark mode (toggle in the top bar, saved in `localStorage`), design tokens in `src/index.css` + `tailwind.config.js`.
- Dashboard charts are plain SVG (`src/components/DailyChart.jsx`, geometry in `src/lib/chart.js`), no chart library.
- An expired or invalid token (HTTP 401) logs you out automatically.
