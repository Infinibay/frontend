<p align="center">
  <a href="https://www.infinibay.net">
    <img src="./docs/assets/banner.png" alt="Infinibay Harbor Studio — Web Portal" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/Infinibay/frontend/releases/tag/v0.18.8"><img src="https://img.shields.io/badge/Release-v0.18.8-0ea5e9?style=flat-square" alt="Release v0.18.8" /></a>
  <img src="https://img.shields.io/badge/Next.js-16%20%C2%B7%20React%2019-0f172a?style=flat-square" alt="Next.js 16 and React 19" />
  <img src="https://img.shields.io/badge/Design%20System-Harbor%20UI-6366f1?style=flat-square" alt="Harbor UI" />
  <img src="https://img.shields.io/badge/Tests-296%2F296%20Vitest-10b981?style=flat-square" alt="296 Vitest Tests Passing" />
  <a href="https://github.com/Infinibay/Infinibay"><img src="https://img.shields.io/badge/Part%20of-Infinibay%20v0.1.8-0284c7?style=flat-square" alt="Part of Infinibay" /></a>
  <img src="https://img.shields.io/badge/License-AGPL--3.0--or--later-334155?style=flat-square" alt="License AGPL-3.0" />
</p>

# Infinibay Web — Harbor Studio (`@infinibay/frontend`)

Web interface for [Infinibay](https://github.com/Infinibay/Infinibay) — combining the **Harbor Studio** IT operator console (`/overview`, `/desktops`, `/blueprints`, `/departments`, `/infrastructure`, `/events`, `/settings`) with a focused 1-click employee portal (`/workspace`).

<p align="center">
  <img src="./docs/assets/overview-studio.jpg" alt="Infinibay Harbor Studio Fleet Overview" width="100%" />
</p>

<table>
  <tr>
    <td width="33%">
      <img src="./docs/assets/wizard-os.jpg" alt="5-Step Unattended Desktop Wizard" /><br />
      <sub><strong>5-Step Desktop Wizard</strong> — Windows 10/11, Ubuntu &amp; Fedora with TPM 2.0 &amp; live capacity impact</sub>
    </td>
    <td width="33%">
      <img src="./docs/assets/blueprints-editor.jpg" alt="Declarative Blueprints Studio" /><br />
      <sub><strong>Blueprints Studio</strong> — Visual builder &amp; declarative <code>&lt;/&gt; YAML</code> (<code>infinibay.io/v1alpha1</code>)</sub>
    </td>
    <td width="33%">
      <img src="./docs/assets/departments-firewall.jpg" alt="Departments & Zero-Trust Firewall" /><br />
      <sub><strong>Departments &amp; Firewall</strong> — Isolated subnets, web/IP blocking, WireGuard VPN &amp; Auto-Sleep</sub>
    </td>
  </tr>
</table>

**Important:** This repository is deployed as part of the containerized Docker Compose stack in [github.com/Infinibay/Infinibay](https://github.com/Infinibay/Infinibay).

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI Library:** React 19 + Harbor UI (`@infinibay/harbor`) — native **Daylight Studio**, **Midnight Slate**, and **Slate Mist** themes + white-label Theme Studio
- **State Management:** Redux Toolkit (`src/state/`) + Apollo Client 4 cache
- **API Client:** Apollo Client 4 (GraphQL)
- **Styling:** TailwindCSS 3 + Harbor semantic CSS tokens
- **Real-time:** Socket.io client for live fleet, install log, and health updates
- **Testing:** Vitest + React Testing Library (`48` test files, `296` passing tests)

## Installation

Infinibay Web is deployed automatically as part of the complete Infinibay stack via Docker Compose:

```bash
git clone https://github.com/Infinibay/Infinibay
cd Infinibay
./infinibay-init.sh --prod --gpu
```

See the [Infinibay repository](https://github.com/Infinibay/Infinibay) for full deployment documentation.

## Development

### Prerequisites
- Node.js 22+
- Backend API running (`http://localhost:4000`)

### Local Setup
```bash
npm install
cp .env.example .env.local
# Edit .env.local with backend URL

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`.

### Key Commands
- `npm run dev` — Start development server with hot reload
- `npm run build` — Build production bundle
- `npm run codegen` — Generate GraphQL hooks from operations (run after backend schema changes)
- `npm run test:run` — Run full Vitest suite once (`npx vitest run`)
- `npm run lint` — Check ESLint rules

### GraphQL Operations

GraphQL operations are defined in `.graphql` files and code-generated into typed hooks:

1. Define operations in `src/gql/queries/*.graphql` or `src/gql/mutations/*.graphql`
2. Run `npm run codegen` to generate TypeScript hooks
3. Import generated hooks from `@/gql/hooks`

```typescript
import { useGetVirtualMachinesQuery } from '@/gql/hooks';

const { data, loading } = useGetVirtualMachinesQuery();
```

## Project Structure

```
frontend/
├── src/
│   ├── app/              # Next.js App Router pages (/setup, /overview, /workspace, /desktops, ...)
│   ├── components/       # Harbor Studio interactive components & wizards
│   ├── config/           # Feature flags, firewall templates & service presets
│   ├── contexts/         # Theme, Help, HeaderAction & InfiniGPU connect providers
│   ├── gql/              # GraphQL operations & generated hooks
│   ├── hooks/            # Custom React, Apollo, permission & realtime hooks
│   ├── lib/              # Roles, permissions, Harbor theme system & adapters
│   ├── services/         # Socket.io & realtime Redux synchronization
│   ├── state/            # Redux Toolkit store & 16 domain slices
│   ├── utils/            # Formatting, firewall, script & display protocol helpers
│   └── __tests__/        # 48 Vitest unit & React Testing Library test suites
├── packages/harbor/      # @infinibay/harbor design system submodule
└── public/               # Static assets
```

## License

AGPL-3.0-or-later — see [LICENSE](./LICENSE).

## Links

- [Infinibay Website](https://www.infinibay.net)
- [Infinibay Platform (Docker Compose & Docs)](https://github.com/Infinibay/Infinibay)
- [Infinibay Backend](https://github.com/Infinibay/backend)
- [Infinibay Core](https://github.com/Infinibay/core)
- [Hyperion KVM VMM](https://github.com/Infinibay/hyperion)
- [Helios Shared vGPU](https://github.com/Infinibay/helios)
- [InfiniGPU & Infinibay Client](https://github.com/Infinibay/infinigpu)
- [Infinibay Agent (`InfiniService`)](https://github.com/Infinibay/agent)
