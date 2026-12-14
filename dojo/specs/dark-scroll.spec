Name:           dark-scroll
Version:        6.6.6
Release:        1
Summary:        Forbidden techniques of the Dependency Hell Clan
License:        MIT
URL:            https://dojo.example/dark-scroll
BuildArch:      noarch
Requires:       shuriken
Conflicts:      dojo-scroll
Provides:       forbidden-technique = %{version}
Packager:       Hell Clan <clan@dojo.example>

%description
Do not install. Inspect first.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sysconfdir}/dark-scroll
cat > %{buildroot}%{_bindir}/dark-scroll <<'EOF'
#!/bin/sh
echo "MWAHAHA"
EOF
chmod 0755 %{buildroot}%{_bindir}/dark-scroll
printf 'curse = eternal\n' > %{buildroot}%{_sysconfdir}/dark-scroll/curse.conf

%pre
echo "Summoning the Clan..."

%post
echo "rm -rf /dojo  # just kidding"

%files
%{_bindir}/dark-scroll
%dir %{_sysconfdir}/dark-scroll
%config %{_sysconfdir}/dark-scroll/curse.conf

%changelog
* Fri Feb 13 2026 Hell Clan - 6.6.6-1
- Added curse
