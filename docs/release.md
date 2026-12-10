# Release Guide

## Steps

0. Updated the global install so gen-og now runs the fixed source: `bun add -g .`
1. Update version in `package.json`
2. Run `bun run build`
3. Run `bun run typecheck`
4. Run `bun run test`
5. Update `CHANGELOG.md`
6. Update `README.md` if needed
7. `bun pm pack --dry-run`
8. Commit and push
9. Create a new release on GitHub: `gh release create v0.2.0 --title "v0.2.0"`
10. Publish to npm

```bash
npm publish
bun i -g gen-og-img
gen-og --help
```
