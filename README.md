# FireShield Dispatch AI

> Emergency fire response dispatch platform for Western Cape, South Africa.
> Built by Leano Tech for FireShield SA (Leano Holdings subsidiary).
> **Core IP — not to be outsourced.**

## Architecture

```
NASA FIRMS (satellite) ──┐
SAWS (weather alerts)  ──┤──▶  alert-ingestor  ──(RabbitMQ)──▶  property-matcher
FPA (fire reports)     ──┘                                              │
                                                                   PostGIS + scorer
                                                                        │
                                                               dispatch-engine  ──▶ SMS/Push
                                                                        │
                        ops-dashboard  ◀────  fleet-telemetry  ◀── DJI FlightHub 2
                        (Next.js map)        (SSE stream)
```

## Services

| Service | Port | Purpose |
|---|---|---|
| `alert-ingestor` | 3001 | NASA FIRMS + SAWS polling; publishes FireAlerts to RabbitMQ |
| `property-matcher` | 3002 | Geofence query; scores matched properties; publishes to dispatch queue |
| `dispatch-engine` | 3003 | Crew selection; approach vector calculation; SMS + push notification |
| `fleet-telemetry` | 3004 | DJI FlightHub 2 integration; SSE stream for ops dashboard |
| `ops-dashboard` | 3005 | Next.js ops UI — map, alerts, fleet status |

## Quick Start

```bash
cp .env.example .env         # set NASA_FIRMS_API_KEY + Mapbox token
docker compose -f infra/docker/docker-compose.yml up postgres redis rabbitmq -d
npx prisma migrate dev
npx nx run-many --target=serve --parallel
# Open http://localhost:3005 for ops dashboard
```

## Stack

TypeScript · NestJS · NX monorepo · Prisma · PostgreSQL 16 + PostGIS · Redis · RabbitMQ · Next.js 14 + Tailwind · Docker / Kubernetes + Helm

## Pilot

Cape Peninsula South — Oct 2026. Target: fire-to-dispatch under 30 seconds.
<!-- BEGIN: nx-cloud -->
## Try the full Nx platform
🚀 If you haven't connected to Nx Cloud yet, [complete your setup here](https://cloud.nx.app/setup/connect-workspace/guide). Get faster builds with remote caching, distributed task execution, and self-healing CI. [See how your workspace can benefit](#nx-cloud).
<!-- END: nx-cloud -->
## Generate a library

```sh
npx nx g @nx/js:lib packages/pkg1 --publishable --importPath=@my-org/pkg1
```

## Run tasks

To build the library use:

```sh
npx nx build pkg1
```

To run any task with Nx use:

```sh
npx nx <target> <project-name>
```

These targets are either [inferred automatically](https://nx.dev/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Versioning and releasing

To version and release the library use

```
npx nx release
```

Pass `--dry-run` to see what would happen without actually releasing the library.

[Learn more about Nx release &raquo;](https://nx.dev/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Keep TypeScript project references up to date

Nx automatically updates TypeScript [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) in `tsconfig.json` files to ensure they remain accurate based on your project dependencies (`import` or `require` statements). This sync is automatically done when running tasks such as `build` or `typecheck`, which require updated references to function correctly.

To manually trigger the process to sync the project graph dependencies information to the TypeScript project references, run the following command:

```sh
npx nx sync
```

You can enforce that the TypeScript project references are always in the correct state when running in CI by adding a step to your CI job configuration that runs the following command:

```sh
npx nx sync:check
```

[Learn more about nx sync](https://nx.dev/reference/nx-commands#sync)

## Nx Cloud

Nx Cloud ensures a [fast and scalable CI](https://nx.dev/ci/intro/why-nx-cloud?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) pipeline. It includes features such as:

- [Remote caching](https://nx.dev/ci/features/remote-cache?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task distribution across multiple machines](https://nx.dev/ci/features/distribute-task-execution?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Automated e2e test splitting](https://nx.dev/ci/features/split-e2e-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task flakiness detection and rerunning](https://nx.dev/ci/features/flaky-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

### Set up CI (non-Github Actions CI)

**Note:** This is only required if your CI provider is not GitHub Actions.

Use the following command to configure a CI workflow for your workspace:

```sh
npx nx g ci-workflow
```

[Learn more about Nx on CI](https://nx.dev/ci/intro/ci-with-nx#ready-get-started-with-your-provider?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Install Nx Console

Nx Console is an editor extension that enriches your developer experience. It lets you run tasks, generate code, and improves code autocompletion in your IDE. It is available for VSCode and IntelliJ.

[Install Nx Console &raquo;](https://nx.dev/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Useful links

Learn more:

- [Learn more about this workspace setup](https://nx.dev/nx-api/js?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Learn about Nx on CI](https://nx.dev/ci/intro/ci-with-nx?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Releasing Packages with Nx release](https://nx.dev/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [What are Nx plugins?](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

And join the Nx community:

- [Discord](https://go.nx.dev/community)
- [Follow us on X](https://twitter.com/nxdevtools) or [LinkedIn](https://www.linkedin.com/company/nrwl)
- [Our Youtube channel](https://www.youtube.com/@nxdevtools)
- [Our blog](https://nx.dev/blog?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
