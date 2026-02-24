# Contributing to Citizai

Thank you for your interest in contributing to Citizai! This guide will help you get started.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Install dependencies: `npm install`
4. Copy `.env.example` to `.env` and fill in your values
5. Push the database schema: `npm run db:push`
6. Start the development server: `npm run dev`

## Development Guidelines

### Code Style

- Use TypeScript for all new code
- Follow existing patterns in the codebase
- Use Tailwind CSS for styling
- Use Shadcn/UI components from `@/components/ui`

### Project Structure

- `client/src/pages/` - Page components
- `client/src/components/` - Reusable components
- `server/routes.ts` - API endpoints
- `server/storage.ts` - Database operations
- `shared/schema.ts` - Data models and types

### Making Changes

1. Create a feature branch from `main`
2. Make your changes with clear, descriptive commits
3. Test your changes locally
4. Submit a pull request with a description of your changes

### Adding New Features

- Schema changes go in `shared/schema.ts`
- Storage operations go in `server/storage.ts` (update both `DatabaseStorage` and `MemStorage`)
- API routes go in `server/routes.ts`
- Frontend pages go in `client/src/pages/`

### Reporting Issues

- Use GitHub Issues to report bugs or request features
- Include steps to reproduce for bugs
- Include screenshots for UI issues

## Code of Conduct

Be respectful and constructive in all interactions. We welcome contributors of all backgrounds and experience levels.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
