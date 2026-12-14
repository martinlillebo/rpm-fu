import type { Example } from "./types.ts";

// One Example per Technique used by a Challenge (enforced by the content check).
// Shown when the player opens a card in the Review scroll.
export const EXAMPLES: Example[] = [
  // Package contents
  { technique: "rpm -qf", captures: ["ex-qf-many", "ex-qif", "ex-qf-unowned"], note: "One owner per path, or 'not owned by any package'. -i shows the full Header." },
  { technique: "rpm -ql", captures: ["ex-qlv"], note: "-v adds ls -l style detail: mode, owner, size, mtime." },
  { technique: "rpm -qc", captures: ["ex-qcv"], note: "Only %config files. -v shows their recorded mode and size." },
  { technique: "rpm -qlp", captures: ["ex-qlpv-dark"], note: "Inspect a package file's contents without installing it." },
  { technique: "rpm -qp", captures: ["qlp-dark", "ql-dark-file-no-p"], note: "With and without -p: rpm falls back to the file when no installed package matches." },

  // Header
  { technique: "rpm -q", captures: ["ex-q-many"], note: "One line per package: name-version-release.arch, or 'not installed'." },
  { technique: "rpm -qi", captures: ["qi-katana"], note: "The full Header. Field alignment differs between rpm versions." },
  { technique: "rpm -qip", captures: ["qip-dark"], note: "The Header of a .rpm file: 'Install Date: (not installed)'." },
  { technique: "rpm -q --qf", captures: ["ex-qf-format", "installtime-dojo"], note: "Any Header tag, any layout. rpm --querytags lists all tags." },
  { technique: "rpm -qa --last", captures: ["ex-qa-last-head"], note: "Every installed package, newest install first." },
  { technique: "rpm -q --last", captures: ["ex-q-last-dojo"], note: "Install time per package, newest first. smoke-bomb: 03:00!" },

  // Changelog
  { technique: "rpm -q --changelog", captures: ["changelog-katana", "changelog-smoke-bomb"], note: "Newest entry first: date, packager, version-release, changes." },
  { technique: "rpm -qp --changelog", captures: ["changelog-dark-p"], note: "Read a .rpm file's Changelog before you install it." },

  // Dependencies
  { technique: "rpm -q --requires", captures: ["requires-katana"], note: "Includes automatic deps: /bin/sh for scriptlets, rpmlib() features." },
  { technique: "rpm -qR", captures: ["qR-katana"], note: "Identical to --requires." },
  { technique: "rpm -q --provides", captures: ["provides-katana"], note: "Every package provides its own name, plus extras like 'blade'." },
  { technique: "rpm -q --whatrequires", captures: ["whatrequires-katana", "whatrequires-shuriken"], note: "Direct dependents only, matched by capability name." },
  { technique: "rpm -q --whatprovides", captures: ["ex-whatprovides-many"], note: "Capabilities and file paths both resolve to a package." },
  { technique: "rpm -q --recommends", captures: ["ex-weak-katana"], note: "Weak dependencies: Recommends, Suggests, Supplements, Enhances." },
  { technique: "rpm -q --whatsupplements", captures: ["whatsupplements-katana", "ex-weak-ninja-polish"], note: "Reverse weak deps: ninja-polish says 'Supplements: katana'." },
  { technique: "rpm -q --whatrecommends", captures: ["whatrecommends-whetstone"], note: "The reverse of --recommends: who recommends whetstone?" },
  { technique: "dnf repoquery --whatsupplements", captures: ["repoquery-whatsupplements-katana", "repoquery-whatrecommends-whetstone"], note: "The same reverse weak deps, asked of the repositories." },
  { technique: "rpm -qp --conflicts", captures: ["conflicts-dark-p", "conflicts-katana"], note: "Packages that refuse to be installed alongside each other." },
  { technique: "rpm -q --obsoletes", captures: ["obsoletes-dojo-scroll"], note: "dojo-scroll replaces any old-scroll older than 1.0." },

  // Transaction history
  { technique: "dnf history", captures: ["history-list"], note: "dnf4 and dnf5 show the same history in different layouts." },
  { technique: "dnf history list", captures: ["history-list"], note: "One row per transaction. dnf4 and dnf5 differ in layout." },
  { technique: "dnf history info", captures: ["ex-history-info-4", "history-info-last"], note: "Everything about one transaction: ID, user, packages altered." },
  { technique: "dnf repoquery --userinstalled", captures: ["repoquery-userinstalled"], note: "Packages a human asked for, not dependencies. Includes the base image." },

  // Repository metadata
  { technique: "dnf info", captures: ["dnf-info-dark"], note: "Header-like info read from Repository metadata." },
  { technique: "dnf repoquery -l", captures: ["repoquery-l-dark"], note: "File list from Repository metadata; nothing is downloaded." },
  { technique: "dnf provides", captures: ["provides-dark-bin"], note: "Which package ships a file, installed or not." },
  { technique: "dnf repoquery --requires", captures: ["repoquery-requires-dark"], note: "Dependencies of a package in the repositories." },
  { technique: "dnf repoquery --whatrequires", captures: ["repoquery-whatrequires-shuriken"], note: "Every package in the repositories that needs shuriken." },
  { technique: "dnf repoquery --installed", captures: ["ex-repoquery-installed-whatrequires"], note: "repoquery flags, limited to installed packages." },
  { technique: "dnf download", captures: ["dnf-download-dark", "ex-qlp-downloaded"], note: "Saves the .rpm without installing it. Then inspect it with rpm -qp." },
  { technique: "dnf repoquery --location", captures: ["repoquery-location-dark"], note: "Where the .rpm would be downloaded from." },
  { technique: "rpm2cpio", captures: ["rpm2cpio-dark"], note: "Lists the payload of a .rpm file. Nothing is installed." },
  { technique: "dnf search", captures: ["search-smoke"], note: "Matches names and summaries. dnf4 and dnf5 differ in layout." },

  // Scriptlets
  { technique: "rpm -q --scripts", captures: ["scripts-smoke-bomb", "scripts-katana"], note: "Each Scriptlet with its interpreter. Triggers need --triggers." },
  { technique: "rpm -qp --scripts", captures: ["scripts-dark-p"], note: "Read a stranger's Scriptlets BEFORE they run as root." },
  { technique: "rpm -q --triggers", captures: ["triggers-smoke-bomb"], note: "Runs when katana is installed: '-- katana' names the trigger." },

  // Verification
  { technique: "rpm -V", captures: ["verify-dummy", "ex-verify-verbose"], note: "9 test columns S M 5 D L U G T P (size, mode, digest, device, link, user, group, mtime, caps): letter = differs, dot = matches, ? = could not test. Then c/d marker, path." },
  { technique: "rpm -Va", captures: ["ex-verify-all"], note: "Every package. Real systems show some expected config changes." },
  { technique: "rpm -q gpg-pubkey", captures: ["q-gpg-pubkey-summary", "ex-gpg-pubkey-qi"], note: "rpm 6 names keys by full fingerprint, rpm 4 by short key ID." },
  { technique: "gpgcheck", captures: ["ex-dojo-repo"], note: "gpgcheck=1 makes dnf refuse unsigned or untrusted packages from the repo." },
  { technique: "rpm -qa", captures: ["qa-grep-katana", "qa-pattern-ninja"], note: "Pipe to grep, or give a quoted glob pattern." },
  { technique: "rpm -qd", captures: ["qd-dummy", "qL-dummy", "qd-shuriken"], note: "%doc files only; licenses are listed by -qL. shuriken has no docs: no output, exit 0." },
  { technique: "rpm -qs", captures: ["qs-shuriken"], note: "State recorded at install time, not a fresh disk check." },
  { technique: "rpm -qpR", captures: ["qpR-dark"], note: "Requires of a .rpm file, including automatic ones like /bin/sh." },
  { technique: "rpm -e --test", captures: ["erase-test-shuriken", "erase-test-nodeps-shuriken"], note: "--test checks only. --nodeps skips the check; the breakage stays." },
  { technique: "rpm -U --test", captures: ["upgrade-test-dark", "upgrade-test-katana-same"], note: "A dry run: dependency and conflict checks, nothing installed." },
  { technique: "rpm -K", captures: ["ex-checksig-verbose", "ex-checksig-sealed-verbose", "ex-checksig-tampered-verbose"], note: "Unsigned: digests only. Sealed: signature line. Tampered: BAD digests, exit 1." },
];
