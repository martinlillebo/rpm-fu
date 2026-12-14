Name:           kusarigama
Version:        0.9
Release:        3
Summary:        A sickle on a weighted chain
License:        MIT
URL:            https://dojo.example/kusarigama
BuildArch:      noarch
Requires:       tanto
Provides:       chain-sickle = %{version}

%description
Swing, wrap, pull. Handle with care.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sysconfdir} %{buildroot}%{_datadir}/kusarigama
cat > %{buildroot}%{_bindir}/kusarigama <<'EOS'
#!/bin/sh
echo "WHIRR!"
EOS
chmod 0755 %{buildroot}%{_bindir}/kusarigama
printf 'chain = 3m\n' > %{buildroot}%{_sysconfdir}/kusarigama.conf
printf 'o-o-o-o-o\n' > %{buildroot}%{_datadir}/kusarigama/chain.txt

%pre
echo "Unwinding the chain."

%files
%{_bindir}/kusarigama
%config(noreplace) %{_sysconfdir}/kusarigama.conf
%{_datadir}/kusarigama/

%changelog
* Sat Jan 03 2026 Sensei - 0.9-3
- Heavier weight
* Thu Dec 18 2025 Sensei - 0.9-2
- Longer chain
