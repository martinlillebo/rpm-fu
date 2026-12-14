Name:           whetstone
Version:        1.0
Release:        1
Summary:        Keeps your katana sharp
License:        MIT
URL:            https://dojo.example/whetstone
BuildArch:      noarch

%description
A fine-grit stone. Recommended by every katana.

%install
mkdir -p %{buildroot}%{_datadir}/whetstone
printf 'grit=6000\n' > %{buildroot}%{_datadir}/whetstone/grit.txt

%files
%{_datadir}/whetstone/

%changelog
* Tue Jan 06 2026 Sensei - 1.0-1
- Quarried
