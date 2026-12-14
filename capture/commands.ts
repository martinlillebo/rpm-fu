/**
 * Every command captured on the Dojo. Challenges reference these ids as Evidence,
 * and Boss Challenges display them. Commands run as root in /root.
 */
export const CAPTURES: { id: string; command: string }[] = [
  // Package contents
  { id: "qf-katana-conf", command: "rpm -qf /etc/katana.conf" },
  { id: "qf-smoke-bomb-bin", command: "rpm -qf /usr/bin/smoke-bomb" },
  { id: "qf-command-v-katana", command: "rpm -qf $(command -v katana)" },
  { id: "ql-katana", command: "rpm -ql katana" },
  { id: "ql-shuriken", command: "rpm -ql shuriken" },
  { id: "ls-stars", command: "ls /usr/share/shuriken/" },
  { id: "qc-katana", command: "rpm -qc katana" },
  { id: "ql-katana-name-as-file", command: "rpm -qf katana" },
  { id: "qlp-dark", command: "rpm -qlp dark-scroll*.rpm" },
  { id: "ql-dark-file-no-p", command: "rpm -ql dark-scroll*.rpm" },
  { id: "ql-dark-not-installed", command: "rpm -ql dark-scroll" },
  { id: "qf-two-files", command: "rpm -qf /usr/bin/katana /usr/bin/shuriken" },
  { id: "qd-katana", command: "rpm -qd katana" },

  // Header
  { id: "qi-katana", command: "rpm -qi katana" },
  { id: "q-katana", command: "rpm -q katana" },
  { id: "q-smoke-bomb", command: "rpm -q smoke-bomb" },
  { id: "q-three", command: "rpm -q katana shuriken whetstone" },
  { id: "qf-url-katana", command: "rpm -q --qf %{URL} katana" },
  { id: "qf-version-release", command: "rpm -q --qf '%{VERSION} %{RELEASE}\\n' smoke-bomb" },
  { id: "qip-dark", command: "rpm -qip dark-scroll*.rpm" },
  { id: "qi-dark-file-no-p", command: "rpm -qi dark-scroll*.rpm" },
  { id: "qi-katana-file-no-p", command: "rpm -qi katana-2.0-1.noarch.rpm" },

  // Changelog
  { id: "changelog-katana", command: "rpm -q --changelog katana" },
  { id: "changelog-dark-p", command: "rpm -qp --changelog dark-scroll*.rpm" },
  { id: "changelog-smoke-bomb", command: "rpm -q --changelog smoke-bomb" },

  // Dependencies
  { id: "requires-katana", command: "rpm -q --requires katana" },
  { id: "qR-katana", command: "rpm -qR katana" },
  { id: "provides-katana", command: "rpm -q --provides katana" },
  { id: "whatrequires-katana", command: "rpm -q --whatrequires katana" },
  { id: "whatrequires-shuriken", command: "rpm -q --whatrequires shuriken" },
  { id: "whatprovides-throwing-star", command: "rpm -q --whatprovides throwing-star" },
  { id: "whatprovides-blade", command: "rpm -q --whatprovides blade" },
  { id: "conflicts-katana", command: "rpm -q --conflicts katana" },
  { id: "recommends-katana", command: "rpm -q --recommends katana" },
  { id: "conflicts-dark-p", command: "rpm -qp --conflicts dark-scroll*.rpm" },
  { id: "obsoletes-dojo-scroll", command: "rpm -q --obsoletes dojo-scroll" },
  { id: "q-whetstone", command: "rpm -q whetstone" },

  // Transaction history
  { id: "history-list", command: "dnf history list" },
  { id: "history-info-last", command: "dnf history info last" },
  { id: "history-list-katana", command: "dnf history list katana" },
  { id: "history-info-katana", command: "dnf history info katana" },
  { id: "history-list-contains-katana", command: "dnf history list --contains-pkgs=katana" },
  { id: "history-userinstalled", command: "dnf history userinstalled" },
  { id: "repoquery-userinstalled", command: "dnf repoquery --userinstalled" },
  { id: "qa-last", command: "rpm -qa --last" },
  { id: "q-last-dojo", command: "rpm -q --last katana smoke-bomb dojo-scroll" },
  { id: "installtime-smoke-bomb", command: "rpm -q --qf '%{INSTALLTIME:date}\\n' smoke-bomb" },
  { id: "installtime-dojo", command: "rpm -q --qf '%{NAME} %{INSTALLTIME:day}\\n' shuriken smoke-bomb katana dojo-scroll" },

  // Repository metadata
  { id: "dnf-info-dark", command: "dnf info dark-scroll" },
  { id: "rpm-qi-dark-not-installed", command: "rpm -qi dark-scroll" },
  { id: "repoquery-l-dark", command: "dnf repoquery -l dark-scroll" },
  { id: "provides-dark-bin", command: "dnf provides /usr/bin/dark-scroll" },
  { id: "repoquery-requires-dark", command: "dnf repoquery --requires dark-scroll" },
  { id: "repoquery-whatrequires-shuriken", command: "dnf repoquery --whatrequires shuriken" },
  { id: "repoquery-installed-katana", command: "dnf repoquery --installed katana" },
  { id: "list-installed-katana", command: "dnf list --installed katana" },
  { id: "list-available", command: "dnf list --available" },
  { id: "search-smoke", command: "dnf search smoke" },
  { id: "repolist", command: "dnf repolist" },
  { id: "repoquery-info-dark", command: "dnf repoquery --info dark-scroll" },

  // Scriptlets
  { id: "scripts-katana", command: "rpm -q --scripts katana" },
  { id: "scripts-smoke-bomb", command: "rpm -q --scripts smoke-bomb" },
  { id: "triggers-smoke-bomb", command: "rpm -q --triggers smoke-bomb" },
  { id: "scripts-dark-p", command: "rpm -qp --scripts dark-scroll*.rpm" },
  { id: "scripts-dojo-scroll", command: "rpm -q --scripts dojo-scroll" },
  { id: "qs-katana", command: "rpm -qs katana" },

  // Verification
  { id: "verify-katana", command: "rpm -V katana" },
  { id: "verify-smoke-bomb", command: "rpm -V smoke-bomb" },
  { id: "verify-shuriken", command: "rpm -V shuriken" },
  { id: "verify-three", command: "rpm -V katana smoke-bomb shuriken" },
  { id: "verify-dojo-scroll", command: "rpm -V dojo-scroll" },
  { id: "verify-all-dojo", command: "rpm -Va | grep -E 'katana|smoke|shuriken'" },
  { id: "checksig-katana-name", command: "rpm -K katana" },
  { id: "dnf-check", command: "dnf check" },

  // Examples for the Review scroll: fuller, more verbose output per Technique
  { id: "ex-verify-verbose", command: "rpm -Vv katana" },
  { id: "ex-verify-all", command: "rpm -Va" },
  { id: "ex-qf-many", command: "rpm -qf /etc/katana.conf /usr/bin/smoke-bomb /usr/bin/shuriken" },
  { id: "ex-qif", command: "rpm -qif /usr/bin/katana" },
  { id: "ex-q-many", command: "rpm -q katana shuriken whetstone smoke-bomb dojo-scroll" },
  { id: "ex-qlv", command: "rpm -qlv katana" },
  { id: "ex-qlpv-dark", command: "rpm -qlpv dark-scroll*.rpm" },
  { id: "ex-qcv", command: "rpm -qcv katana" },
  { id: "ex-qf-format", command: "rpm -q --qf '%{NAME}-%{VERSION}-%{RELEASE}  %{LICENSE}  %{URL}\\n' katana shuriken smoke-bomb" },
  { id: "ex-qa-last-head", command: "rpm -qa --last | head -n 8" },
  { id: "ex-q-last-dojo", command: "rpm -q --last shuriken smoke-bomb katana dojo-scroll" },
  { id: "ex-whatprovides-many", command: "rpm -q --whatprovides throwing-star blade /usr/bin/katana" },
  { id: "ex-weak-katana", command: "rpm -q --recommends --suggests --supplements --enhances katana" },
  { id: "ex-checksig-verbose", command: "rpm -Kv dark-scroll*.rpm" },
  { id: "ex-repoquery-installed-whatrequires", command: "dnf repoquery --installed --whatrequires shuriken" },
  { id: "ex-history-info-4", command: "dnf history info 4" },
];
