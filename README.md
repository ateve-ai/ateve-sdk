# Ateve SDKs

Official SDKs for the Ateve API.

| SDK                     | Directory                              | Registry      | Package               |
| ----------------------- | -------------------------------------- | ------------- | --------------------- |
| Java                    | [`packages/java/`](packages/java/)     | Maven Central | `ai.ateve:ateve-java` |
| JavaScript / TypeScript | [`packages/js/`](packages/js/)         | npm           | `ateve`               |
| Python                  | [`packages/python/`](packages/python/) | PyPI          | `ateve`               |

Each search call sends one HTTP request. Clients do not automatically retry or
fail over: a timeout can occur after a billable search has executed. Retry,
idempotency, circuit breaking and routing remain host-application concerns.

## Image and video search in test

Set `ATEVE_TEST_API_URL` to your test API origin and `ATEVE_TEST_API_KEY` to a
key for that environment. To check `POST /v1/images` and `POST /v1/videos`
against the shared OpenAPI contract, run:

```bash
pnpm --filter @ateve/contract media:check:test
```

For preview, set `ATEVE_PREVIEW_API_URL` and `ATEVE_PREVIEW_API_KEY`, then run
`pnpm --filter @ateve/contract media:check:preview`. Each check sends one request
per endpoint to its selected environment.

To inspect one response with curl:

```bash
curl --fail-with-body "${ATEVE_TEST_API_URL%/}/v1/images" \
  -H "Authorization: Bearer ${ATEVE_TEST_API_KEY}" \
  --json '{"query":"James Webb Space Telescope","max_results":1}'
```

Use `/v1/videos` for video search. Both endpoints accept a nonblank `query` of
up to 1,000 characters and an optional `max_results` from 1 to 10.

## Fetch API

`POST /v1/fetch` takes a page URL and returns its title and Markdown content.
See the SDK examples for [JavaScript](packages/js/README.md#fetch-api),
[Python](packages/python/README.md#fetch-api) and [Java](packages/java/README.md#fetch-api).

## Decisions API

`POST /v1/systemone` evaluates Choice, Score and Noul questions against shared
context. `GET /v1/models` lists the model IDs and aliases accepted in the `model` field.
The SDK exposes both operations through `client.decisions` in JavaScript
and Python and `client.decisions()` in Java. See the SDK examples for
[JavaScript](packages/js/README.md#decisions-api),
[Python](packages/python/README.md#decisions-api) and [Java](packages/java/README.md#decisions-api).

## Development

Requirements: Node.js 24+, the pnpm version pinned in `package.json`, Python
3.11+, uv, JDK 11+ and Maven 3.9+. JDK 17 is suitable for local development;
CI checks JDK 11/17 and Python 3.11/3.14 with Node 24. The pnpm version is
declared in `devEngines.packageManager`, supported by Turborepo 2.11+.

```bash
pnpm install --frozen-lockfile
pnpm bootstrap
pnpm check
```

Python dependencies are locked in the root `uv.lock`; uv workspace members
share the root `.venv`. JS and tooling share `pnpm-lock.yaml`. Each SDK supports its native workflow:
`pnpm --filter @ateve/js test`, `uv run --locked pytest` inside the Python package,
or `mvn test` inside the Java package.

Turborepo's experimental native Python support discovers `packages/python`
from the root `pyproject.toml`, without a Python `package.json`. Python's
graph identity is `ateve`; the JavaScript workspace uses `@ateve/js` and
`publishConfig.name: ateve` to preserve its public npm name. Java uses its
private task manifest because Turborepo does not yet discover Maven workspaces.
Use `pnpm exec turbo run test --filter=ateve` for Python, or
`pnpm --filter @ateve/js test` for JavaScript.

Python lint/tests use Turbo's detected Ruff/pytest tasks. The custom
`check` command, also reached through `typecheck`, preserves mypy's existing package scope, and `generate`
synchronizes only Python models. Python builds use the locked environment's
Hatchling with `--no-build-isolation`, so cached wheel/sdist outputs include
the build backend version recorded in `uv.lock`.

| Root command                        | Purpose                                                          |
| ----------------------------------- | ---------------------------------------------------------------- |
| `pnpm generate`                     | Generate and synchronize all three model sets                    |
| `pnpm generate:check`               | Read-only comparison of models and contract                      |
| `pnpm locks:check`                  | Verify uv workspace metadata matches its lockfile                |
| `pnpm versions:check`               | Check package/client/contract versions and release tags          |
| `pnpm version:bump`                 | Bump all SDK versions and add a changelog draft                  |
| `pnpm format` / `pnpm format:check` | Write / check formatting with oxfmt                              |
| `pnpm lint` / `pnpm typecheck`      | Contract, tooling and language checks                            |
| `pnpm test`                         | SDK regression and generator tests, always executed              |
| `pnpm build`                        | npm output, Python wheel/sdist, Java JAR                         |
| `pnpm check`                        | Formatting, version, generation, static checks, tests and builds |

Turborepo orchestrates native tools and caches generation/build outputs. It
does not manage Python/Maven dependencies or change how consumers install SDKs.
Root tasks include actual toolchain versions in cache keys. Tests, model
comparisons, publishing and signing are not cached.

Formatting runs once from the workspace root. `format` and `format:check` are
registered Turbo root tasks with caching disabled; `pnpm check` runs the read-only
formatting task before the other checks, including in PR and release CI.
Oxfmt formats supported files such as JS/TS, JSON, YAML and Markdown. Generated
models and their manifests are excluded to preserve the generator's exact output;
Python and Java source formatting remains outside oxfmt's scope.

JS lint runs oxlint over SDK sources, tests and build configuration, with correctness
rules enforced and warnings rejected. Typechecking remains a separate `tsc --noEmit`
task using TypeScript 7. The JS SDK enables `isolatedDeclarations` so tsdown uses
Oxc to generate ESM/CommonJS declarations without the classic TypeScript API.
Package checks compile consumers against both declaration entry points.
Python lint/typecheck run Ruff/mypy; Java runs Maven `validate`/`test-compile`.
Tooling lint checks Node script syntax. Run `pnpm exec tsc -b` from the root to
typecheck the JS SDK, contract scripts and generator without building SDK artifacts.

## Shared API models

[`packages/contract/`](packages/contract/) contains the OpenAPI 3.1 contract,
bindings and fixtures. Web search requests use `max_results` (1–100, default 10) and
`content`, with optional `highlights` (default false), nested `text` options,
and optional `favicon`. Snippets are always returned. Enable
`content.highlights` to receive concise, query-relevant excerpts in
`results[].highlights` (`string[]`). Both text formats use the nullable
`results[].text` field. Captured fixtures cover default responses, plain text,
Markdown and highlights, including highlights alongside Markdown text.

[`tools/codegen/`](tools/codegen/) generates TS interfaces, Python Pydantic
models and Java Builder/response classes. Generated files are committed:
edit the contract/templates, run `pnpm generate`, review the output and commit
it together. Client options, HTTP and error mapping stay handwritten.
Published SDKs include models and do not depend on the private workspace tools.
Tool scripts are TypeScript ESM, run directly by Node's native type stripping;
the tooling typecheck rejects syntax that requires transformation.

## Validation and release

Migration baseline: 12 JS tests, 16 Python tests, 32 Java tests and existing
JS/Python static checks passed before model replacement. Additional tests
cover generated-file lifecycle and model compatibility.

Run `pnpm check` to validate, test and build all SDKs. To verify the packages, run
`pnpm --filter @ateve/js pack` and check the build artifacts:

```bash
node tools/codegen/src/check-artifacts.ts
```

To run the live contract checks, set `ATEVE_API_KEY` in your local environment:

```bash
pnpm --filter @ateve/contract live:check
```

A successful run validates eleven requests and their raw responses against
the shared OpenAPI contract at `https://api.ateve.ai`.

- Web Search makes six requests to verify content defaults, snippets,
  highlights and plain-text and Markdown extraction.
- Image Search and Video Search each make one request to verify the echoed query and result limit.
- Fetch API makes one request and checks that the Markdown content is nonempty.
- The Decisions API check submits a mixed Choice, Score and Noul request and lists the available models.

Search and Fetch use billable production calls. Keys and response bodies are
not logged or saved by the check. The ordinary `pnpm check` remains offline
and tests live-check failure paths with an injected transport.

### Test environment contract checks

Set `ATEVE_TEST_API_URL` and `ATEVE_TEST_API_KEY` for your test environment.
This command runs the endpoint checks once per route.

```bash
pnpm --filter @ateve/contract content:check:test
```

To call the test environment from an SDK, set `ATEVE_BASE_URL` to your test
API origin and `ATEVE_API_KEY` to a test key.

All SDKs share a release version. Use the root command to update
SDK manifests, private workspace manifests, client constants, contract
`info.version`, Java's installation example and the local package version in
`uv.lock` together, then fill in the draft added to [CHANGELOG.md](CHANGELOG.md):

```bash
pnpm version:bump                 # 0.1.0 -> 0.1.1 (default patch)
pnpm version:bump --minor         # 0.1.0 -> 0.2.0
pnpm version:bump --major         # 0.1.0 -> 1.0.0
pnpm version:bump --1.2.3          # explicit higher version
pnpm version:bump --minor --alpha # 0.1.0 -> 0.2.0-alpha.1
pnpm version:bump --tag beta      # alias of --beta
pnpm version:bump --rc            # alias of --tag rc
pnpm version:bump --1.2.3-rc.2     # explicit prerelease and sequence
```

Examples start independently from `0.1.0`. On a prerelease, repeating its tag
increments the sequence (`0.2.0-beta.1` → `0.2.0-beta.2`); moving to a later tag
keeps the release base and starts at 1 (`alpha` → `beta` → `rc`). With no options,
a prerelease becomes its stable release (`0.2.0-rc.1` → `0.2.0`). An explicit
`--patch`, `--minor` or `--major` always increments that component and resets
lower components. A target must be greater than the current version; conflicting
options, version drift and duplicate changelog entries fail before any writes.
Dependency versions and lockfile resolutions are preserved. The command edits
files only; it does not commit, create Git tags or publish packages.

JS, Java and Git tags use `0.2.0-alpha.1`, `0.2.0-beta.1`, `0.2.0-rc.1`.
Python manifests, client constants and lock metadata use the equivalent
`0.2.0a1`, `0.2.0b1`, `0.2.0rc1`, following
[Python version normalization](https://packaging.python.org/en/latest/specifications/version-specifiers/).
`pnpm versions:check` validates this mapping and checks the selected release tag.
Run `pnpm check` before committing the version change and filled release notes.

## License

Apache-2.0. See [LICENSE](LICENSE).
