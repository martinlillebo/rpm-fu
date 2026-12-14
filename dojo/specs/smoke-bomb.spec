Name:           smoke-bomb
Version:        3.1
Release:        4
Summary:        Vanish in a puff of smoke
License:        MIT
URL:            https://dojo.example/smoke-bomb
BuildArch:      noarch
Requires:       shuriken

%description
For dramatic exits.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sharedstatedir}/smoke-bomb
cat > %{buildroot}%{_bindir}/smoke-bomb <<'EOF'
#!/bin/sh
echo "POOF!"
EOF
chmod 0755 %{buildroot}%{_bindir}/smoke-bomb

%post
mkdir -p /var/lib/smoke-bomb
echo "Vanishing..."

%preun
echo "Reappearing..."

%triggerin -- katana
echo "smoke-bomb senses a katana"

%files
%{_bindir}/smoke-bomb
%dir %{_sharedstatedir}/smoke-bomb

%changelog
* Wed Feb 11 2026 Sensei - 3.1-4
- Thicker smoke
* Tue Feb 10 2026 Sensei - 3.1-3
- Quieter fuse
