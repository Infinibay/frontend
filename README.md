# Infinibay Web (`@infinibay/frontend`)

Web interface for [Infinibay](https://github.com/infinibay/infinibay), a self-hosted virtual desktop (VDI) platform designed for simplicity.

## Overview

This repository contains the web UI for Infinibay, built with Next.js and React. It provides an intuitive interface for managing virtual machines, departments, user access, and system configuration.

**Important:** This is a component of the Infinibay system and is not intended to be installed standalone. The frontend runs as part of a containerized infrastructure orchestrated by Docker Compose.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI Library:** React 19 + Harbor UI (`@infinibay/harbor`)
- **State Management:** Redux Toolkit + Apollo Client cache
- **API Client:** Apollo Client 4 (GraphQL)
- **Styling:** TailwindCSS 3
- **Real-time:** Socket.io client for WebSocket events
- **Code Generation:** GraphQL Code Generator

## Installation

Infinibay Web is deployed automatically as part of the complete Infinibay stack via Docker Compose:

```bash
git clone https://github.com/infinibay/infinibay
cd infinibay
./infinibay-init.sh
```

See the [Infinibay repository](https://github.com/infinibay/infinibay) for full deployment documentation.

## Development

For developers contributing to the frontend:

### Prerequisites
- Node.js 18+
- Backend API running (http://localhost:4000)

### Local Setup
```bash
npm install
cp .env.example .env.local
# Edit .env.local with backend URL

# Start development server
npm run dev
```

The app will be available at http://localhost:3000

### Key Commands
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build production bundle
- `npm run codegen` - Generate GraphQL hooks from operations (run after backend schema changes)
- `npm test` - Run test suite
- `npm run lint` - Check code style

### GraphQL Operations

GraphQL operations are defined in `.graphql` files and code-generated into typed hooks:

1. Define operations in `src/gql/queries/*.graphql` or `src/gql/mutations/*.graphql`
2. Run `npm run codegen` to generate TypeScript hooks
3. Import generated hooks from `@/gql/hooks`

**Example:**
```typescript
import { useGetVirtualMachinesQuery } from '@/gql/hooks';

const { data, loading } = useGetVirtualMachinesQuery();
```

See the [Infinibay documentation](https://github.com/infinibay/infinibay/tree/main/docs) for platform architecture and deployment details.

## Project Structure

```
frontend/
├── src/
│   ├── app/              # Next.js app router pages
│   ├── components/       # React components
│   ├── gql/              # GraphQL operations & generated hooks
│   ├── hooks/            # Custom React hooks
│   ├── redux/            # Redux store & slices
│   └── utils/            # Utility functions
├── public/               # Static assets
└── tailwind.config.js    # TailwindCSS configuration
```

## Features

- **VM Management:** Create, configure, and control virtual machines
- **Department Organization:** Multi-tenancy with department-based access control
- **User Management:** Role-based permissions (admin, user)
- **Firewall Configuration:** Service presets and custom rules
- **Real-time Updates:** WebSocket integration for live VM status
- **Template System:** Pre-configured OS templates for quick deployment

## License

AGPL-3.0-or-later — see [LICENSE](./LICENSE).

## Links

- [Infinibay Website](https://infinibay.net)
- [Infinibay Repository](https://github.com/infinibay/infinibay)
- [Infinibay Core Repository](https://github.com/infinibay/core)
- [Infinibay Backend Repository](https://github.com/infinibay/backend)
- [InfiniGPU & Infinibay Client Repository](https://github.com/infinibay/infinigpu)
- [Infinibay Agent Repository](https://github.com/infinibay/agent)
