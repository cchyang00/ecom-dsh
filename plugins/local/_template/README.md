# Local Native DSH Plugin Template

Scaffold a new plugin from this template:

```bash
./scripts/plugins.sh new my-ecom-tool
```

Then edit `plugins/local/my-ecom-tool/src/index.js`, install it into the `web` profile, and verify:

```bash
./scripts/plugins.sh install ./plugins/local/my-ecom-tool
./scripts/plugins.sh dump | grep my-ecom-tool
```

Tips:
- Register resources with `ctx.effect()` so unloading/HMR cleans them up cleanly.
- Keep secrets in `.env` and resolve them through DSH's credentials seam rather than hardcoding them.
