Name:           tanto
Version:        1.4
Release:        1
Summary:        A short blade for close quarters
License:        MIT
URL:            https://dojo.example/tanto
BuildArch:      noarch
Provides:       short-blade = %{version}

%description
Small, quiet and always within reach.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sysconfdir}
cat > %{buildroot}%{_bindir}/tanto <<'EOS'
#!/bin/sh
echo "STAB!"
EOS
chmod 0755 %{buildroot}%{_bindir}/tanto
printf 'grip = firm\n' > %{buildroot}%{_sysconfdir}/tanto.conf

%preun
echo "The tanto is sheathed."

%files
%{_bindir}/tanto
%config(noreplace) %{_sysconfdir}/tanto.conf

%changelog
* Fri Jan 02 2026 Sensei - 1.4-1
- Shorter grip
* Wed Oct 01 2025 Sensei - 1.3-1
- Fixed CVE-NINJA-0013 (chipped tip)
