# Releasing and deploying

The three repositories share one process. Each has a `CI` workflow that runs lint, typecheck, tests, the build and the package checks on every pull request and push to `main`, and a `Release` workflow that publishes to npm when a version tag is pushed. This repository also has a `Storybook` workflow that deploys the static Storybook to Netlify.

## One-time setup

### npm

1. Create the free npm organization `ui5-vue` on [npmjs.com](https://www.npmjs.com/org/create), so you own the `@ui5-vue` scope.
2. The first publish of each package has to happen once from your machine (trusted publishing can only be configured for a package that exists):

   ```sh
   npm login
   pnpm install --frozen-lockfile && pnpm build && pnpm check:package
   pnpm publish --access public
   ```

   Use `pnpm publish`, not `npm publish`: only pnpm replaces the `catalog:` dependency versions with real ones. npm asks for your one-time password when 2FA is on; pnpm passes it through (`--otp <code>` also works).

   Publish in this order: `@ui5-vue/core`, `@ui5-vue/odata`, `@ui5-vue/components`.

3. On npmjs.com, open each package > Settings > Trusted publishing, add GitHub Actions with owner `etiiiR`, the repository (for example `ui5-vue-core`), workflow `release.yml` and environment `npm`.
4. In each GitHub repository, add the variable `NPM_PUBLISH` = `true` (Settings > Secrets and variables > Actions > Variables). Until it is set, the `Release` workflow does nothing.

If you prefer a token over trusted publishing, add a granular npm access token as the `NPM_TOKEN` secret instead of step 3.

### Netlify (Storybook)

1. On [Netlify](https://app.netlify.com), create a site with "Deploy manually" (do not connect it to Git: GitHub Actions builds and uploads it) and note its Site ID (Site configuration > General).
2. Create a personal access token (User settings > Applications > Personal access tokens).
3. In this repository add two secrets: `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`.

Pushes to `main` then deploy to production, and pull requests get a preview URL in the workflow summary. Without the secrets the workflow still builds Storybook and keeps it as an artifact.

The online Storybook has no OData backend. Stories with `parameters.sapBackend: 'cap'` show a notice there instead of the example; locally `pnpm storybook` starts the CAP service as before.

## Releasing a version

1. Bump `version` in `package.json` (and the peer ranges in the dependent packages if the minor version changes), merge to `main`.
2. Tag and push: `git tag v0.1.1 && git push origin v0.1.1`.
3. The `Release` workflow checks that the tag matches `package.json`, reruns all checks, publishes with provenance and creates the GitHub release.

Release `core` before `odata`, and `odata` before `components`.
