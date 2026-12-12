# create-tinynext

Creates a [tinynext](https://tinynext.dev) site. Write Next.js, ship zero JavaScript by default — hydrates with Preact when needed.

```bash
npm create tinynext
```

<sub>Needs Node 24+.</sub>

The command asks for the folder, whether to use Tailwind CSS, and whether the site is for Cloudflare Workers. This asks nothing:

```bash
npm create tinynext my-site -- --workers
```

`--no-workers` is static files for any host, which is also what it makes when it can't ask. Tailwind is in unless you pass `--no-tailwind`. `--no-install` leaves out installing the packages.

## From Next.js

Run it in a Next.js site's folder, or name that folder, to convert the site in place. Sites on OpenNext's Cloudflare adapter or on vinext work too:

```bash
cd my-next-site
npm create tinynext
```

It lists what it couldn't convert. Commit first, so you can undo it with git.

## License

[MIT](LICENSE)
