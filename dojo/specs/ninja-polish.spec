Name:           ninja-polish
Version:        1.0
Release:        1
Summary:        Makes any katana shine
License:        MIT
URL:            https://dojo.example/ninja-polish
BuildArch:      noarch
Supplements:    katana

%description
Nobody asks for it. It arrives wherever a katana is.

%install
mkdir -p %{buildroot}%{_datadir}/ninja-polish
printf 'shine = blinding\n' > %{buildroot}%{_datadir}/ninja-polish/wax.txt

%files
%{_datadir}/ninja-polish/

%changelog
* Mon Mar 16 2026 Sensei - 1.0-1
- First coat
