# Slop or Not

Drop a public GitHub repository link onto the farm or paste it into the checker. Known AI contributor handles and explicit AI co-author credits bring pigs to the trough. A check with zero matches grows flowers. The demo buttons replay either scene without contacting GitHub.

## Run

```sh
nix run github:ConnorBaker/slop-or-not
```

Open [localhost:3000](http://127.0.0.1:3000). If port 3000 is occupied, run
`PORT=3418 nix run github:ConnorBaker/slop-or-not` and open [localhost:3418](http://127.0.0.1:3418).
Set `HOST` to change the default loopback bind address.

## Develop

From a local checkout:

```sh
nix develop --command bun run dev
nix flake check
nix build
```

Outside Nix, run `bun run dev` or `bun test` with Bun installed. The app has no npm dependencies.

## How it checks

The Bun server checks GitHub’s paginated public contributor list and the latest 100 commits on the default branch. It matches known account handles and explicit `Co-authored-by` trailers using the rules in `github.js`. The requests use no credentials. GitHub applies unauthenticated request limits. Successful checks are reused for up to one minute. Commit credit is self-reported, and the result links to the commit containing it.

## License

The project is licensed under the [MIT License](LICENSE). The font and pig recordings retain their respective licenses below.

## Credits

Pig recordings by Jarred Gibb, released under CC0 and trimmed for this app.
Sources are [squeal](https://freesound.org/people/JarredGibb/sounds/233175/),
[grunt](https://freesound.org/people/JarredGibb/sounds/233169/), and
[snort](https://freesound.org/people/JarredGibb/sounds/233177/).

The title uses IM Fell English SC by Igino Marini under the [SIL Open Font License](public/fell-english-sc-OFL.txt).
