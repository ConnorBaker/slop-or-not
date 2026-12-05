{
  description = "Slop or Not, a GitHub repository checker";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-parts = {
      url = "github:hercules-ci/flake-parts";
      inputs.nixpkgs-lib.follows = "nixpkgs";
    };
  };

  outputs =
    inputs@{ flake-parts, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [
        "aarch64-darwin"
        "aarch64-linux"
        "x86_64-linux"
      ];
      perSystem =
        { pkgs, config, ... }:
        {
          packages.default = pkgs.runCommand "slop-or-not" { nativeBuildInputs = [ pkgs.makeWrapper ]; } ''
            mkdir -p "$out/share/slop-or-not" "$out/bin"
            cp ${./server.js} "$out/share/slop-or-not/server.js"
            cp ${./github.js} "$out/share/slop-or-not/github.js"
            cp -R ${./public} "$out/share/slop-or-not/public"
            makeWrapper ${pkgs.bun}/bin/bun "$out/bin/slop-or-not" \
              --add-flags "run $out/share/slop-or-not/server.js"
          '';
          checks.checker = pkgs.runCommand "slop-or-not-checker" { nativeBuildInputs = [ pkgs.bun ]; } ''
            cp ${./github.js} github.js
            cp ${./github.test.js} github.test.js
            bun test
            touch "$out"
          '';
          apps.default.program = "${config.packages.default}/bin/slop-or-not";
          devShells.default = pkgs.mkShell { packages = [ pkgs.bun ]; };
        };
    };
}
