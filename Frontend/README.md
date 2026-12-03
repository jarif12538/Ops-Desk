# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


Frontend/src/
├── components/
│   ├── Common/
│   │   └── ProtectedRoute.jsx
│   └── Layout/
│       ├── AdminLayout.jsx
│       └── Sidebar.jsx
├── context/
│   └── AuthContext.jsx
├── pages/
│   ├── admin/
│   │   ├── AdminDashboard.jsx
│   │   ├── AnnouncementsPage.jsx
│   │   ├── DepartmentsPage.jsx
│   │   ├── GroupsPage.jsx
│   │   ├── MembersPage.jsx
│   │   └── TasksPage.jsx
│   ├── leader/
│   │   └── LeaderDashboard.jsx
│   └── user/
│       └── UserDashboard.jsx
├── Register_page/
│   ├── sign_in.jsx
│   └── sign_up.jsx
├── services/
│   ├── announcementService.js
│   ├── api.js
│   ├── groupService.js
│   ├── taskService.js
│   └── userService.js
├── App.jsx
├── index.css
└── main.jsx
