Name:           training-dummy
Version:        1.0
Release:        1
Summary:        Straw dummies for the rpm -V drill
License:        MIT
URL:            https://dojo.example/training-dummy
BuildArch:      noarch

%description
One straw dummy per verification flag. The Sensei tampers with each one.

%install
d=%{buildroot}%{_datadir}/dummy
mkdir -p $d %{buildroot}%{_sysconfdir}
for f in size digest mode owner group mtime caps gone; do printf 'straw %s\n' "$f" > $d/$f; done
ln -s size $d/link
printf 'stance = calm\n' > %{buildroot}%{_sysconfdir}/training-dummy.conf
mkdir -p %{buildroot}%{_docdir}/training-dummy %{buildroot}%{_licensedir}/training-dummy
printf '# training-dummy\nStrike it. Then run rpm -V training-dummy.\n' > %{buildroot}%{_docdir}/training-dummy/README.md
printf 'MIT License\n' > %{buildroot}%{_licensedir}/training-dummy/LICENSE

%files
%dir %{_datadir}/dummy
%{_datadir}/dummy/size
%{_datadir}/dummy/digest
%{_datadir}/dummy/mode
%{_datadir}/dummy/owner
%{_datadir}/dummy/group
%{_datadir}/dummy/mtime
%{_datadir}/dummy/caps
%{_datadir}/dummy/gone
%{_datadir}/dummy/link
%config(noreplace) %{_sysconfdir}/training-dummy.conf
%doc %{_docdir}/training-dummy/README.md
%license %{_licensedir}/training-dummy/LICENSE

%changelog
* Mon Jan 05 2026 Sensei - 1.0-1
- Straw dummies stuffed
