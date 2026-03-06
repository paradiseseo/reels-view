{ pkgs, ... }: {
  channel = "unstable";

  packages = [
    pkgs.nodejs_22
  ];

  idx.previews = {
    enable = true;
    previews = {
      web = {
        command = [
          "npm"
          "run"
          "dev"
          "--"
          "--host"
          "0.0.0.0"
          "--port"
          "$PORT"
        ];
        manager = "web";
      };
    };
  };
}