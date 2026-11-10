# Preresponse

At the end of every response, write down the agent model name.
"agent-model-name"
like "gpt-4" or "gpt-5.6-luna"
The agent model name should reflect the specific version of the AI model being used to generate responses.
If model name is not available, use "unavailable model" instead.

# Restaurant project guidelines

These instructions apply to the entire repository. The project is a small, single-developer university project, so prefer clear, maintainable, reproducible solutions over unnecessary complexity.

## Project context

- The application is a restaurant reservation system built with the MEAN stack:
  - Angular and SCSS frontend in `client/`
  - Node.js and Express backend in `server/`
  - MongoDB with Mongoose for persistent storage
- Users can browse restaurants, view menus, and create or cancel reservations based on opening hours and capacity.
- Authentication and session handling use JWTs, with refresh-token support where the existing implementation requires it.
- The backend is responsible for authoritative validation, authorization, persistence, and business rules. The frontend may perform early validation to improve UX and reduce invalid requests, but must never replace server-side validation.
- The project is an evolving restaurant reservation system with guest,
  authenticated-user, restaurant-operator, and higher-level administrator
  experiences.
- Users can browse restaurants and dishes, inspect restaurant details, create
  or cancel reservations based on opening hours and capacity, manage their
  profile and preferences, and retrieve their reservations.
- Operator and administrator surfaces manage reservations, restaurant
  settings, capacity, opening hours, dishes, and administrator access.
- The project requirements and the implementation approach may change during
  development. Do not treat a technology, deployment platform, or tool named
  in an earlier document as permanent without checking the current
  `PROJEKTKOVETELMENY.md` and repository state.
- Keep user-interface responsibilities, server-side responsibilities, and
  persistent-data responsibilities separate according to the current
  repository structure.
- The server-side boundary remains authoritative for validation,
  authorization, persistence, and business rules. Client-side validation may
  improve UX but must not replace server-side validation.

## Scope and workspace boundaries

- Work only inside the project root and its descendants.
- Do not create, modify, delete, or inspect files outside the project root unless the user explicitly authorizes it.
- Preserve the existing repository structure, behavior, and naming conventions
  unless the current project requirements explicitly call for a change.
- Do not preserve an old technology decision merely because it appears in
  historical documentation.
- Keep generated artifacts, temporary files, and documentation inside the project.
- Do not create a second project-wide instruction file. Keep this file as the single workspace-wide Copilot instruction file.
- Avoid changing `README.md` for ordinary implementation details. Update it when a change affects setup, reproducibility, required configuration, or documented behavior.

## Language and naming

- Use English for variable names, functions, methods, classes, interfaces, properties, routes, comments, JSDoc, log messages, and other code-related text.
- Use Hungarian for application-facing text and dedicated project documentation files, including Markdown files under `docs/`.
- Keep API field names, model properties, and route names consistent with the existing code.
- Use clear, meaningful, consistent English names that describe the element's role.
- Console and server log output may be in English.

## Architecture and implementation

- Keep client-facing pages, reusable UI elements, forms, and presentation
  styles separate from server-side routes, services, persistence models, and
  business rules.
- Follow the framework and project patterns already present in the part of the
  repository being changed; do not introduce a new architectural style
  without a concrete requirement.
- Prefer small, cohesive components and services with single responsibilities and minimal coupling.
- Reuse existing helpers, services, types, validators, and design tokens before adding new abstractions.
- Extract shared UI elements and repeated business logic instead of duplicating them.
- Preserve the existing Angular standalone-component architecture and lazy-loaded feature routes where applicable.
- Keep state transformations predictable. Use Angular signals for local state and `computed()` for derived state.
- Do not introduce broad refactors, unrelated renames, formatting-only rewrites, or speculative abstractions.
- Make the smallest complete change that addresses the request.

## Current frontend conventions

The following conventions apply when working in the current Angular frontend.
They are repository conventions, not a commitment that future project
requirements must use Angular.

- Use strict TypeScript settings and prefer type inference when the type is obvious.
- Avoid `any`; use a precise type or `unknown` with appropriate narrowing.
- Use standalone components; do not add `standalone: true` to Angular decorators because it is the default in the current Angular version.
- Prefer `inject()` over constructor injection.
- Use `ChangeDetectionStrategy.OnPush` for components unless there is a documented reason not to.
- Prefer reactive forms over template-driven forms.
- Use native control flow (`@if`, `@for`, `@switch`) instead of the legacy structural directives.
- Use property/class/style bindings instead of `ngClass` and `ngStyle`.
- Keep templates simple and do not place substantial business logic in them.
- Use `NgOptimizedImage` for static images where applicable; it is not suitable for inline base64 images.
- Use Angular Material when it provides a suitable accessible control, and customize it through the existing global design tokens.
- Keep global styles and reusable visual tokens in `client/src/styles.scss`; keep component-specific styles with the component.
- Preserve the existing green visual language, spacing, focus states, and accessibility behavior unless the task explicitly changes the design.

## Accessibility

- New and changed UI must meet WCAG AA expectations, including keyboard access, visible focus, sufficient color contrast, meaningful labels, and appropriate ARIA attributes.
- Prefer native semantic HTML and accessible Angular Material components over custom controls.
- Keep interactive elements understandable to screen-reader and keyboard users.

## Backend, validation, and security

- Treat all client input as untrusted. Validate and normalize data at the backend boundary before persistence or business processing.
- Keep frontend validation aligned with backend validation, but keep the backend authoritative.
- Enforce authentication and authorization through the existing JWT, middleware, and role-based patterns.
- Add security checks only when they are necessary for the requested behavior, an architectural boundary, or a documented project requirement.
- Do not add broad catches, silent fallbacks, success-shaped error responses, or invalid-input defaults. Surface errors through the repository's existing response and logging patterns.
- Never commit real credentials, JWT secrets, refresh-token peppers, database passwords, uploaded secrets, or other sensitive values.
- Use `.env.example` files for configuration examples and keep actual environment files out of version control.
- Preserve secure cookie, CORS, rate-limiting, upload, and proxy behavior when changing related backend code.

## Documentation and project requirements

The project must remain suitable for the requirements documented in [PROJEKTKOVETELMENY.md](../PROJEKTKOVETELMENY.md):

- Changes to services, interfaces, configuration, persistent data, health
  checks, startup order, or deployment behavior must update the related
  documentation and configuration.
- Keep the repository organized and document important architecture and technology decisions.
- Add or update automated checks for meaningful user flows, including at least one failure or recovery path where relevant.
- Keep CI, artifact handling, security checks, SBOM generation, and secret handling reproducible and free of real secrets.
- Preserve evidence for the capabilities required by the current project
  requirements, including deployment, environment separation, versioning,
  rollback, observability, reliability, and recovery when applicable.
- Document AI-assisted work briefly in Hungarian project documentation when it contributes to the submitted solution.
- Do not claim that a requirement is fulfilled without verifiable repository or execution evidence.

### Required use of the course material

- The lesson material in [`docs/devops/`](../docs/devops/) is required
  reference material for DevOps work. It must be used and followed during the
  solution, not merely listed as background reading.
- Before implementing a DevOps-related change, identify the relevant weekly
  folder (`w01_demo-repo` through `w09_demo-repo`) and apply the lesson's
  terminology, workflow, security practices, and evidence expectations.
- Prefer the machine-readable lesson extract in the relevant weekly folder,
  such as [`w06_demo-repo/06-kubernetes-alapok.md`](../docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
  for precise references; use the PDF in that same folder as the original
  source.
- Record the connection between each substantive TODO item and its lesson in
  [`TODO.md`](../TODO.md), and document deliberate deviations or technology
  substitutions with their justification.
- Do not assume that a named tool from the lesson material is mandatory.
  Select and document the solution that satisfies the current project
  requirement, and explain any deliberate technology substitution.

### Course-material isolation

- The files under `docs/devops/wxx_demo-repo/` (where `xx` is the week number) are course notes and guided laboratory
  workspaces, not application source code or additional project features.
- Do not import, copy unchanged, or execute the weekly laboratory projects as
  part of the restaurant application's runtime, Angular build, Node.js build,
  Docker image, CI workflow, or deployment. Their presence must not alter
  application behavior.
- Do not mark a weekly `FELADAT.md` or laboratory README as a completed
  restaurant project requirement. Implement the applicable project work in
  the repository's own application, CI, and deployment locations and record
  the result in `TODO.md`.
- Read the Markdown lesson first and consult the matching PDF when needed.
  Adapt concepts and techniques to the restaurant system instead of treating
  the demonstration code or its tools as mandatory.
- Only modify files in the weekly folders when the user explicitly requests a
  course-material or documentation change.

## Required workflow

1. For a non-trivial task, inspect the relevant files, configuration, documentation, and usage sites before editing.
2. Identify the affected surfaces, existing conventions, and any behavior that must remain unchanged.
3. State a concise implementation approach before making a substantial change.
4. Prefer the smallest complete and low-risk implementation.
5. Explicitly consider validation, error handling, security, accessibility, documentation, and deployment impact.
6. Run the smallest relevant existing validation after editing. Escalate to broader checks only when the targeted result requires it.
7. Report verified facts separately from assumptions and mention any validation that could not be run.

## Testing and verification

- Use the existing package scripts and project tooling; do not add tooling unless the task requires it.
- For frontend changes, use the relevant Angular build or test command when dependencies are available.
- For backend changes, use the relevant syntax checks, tests, or health checks available in the repository.
- For Docker or configuration changes, validate the Compose configuration and, when practical, verify service health.
- Do not skip required verification merely because a build is inconvenient. If a check is blocked by missing dependencies or environment limitations, report the exact blocker.
- Do not make unrelated fixes discovered during validation.

## Communication

- Keep explanations concise and focused on the requested change.
- Do not invent project facts. Distinguish verified facts, assumptions, and unresolved uncertainties.
- When multiple reasonable approaches materially affect behavior, explain the trade-off and ask for clarification before choosing.
- Use Markdown links when referring to repository files or directories.
