Name:           naginata
Version:        3.1
Release:        2
Summary:        The long polearm of the Dojo
License:        MIT
URL:            https://dojo.example/naginata
BuildArch:      noarch
Requires:       tanto >= 1.2
Provides:       polearm = %{version}
Conflicts:      broken-naginata

%description
Long reach. Wide sweep. Keeps every Clan member at a distance.

%install
mkdir -p %{buildroot}%{_bindir} %{buildroot}%{_sysconfdir} %{buildroot}%{_datadir}/naginata
cat > %{buildroot}%{_bindir}/naginata <<'EOS'
#!/bin/sh
echo "SWEEP!"
EOS
chmod 0755 %{buildroot}%{_bindir}/naginata
printf 'reach = long\nguard = high\n' > %{buildroot}%{_sysconfdir}/naginata.conf
printf 'harai\nfuri\n' > %{buildroot}%{_datadir}/naginata/forms.txt

%post
echo "The long blade sweeps."

%files
%{_bindir}/naginata
%config(noreplace) %{_sysconfdir}/naginata.conf
%{_datadir}/naginata/

%changelog
* Tue Jan 06 2026 Sensei - 3.1-2
- Fixed CVE-NINJA-0077 (loose blade)
* Fri Dec 05 2025 Sensei - 3.1-1
- Longer shaft
