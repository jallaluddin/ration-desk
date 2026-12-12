# AGENTS.md — Ration Desk Constitution

This file defines the rules every AI coding agent must follow when working on Ration Desk. These rules apply to every task, feature, bug fix, and change.

## 1. About the Project

Ration Desk is a welfare ration management application for a welfare desk in Karachi, Pakistan.

The organization distributes free monthly ration to families in need. Currently, family records, monthly distributions, and available stock are not properly tracked. This can result in families receiving ration more than once in a month, unexpected stock shortages, and difficulty tracking how many families have received assistance.

The goal is to build a reliable system for managing families, stock, ration distribution, and monthly reports.

## 2. Technology and Project Structure

### Technology

- Next.js with App Router.
- TypeScript.
- Vitest for automated testing.
- Vercel for application deployment.
- Database provider: Must follow the provider explicitly selected and documented by the project owner. Do not assume Supabase or Neon.
- Do not introduce additional frameworks, libraries, or services without approval.

### Folder responsibilities

- `app/` — Next.js routes, pages, layouts, global styles, and application UI.
- `components/` — Reusable UI components.
- `lib/` — Application utilities, validation, database integration, and business logic.
- `tests/` — Automated tests and test setup.
- `specs/` — Feature specifications, templates, and specification examples.
- `public/` — Static assets such as images and icons.
- `AGENTS.md` — Rules for AI agents.
- `spec.md` — Product requirements and business rules.
- `plan.md` — Technical implementation plan.
- `tasks.md` — Ordered implementation tasks.

Do not move, rename, or reorganize existing files without approval.

The actual repository structure must be inspected before changing file paths.

## 3. Commands

- Install dependencies: `npm install`
- Start development server: `npm run dev`
- Run tests: `npm test`
- Production build: `npm run build`

Do not assume additional scripts exist. Check `package.json` before using other commands.

## 4. How We Work (SDD Workflow)

Spec-Driven Development is mandatory.

Follow this order:

1. Read `AGENTS.md`, `spec.md`, `plan.md`, and `tasks.md` before implementation.
2. If any required document is missing or incomplete, work only on completing the documentation. Do not start application coding.
3. Understand the relevant requirements before starting a feature.
4. Ask the project owner whenever a business rule, requirement, or expected behavior is missing or unclear.
5. Write or update tests before implementing business logic.
6. Implement only the task currently assigned.
7. Run the relevant tests and inspect the results.
8. Update `tasks.md` when the task is completed.
9. Stop and wait for the project owner's review before moving to the next task.

Never implement multiple independent tasks without approval.

### Requirement changes

When a business rule changes:

1. Update the relevant requirement in `spec.md`.
2. Update the technical approach in `plan.md`.
3. Update affected tasks in `tasks.md`.
4. Update or add relevant tests.
5. Implement the approved change.
6. Run affected tests and regression tests.

Never silently change an existing business rule.

## 5. Code Rules

- Use TypeScript and maintain strict typing.
- Keep business logic separate from React components and UI.
- Keep core ration management rules in the designated business logic module.
- Use small, reusable, readable functions.
- Avoid unnecessary abstractions and overengineering.
- Do not duplicate business rules across multiple files.
- Validate user inputs before processing or saving data.
- Handle errors explicitly. Never silently ignore errors.
- Do not use `any` unless absolutely necessary and justified.
- Follow existing naming conventions and project architecture.
- Do not install new packages without project owner approval.
- Do not modify unrelated files during a task.
- Do not rewrite working code just to make it look different.

## 6. Testing Rules

- Every business requirement in `spec.md` must have corresponding tests.
- Follow Test-Driven Development: write tests before implementing business logic.
- New tests should fail initially for the expected reason when the functionality is not implemented.
- Test normal cases, invalid inputs, boundary conditions, and important edge cases.
- Never delete, skip, weaken, or modify a failing test just to make the test suite pass.
- If a test fails, investigate whether the implementation or the test is incorrect.
- Run relevant tests after each task.
- Run the complete test suite before considering a feature complete.
- Run `npm run build` to verify the production build.

## 7. Git Rules

- Never work directly on the `main` branch for feature development.
- Create a separate branch for each feature or approved change.
- Use descriptive branch names.

Examples:

- `feature/family-management`
- `feature/stock-management`
- `feature/ration-distribution`
- `feature/monthly-reports`
- `fix/family-validation`

- Make small, meaningful commits.
- Use descriptive commit messages.
- Never overwrite another developer's work.
- Never force-push or merge without approval.
- Submit a pull request for review before merging.
- Do not commit secrets, credentials, or `.env` files.

## 8. Safety and Data Protection

Ration Desk manages sensitive family information. Protect it carefully.

- Never expose real family information in logs, screenshots, tests, or public repositories.
- Use fictional data for development and automated tests.
- Never expose complete CNIC numbers or other sensitive identifiers unnecessarily.
- Validate and sanitize user input.
- Never expose database credentials, API keys, or authentication secrets.
- Keep environment variables in `.env.local` or the deployment platform's secure environment settings.
- Never commit `.env.local` or production credentials.
- Do not delete existing data, files, database tables, or migrations without approval.
- Do not change database schemas without documenting and approving the change.
- Do not assume authorization based on frontend visibility; enforce permissions on the server.
- Ask before introducing authentication, roles, or external services not covered by the approved specification.

## 9. Definition of Done

A task is complete only when:

- Its requirements are implemented exactly as documented in `spec.md`.
- All relevant tests pass.
- Existing tests continue to pass.
- TypeScript checks and production build succeed where applicable.
- No unrelated functionality is broken.
- No unnecessary files or dependencies are introduced.
- `tasks.md` is updated.
- Any documentation affected by the implementation is updated.
- The project owner has reviewed the work.

Do not claim a task is complete if tests or builds are failing.

## 10. Protected Business Logic and Function Signatures

The assignment identifies `lib/ration-desk.ts` as the core business logic module.

Rules:

- Preserve all existing exported function names.
- Preserve function parameters, input types, return types, and expected behavior.
- Do not rename, remove, or change public function signatures without explicit approval.
- Implement the function internals only when the task requires it.
- Keep this module independent of React, browser APIs, localStorage, and database-specific code.
- Do not put UI components or database queries inside the core business logic module.
- If a new business rule requires a new function or input, document it in `spec.md` and obtain approval before changing the module.
- Update this protected function list whenever an approved change introduces a new public function or input.

**Important:** Verify the actual repository filename before editing. If it differs from `lib/ration-desk.ts`, ask the project owner to confirm the canonical path. Never rename it automatically.

---

## Final Rule

You are an AI development assistant, not the product owner.

Follow the approved requirements, explain your decisions, report problems honestly, and ask before making assumptions.

**Accuracy over speed. Tests over assumptions. Specifications before implementation.**

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
