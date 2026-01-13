# Emilly Achadinhos - Marmita Elétrica Landing Page

## Overview

This is a premium e-commerce landing page for selling an electric lunchbox (Marmita Elétrica) product. The application features a modern, Apple-inspired design with Instagram-style gradients and dynamic lighting effects. Built as a full-stack TypeScript application, it combines a React frontend with an Express backend, integrated with Stripe for payment processing and PostgreSQL for data persistence.

The product showcase emphasizes a tech-forward aesthetic with smooth animations, particle effects, and a mobile-first responsive design. The checkout flow supports both credit card and PIX payment methods through Stripe's payment infrastructure.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool and development server, providing fast HMR and optimized production builds
- **Wouter** for lightweight client-side routing (landing, checkout, payment pages)
- **TanStack Query** for server state management and API data fetching

**UI Components & Styling**
- **shadcn/ui** component library built on Radix UI primitives (configured in `components.json`)
- **Tailwind CSS** for utility-first styling with custom design tokens
- **Framer Motion** for declarative animations and page transitions
- **Custom design system** following guidelines in `design_guidelines.md` - premium tech aesthetic with gradient effects, glowing elements, and particle backgrounds

**Form Handling**
- **React Hook Form** with **Zod** for schema validation via `@hookform/resolvers`
- Integrated with shadcn/ui form components for consistent UI patterns

**Key Design Patterns**
- Component-based architecture with separation between page components (`client/src/pages/`) and reusable UI components (`client/src/components/`)
- Landing page split into modular sections (Hero, Features, Specifications, Benefits, CTA, Footer)
- Custom hooks for responsive behavior (`use-mobile.tsx`) and toast notifications (`use-toast.ts`)

### Backend Architecture

**Server Framework**
- **Express.js** with TypeScript for the REST API
- **Dual-mode operation**: Development mode (`index-dev.ts`) with Vite middleware for HMR, Production mode (`index-prod.ts`) serving static assets
- Custom logging middleware tracking API response times and request details

**API Routes** (`server/routes.ts`)
- `GET /api/stripe/config` - Returns Stripe publishable key
- `POST /api/checkout/create-session` - Creates Stripe checkout session for product purchase
- Supports both PIX and credit card payment methods with different pricing tiers (PIX: R$39.87, Card: R$48.24)

**Data Layer**
- **Drizzle ORM** for type-safe database operations with PostgreSQL dialect
- Database connection in `server/db.ts` using @neondatabase/serverless
- Schema definition in `shared/schema.ts` includes:
  - `users` table (id, username, password)
  - `orders` table (customer info, address, payment details, Stripe session tracking)
  - `customers` table (nome, telefone, paymentId, paymentStatus, amount, webhookSent) - for cart recovery tracking
- Database migrations managed via `drizzle-kit` with config in `drizzle.config.ts`

**Cart Recovery Webhook System**
- When customer initiates PIX payment, their data (nome, telefone) is saved to `customers` table
- A 10-minute timer is scheduled to send recovery webhook if payment not completed
- If payment is confirmed within 10 minutes, webhook is cancelled
- Webhook sends personalized message to n8n: https://caralho-n8n.cjrr1u.easypanel.host/webhook/emilly
- Payload includes: nome, telefone (formatted as 55XXXXXXXXXXX), mensagem, paymentId, valor, status

**In-Memory Fallback**
- `MemStorage` class provides in-memory data storage as fallback/development option
- Implements `IStorage` interface for user CRUD operations

### Payment Processing

**PIX via 3X Pay** (`server/3xpayClient.ts`)
- 3X Pay API integration for PIX payments (https://gateway.3xpay.co)
- Authentication via api_key and api_secret headers
- Credentials stored securely: THREEXPAY_API_KEY, THREEXPAY_API_SECRET (secrets)
- Creates cash-in transactions and returns PIX copia e cola code (payment_code)
- Webhook-based payment confirmation (no polling needed)
- Webhook endpoint: `/api/webhooks/3xpay`
- Status values: PENDING, PAID

**Card Payment Flow (Cart Recovery)**
- Card payments are simulated as declined to trigger cart recovery
- Recovery offers special PIX discounts:
  - Without order bump: R$29.87 (special discount)
  - With order bump: 50% OFF on total (R$34.49)
- Meta Pixel Purchase event fires when 3X Pay confirms payment via webhook (status=PAID), not when copying PIX code
- Meta Conversions API (server-side) also sends Purchase event directly to Meta when payment is confirmed, ensuring reliable tracking even with ad blockers

**Payment Flow**
1. User enters shipping address on checkout page
2. Selects payment method (PIX or Card)
3. For PIX: Creates 3X Pay transaction, displays copia e cola code
4. For Card: Shows "declined" message with special PIX recovery offer
5. 3X Pay sends webhook when PIX payment is confirmed
6. Meta Pixel Purchase event fires when webhook confirms payment
7. Redirects to thank you page with order summary

### Database Schema

**Orders Table** - Stores customer purchases
- Customer contact: email, phone
- Shipping address: CEP (postal code), state, city, neighborhood, street, number, complement
- Payment tracking: method type, status, amount, Stripe session ID, payment intent ID
- Timestamp: creation date

**Users Table** - Authentication (prepared but not actively used in checkout flow)
- Basic username/password authentication structure
- UUID primary keys

### External Dependencies

**Third-Party Services**
- **Stripe** - Payment processing (both development and production environments)
- **Replit Connectors** - Secure credential management for Stripe API keys via environment variables
- **Neon Database** - PostgreSQL hosting (via `@neondatabase/serverless` driver)

**Key NPM Packages**
- **UI/Animation**: `framer-motion`, `embla-carousel-react`, `lucide-react`, `react-icons`
- **Forms**: `react-hook-form`, `@hookform/resolvers`, `zod`, `drizzle-zod`
- **Database**: `drizzle-orm`, `@neondatabase/serverless`, `connect-pg-simple`
- **Utilities**: `date-fns`, `clsx`, `tailwind-merge`, `class-variance-authority`

**Development Tools**
- **TSX** for running TypeScript in Node.js during development
- **ESBuild** for production server bundling
- **Replit-specific plugins**: Runtime error overlay, cartographer, dev banner (development only)

**Asset Management**
- Static product images stored in `attached_assets/` directory
- Custom Vite alias `@assets` for importing images in components
- Google Fonts CDN for typography (Inter, Space Grotesk, DM Sans, Fira Code, Geist Mono)