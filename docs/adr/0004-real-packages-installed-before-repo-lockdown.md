# Tier 4 uses real distro packages, installed before the Dojo locks its repositories

Tier 4 Challenges ask about real packages (`openssh-server`, `bash`, `rpm`, `setup`) instead of the fictional Dojo packages. The Dojo setup installs them from the distro repositories in its first transaction, together with the build tools, and only then switches dnf to the Dojo repository. The Dojo is therefore no longer purely fictional: its first transaction and package list depend on what the distros ship that day.

## Considered Options

- **Dojo packages only**: fully reproducible, but never teaches facts the player will meet on a real system.
- **Real packages from the base image only**: no extra install, but the minimal images lack the interesting ones (e.g. `openssh-server`).

## Consequences

- Only facts that hold on both distros count, and answers never contain version numbers. Package names that differ between the distros (Fedora's `coreutils` vs AlmaLinux's `coreutils-single`) are avoided.
- Distro updates can break these Challenges without any change in this repo; the Drift alarm exists to catch that.
- Tier 4 has a 7s minimum timer, because unfamiliar real-package prompts take longer to read than Dojo ones.
