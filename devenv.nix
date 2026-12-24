{
  config,
  inputs,
  lib,
  pkgs,
  ...
}: {
  overlays = [inputs.js-toolchain-overlay.overlays.default];

  languages = {
    javascript = {
      enable = true;
      package = pkgs.node-bin.lts;
      pnpm = {
        enable = true;
        package = lib.defaultTo pkgs.pnpm-bin.latest (pkgs.pnpm-bin.fromProject ./.);
      };
      lsp.enable = false;
    };
    typescript = {
      enable = true;
      lsp.enable = false;
    };
  };

  packages = with pkgs; [
    oxfmt
    oxlint
  ];

  scripts.pnpm-up.exec = let
    major = lib.versions.major config.languages.javascript.pnpm.package.version;
    latestInMajor = pkgs.pnpm-bin.majors.${major};
  in ''
    pnpm pkg set packageManager=pnpm@${latestInMajor.version}
    # The wrapper's pm-on-fail=ignore skips recording the pin in pnpm-lock.yaml; running the pinned version avoids pnpm downloading itself
    ${lib.getExe latestInMajor} install --lockfile-only --pm-on-fail=download
  '';

  files = let
    mcpServers.devenv = {
      command = "devenv";
      args = ["mcp"];
    };
  in {
    ".mcp.json".json = {inherit mcpServers;};
    ".agents/plugins/devenv/plugin.json".json.name = "devenv";
    ".agents/plugins/devenv/mcp_config.json".json = {inherit mcpServers;};
  };

  enterTest = ''
    node --version
    pnpm --version
    tsc --version
    oxlint --version
    oxfmt --version
  '';
}
