Name:           shuriken
Version:        1.0
Release:        1
Summary:        Throwing stars for the discerning ninja
License:        MIT
URL:            https://dojo.example/shuriken
BuildArch:      noarch
Provides:       throwing-star = %{version}

%description
Sharp, star-shaped and dependency-free.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_datadir}/shuriken
cat > %{buildroot}%{_bindir}/shuriken <<'EOF'
#!/bin/sh
cat /usr/share/shuriken/stars
EOF
chmod 0755 %{buildroot}%{_bindir}/shuriken
printf '*  *  *  *\n' > %{buildroot}%{_datadir}/shuriken/stars

%files
%{_bindir}/shuriken
%{_datadir}/shuriken/

%changelog
* Mon Jan 05 2026 Sensei - 1.0-1
- First stars forged
